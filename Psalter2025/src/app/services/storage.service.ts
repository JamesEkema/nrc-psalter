import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class StorageService {
  get selection(): string | null {
    try {
      return localStorage.getItem('nrc-psalter.selection');
    } catch {
      return null;
    }
  }

  set selection(identifier: string) {
    try {
      localStorage.setItem('nrc-psalter.selection', identifier);
    } catch {
      // Readers can still use the app when storage is disabled.
    }
  }
}
