import { Injectable } from '@angular/core';

interface Phrase {
  readonly notes: string;
  readonly underlay: string;
}

export interface Psalter {
  readonly identifier: string;
  readonly title: string;
  readonly psalm: number;
  readonly tune: string;
  readonly composer: string;
  readonly meter: string;
  readonly key: string;
  readonly bpm: number;
  readonly printPage: number;
  readonly scanLeaf: number;
  readonly verses: readonly string[];
  readonly phrases: readonly Phrase[];
}

export const scanUrl = 'https://archive.org/details/psalterwithrespo00unit';

const selections: readonly Psalter[] = [
  {
    identifier: '1',
    title: 'The Blessedness of the Godly',
    psalm: 1,
    tune: 'Meditation',
    composer: 'John H. Gower',
    meter: '4/4',
    key: 'E',
    bpm: 84,
    printPage: 7,
    scanLeaf: 12,
    verses: [
      "That man is blest who, fearing God,\nFrom sin restrains his feet,\nWho will not stand with wicked men,\nWho shuns the scorners’ seat.",
      "Yea, blest is he who makes God’s law\nHis portion and delight,\nAnd meditates upon that law\nWith gladness day and night.",
      "That man is nourished like a tree\nSet by the river’s side;\nIts leaf is green, its fruit is sure,\nAnd thus his works abide.",
      "The wicked like the driven chaff\nAre swept from off the land;\nThey shall not gather with the just,\nNor in the judgment stand.",
      "The Lord will guard the righteous well,\nTheir way to Him is known;\nThe way of sinners, far from God,\nShall surely be o’erthrown.",
    ],
    phrases: [
      { notes: 'G2 | G2 G2 G2 G2 | G3 E E2 ||', underlay: 'That man is blest who, fear-ing God,' },
      { notes: 'E2 | A2 A2 G2 F2 | B6 |', underlay: 'From sin re-strains his feet,' },
      { notes: 'B2 | B2 B2 c2 G2 | B2 A2 G2 ||', underlay: 'Who will not stand with wick-ed men,' },
      { notes: 'F2 | G2 E2 E2 D2 | E6 |]', underlay: 'Who shuns the scorn-ers’ seat.' },
    ],
  },
  {
    identifier: '2',
    title: 'The Righteous and Unrighteous',
    psalm: 1,
    tune: 'Redeemer',
    composer: 'Luther O. Emerson',
    meter: '3/4',
    key: 'Ab',
    bpm: 92,
    printPage: 8,
    scanLeaf: 13,
    verses: [
      "Blest is he who loves God’s precepts,\nWho from sin restrains his feet,\nHe who will not stand with sinners,\nHe who shuns the scorners’ seat.",
      "Blest is he who makes the statutes\nOf the Lord his chief delight,\nIn God’s law, divinely perfect,\nMeditating day and night.",
      "He is like a tree well planted\nBy the flowing river’s side,\nEver green of leaf and fruitful:\nThus shall all his works abide.",
      "Like the driven chaff the wicked\nShall be swept from off the land;\nWith the just they shall not gather,\nNor shall in the judgment stand.",
      "Well the Lord will guard the righteous,\nFor their way to Him is known;\nBut the way of evildoers\nShall by Him be overthrown.",
    ],
    phrases: [
      { notes: 'E A | c2 B2 A F | F2 E2 ||', underlay: 'Blest is he who loves God’s pre-cepts,' },
      { notes: 'E E | F3 E A A | B4 |', underlay: 'Who from sin re-strains his feet,' },
      { notes: 'c e | e2 c2 A A | A2 F2 ||', underlay: 'He who will not stand with sin-ners,' },
      { notes: 'F F | E3/2 E/2 E2 B2 | A4 |]', underlay: 'He who shuns the scorn-ers’ seat.' },
    ],
  },
];

function searchable(text: string): string {
  return text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

@Injectable({ providedIn: 'root' })
export class PsalterService {
  readonly psalters = selections;

  search(query: string): readonly Psalter[] {
    const text = searchable(query);
    if (!text) return this.psalters;
    return this.psalters.filter(psalter =>
      psalter.identifier === text ||
      searchable(`psalm ${psalter.psalm}`) === text ||
      [psalter.title, psalter.tune, ...psalter.verses].some(value => searchable(value).includes(text)),
    );
  }
}
