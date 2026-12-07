import { Injectable } from '@angular/core';
import { Voice, voices } from './psalter.service';

export const scoreZoomOptions = [
  { id: 'auto', label: 'Auto fit', short: 'Auto', percent: 100 },
  { id: 'full', label: 'Fit full score', short: 'Full', percent: 100 },
  { id: 'width', label: 'Fit width', short: 'Width', percent: 100 },
  { id: '125', label: '125%', short: '125%', percent: 125 },
  { id: '150', label: '150%', short: '150%', percent: 150 },
  { id: '200', label: '200%', short: '200%', percent: 200 },
] as const;

type ScoreZoom = typeof scoreZoomOptions[number]['id'];

@Injectable({ providedIn: 'root' })
export class StorageService {
  get selection(): string | null {
    return this.read('selection');
  }

  set selection(identifier: string) {
    this.write('selection', identifier);
  }

  get scoreZoom(): ScoreZoom {
    const saved = this.read('score-zoom');
    return scoreZoomOptions.find(option => option.id === saved)?.id ?? 'auto';
  }

  set scoreZoom(zoom: ScoreZoom) {
    this.write('score-zoom', zoom);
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
