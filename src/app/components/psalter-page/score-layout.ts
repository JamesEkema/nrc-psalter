import { AbcVisualParams, KeySignature, StemDirection, TuneObject, VoiceItem, VoiceItemNote, tuneMetrics } from 'abcjs';
import type { VerseMusic } from '../../services/notation';
import { Voice, voices } from '../../services/psalter.service';

export interface ScoreMeasurements {
  readonly barWidths: readonly number[];
  readonly margins: number;
  readonly overviewWidth: number;
}

export function engraveOpeningUnison(tune: TuneObject, end: number, enabled: ReadonlySet<Voice>): void {
  for (const line of tune.lines) {
    line.staff?.forEach((staff, staffIndex) => {
      const firstPart = staffIndex * 2;
      const showFirst = enabled.has(voices[firstPart]);
      const showSecond = enabled.has(voices[firstPart + 1]);
      staff.voices = staff.voices?.map((voice, part) => {
        const firstNote = voice.find(item => item.el_type === 'note');
        if (!firstNote || firstNote.startChar >= end) return voice;
        if (part === 1 && showFirst && showSecond) return muteUnisonEngraving(voice, end);

        let previous = voice.find(item => item.el_type === 'stem')?.direction ?? (part === 0 ? 'up' : 'down');
        return voice.flatMap<VoiceItem>(item => {
          if (item.el_type !== 'note') return [item];
          const unison = item.startChar < end;
          const direction = unison ? 'auto' : part === 0 ? 'up' : 'down';
          if (previous === direction) return [item];
          previous = direction;
          return [{ el_type: 'stem', direction }, item];
        });
      });
    });
  }
}

function muteUnisonEngraving(voice: readonly VoiceItem[], end: number): VoiceItem[] {
  const result: VoiceItem[] = [];
  let duration = 0;
  let triplet = 1;
  for (const item of voice) {
    if (item.el_type === 'note' && item.startChar < end) {
      triplet = item['tripletMultiplier'] ?? triplet;
      duration += item.duration * triplet;
      if (item['endTriplet']) triplet = 1;
      continue;
    }
    if (item.el_type === 'bar' && duration) {
      // The other part carries the notes and triplet brackets. Keep this
      // voice aligned for the return to harmony with one invisible rest per bar.
      result.push({
        el_type: 'note', rest: { type: 'invisible' }, startChar: -1, endChar: -1,
        duration: Math.round(duration * 1024) / 1024,
      });
      duration = 0;
    }
    result.push(item);
  }
  return result;
}

export function engraveSharedHarmonyStems(tune: TuneObject, enabled: ReadonlySet<Voice>): void {
  for (const line of tune.lines) {
    line.staff?.forEach((staff, index) => {
      const [upper, lower] = staff.voices ?? [];
      if (!upper || !lower || !enabled.has(voices[index * 2]) || !enabled.has(voices[index * 2 + 1])) return;

      const upperBars = notesByBar(upper);
      const lowerBars = notesByBar(lower);
      if (upperBars.length !== lowerBars.length) return;

      const partners = new Map<VoiceItemNote, VoiceItemNote>();
      const hidden = new Set<VoiceItemNote>();
      for (const [bar, notes] of upperBars.entries()) {
        const otherNotes = lowerBars[bar];
        for (const [position, note] of notes.entries()) {
          const other = otherNotes[position];
          // Match from the barline until the two parts diverge rhythmically.
          if (!other || note.duration !== other.duration || note['startTriplet'] || other['startTriplet']) break;
          if (!canShareStem(note) || !canShareStem(other) || other['decoration']?.length) continue;
          partners.set(note, other);
          hidden.add(other);
        }
      }
      if (!partners.size) return;

      let direction: StemDirection = 'up';
      staff.voices = [upper.flatMap<VoiceItem>(item => {
        if (item.el_type === 'stem') direction = item.direction;
        if (item.el_type !== 'note') return [item];
        const partner = partners.get(item);
        if (!partner) return [item];
        const first = item.pitches![0];
        const second = partner.pitches![0];
        const pitches = first.name === second.name ? [first] : [first, second];
        return [{ el_type: 'stem', direction: 'auto' }, { ...item, pitches }, { el_type: 'stem', direction }];
      }), lower.map(item => item.el_type === 'note' && hidden.has(item) ? {
        el_type: 'note', duration: item.duration, startChar: item.startChar, endChar: item.endChar,
        rest: { type: 'invisible' },
      } : item)];
    });
  }
}

function notesByBar(voice: readonly VoiceItem[]): VoiceItemNote[][] {
  const bars: VoiceItemNote[][] = [[]];
  for (const item of voice) {
    if (item.el_type === 'note') bars[bars.length - 1].push(item);
    if (item.el_type === 'bar') bars.push([]);
  }
  return bars;
}

function canShareStem(note: VoiceItemNote): boolean {
  if (note.pitches?.length !== 1 || note['gracenotes']?.length || note['startBeam'] || note['endBeam']
    || note['startSlur'] || note['endSlur']) return false;
  const [pitch] = note.pitches;
  return !pitch.startTie && !pitch.endTie && !pitch.startSlur && !pitch.endSlur;
}

export function prepareInlineKeySignatures(tune: TuneObject): void {
  const hasInlineChange = tune.lines.some(line => line.staff?.some(staff => staff.voices?.some(voice =>
    voice.some(item => item.el_type === 'key' && item.startChar >= 0))));
  if (!hasInlineChange) return;

  const staffKeys: KeySignature[] = [];
  for (const line of tune.lines) {
    line.staff?.forEach((staff, index) => {
      const openingKey = staffKeys[index] ?? staff.key;
      if (!openingKey) return;
      staff.key = { ...openingKey };

      // abcjs inserts shared carry-over keys when wrapping. Its engraver mutates
      // them in place, and the copies can also pick up the transposition twice.
      let lastKey = openingKey;
      staff.voices = staff.voices?.map(voice => {
        let currentKey = openingKey;
        return voice.filter(item => item.el_type !== 'key' || item.startChar >= 0).map(item => {
          if (item.el_type !== 'key') return item;
          const accidentals = item.accidentals?.filter(accidental => accidental.acc !== 'natural') ?? [];
          const cancellations = currentKey.accidentals?.filter(previous => !accidentals.some(next =>
            next.note.toLowerCase() === previous.note.toLowerCase())).map(previous => ({
            ...previous, acc: 'natural' as const,
          })) ?? [];
          currentKey = { ...item, accidentals };
          lastKey = currentKey;
          return { ...item, accidentals: [...cancellations, ...accidentals] };
        });
      });
      staffKeys[index] = lastKey;
    });
  }
}

export function measureScore(music: VerseMusic, options: AbcVisualParams): ScoreMeasurements {
  const [metrics] = tuneMetrics(music.abc, options)[0].sections;
  const margins = Math.max(64, metrics.left) + 24;
  const barWidths = metrics.measureWidths;
  let overviewWidth = 660;
  let start = 0;
  for (const end of [...music.printSystemBreaks, barWidths.length]) {
    const systemWidth = barWidths.slice(start, end).reduce((total, width) => total + width, margins);
    overviewWidth = Math.max(overviewWidth, systemWidth);
    start = end;
  }
  return { barWidths, margins, overviewWidth };
}

export function wrapScore(music: VerseMusic, size: ScoreMeasurements, staffWidth: number): readonly number[] {
  if (staffWidth >= size.overviewWidth || size.barWidths.length !== music.repeatMeasures.length) {
    return music.printSystemBreaks;
  }

  const barCount = size.barWidths.length;
  const availableWidth = Math.max(1, staffWidth - size.margins);
  const costs = Array<number>(barCount + 1).fill(Infinity);
  const nextBreak = Array<number>(barCount);
  costs[barCount] = 0;

  // Use the fewest lines that fit, then distribute their spare width evenly.
  for (let start = barCount - 1; start >= 0; start--) {
    let width = 0;
    for (let end = start + 1; end <= barCount; end++) {
      const bar = end - 1;
      if (music.repeatMeasures[bar] !== music.repeatMeasures[start]) break;
      width += size.barWidths[bar];
      if (bar > start && width > availableWidth) break;

      const spare = Math.max(0, 1 - width / availableWidth);
      const cost = barCount + spare ** 2 + costs[end];
      if (cost < costs[start]) {
        costs[start] = cost;
        nextBreak[start] = end;
      }
    }
  }

  const breaks: number[] = [];
  for (let end = nextBreak[0]; end < barCount; end = nextBreak[end]) breaks.push(end);
  return breaks;
}

export function markScoreBarlines(
  score: HTMLElement, music: VerseMusic, breaks: readonly number[], horizontal = false,
): void {
  const ends = [...breaks, music.repeatMeasures.length];
  const phraseBreaks = new Set(horizontal ? [...music.phraseBreaks, ...music.printSystemBreaks] : music.phraseBreaks);
  score.querySelectorAll('.abcjs-staff-wrapper').forEach((system, index) => {
    const start = ends[index - 1] ?? 0;
    const end = ends[index];
    for (let measure = start; measure < end; measure++) {
      if (measure + 1 !== end && !phraseBreaks.has(measure + 1)) continue;
      for (const bar of system.querySelectorAll(`.abcjs-bar.abcjs-m${measure - start} > [data-name="bar"]:only-child`)) {
        bar.classList.add('score-bar-emphasis');
      }
    }
  });
}

export function scoreMeasureIndex(element: Element): number {
  return Number(element.getAttribute('class')?.match(/\babcjs-m(\d+)\b/)?.[1] ?? 0);
}

export function scoreMeasureEnds(system: Element): ReadonlyMap<number, Element> {
  const ends = new Map<number, Element>();
  for (const bar of system.querySelectorAll('.abcjs-bar')) {
    const measure = scoreMeasureIndex(bar);
    const current = ends.get(measure);
    // The opening repeat can share an index with the bar at the end of its first measure.
    if (!current || bar.getBoundingClientRect().right > current.getBoundingClientRect().right) ends.set(measure, bar);
  }
  return ends;
}

export function hideDuplicateTuplets(score: HTMLElement, tune: TuneObject): void {
  const systems = score.querySelectorAll('.abcjs-staff-wrapper');
  const musicLines = tune.lines.filter(line => line.staff);
  musicLines.forEach((line, index) => {
    const system = systems[index];
    if (!system?.querySelector('[data-name="triplet"]')) return;

    let voiceIndex = 0;
    for (const staff of line.staff ?? []) {
      const visibleSpans = new Set<string>();
      for (const voice of staff.voices ?? []) {
        const markings = system.querySelectorAll(`[data-name="triplet"].abcjs-v${voiceIndex++}`);
        if (!markings.length) continue;
        const spans = tupletSpans(voice);
        if (spans.length !== markings.length) continue;

        // Voices that share a rhythmic span need one marking per staff.
        spans.forEach((span, position) => {
          if (visibleSpans.has(span)) markings[position].remove();
          else visibleSpans.add(span);
        });
      }
    }
  });
}

function tupletSpans(voice: readonly VoiceItem[]): string[] {
  const spans: string[] = [];
  let time = 0;
  let start = 0;
  let multiplier = 1;
  let number: number | undefined;
  for (const item of voice) {
    if (item.el_type !== 'note') continue;
    if (item['startTriplet'] !== undefined) {
      number = item['startTriplet'];
      start = time;
      multiplier = item['tripletMultiplier'] ?? 1;
    }
    time += item.duration * multiplier;
    if (item['endTriplet'] && number !== undefined) {
      spans.push(`${number}:${Math.round(start * 1e6)}:${Math.round(time * 1e6)}`);
      multiplier = 1;
      number = undefined;
    }
  }
  return spans;
}
