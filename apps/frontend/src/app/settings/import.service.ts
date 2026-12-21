import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ImportService {
  private readonly http = inject(HttpClient);

  importDaylio(file: File, replaceEntries: boolean): Observable<unknown> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('replaceEntries', String(replaceEntries));
    return this.http.post('/api/import/daylio', formData);
  }
}
