import { Injectable } from '@angular/core';
import { fortMacleodSelections } from './fort-macleod-selections';

export const voices = ['soprano', 'alto', 'tenor', 'bass'] as const;
export type Voice = typeof voices[number];

interface Phrase {
  readonly notes: Readonly<Record<Voice, string>>;
  readonly underlay: string;
  readonly additionalUnderlay?: readonly string[];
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
  readonly stanzasInScore: number;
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
    stanzasInScore: 5,
    verses: [
      "That man is blest who, fearing God,\nFrom sin restrains his feet,\nWho will not stand with wicked men,\nWho shuns the scorners’ seat.",
      "Yea, blest is he who makes God’s law\nHis portion and delight,\nAnd meditates upon that law\nWith gladness day and night.",
      "That man is nourished like a tree\nSet by the river’s side;\nIts leaf is green, its fruit is sure,\nAnd thus his works abide.",
      "The wicked like the driven chaff\nAre swept from off the land;\nThey shall not gather with the just,\nNor in the judgment stand.",
      "The Lord will guard the righteous well,\nTheir way to Him is known;\nThe way of sinners, far from God,\nShall surely be o’erthrown.",
    ],
    phrases: [
      {
        notes: {
          soprano: 'G2 | G2 G2 G2 G2 | G3 E E2 ||',
          alto: 'E2 | E2 E2 E2 E2 | E3 B, B,2 ||',
          tenor: 'B,2 | B,2 B,2 B,2 B,2 | B,3 G, G,2 ||',
          bass: 'E,2 | E,2 E,2 D,2 C,2 | B,,3 B,, B,,2 ||',
        },
        underlay: '1.~That man is blest who, fear-ing God,',
        additionalUnderlay: [
          "2.~Yea, blest is he who makes God’s law",
          "3.~That man is nour- ished like a tree",
          "4.~The wick- ed like the driv- en chaff",
          "5.~The Lord will guard the right- eous well,",
        ],
      },
      {
        notes: {
          soprano: 'E2 | A2 A2 G2 F2 | B6 |',
          alto: 'B,2 | C2 E2 D2 D2 | E6 |',
          tenor: 'G,2 | F,2 C2 B,2 B,2 | B,6 |',
          bass: 'B,,2 | B,,2 B,,2 B,2 A,2 | G,6 |',
        },
        underlay: 'From sin re-strains his feet,',
        additionalUnderlay: [
          "His por- tion and de- light,",
          "Set by the riv- er’s side;",
          "Are swept from off the land;",
          "Their way to Him is known;",
        ],
      },
      {
        notes: {
          soprano: 'B2 | B2 B2 c2 G2 | B2 A2 G2 ||',
          alto: 'D2 | E2 E2 ^E2 E2 | G2 F2 C2 ||',
          tenor: 'A,2 | G,2 G,2 G,2 C2 | C2 C2 B,2 ||',
          bass: 'F,2 | E,2 =D,2 C,2 C,2 | F,2 F,,2 G,,2 ||',
        },
        underlay: 'Who will not stand with wick-ed men,',
        additionalUnderlay: [
          "And med- i- tates up- on that law",
          "Its leaf is green, its fruit is sure,",
          "They shall not gath- er with the just,",
          "The way of sin- ners, far from God,",
        ],
      },
      {
        notes: {
          soprano: 'F2 | G2 E2 E2 D2 | E6 |]',
          alto: 'C2 | B,2 B,2 C2 B,2 | B,6 |]',
          tenor: 'A,2 | E,2 G,2 A,2 A,2 | G,6 |]',
          bass: 'A,,2 | B,,2 B,,2 B,,2 B,,2 | E,6 |]',
        },
        underlay: 'Who shuns the scorn-ers’ seat.',
        additionalUnderlay: [
          "With glad- ness day and night.",
          "And thus his works a- bide.",
          "Nor in the judg- ment stand.",
          "Shall sure- ly be o’er- thrown.",
        ],
      },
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
    stanzasInScore: 5,
    verses: [
      "Blest is he who loves God’s precepts,\nWho from sin restrains his feet,\nHe who will not stand with sinners,\nHe who shuns the scorners’ seat.",
      "Blest is he who makes the statutes\nOf the Lord his chief delight,\nIn God’s law, divinely perfect,\nMeditating day and night.",
      "He is like a tree well planted\nBy the flowing river’s side,\nEver green of leaf and fruitful:\nThus shall all his works abide.",
      "Like the driven chaff the wicked\nShall be swept from off the land;\nWith the just they shall not gather,\nNor shall in the judgment stand.",
      "Well the Lord will guard the righteous,\nFor their way to Him is known;\nBut the way of evildoers\nShall by Him be overthrown.",
    ],
    phrases: [
      {
        notes: {
          soprano: 'E A | c2 B2 A F | F2 E2 ||',
          alto: 'C C | E2 D2 C D | D2 C2 ||',
          tenor: 'A, A, | A,2 A,2 A, A, | A,2 A,2 ||',
          bass: 'A,, A,, | A,,2 A,,2 A,, A,, | A,,2 A,,2 ||',
        },
        underlay: '1.~Blest is he who loves God’s pre-cepts,',
        additionalUnderlay: [
          "2.~Blest is he who makes the stat- utes",
          "3.~He is like a tree well plant- ed",
          "4.~Like the driv- en chaff the wick- ed",
          "5.~Well the Lord will guard the right- eous,",
        ],
      },
      {
        notes: {
          soprano: 'E E | F3 E A A | B4 |',
          alto: 'E E | D3 E C =D | E4 |',
          tenor: 'A, A, | A,3 A, A, A, | G,4 |',
          bass: 'C, C, | D,3 C, F, F, | E,4 |',
        },
        underlay: 'Who from sin re-strains his feet,',
        additionalUnderlay: [
          "Of the Lord his chief de- light,",
          "By the flow- ing riv- er’s side,",
          "Shall be swept from off the land;",
          "For their way to Him is known;",
        ],
      },
      {
        notes: {
          soprano: 'c e | e2 c2 A A | A2 F2 ||',
          alto: 'E E | E2 E2 E E | F2 D2 ||',
          tenor: 'A, C | C2 A,2 A, A, | A,2 A,2 ||',
          bass: 'A, A, | A,2 A,2 C, C, | D,2 D,2 ||',
        },
        underlay: 'He who will not stand with sin-ners,',
        additionalUnderlay: [
          "In God’s law, di- vine- ly per- fect,",
          "Ev- er green of leaf and fruit- ful:",
          "With the just they shall not gath- er,",
          "But the way of e- vil- do- ers",
        ],
      },
      {
        notes: {
          soprano: 'F F | E3/2 E/2 E2 B2 | A4 |]',
          alto: 'D D | C3/2 C/2 D2 D2 | C4 |]',
          tenor: 'A, A, | A,3/2 A,/2 B,2 G,2 | A,4 |]',
          bass: 'D, D, | E,3/2 E,/2 E,2 E,2 | A,,4 |]',
        },
        underlay: 'He who shuns the scorn-ers’ seat.',
        additionalUnderlay: [
          "Med- i- tat- ing day and night.",
          "Thus shall all his works a- bide.",
          "Nor shall in the judg- ment stand.",
          "Shall by Him be o- ver- thrown.",
        ],
      },
    ],
  },
  ...fortMacleodSelections,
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
      psalter.identifier.replace(/[a-z]+$/, '') === text ||
      searchable(`psalm ${psalter.psalm}`) === text ||
      [psalter.title, psalter.tune, ...psalter.verses].some(value => searchable(value).includes(text)),
    );
  }
}
