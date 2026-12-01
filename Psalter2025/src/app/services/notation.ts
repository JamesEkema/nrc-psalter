import { AudioTrackNoteItem, parseOnly, strTranspose } from 'abcjs';
import { Psalter } from './psalter.service';

export interface VerseMusic {
  readonly abc: string;
  readonly key: string;
  readonly notes: readonly AudioTrackNoteItem[];
  readonly duration: number;
}

export function readVerse(psalter: Psalter, semitones: number, compact: boolean): VerseMusic {
  const header = `X:1\nM:${psalter.meter}\nL:1/8\nK:${psalter.key}\n`;
  const groups = compact
    ? psalter.phrases.map(phrase => [phrase])
    : [psalter.phrases.slice(0, 2), psalter.phrases.slice(2)];

  const originalAbc = header + groups.map(group =>
    group.map(phrase => phrase.notes).join(' ') + '\nw: ' +
    group.map(phrase => phrase.underlay).join(' '),
  ).join('\n') + '\n';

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
