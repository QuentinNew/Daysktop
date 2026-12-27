import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MediaGroup } from './media-groups';

export type MediaGroupInput = Omit<MediaGroup, 'id'>;

@Injectable({ providedIn: 'root' })
export class MediaGroupsService {
  private readonly http = inject(HttpClient);

  list(): Observable<MediaGroup[]> {
    return this.http.get<MediaGroup[]>('/api/media-groups');
  }

  create(input: MediaGroupInput): Observable<MediaGroup> {
    return this.http.post<MediaGroup>('/api/media-groups', input);
  }

  update(id: number, input: MediaGroupInput): Observable<MediaGroup> {
    return this.http.put<MediaGroup>(`/api/media-groups/${id}`, input);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`/api/media-groups/${id}`);
  }
}
