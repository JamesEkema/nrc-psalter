import { AudioTrackNoteItem, parseOnly, strTranspose, TuneObject, VoiceItem } from 'abcjs';
import { Psalter, Voice, voices } from './psalter.service';

export interface VerseMusic {
  readonly abc: string;
  readonly key: string;
  readonly notes: readonly AudioTrackNoteItem[];
  readonly duration: number;
}

function keyName(tune: TuneObject): string {
  const signature = tune.getKeySignature();
  return (signature.root + signature.acc).replace('b', '♭').replace('#', '♯');
}

export function transpositionOptions(key: string): readonly { shift: number; label: string }[] {
  const abc = `X:1\nK:${key}\nC|\n`;
  const tune = parseOnly(abc);
  // Twelve consecutive semitone offsets offer every key, including C.
  return Array.from({ length: 12 }, (_, index) => {
    const shift = index - 5;
    const name = keyName(shift === 0 ? tune[0] : parseOnly(strTranspose(abc, tune, shift))[0]);
    const amount = shift === 0 ? 'Original' : shift > 0 ? `+${shift}` : `−${-shift}`;
    return { shift, label: `${amount} ${name}` };
  });
}

export function readVerse(
  psalter: Psalter, semitones: number, compact: boolean, enabled: ReadonlySet<Voice>,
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
  const phrasesPerSystem = compact ? 1 : 2;
  const groups = Array.from({ length: Math.ceil(psalter.phrases.length / phrasesPerSystem) }, (_, index) => {
    const start = index * phrasesPerSystem;
    return psalter.phrases.slice(start, start + phrasesPerSystem);
  });

  const music = groups.flatMap(group => voices.flatMap(voice => {
    const line = `[V:${voice}] ${group.map(phrase => phrase.notes[voice]).join(' ')}`;
    if (voice !== 'soprano') return [line];

    const primary = group.map(phrase => phrase.underlay).join(' ');
    const additional = group[0].additionalUnderlay?.map((_, row) =>
      group.map(phrase => phrase.additionalUnderlay?.[row]).join(' '),
    ) ?? [];
    return [line, ...[primary, ...additional].map(words => `w: ${words}`)];
  }));
  const originalAbc = [...header, ...music, ''].join('\n');

  const original = parseOnly(originalAbc);
  const abc = semitones === 0 ? originalAbc : strTranspose(originalAbc, original, semitones);
  const tune = semitones === 0 ? original[0] : parseOnly(abc)[0];
  const audio = tune.setUpAudio({});

  return {
    abc,
    key: keyName(tune),
    notes: audio.tracks.flatMap((track, index) =>
      enabled.has(voices[index]) ? track.filter(event => event.cmd === 'note') : [],
    ),
    duration: audio.totalDuration,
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
