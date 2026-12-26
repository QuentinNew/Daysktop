import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, ElementRef, HostListener, afterRenderEffect, computed, effect, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { EMPTY, Subject, Subscription, catchError, finalize, of, startWith, switchMap } from 'rxjs';
import { EntriesService } from '../../entries/entries.service';
import { EntryViewModel, parseLocalDate, toEntryViewModel } from '../../entries/entry-view-model';
import { Entry as EntryOrganism } from '../../ui/organisms/entry/entry';
import { Calendar, CalendarEntry, dateKey } from '../../ui/organisms/calendar/calendar';
import { TextTile } from '../../ui/layout/text-tile/text-tile';
import { MediaCard } from '../../ui/atoms/media-card/media-card';
import { Tabs } from '../../ui/atoms/tabs/tabs';
import { Button } from '../../ui/atoms/button/button';
import { Icon } from '../../ui/atoms/icon/icon';
import { ChatMessage } from '../../ui/atoms/chat-message/chat-message';
import { AiChatMessage } from '../../ui/molecules/ai-chat-message/ai-chat-message';
import { AiChatSteps } from '../../ui/molecules/ai-chat-steps/ai-chat-steps';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { MediaService } from '../../media/media.service';
import { Media } from '../../media/media.model';
import { MediaPickerDialog } from '../../media/media-picker-dialog/media-picker-dialog';
import { SongsService } from '../../songs/songs.service';
import { SongPickerDialog } from '../../songs/song-picker-dialog/song-picker-dialog';
import { SongPlayback } from '../../songs/song-playback';
import { MusicPlayer } from '../../ui/organisms/music-player/music-player';
import { Picture } from '../../pictures/picture.model';
import { PictureGrid } from '../../pictures/picture-grid/picture-grid';
import { PictureViewerDialog } from '../../pictures/picture-viewer-dialog/picture-viewer-dialog';
import { PicturesService } from '../../pictures/pictures.service';
import { SettingsService } from '../../settings/settings.service';
import { AiChatService, ChatStep, ChatTurn } from '../../ai/ai-chat.service';
import { aiErrorMessage } from '../../ai/ai-error';
import { EntrySearchPanel } from '../../entries/entry-search-panel/entry-search-panel';

type ChatMessageItem = { text: string; sender: 'user' | 'ai' | 'typing' | 'error'; steps?: ChatStep[] };

/** Chat command that removes all messages. */
const CLEAR_COMMAND = /^\/clear(?=\s|$)/i;

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

@Component({
  selector: 'app-calendar-page',
  imports: [
    CdkDrag,
    CdkDropList,
    EntryOrganism,
    Calendar,
    TextTile,
    MediaCard,
    Tabs,
    Button,
    Icon,
    EntrySearchPanel,
    ChatMessage,
    AiChatMessage,
    AiChatSteps,
    ScrollBar,
    MusicPlayer,
    PictureGrid,
    TranslatePipe,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.scss',
})
export class CalendarPage {
  private readonly translate = inject(TranslateService);
  private readonly aiChatService = inject(AiChatService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly selectedMediaTab = signal(0);

  protected readonly chatMessages = signal<ChatMessageItem[]>([]);
  protected readonly chatInput = signal('');

  protected readonly awaitingReply = computed(() => this.chatMessages().some((m) => m.sender === 'typing'));

  /** The command as typed, or an empty text when the message is not a command. */
  protected readonly clearCommand = computed(() => CLEAR_COMMAND.exec(this.chatInput())?.[0] ?? '');

  private pendingReply?: Subscription;

  protected sendChatMessage(): void {
    const text = this.chatInput().trim();
    if (this.clearCommand()) {
      this.pendingReply?.unsubscribe();
      this.chatMessages.set([]);
      this.chatInput.set('');
      return;
    }
    if (!text || this.awaitingReply()) {
      return;
    }
    this.chatMessages.update((messages) => [...messages, { text, sender: 'user' }]);
    const history = this.chatHistory();
    this.chatMessages.update((messages) => [...messages, { text: '...', sender: 'typing' }]);
    this.chatInput.set('');
    setTimeout(() => this.scrollChatToBottom());

    this.pendingReply = this.aiChatService
      .send(history)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ text, steps }) => this.showReply({ text, steps, sender: 'ai' }),
        error: (error) => this.showReply({ text: aiErrorMessage(this.translate, error), sender: 'error' }),
      });
  }

  private chatHistory(): ChatTurn[] {
    return this.chatMessages()
      .filter((m) => m.sender === 'user' || m.sender === 'ai')
      .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
  }

  private showReply(reply: ChatMessageItem): void {
    this.chatMessages.update((messages) => messages.map((m) => (m.sender === 'typing' ? reply : m)));
    setTimeout(() => this.scrollChatToBottom());
  }

  protected onChatInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.sendChatMessage();
    }
  }

  private scrollChatToBottom(): void {
    const el = this.chatContainer()?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }

  protected readonly chatScrollProgress = signal(0);
  private readonly chatContainer = viewChild<ElementRef<HTMLDivElement>>('chatContainer');

  protected onChatScroll(event: Event): void {
    const el = event.target as HTMLDivElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.chatScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onChatScrollBarChange(progress: number): void {
    const el = this.chatContainer()?.nativeElement;
    if (!el) {
      return;
    }
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.chatScrollProgress.set(progress);
  }

  private readonly dialog = inject(MatDialog);
  private readonly mediaService = inject(MediaService);
  private readonly mediaRefresh$ = new Subject<void>();
  private readonly loadedMedia = toSignal(
    this.mediaRefresh$.pipe(
      startWith(undefined),
      // An uncaught error would end the stream and break the page.
      switchMap(() => this.mediaService.list().pipe(catchError(() => EMPTY))),
    ),
    { initialValue: [] },
  );
  private readonly media = linkedSignal(() => this.loadedMedia());

  protected readonly mediaGridItems = computed(() => {
    const date = this.calendarDate();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    return this.media()
      .flatMap((item) => {
        const assigned = item.months.find((m) => m.year === year && m.month === month);
        return assigned ? [{ item, position: assigned.position }] : [];
      })
      .sort((a, b) => a.position - b.position)
      .map(({ item }) => item);
  });

  protected readonly mediaEditMode = signal(false);

  protected toggleMediaEditMode(): void {
    this.mediaEditMode.update((editMode) => !editMode);
  }

  protected removeMediaFromMonth(media: Media): void {
    const date = this.calendarDate();
    this.mediaService
      .unassignMonth(media.id, date.getFullYear(), date.getMonth() + 1)
      .subscribe(() => this.mediaRefresh$.next());
  }

  protected readonly savingMediaOrder = signal(false);

  protected reorderMedia({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    if (previousIndex === currentIndex) {
      return;
    }
    const date = this.calendarDate();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const ids = this.mediaGridItems().map(({ id }) => id);
    moveItemInArray(ids, previousIndex, currentIndex);

    const previous = this.media();
    this.media.set(
      previous.map((item) => ({
        ...item,
        months: item.months.map((m) =>
          m.year === year && m.month === month ? { ...m, position: ids.indexOf(item.id) } : m,
        ),
      })),
    );
    this.savingMediaOrder.set(true);
    this.mediaService
      .reorderMonth(year, month, ids)
      .pipe(finalize(() => this.savingMediaOrder.set(false)))
      .subscribe({
        error: () => {
          this.media.set(previous);
          this.mediaRefresh$.next();
        },
      });
  }

  protected readonly mediaGridScrollProgress = signal(0);
  protected readonly mediaGridOverflows = signal(false);
  private readonly mediaGrid = viewChild<ElementRef<HTMLElement>>('mediaGrid');

  protected onMediaGridScroll(event: Event): void {
    const el = event.target as HTMLElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.mediaGridScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onMediaGridScrollBarChange(progress: number): void {
    const el = this.mediaGrid()?.nativeElement;
    if (!el) {
      return;
    }
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.mediaGridScrollProgress.set(progress);
  }

  protected openMediaPicker(media?: Media): void {
    const date = this.calendarDate();
    const dialogRef = this.dialog.open(MediaPickerDialog, {
      data: { year: date.getFullYear(), month: date.getMonth() + 1, media },
      panelClass: 'media-picker-dialog-panel',
      width: '1000px',
      maxWidth: '95vw',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.mediaRefresh$.next();
      }
    });
  }

  protected readonly playback = inject(SongPlayback);
  private readonly songsService = inject(SongsService);
  private readonly songsRefresh$ = new Subject<void>();
  private readonly songs = toSignal(
    this.songsRefresh$.pipe(
      startWith(undefined),
      switchMap(() => this.songsService.list()),
    ),
  );

  protected readonly monthSong = computed(() => {
    const date = this.calendarDate();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    return (this.songs() ?? []).find((song) => song.months.some((m) => m.year === year && m.month === month)) ?? null;
  });

  protected openSongPicker(): void {
    const date = this.calendarDate();
    const song = this.monthSong();
    this.playback.suspend();
    const dialogRef = this.dialog.open(SongPickerDialog, {
      data: { year: date.getFullYear(), month: date.getMonth() + 1, song: song ?? undefined },
      panelClass: 'media-picker-dialog-panel',
      width: '1000px',
      maxWidth: '95vw',
    });
    dialogRef.afterClosed().subscribe(() => {
      void this.playback.resume();
      this.songsRefresh$.next();
    });
  }

  protected removeSongFromMonth(): void {
    const date = this.calendarDate();
    this.songsService
      .unassignMonth(this.monthSong()!.id, date.getFullYear(), date.getMonth() + 1)
      .subscribe(() => this.songsRefresh$.next());
  }

  private readonly entriesService = inject(EntriesService);

  protected readonly entries = toSignal(this.entriesService.list(), { initialValue: [] });

  protected readonly selectedActivityIds = signal<number[]>([]);
  protected readonly searchKeyword = signal('');
  protected readonly searchWithPictures = signal(false);

  protected readonly highlightedDates = computed<ReadonlySet<string> | null>(() => {
    const activityIds = this.selectedActivityIds();
    const keyword = this.searchKeyword().trim().toLowerCase();
    const withPictures = this.searchWithPictures();
    if (activityIds.length === 0 && keyword === '') {
      // Includes the days without an entry.
      return withPictures ? this.pictureDates() : null;
    }

    const matching = new Set<string>();
    for (const entry of this.entries()) {
      const matchesKeyword = keyword === '' || (entry.note ?? '').toLowerCase().includes(keyword);
      const matchesActivities =
        activityIds.length === 0 ||
        activityIds.every((id) => entry.activities.some((activity) => activity.id === id));
      const day = entry.localDate.slice(0, 10);
      if (matchesKeyword && matchesActivities && (!withPictures || this.pictureDates().has(day))) {
        matching.add(day);
      }
    }
    return matching;
  });

  protected readonly calendarEntries = computed<CalendarEntry[]>(() =>
    this.entries()
      .filter((entry) => entry.mood !== null)
      .map(toEntryViewModel)
      .map((viewModel) => ({
        date: viewModel.date,
        moodFace: viewModel.moodFace,
        moodColor: viewModel.moodColor,
      })),
  );

  private readonly latestEntryWithMood = computed(() => {
    const withMood = this.entries().filter((entry) => entry.mood !== null);
    if (withMood.length === 0) {
      return null;
    }
    return withMood.reduce((latest, entry) =>
      entry.localDate > latest.localDate ? entry : latest,
    );
  });

  private readonly selectedDate = signal<Date | null>(null);

  protected readonly selectedDay = computed(() => {
    const latest = this.latestEntryWithMood();
    return this.selectedDate() ?? (latest && parseLocalDate(latest.localDate));
  });

  protected readonly selectedEntries = computed(() => {
    const date = this.selectedDay();
    if (!date) {
      return [];
    }
    return this.entries()
      .filter((entry) => entry.mood !== null)
      .map(toEntryViewModel)
      .filter((entry) => isSameDay(entry.date, date));
  });

  private readonly settingsService = inject(SettingsService);
  private readonly pictures = toSignal(inject(PicturesService).list().pipe(catchError(() => of([]))), {
    initialValue: [],
  });

  private readonly picturesByDay = computed(() => {
    const byDay = new Map<string, Picture[]>();
    for (const picture of this.pictures()) {
      const day = picture.takenAt.slice(0, 10);
      byDay.set(day, [...(byDay.get(day) ?? []), picture]);
    }
    return byDay;
  });
  private readonly pictureDates = computed(() => new Set(this.picturesByDay().keys()));
  protected readonly pictureCounts = computed(
    () => new Map([...this.picturesByDay()].map(([day, pictures]) => [day, pictures.length])),
  );

  protected readonly selectedPictures = computed(() => {
    const day = this.selectedDay();
    return (day && this.picturesByDay().get(dateKey(day))) ?? [];
  });

  protected openPicture(index: number): void {
    this.dialog.open(PictureViewerDialog, {
      data: { pictures: this.selectedPictures(), index },
      panelClass: 'picture-viewer-dialog-panel',
      backdropClass: 'picture-viewer-dialog-backdrop',
      width: '100%',
      maxWidth: '100%',
      height: '100%',
      maxHeight: '100%',
      autoFocus: 'dialog',
    });
  }

  protected readonly entryListStacked = computed(
    () => this.selectedEntries().length > 1 || this.selectedPictures().length > 0,
  );
  protected readonly entryListScrollProgress = signal(0);
  protected readonly entryListOverflows = signal(false);
  private readonly entryList = viewChild.required<ElementRef<HTMLElement>>('entryList');

  private readonly resetEntryList = afterRenderEffect(() => {
    this.selectedEntries();
    this.selectedPictures();
    const stacked = this.entryListStacked();
    const el = this.entryList().nativeElement;
    el.scrollTop = 0;
    this.entryListScrollProgress.set(0);
    this.entryListOverflows.set(stacked && el.scrollHeight > el.clientHeight);
  });

  @HostListener('window:resize')
  protected updateEntryListScrollBar(): void {
    const el = this.entryList().nativeElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.entryListOverflows.set(this.entryListStacked() && maxScroll > 0);
    this.entryListScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  private readonly pictureGrid = viewChild(PictureGrid, { read: ElementRef });

  /** The height of the pictures is only known once they are loaded. */
  private readonly watchPictureGrid = effect((onCleanup) => {
    const el = this.pictureGrid()?.nativeElement;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => this.updateEntryListScrollBar());
    observer.observe(el);
    onCleanup(() => observer.disconnect());
  });

  protected onEntryListScroll(event: Event): void {
    const el = event.target as HTMLElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.entryListScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onEntryListScrollBarChange(progress: number): void {
    const el = this.entryList().nativeElement;
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.entryListScrollProgress.set(progress);
  }

  private readonly displayedMonth = signal<Date | null>(null);

  private readonly syncPlayback = effect(() => {
    if (this.songs()) {
      void this.playback.load(this.monthSong());
    }
  });

  private readonly watchMediaGrid = effect((onCleanup) => {
    this.mediaGridItems();
    const el = this.mediaGrid()?.nativeElement;
    if (!el) {
      this.mediaGridOverflows.set(false);
      return;
    }

    const update = () => this.mediaGridOverflows.set(el.scrollHeight > el.clientHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    onCleanup(() => observer.disconnect());
  });

  protected readonly calendarDate = computed(
    () => this.displayedMonth() ?? this.selectedDay() ?? this.latest(),
  );

  /** The calendar goes from the month of the first date to the month of the last one. */
  private readonly boundaryDates = computed(() => {
    const pictures = this.settingsService.extendCalendarToPictures ? this.pictures() : [];
    return [
      ...this.calendarEntries().map((entry) => entry.date),
      ...pictures.map(({ takenAt }) => parseLocalDate(takenAt)),
    ];
  });

  protected readonly earliest = computed(() => {
    const dates = this.boundaryDates();
    return dates.length === 0 ? new Date() : dates.reduce((min, date) => (date < min ? date : min));
  });

  protected readonly latest = computed(() => {
    const dates = this.boundaryDates();
    return dates.length === 0 ? new Date() : dates.reduce((max, date) => (date > max ? date : max));
  });

  protected selectDay(date: Date): void {
    this.selectedDate.set(date);
  }

  protected changeMonth(date: Date): void {
    this.displayedMonth.set(date);
  }

  protected seekSong(seconds: number): void {
    this.playback.seek(seconds);
  }

  protected onEntrySelect(entry: EntryViewModel): void {
    this.selectDay(entry.date);
    this.changeMonth(new Date(entry.date.getFullYear(), entry.date.getMonth(), 1));
  }

  @HostListener('window:keydown', ['$event'])
  protected handleKeydown(event: KeyboardEvent): void {
    if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || this.dialog.openDialogs.length > 0) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    const delta = event.key === 'ArrowLeft' ? -1 : 1;
    const current = this.calendarDate();
    const isAtEarliest = isSameMonth(current, this.earliest());
    const isAtLatest = isSameMonth(current, this.latest());
    if ((delta < 0 && isAtEarliest) || (delta > 0 && isAtLatest)) {
      return;
    }

    this.changeMonth(new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }
}
