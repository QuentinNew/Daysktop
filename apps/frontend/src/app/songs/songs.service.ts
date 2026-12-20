import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Song } from './song.model';

export interface SongInput {
  name: string;
  source: string;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
  startTime: number;
}

function toFormData(input: SongInput, audio: File | null): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    form.append(key, String(value));
  }
  if (audio) {
    form.append('audio', audio);
  }
  return form;
}

export function songAudioUrl(song: Pick<Song, 'id' | 'audioPath'>): string {
  // audioPath changes whenever the mp3 is replaced, which busts the browser cache.
  return `/api/songs/${song.id}/audio?f=${encodeURIComponent(song.audioPath ?? '')}`;
}

@Injectable({ providedIn: 'root' })
export class SongsService {
  private readonly http = inject(HttpClient);

  list(): Observable<Song[]> {
    return this.http.get<Song[]>('/api/songs');
  }

  create(input: SongInput, audio: File): Observable<Song> {
    return this.http.post<Song>('/api/songs', toFormData(input, audio));
  }

  update(id: number, input: SongInput, audio: File | null): Observable<Song> {
    return this.http.patch<Song>(`/api/songs/${id}`, toFormData(input, audio));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`/api/songs/${id}`);
  }

  assignMonth(id: number, year: number, month: number): Observable<Song> {
    return this.http.post<Song>(`/api/songs/${id}/months`, { year, month });
  }

  unassignMonth(id: number, year: number, month: number): Observable<Song> {
    return this.http.delete<Song>(`/api/songs/${id}/months/${year}/${month}`);
  }
}
