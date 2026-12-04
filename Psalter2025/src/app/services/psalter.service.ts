import { computed, Injectable, resource } from '@angular/core';

export const voices = ['soprano', 'alto', 'tenor', 'bass'] as const;
export type Voice = typeof voices[number];

interface Phrase {
  readonly notes: Readonly<Record<Voice, string>>;
  readonly underlay: string;
  readonly additionalUnderlay?: readonly string[];
}

interface Selection {
  readonly identifier: string;
  readonly title: string;
  readonly psalm: number;
  readonly tune: string;
}

export interface PsalterIndexEntry extends Selection {
  readonly searchableVerses: readonly string[];
}

export interface Psalter extends Selection {
  readonly composer: string;
  readonly meter: string;
  readonly key: string;
  readonly bpm: number;
  readonly printPage: number;
  readonly scanLeaf: number;
  readonly stanzasInScore: number;
  readonly verses: readonly string[];
  readonly phrases: readonly Phrase[];
}

export const scanUrl = 'https://archive.org/details/psalterwithrespo00unit';

function searchable(text: string): string {
  return text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

@Injectable({ providedIn: 'root' })
export class PsalterService {
  readonly index = resource({
    loader: ({ abortSignal }) => this.loadJson<readonly PsalterIndexEntry[]>('index', abortSignal),
  });
  readonly psalters = computed(() => this.index.hasValue() ? this.index.value() : []);

  search(query: string): readonly PsalterIndexEntry[] {
    const text = searchable(query);
    if (!text) return this.psalters();
    return this.psalters().filter(psalter =>
      psalter.identifier === text ||
      psalter.identifier.replace(/[a-z]+$/, '') === text ||
      `psalm ${psalter.psalm}` === text ||
      searchable(psalter.title).includes(text) ||
      searchable(psalter.tune).includes(text) ||
      psalter.searchableVerses.some(verse => verse.includes(text)),
    );
  }

  load(entry: PsalterIndexEntry, signal: AbortSignal): Promise<Psalter> {
    return this.loadJson<Psalter>(entry.identifier, signal);
  }

  private async loadJson<T>(file: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(`psalters/${file}.json`, { signal });
    if (!response.ok) throw new Error(`Could not load ${response.url}.`);
    return response.json();
  }
}
