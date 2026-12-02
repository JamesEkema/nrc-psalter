import { AudioTrackNoteItem, parseOnly, strTranspose } from 'abcjs';
import { Psalter, voices } from './psalter.service';

export interface VerseMusic {
  readonly abc: string;
  readonly key: string;
  readonly notes: readonly AudioTrackNoteItem[];
  readonly duration: number;
}

export function readVerse(psalter: Psalter, semitones: number, compact: boolean): VerseMusic {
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
  const signature = tune.getKeySignature();
  const audio = tune.setUpAudio({});

  return {
    abc,
    key: (signature.root + signature.acc).replace('b', '♭').replace('#', '♯'),
    notes: audio.tracks.flat().filter(event => event.cmd === 'note'),
    duration: audio.totalDuration,
  };
}
