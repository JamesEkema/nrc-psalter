import { Injectable } from '@angular/core';
import { Voice, voices } from './psalter.service';

export type ScoreHighlight = 'notes' | 'bar' | 'measure';
export type WrappedFollowPosition = 'center' | 'upper';

export function clampScoreZoom(zoom: number): number {
  return Math.min(3, Math.max(0.55, zoom));
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  get selection(): string | null {
    return this.read('selection');
  }

  set selection(identifier: string) {
    this.write('selection', identifier);
  }

  get scoreZoom(): number {
    const saved = this.read('score-zoom');
    if (saved === '125' || saved === '150' || saved === '200') return Number(saved) / 100;
    const zoom = Number(saved ?? 1);
    return Number.isFinite(zoom) && zoom > 0 ? clampScoreZoom(zoom) : 1;
  }

  set scoreZoom(zoom: number) {
    this.write('score-zoom', String(zoom));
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

  get followPlayback(): boolean {
    return this.read('follow-playback') === 'true';
  }

  set followPlayback(enabled: boolean) {
    this.write('follow-playback', String(enabled));
  }

  get lastLineIntro(): boolean {
    return this.read('last-line-intro') === 'true';
  }

  set lastLineIntro(enabled: boolean) {
    this.write('last-line-intro', String(enabled));
  }

  get horizontalScore(): boolean {
    return this.read('horizontal-score') === 'true';
  }

  set horizontalScore(enabled: boolean) {
    this.write('horizontal-score', String(enabled));
  }

  get scoreHighlight(): ScoreHighlight {
    const saved = this.read('score-highlight');
    return saved === 'bar' || saved === 'measure' ? saved : 'notes';
  }

  set scoreHighlight(mode: ScoreHighlight) {
    this.write('score-highlight', mode);
  }

  get wrappedFollowPosition(): WrappedFollowPosition {
    return this.read('wrapped-follow-position') === 'upper' ? 'upper' : 'center';
  }

  set wrappedFollowPosition(position: WrappedFollowPosition) {
    this.write('wrapped-follow-position', position);
  }

  psalterSetting(identifier: string, setting: 'tempo' | 'transposition'): number | undefined {
    const saved = this.read(`psalter.${identifier}.${setting}`);
    if (saved === null) return undefined;
    const value = Number(saved);
    return Number.isInteger(value) ? value : undefined;
  }

  savePsalterSetting(identifier: string, setting: 'tempo' | 'transposition', value: number): void {
    this.write(`psalter.${identifier}.${setting}`, String(value));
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
