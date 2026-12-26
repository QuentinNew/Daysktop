import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Picture, PicturesFolder } from './picture.model';

const PICTURES_URL = '/api/pictures';

@Injectable({ providedIn: 'root' })
export class PicturesService {
  private readonly http = inject(HttpClient);

  /** From the first to the last taken. */
  list(): Observable<Picture[]> {
    return this.http.get<Picture[]>(PICTURES_URL);
  }

  loadFolder(): Observable<PicturesFolder> {
    return this.http.get<PicturesFolder>(`${PICTURES_URL}/folder`);
  }

  saveFolder(folder: string): Observable<PicturesFolder> {
    return this.http.put<PicturesFolder>(`${PICTURES_URL}/folder`, { folder });
  }

  rescan(): Observable<PicturesFolder> {
    return this.http.post<PicturesFolder>(`${PICTURES_URL}/rescan`, {});
  }

  showInFolder(id: number): Observable<void> {
    return this.http.post<void>(`${PICTURES_URL}/${id}/show-in-folder`, {});
  }
}
