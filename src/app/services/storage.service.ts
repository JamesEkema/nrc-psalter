import { Injectable } from '@angular/core';
import { Voice, voices } from './psalter.service';

@Injectable({ providedIn: 'root' })
export class StorageService {
  get selection(): string | null {
    return this.read('selection');
  }

  set selection(identifier: string) {
    this.write('selection', identifier);
  }

  get favorites(): readonly string[] {
    try {
      const saved: unknown = JSON.parse(this.read('favorites') ?? '[]');
      return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  set favorites(identifiers: readonly string[]) {
    this.write('favorites', JSON.stringify(identifiers));
  }

  get soundInstrument(): string | null {
    const instrument = this.read('instrument');
    if (instrument === 'piano') return 'kawaiGrandPiano';
    if (instrument === 'sampledFullOrgan' || instrument === 'modeledMostlyFullOrgan') return 'modeledFullOrgan';
    if (instrument === 'sampledQuietOrgan') return 'modeledQuietOrgan';
    return instrument;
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

  get soundTone(): 'original' | 'clear' {
    return this.read('tone') === 'clear' ? 'clear' : 'original';
  }

  set soundTone(tone: 'original' | 'clear') {
    this.write('tone', tone);
  }

  get soundVoices(): readonly Voice[] {
    const saved = this.read('voices');
    if (saved === null) return voices;

    const names = saved ? saved.split(',') : [];
    const selected = voices.filter(voice => names.includes(voice));
    return selected.length === names.length ? selected : voices;
  }

  set soundVoices(selected: readonly Voice[]) {
    this.write('voices', selected.join(','));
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
