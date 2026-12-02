import { AudioTrackNoteItem, parseOnly, strTranspose, TuneObject } from 'abcjs';
import { Psalter, voices } from './psalter.service';

export interface VerseMusic {
  readonly abc: string;
  readonly key: string;
  readonly notes: readonly AudioTrackNoteItem[];
  readonly duration: number;
}

function daCapoReturnLength(tune: TuneObject): number {
  let elapsed = 0;
  let fine = 0;
  for (const element of tune.lines.flatMap(line => line.staff?.[0]?.voices[0] ?? [])) {
    if (element.el_type === 'note') elapsed += element.duration;
    if (element.el_type === 'note' || element.el_type === 'bar') {
      if (element.decoration?.includes('fine')) fine = elapsed;
      if (element.decoration?.includes('D.C.')) return fine;
    }
  }
  return 0;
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
  const notes = audio.tracks.flat().filter(event => event.cmd === 'note');
  const returnLength = daCapoReturnLength(tune);
  // ABCJS plays the written repeat. Add the final trip to Fine with the same score positions.
  const returnNotes = notes.filter(note => note.start < returnLength).map(note => ({
    ...note,
    start: note.start + audio.totalDuration,
  }));

  return {
    abc,
    key: (signature.root + signature.acc).replace('b', '♭').replace('#', '♯'),
    notes: notes.concat(returnNotes),
    duration: audio.totalDuration + returnLength,
  };
}
