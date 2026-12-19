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
  readonly verses: readonly string[];
}

interface LyricSnippet {
  readonly stanza: number;
  readonly before: string;
  readonly match: string;
  readonly after: string;
}

interface PsalterSearchResult extends PsalterIndexEntry {
  readonly snippet?: LyricSnippet;
}

export interface Psalter extends Selection {
  readonly composer: string;
  readonly meter: string;
  readonly key: string;
  readonly bpm: number;
  /** 1 plays the written duration while retaining the printed fermata. Defaults to 2. */
  readonly fermataMultiplier?: number;
  readonly printPage: number;
  readonly scanLeaf: number;
  readonly stanzasInScore: number;
  readonly openingUnisonPhrases?: number;
  readonly sharedHarmonyStems?: boolean;
  readonly printSystemBreaks?: readonly number[];
  readonly verses: readonly string[];
  readonly phrases: readonly Phrase[];
}


function searchable(text: string): string {
  return text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function lyricSnippet(verse: string, stanza: number, start: number, length: number): LyricSnippet {
  // Match on normalized words and use their original positions for the excerpt.
  let normalizedOffset = 0;
  const words = [...verse.matchAll(/[\p{L}\p{N}’']+/gu)].flatMap(word => {
    const size = searchable(word[0]).length;
    if (!size) return [];
    const range = {
      source: word.index, sourceEnd: word.index + word[0].length,
      start: normalizedOffset, end: normalizedOffset + size,
    };
    normalizedOffset = range.end + 1;
    return [range];
  });
  const first = words.findIndex(word => word.end > start);
  const end = words.findIndex(word => word.start >= start + length);
  const matchStart = words[first].source;
  const matchEnd = words[(end < 0 ? words.length : end) - 1].sourceEnd;
  const contextStart = Math.max(0, first - 4);
  const contextEnd = end < 0 ? words.length : Math.min(words.length, end + 5);
  return {
    stanza,
    before: (contextStart ? '…' : '') + verse.slice(words[contextStart].source, matchStart).replace(/\s+/g, ' '),
    match: verse.slice(matchStart, matchEnd).replace(/\s+/g, ' '),
    after: verse.slice(matchEnd, words[contextEnd]?.source).replace(/\s+/g, ' ').trimEnd()
      + (contextEnd < words.length ? '…' : ''),
  };
}

@Injectable({ providedIn: 'root' })
export class PsalterService {
  readonly index = resource({
    loader: ({ abortSignal }) => this.loadJson<readonly PsalterIndexEntry[]>('index', abortSignal),
  });
  readonly psalters = computed(() => this.index.hasValue() ? this.index.value() : []);
  private readonly searchablePsalters = computed(() => this.psalters().map(entry => ({
    entry, title: searchable(entry.title), tune: searchable(entry.tune), verses: entry.verses.map(searchable),
  })));

  search(query: string): readonly PsalterSearchResult[] {
    const text = searchable(query);
    if (!text) return this.psalters();
    const results: PsalterSearchResult[] = [];
    for (const { entry, title, tune, verses } of this.searchablePsalters()) {
      const stanza = verses.findIndex(verse => verse.includes(text));
      if (stanza >= 0) {
        results.push({
          ...entry,
          snippet: lyricSnippet(entry.verses[stanza], stanza + 1, verses[stanza].indexOf(text), text.length),
        });
      } else if (entry.identifier === text || entry.identifier.replace(/[a-z]+$/, '') === text ||
        `psalm ${entry.psalm}` === text || title.includes(text) || tune.includes(text)) {
        results.push(entry);
      }
    }
    return results;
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
