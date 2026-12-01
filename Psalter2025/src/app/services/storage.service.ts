import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class StorageService {
  get selection(): string | null {
    return this.read('selection');
  }

  set selection(identifier: string) {
    this.write('selection', identifier);
  }

  get soundInstrument(): string | null {
    return this.read('instrument');
  }

  set soundInstrument(instrument: string) {
    this.write('instrument', instrument);
  }

  get soundReverb(): number {
    const saved = this.read('reverb');
    const amount = Number(saved);
    return saved !== null && Number.isInteger(amount) && amount >= 0 && amount <= 100 ? amount : 20;
  }

  set soundReverb(amount: number) {
    this.write('reverb', String(amount));
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(`nrc-psalter.${key}`);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(`nrc-psalter.${key}`, value);
    } catch {
      // Readers can still use the app when storage is disabled.
    }
  }
}
