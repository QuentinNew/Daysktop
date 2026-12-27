import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsService } from '../settings/settings.service';
import { Song } from './song.model';
import { SongPlayback } from './song-playback';

class FakeAudio extends EventTarget {
  paused = true;
  volume = 1;
  currentTime = 0;
  src = '';
  play = vi.fn(async () => {
    this.paused = false;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
}

const SONG = { id: 1, hasAudio: true, audioPath: '1-intro.mp3', startTime: 0 } as Song;

describe('SongPlayback', () => {
  let audio: FakeAudio;
  let playback: SongPlayback;
  let http: HttpTestingController;

  function open(musicAutoplay: boolean): Promise<void> {
    TestBed.inject(SettingsService).load().subscribe();
    http.expectOne('/api/settings').flush({ language: null, musicAutoplay });
    playback = TestBed.inject(SongPlayback);
    return playback.load(SONG);
  }

  function expectSaved(musicAutoplay: boolean): void {
    const { request } = http.expectOne({ method: 'PATCH', url: '/api/settings' });
    expect(request.body).toEqual({ musicAutoplay });
  }

  beforeEach(() => {
    audio = new FakeAudio();
    vi.stubGlobal('Audio', function () {
      return audio;
    });
    vi.stubGlobal('requestAnimationFrame', (step: FrameRequestCallback) => step(Infinity));
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('plays on load when autoplay is on, and saves a pause', async () => {
    await open(true);
    expect(audio.paused).toBe(false);

    await playback.toggle();
    expect(audio.paused).toBe(true);
    expectSaved(false);
  });

  it('stays paused on load when autoplay is off, and saves a play', async () => {
    await open(false);
    expect(audio.play).not.toHaveBeenCalled();

    await playback.toggle();
    expect(audio.paused).toBe(false);
    expectSaved(true);
  });

  it('is loading until the new song replaces the previous one', async () => {
    await open(true);
    expect(playback.loading()).toBe(false);

    const loaded = playback.load({ ...SONG, id: 2 });
    expect(playback.loading()).toBe(true);
    await loaded;
    expect(playback.loading()).toBe(false);
  });

  it('saves nothing when the song picker pauses the music', async () => {
    await open(true);

    playback.suspend();
    expect(audio.paused).toBe(true);
    await playback.resume();
    expect(audio.paused).toBe(false);
  });

  it('plays again after a second pause that starts before the music is fully back', async () => {
    await open(true);

    playback.suspend();
    const resumed = playback.resume();
    playback.suspend();
    await resumed;
    expect(audio.paused).toBe(true);
    await playback.resume();
    expect(audio.paused).toBe(false);
  });

  describe('when the browser blocks the music', () => {
    beforeEach(async () => {
      audio.play.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'));
      await open(true);
      expect(audio.paused).toBe(true);
    });

    it.each([new MouseEvent('click', { bubbles: true }), new KeyboardEvent('keydown', { bubbles: true })])(
      'plays on the first interaction only, without saving',
      async (event) => {
        document.body.dispatchEvent(event);
        expect(audio.paused).toBe(false);

        await vi.waitFor(() => expect(audio.volume).toBe(1));
        audio.paused = true;
        document.body.click();
        expect(audio.paused).toBe(true);
      },
    );

    it('leaves a key press on a button to the click it triggers', () => {
      const button = document.body.appendChild(document.createElement('button'));
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      button.remove();
      expect(audio.paused).toBe(true);
    });

    it('waits for the song picker to close', () => {
      playback.suspend();
      document.body.click();
      expect(audio.paused).toBe(true);
    });
  });
});
