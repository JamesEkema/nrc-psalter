import { AudioTrackNoteItem, parseOnly, synth, TuneObject, VoiceItem } from 'abcjs';
import { Psalter, Voice, voices } from './psalter.service';

export interface VerseMusic {
  readonly abc: string;
  readonly key: string;
  readonly notes: readonly (AudioTrackNoteItem & { readonly voice: Voice })[];
  readonly duration: number;
  readonly introStart?: number;
  readonly openingUnisonEnd?: number;
  readonly printSystemBreaks: readonly number[];
  readonly phraseBreaks: readonly number[];
  readonly repeatMeasures: readonly boolean[];
}

function keyName(tune: TuneObject): string {
  const signature = tune.getKeySignature();
  return (signature.root + signature.acc).replace('b', '♭').replace('#', '♯');
}

export function transpositionOptions(key: string): readonly { shift: number; label: string }[] {
  const abc = `X:1\nK:${key}\nC|\n`;
  // Twelve consecutive semitone offsets offer every key, including C.
  return Array.from({ length: 12 }, (_, index) => {
    const shift = index - 5;
    const name = keyName(parseOnly(abc, { visualTranspose: shift })[0]);
    const amount = shift === 0 ? 'Original' : shift > 0 ? `+${shift}` : `−${-shift}`;
    return { shift, label: `${amount} ${name}` };
  });
}

function fermataTimeline(tune: TuneObject, multiplier: number): (time: number) => number {
  const holds = new Map<number, number>();
  for (const voice of synth.sequence(tune, {})) {
    let time = 0;
    for (const event of voice) {
      if (event.el_type !== 'note') continue;
      const end = Math.round((time + event.duration) * 1_000_000) / 1_000_000;
      const note = event.elem as unknown as { decoration?: readonly string[] };
      if (note.decoration?.includes('fermata') || note.decoration?.includes('invertedfermata')) {
        // A shared hold starts when the last voice arrives on the marked chord.
        holds.set(end, Math.max(time, holds.get(end) ?? 0));
      }
      time += event.duration;
    }
  }
  const intervals = [...holds].sort(([a], [b]) => a - b);
  return time => {
    let extra = 0;
    let previousEnd = 0;
    for (const [end, start] of intervals) {
      extra += Math.max(0, Math.min(time, end) - Math.max(start, previousEnd));
      previousEnd = end;
    }
    return time + extra * (multiplier - 1);
  };
}

function writtenGraceDurations(tune: TuneObject): ReadonlyMap<number, readonly number[]> {
  const durations = new Map<number, readonly number[]>();
  for (const line of tune.lines) {
    for (const staff of line.staff ?? []) {
      for (const voice of staff.voices ?? []) {
        for (const item of voice) {
          if (item.el_type !== 'note') continue;
          const graces: readonly { duration: number }[] | undefined = item['gracenotes'];
          if (graces?.length) durations.set(item.startChar, graces.map(grace => grace.duration));
        }
      }
    }
  }
  return durations;
}

function applyGraceTiming<T extends AudioTrackNoteItem>(notes: T[], written: ReadonlyMap<number, readonly number[]>): T[] {
  for (const [index, principal] of notes.entries()) {
    const durations = written.get(principal.startChar);
    if (!durations || index < durations.length) continue;
    const first = index - durations.length;
    const graces = notes.slice(first, index);
    if (!graces.every(note => 'style' in note && note.style === 'grace')) continue;

    // abcjs schedules grace notes on the beat and delays the principal note.
    // Use the preceding voice's time when there is room before the beat.
    const beat = graces[0].start;
    const available = principal.start - beat;
    const total = durations.reduce((sum, duration) => sum + duration, 0);
    if (available <= 0 || total <= 0) continue;
    const graceLength = Math.min(total, available);
    const graceStart = beat - graceLength;
    const previousStart = notes[first - 1]?.start;
    const beforeBeat = graceStart >= 0 && (previousStart === undefined || graceStart > previousStart);
    let start = beforeBeat ? graceStart : beat;
    if (beforeBeat && previousStart !== undefined) {
      for (let previous = first - 1; previous >= 0 && notes[previous].start === previousStart; previous--) {
        const note = notes[previous];
        const duration = Math.min(note.duration, start - note.start);
        notes[previous] = { ...note, duration };
      }
    }
    for (const [offset, duration] of durations.entries()) {
      const scaledDuration = duration * graceLength / total;
      notes[first + offset] = { ...graces[offset], start, duration: scaledDuration };
      start += scaledDuration;
    }
    if (beforeBeat) start = beat;
    const recovered = principal.start - start;
    for (let next = index; next < notes.length; next++) {
      const note = notes[next];
      if (note.startChar !== principal.startChar || note.start !== principal.start) break;
      notes[next] = { ...note, start, duration: note.duration + recovered };
    }
  }
  return notes;
}

export function readVerse(
  psalter: Psalter, semitones: number, enabled: ReadonlySet<Voice>,
): VerseMusic {
  const header = [
    'X:1',
    '%%score { (soprano alto) (tenor bass) }',
    `M:${psalter.meter}`,
    'L:1/8',
    `K:${psalter.key}`,
    'V:soprano clef=treble stem=up',
    'V:alto clef=treble stem=down',
    'V:tenor clef=bass stem=up',
    'V:bass clef=bass stem=down',
  ];
  // Keep one source for playback and engraving. Reflow preserves these note character offsets.
  const phrases = psalter.phrases.map(phrase => voices.flatMap(voice => {
    const line = `[V:${voice}] ${phrase.notes[voice]}`;
    if (voice !== 'soprano') return [line];
    return [line, ...[phrase.underlay, ...(phrase.additionalUnderlay ?? [])].map(words => `w: ${words}`)];
  }).join('\n'));
  const abc = [...header, ...phrases, ''].join('\n');
  const openingUnisonEnd = psalter.openingUnisonPhrases
    ? [...header, ...phrases.slice(0, psalter.openingUnisonPhrases), ''].join('\n').length
    : undefined;
  const original = parseOnly(abc)[0];
  // Apply the same offset to the score and MIDI while preserving the source note positions.
  // Rewriting the ABC can lose an accidental cancellation inside a measure.
  const display = semitones === 0 ? original : parseOnly(abc, { visualTranspose: semitones })[0];
  const audio = original.setUpAudio({ midiTranspose: semitones });
  const fermataMultiplier = psalter.fermataMultiplier ?? 2;
  const stretch = fermataMultiplier !== 1 && /!(?:inverted)?fermata!/.test(abc)
    ? fermataTimeline(original, fermataMultiplier)
    : undefined;
  const lastLine = abc.length - (phrases.at(-1)?.length ?? 0) - 1;
  let introStart = Infinity;
  for (const track of audio.tracks) {
    let firstChar = Infinity;
    let lastStart = Infinity;
    for (const event of track) {
      if (event.cmd !== 'note' || event.startChar < lastLine || event.startChar > firstChar) continue;
      // Use the final occurrence when the last line itself is repeated.
      lastStart = event.startChar === firstChar ? Math.max(lastStart, event.start) : event.start;
      firstChar = event.startChar;
    }
    introStart = Math.min(introStart, lastStart);
  }
  const graceDurations = writtenGraceDurations(original);
  const notes = voices.flatMap((voice, index) => {
    if (!enabled.has(voice)) return [];
    const track = (audio.tracks[index] ?? []).filter(event => event.cmd === 'note').map(note => ({ ...note, voice }));
    return graceDurations.size ? applyGraceTiming(track, graceDurations) : track;
  });
  const repeatMeasures: boolean[] = [];
  const phraseBreaks: number[] = [];
  for (const phrase of psalter.phrases) {
    const measures = phrase.notes.soprano.match(/\|[|\]]?/g)?.length ?? 0;
    const repeat = (phrase.additionalUnderlay?.length ?? 0) + 1 === psalter.stanzasInScore * 2;
    repeatMeasures.push(...Array<boolean>(measures).fill(repeat));
    phraseBreaks.push(repeatMeasures.length);
  }
  const systemBreaks = new Set(psalter.printSystemBreaks ?? phraseBreaks.filter((_, index) => index % 2 === 1));
  repeatMeasures.forEach((repeat, index) => {
    // A system cannot share regular and paired repeat lyrics on the same rows.
    if (index > 0 && repeat !== repeatMeasures[index - 1]) systemBreaks.add(index);
  });

  return {
    abc,
    key: keyName(display),
    notes: stretch ? notes.map(note => {
      const start = stretch(note.start);
      return { ...note, start, duration: stretch(note.start + note.duration) - start };
    }) : notes,
    duration: stretch ? stretch(audio.totalDuration) : audio.totalDuration,
    introStart: introStart < audio.totalDuration ? (stretch?.(introStart) ?? introStart) : undefined,
    openingUnisonEnd,
    printSystemBreaks: [...systemBreaks].filter(end => end > 0 && end < repeatMeasures.length).sort((a, b) => a - b),
    phraseBreaks,
    repeatMeasures,
  };
}

export function filterScoreVoices(tune: TuneObject, enabled: ReadonlySet<Voice>): TuneObject {
  if (enabled.size === voices.length) return tune;

  for (const line of tune.lines) {
    if (!line.staff?.length) continue;

    const melody = line.staff[0].voices?.[0];
    const staves = line.staff.flatMap((staff, index) => {
      // The ABC score assigns soprano and alto to the first staff, tenor and bass to the second.
      const visible = staff.voices?.filter((_, part) => enabled.has(voices[index * 2 + part])) ?? [];
      return visible.length ? [{ ...staff, voices: visible }] : [];
    });
    if (staves.length === 1) Object.assign(staves[0], { brace: undefined });

    if (staves.length && melody && !enabled.has('soprano')) {
      // Space the lyrics by the original syllable rhythm even when the soprano is hidden.
      const underlay: VoiceItem[] = melody.flatMap<VoiceItem>(element => {
        if (element.el_type === 'bar') return [element];
        if (element.el_type !== 'note') return [];
        return [{
          el_type: 'note',
          rest: { type: 'invisible' },
          duration: element.duration,
          startChar: element.startChar,
          endChar: element.endChar,
          lyric: element['lyric'],
        }];
      });
      staves[0].voices.push(underlay);
    }
    line.staff = staves;
  }
  return tune;
}
