import type { Psalter } from './psalter.service';

// Converted from Fort Macleod MusicXML and checked against the 1912 print.
export const fortMacleodSelections: readonly Psalter[] = [
  {
    identifier: "2b",
    title: "The Righteous and Unrighteous",
    psalm: 1,
    tune: "Sardis",
    composer: "Arranged from Beethoven",
    meter: "4/4",
    key: "F",
    bpm: 92,
    printPage: 8,
    scanLeaf: 13,
    stanzasInScore: 1,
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
          soprano: "F2 E2 F3 G | A2 c B A2 G2 |",
          alto: "C2 C2 C3 C | F2 A G F2 E2 |",
          tenor: "A,2 B,2 C3 B, | A,2 D2 C2 C2 |",
          bass: "F,2 G,2 A,3 E, | F,2 B,,2 C,2 C,2 |",
        },
        underlay: "Blest is he who loves God’s _ pre- cepts,",
      },
      {
        notes: {
          soprano: "A2 A2 A3 d | c2 =B2 c4 |",
          alto: "E2 E2 D3 A | G2 G2 E4 |",
          tenor: "^C2 C2 A,3 F | E2 D2 C4 |",
          bass: "A,2 G,2 F,3 D, | G,2 G,,2 C,4 |",
        },
        underlay: "Who from sin re- strains his feet,",
      },
      {
        notes: {
          soprano: "c2 =B2 _B2 A2 | G3 F F2 E2 |",
          alto: "G2 F2 G2 F2 | D3 D C2 C2 |",
          tenor: "E2 D2 C2 C2 | B,3 _A, G,2 G,2 |",
          bass: "C,2 D,2 E,2 F,2 | B,,3 =B,, C,2 C,2 |",
        },
        underlay: "He who will not stand with sin- ners,",
      },
      {
        notes: {
          soprano: "F2 ^F2 G2 d2 | F2 A G F4 |]",
          alto: "C2 _E2 D2 F2 | F2 E2 F4 |]",
          tenor: "F,2 C2 B,2 ^G,2 | A,2 B,2 A,4 |]",
          bass: "A,,2 A,,2 B,,2 =B,,2 | C,2 C,2 F,4 |]",
        },
        underlay: "He who shuns the scorn- ers’ _ seat.",
      },
    ],
  },
  {
    identifier: "3",
    title: "The Kingship of Jesus Christ",
    psalm: 2,
    tune: "Herald Angels",
    composer: "Arranged from Mendelssohn",
    meter: "4/4",
    key: "G",
    bpm: 96,
    printPage: 9,
    scanLeaf: 14,
    stanzasInScore: 4,
    verses: [
      "Wherefore do the nations rage\nAnd the people vainly dream\nThat in triumph they can wage\nWar against the King supreme?\nChrist His Son a scoff they make,\nAnd the rulers plotting say:\nTheir dominion let us break,\nLet us cast their yoke away,\nTheir dominion let us break,\nLet us cast their yoke away.",
      "But the Lord will scorn them all,\nCalm He sits enthroned on high;\nSoon His wrath will on them fall,\nSore displeased He will reply:\nYet according to My will\nI have set My King to reign,\nAnd on Zion’s holy hill\nMy Anointed I maintain.",
      "This His word shall be made known,\nThis Jehovah’s firm decree:\nThou art My beloved Son,\nYea, I have begotten Thee.\nAll the earth at Thy request\nI will give Thee for Thy own;\nThen Thy might shall be confessed\nAnd Thy foes be overthrown.",
      "Therefore, kings, be wise, give ear;\nHearken, judges of the earth;\nLearn to serve the Lord with fear,\nMingle trembling with your mirth.\nKiss the Son, lest o’er your way\nHis consuming wrath should break;\nBut supremely blest are they\nWho in Christ their refuge take.",
    ],
    phrases: [
      {
        notes: {
          soprano: "D2 G2 G3 F | G2 B2 (B2 A2) |",
          alto: "D2 D2 D3 D | D2 G2 (G2 F2) |",
          tenor: "B,2 B,2 B,3 A, | G,2 D2 D4 |",
          bass: "G,2 G,2 G,2 D,2 | B,,2 G,,2 D,4 |",
        },
        underlay: "1.~Where- fore do the na- tions rage _",
        additionalUnderlay: [
          "2.~But the Lord will scorn them all, _",
          "3.~This His word shall be made known, _",
          "4.~There- fore, kings, be wise, give ear; _",
        ],
      },
      {
        notes: {
          soprano: "d2 d2 d3 c | B2 A2 B4 |",
          alto: "G2 F2 E2 A2 | G2 F2 G4 |",
          tenor: "D2 D2 E2 E2 | D2 D2 D4 |",
          bass: "B,,2 B,,2 C,2 C,2 | D,2 D,2 G,,4 |",
        },
        underlay: "And the peo- ple vain- ly dream",
        additionalUnderlay: [
          "Calm He sits en- throned on high;",
          "This Je- ho- vah’s firm de- cree:",
          "Heark- en, judg- es of the earth;",
        ],
      },
      {
        notes: {
          soprano: "D2 G2 G3 F | G2 B2 (B2 A2) |",
          alto: "D2 D2 D3 D | B,2 G2 G4 |",
          tenor: "B,2 B,2 B,3 A, | G,2 D2 E4 |",
          bass: "G,2 G,2 G,2 D,2 | E,2 D,2 (^C,3 A,,) |",
        },
        underlay: "That in tri- umph they can wage _",
        additionalUnderlay: [
          "Soon His wrath will on them fall, _",
          "Thou art My be- lov- ed Son, _",
          "Learn to serve the Lord with fear, _",
        ],
      },
      {
        notes: {
          soprano: "d2 A2 A3 F | F2 E2 D4 |",
          alto: "F2 E2 F3 D | D2 ^C2 D4 |",
          tenor: "D2 E2 D3 A, | B,2 G,2 F,4 |",
          bass: "B,,2 ^C,2 D,2 F,,2 | G,,2 A,,2 D,4 |",
        },
        underlay: "War a- gainst the King su- preme?",
        additionalUnderlay: [
          "Sore dis- pleased He will re- ply:",
          "Yea, I have be- got- ten Thee.",
          "Min- gle trem- bling with your mirth.",
        ],
      },
      {
        notes: {
          soprano: "d2 d2 d2 G2 | c2 B2 (B2 A2) |",
          alto: "D2 D2 D2 G2 | A2 G2 (G2 F2) |",
          tenor: "D2 D2 D2 D2 | D2 D2 D4 |",
          bass: "D2 D2 D2 B,2 | F,2 G,2 D,4 |",
        },
        underlay: "Christ His Son a scoff they make, _",
        additionalUnderlay: [
          "Yet ac- cord- ing to My will _",
          "All the earth at Thy re- quest _",
          "Kiss the Son, lest o’er your way _",
        ],
      },
      {
        notes: {
          soprano: "d2 d2 d2 G2 | c2 B2 (B2 A2) |",
          alto: "D2 D2 D2 G2 | A2 G2 (G2 F2) |",
          tenor: "D2 D2 D2 D2 | D2 D2 D4 |",
          bass: "D2 D2 D2 B,2 | F,2 G,2 D,4 |",
        },
        underlay: "And the rul- ers plot- ting say: _",
        additionalUnderlay: [
          "I have set My King to reign, _",
          "I will give Thee for Thy own; _",
          "His con- sum- ing wrath should break; _",
        ],
      },
      {
        notes: {
          soprano: "e2 e2 e2 d2 | c2 B2 c4 |",
          alto: "c2 c2 c2 B2 | A2 ^G2 A4 |",
          tenor: "E2 E2 E2 E2 | E2 D2 C4 |",
          bass: "C,2 C,2 C,2 C,2 | C,2 E,2 A,4 |",
        },
        underlay: "Their do- min- ion let us break,",
        additionalUnderlay: [
          "And on Zi- on’s ho- ly hill",
          "Then Thy might shall be con- fessed",
          "But su- preme- ly blest are they",
        ],
      },
      {
        notes: {
          soprano: "A2 B c d3 G | G2 A2 B4 |",
          alto: "F2 F2 G3 D | D2 F2 G4 |",
          tenor: "D2 D2 D3 B, | B,2 D2 D4 |",
          bass: "C2 C2 B,2 G,2 | D,2 D,2 [G,G,,]4 |",
        },
        underlay: "Let us _ cast their yoke a- way,",
        additionalUnderlay: [
          "My A- _ noint- ed I main- tain;",
          "And Thy _ foes be o- ver- thrown;",
          "Who in _ Christ their ref- uge take;",
        ],
      },
      {
        notes: {
          soprano: "e3 e e2 d2 | c2 B2 c4 |",
          alto: "c2 c2 c2 B2 | A2 ^G2 A4 |",
          tenor: "[EC]2 [EC]2 [EC]2 [DB,]2 | [CA,]2 [B,^G,]2 C4 |",
          bass: "C,8- | C,2 E,2 (A,2 G,2) |",
        },
        underlay: "Their do- min- ion let us break,",
        additionalUnderlay: [
          "And on Zi- on’s ho- ly hill",
          "Then Thy might shall be con- fessed",
          "But su- preme- ly blest are they",
        ],
      },
      {
        notes: {
          soprano: "A2 B c d3 G | G2 A2 G4 |]",
          alto: "D2 F2 G3 G | D2 D2 D4 |]",
          tenor: "D2 D2 D3 B, | B,2 C2 B,4 |]",
          bass: "F,2 C2 B,2 G,2 | D,2 D,2 [G,G,,]4 |]",
        },
        underlay: "Let us _ cast their yoke a- way.",
        additionalUnderlay: [
          "My A- _ noint- ed I main- tain.",
          "And Thy _ foes be o- ver- thrown.",
          "Who in _ Christ their ref- uge take.",
        ],
      },
    ],
  },
  {
    identifier: "4",
    title: "Christ’s Inheritance",
    psalm: 2,
    tune: "Uxbridge",
    composer: "Lowell Mason",
    meter: "4/4",
    key: "F",
    bpm: 96,
    printPage: 10,
    scanLeaf: 15,
    stanzasInScore: 5,
    verses: [
      "O wherefore do the nations rage,\nAnd kings and rulers strive in vain,\nAgainst the Lord of earth and heaven\nTo overthrow Messiah’s reign?",
      "Their strength is weakness in the sight\nOf Him Who sits enthroned above;\nHe speaks, and judgments fall on them\nWho tempt His wrath and scorn His love.",
      "By God’s decree His Son receives\nThe nations for His heritage;\nThe conquering Christ supreme shall reign\nAs King of kings, from age to age.",
      "Be wise, ye rulers of the earth,\nAnd serve the Lord with godly fear;\nWith reverent joy confess the Son\nWhile yet in mercy He is near.",
      "Delay not, lest His anger rise,\nAnd ye should perish in your way;\nLo, all that put their trust in Him\nAre blest indeed, and blest for aye.",
    ],
    phrases: [
      {
        notes: {
          soprano: "F4 | F2 G2 A2 G2 | F4 E4 | F4 |",
          alto: "C4 | C2 E2 F2 D2 | C4 C4 | C4 |",
          tenor: "A,4 | A,2 C2 C2 B,2 | A,4 G,4 | A,4 |",
          bass: "F,4 | F,2 C,2 F,2 B,,2 | C,4 C,4 | F,4 |",
        },
        underlay: "1.~O where- fore do the na- tions rage,",
        additionalUnderlay: [
          "2.~Their strength is weak- ness in the sight",
          "3.~By God’s de- cree His Son re- ceives",
          "4.~Be wise, ye rul- ers of the earth,",
          "5.~De- lay not, lest His an- ger rise,",
        ],
      },
      {
        notes: {
          soprano: "A4 | c2 c2 d2 e2 | f4 d4 | c4 |",
          alto: "F4 | F2 G2 G2 G2 | A4 (G2 F2) | E4 |",
          tenor: "C4 | A,2 G,2 =B,2 C2 | C4 =B,4 | C4 |",
          bass: "F,4 | F,2 E,2 D,2 C,2 | F,4 G,4 | C,4 |",
        },
        underlay: "And kings and rul- ers strive in vain,",
        additionalUnderlay: [
          "Of Him Who sits en- throned a- bove;",
          "The na- tions for His her- it- age;",
          "And serve the Lord with god- ly fear;",
          "And ye should per- ish in your way;",
        ],
      },
      {
        notes: {
          soprano: "c4 | f2 c2 d2 c2 | B4 A4 | G4 |",
          alto: "F4 | F2 F2 F2 F2 | (F2 E2) F4 | E4 |",
          tenor: "A,4 | C2 A,2 B,2 C2 | C4 C4 | C4 |",
          bass: "F,4 | A,2 F,2 B,2 A,2 | G,4 F,4 | C,4 |",
        },
        underlay: "A- gainst the Lord of earth and heaven",
        additionalUnderlay: [
          "He speaks, and judg- ments fall on them",
          "The con- qu’ring Christ su- preme shall reign",
          "With rev- ’rent joy con- fess the Son",
          "Lo, all that put their trust in Him",
        ],
      },
      {
        notes: {
          soprano: "G4 | A2 c2 c2 B2 | A4 G4 | F4 |]",
          alto: "E4 | F2 G2 A2 G2 | F4 E4 | F4 |]",
          tenor: "C4 | C2 C2 C2 D2 | C4 B,4 | A,4 |]",
          bass: "C,4 | F,2 E,2 F,2 B,,2 | C,4 C,4 | F,4 |]",
        },
        underlay: "To o- ver- throw Mes- si- ah’s reign?",
        additionalUnderlay: [
          "Who tempt His wrath and scorn His love.",
          "As King of kings, from age to age.",
          "While yet in mer- cy He is near.",
          "Are blest in- deed, and blest for aye.",
        ],
      },
    ],
  },
  {
    identifier: "5",
    title: "God Our Guardian",
    psalm: 3,
    tune: "Dalehurst",
    composer: "Arthur Cottman",
    meter: "4/4",
    key: "F",
    bpm: 84,
    printPage: 10,
    scanLeaf: 15,
    stanzasInScore: 5,
    verses: [
      "O Lord, how are my foes increased!\nAgainst me many rise;\nHow many say, In vain for help\nHe on his God relies!",
      "Thou art my shield and glory, Lord,\nMy Saviour, O Most High.\nThe Lord from out His holy hill\nGives answer when I cry.",
      "I laid me down and slept, I waked,\nBecause the Lord sustains;\nThough many thousands compass me,\nUnmoved my soul remains.",
      "Arise, O Lord; save me, my God;\nFor Thou hast owned my cause,\nAnd oft hast beaten down my foes\nWho scorn Thy righteous laws.",
      "Salvation to the Lord belongs,\nIn Him His saints are blest;\nO let Thy blessing evermore\nUpon Thy people rest.",
    ],
    phrases: [
      {
        notes: {
          soprano: "A2 | G2 F2 B2 A2 | A3 G F2 |",
          alto: "F2 | E2 F2 F2 F2 | E3 E F2 |",
          tenor: "C2 | B,2 A,2 D2 C2 | C3 B, A,2 |",
          bass: "F,2 | F,2 F,2 F,2 F,2 | C,3 C, D,2 |",
        },
        underlay: "1.~O Lord, how are my foes in- creased!",
        additionalUnderlay: [
          "2.~Thou art my shield and glo- ry, Lord,",
          "3.~I laid me down and slept, I waked,",
          "4.~A- rise, O Lord; save me, my God;",
          "5.~Sal- va- tion to the Lord be- longs,",
        ],
      },
      {
        notes: {
          soprano: "F2 | G2 A2 B2 B2 | B6 |",
          alto: "F2 | D2 ^F2 G2 G2 | G6 |",
          tenor: "A,2 | B,2 C2 D2 _D2 | C6 |",
          bass: "D,2 | B,2 A,2 G,2 F,2 | E,6 |",
        },
        underlay: "A- gainst me man- y rise;",
        additionalUnderlay: [
          "My Sav- iour, O Most High.",
          "Be- cause the Lord sus- tains;",
          "For Thou hast owned my cause,",
          "In Him His saints are blest;",
        ],
      },
      {
        notes: {
          soprano: "G2 | A2 c2 d2 c2 | c3 B F2 |",
          alto: "E2 | F2 _E2 E2 E2 | D3 D D2 |",
          tenor: "C2 | C2 A,2 A,2 A,2 | B,3 B, B,2 |",
          bass: "C,2 | F,2 F,2 F,2 F,2 | B,,3 B,, B,,2 |",
        },
        underlay: "How man- y say, In vain for help",
        additionalUnderlay: [
          "The Lord from out His ho- ly hill",
          "Though man- y thou- sands com- pass me,",
          "And oft hast beat- en down my foes",
          "O let Thy bless- ing ev- er- more",
        ],
      },
      {
        notes: {
          soprano: "G2 | A2 A2 B3 E | F6 |]",
          alto: "_D2 | C2 F2 E3 C | C6 |]",
          tenor: "F,2 | F,2 A,2 G,3 B, | A,6 |]",
          bass: "B,,2 | C,2 C,2 C,3 C, | [F,F,,]6 |]",
        },
        underlay: "He on his God re- lies!",
        additionalUnderlay: [
          "Gives an- swer when I cry.",
          "Un- moved my soul re- mains.",
          "Who scorn Thy right- eous laws.",
          "Up- on Thy peo- ple rest.",
        ],
      },
    ],
  },
  {
    identifier: "6",
    title: "A Trustful Appeal to God",
    psalm: 4,
    tune: "Rest",
    composer: "William B. Bradbury",
    meter: "3/4",
    key: "Eb",
    bpm: 96,
    printPage: 11,
    scanLeaf: 16,
    stanzasInScore: 6,
    verses: [
      "My righteous God, Who oft of old\nHast saved from troubles manifold,\nGive answer when I call to Thee,\nBe gracious now and hear my plea.",
      "How long, O men, will ye defame,\nHow long my glory turn to shame,\nHow long will ye vain follies prize,\nHow long pursue deceit and lies?",
      "But know, the Lord has set apart\nThe man of godly life and heart\nTo be His favored one for aye;\nJehovah hears me when I pray.",
      "In reverence wait, from sin depart,\nIn meditation calm your heart;\nHold fast the right, be true and just,\nAnd in Jehovah put your trust.",
      "O who will show us any good,\nExclaims the faithless multitude;\nBut lift on us, O Lord, we pray,\nThe brightness of Thy face this day.",
      "More joy from Thee has filled my heart\nThan great abundance could impart;\nI lay me down to peaceful sleep,\nFor Thou, O Lord, dost safely keep.",
    ],
    phrases: [
      {
        notes: {
          soprano: "B B B | e2 B2 B G | F3 |",
          alto: "E E E | G2 G2 E E | D3 |",
          tenor: "G, G, G, | B,2 E2 B, B, | B,3 |",
          bass: "E, E, E, | E,2 E,2 G, E, | B,,3 |",
        },
        underlay: "1.~My right- eous God, Who oft of old",
        additionalUnderlay: [
          "2.~How long, O men, will ye de- fame,",
          "3.~But know, the Lord has set a- part",
          "4.~In rev- ’rence wait, from sin de- part,",
          "5.~O who will show us an- y good,",
          "6.~More joy from Thee has filled my heart",
        ],
      },
      {
        notes: {
          soprano: "A A A | f2 d2 c d | e3 |",
          alto: "F F F | A2 F2 A A | G3 |",
          tenor: "B, B, B, | B,2 B,2 B, B, | B,3 |",
          bass: "B,, B,, B,, | B,,2 B,,2 B,, B,, | E,3 |",
        },
        underlay: "Hast saved from troub- les man- i- fold,",
        additionalUnderlay: [
          "How long my glo- ry turn to shame,",
          "The man of god- ly life and heart",
          "In med- i- ta- tion calm your heart;",
          "Ex- claims the faith- less mul- ti- tude;",
          "Than great a- bun- dance could im- part;",
        ],
      },
      {
        notes: {
          soprano: "B B B | B2 G2 A B | c3 |",
          alto: "E E E | E2 E2 E E | E3 |",
          tenor: "G, G, G, | G,2 B,2 A, G, | A,3 |",
          bass: "E, E, E, | E,2 E, _D, C, B,, | A,,3 |",
        },
        underlay: "Give an- swer when I call to Thee,",
        additionalUnderlay: [
          "How long will ye vain fol- lies prize,",
          "To be His fa- vored one for aye;",
          "Hold fast the right, be true and just,",
          "But lift on us, O Lord, we pray,",
          "I lay me down to peace- ful sleep,",
        ],
      },
      {
        notes: {
          soprano: "c e c | B G F2 A2 | G3 |]",
          alto: "E E E | E E D2 F2 | E3 |]",
          tenor: "A, C A, | G, B, B,2 B,2 | B,3 |]",
          bass: "A,, A,, A,, | B,, B,, B,,2 B,,2 | E,3 |]",
        },
        underlay: "Be gra- cious now and hear my plea.",
        additionalUnderlay: [
          "How long pur- sue de- ceit and lies?",
          "Je- ho- vah hears me when I pray.",
          "And in Je- ho- vah put your trust.",
          "The bright- ness of Thy face this day.",
          "For Thou, O Lord, dost safe- ly keep.",
        ],
      },
    ],
  },
  {
    identifier: "7",
    title: "Quieting Thoughts",
    psalm: 4,
    tune: "Penitence",
    composer: "Spencer Lane",
    meter: "4/4",
    key: "Db",
    bpm: 88,
    printPage: 12,
    scanLeaf: 17,
    stanzasInScore: 3,
    verses: [
      "On the good and faithful\nGod has set His love;\nWhen they call He sends them\nBlessings from above.\nStand in awe, and sin not,\nBid your heart be still;\nThrough the silent watches\nThink upon His will.",
      "Lay upon God’s altar\nGood and loving deeds,\nAnd in all things trust Him\nTo supply your needs.\nAnxious and despairing,\nMany walk in night;\nBut to those that fear Him\nGod will send His light.",
      "In God’s love abiding,\nI have joy and peace\nMore than all the wicked,\nThough their wealth increase.\nIn His care confiding,\nI will sweetly sleep,\nFor the Lord, my Saviour,\nWill in safety keep.",
    ],
    phrases: [
      {
        notes: {
          soprano: "F2 F2 G2 F2 | B4 A4 |",
          alto: "D2 D2 D2 D2 | =E4 F4 |",
          tenor: "A,2 A,2 B,2 A,2 | =G,4 A,4 |",
          bass: "D,2 D,2 D,2 D,2 | D,4 D,4 |",
        },
        underlay: "1.~On the good and faith- ful",
        additionalUnderlay: [
          "2.~Lay up- on God’s al- tar",
          "3.~In God’s love a- bid- ing,",
        ],
      },
      {
        notes: {
          soprano: "d2 F2 A2 E2 | F8 |",
          alto: "F2 D2 C2 C2 | D8 |",
          tenor: "A,2 A,2 A,2 A,2 | A,8 |",
          bass: "D,2 D,2 A,,2 A,,2 | D,8 |",
        },
        underlay: "God has set His love;",
        additionalUnderlay: [
          "Good and lov- ing deeds,",
          "I have joy and peace",
        ],
      },
      {
        notes: {
          soprano: "F2 F2 G2 F2 | c4 A4 |",
          alto: "D2 D2 D2 D2 | F4 F4 |",
          tenor: "A,2 A,2 B,2 A,2 | A,4 C4 |",
          bass: "D,2 D,2 D,2 D,2 | C,4 C,4 |",
        },
        underlay: "When they call He sends them",
        additionalUnderlay: [
          "And in all things trust Him",
          "More than all the wick- ed,",
        ],
      },
      {
        notes: {
          soprano: "=G2 c2 B2 G2 | A4- A4 |",
          alto: "=E2 E2 E2 E2 | (F4 G4) |",
          tenor: "C2 C2 C2 C2 | C4- C4 |",
          bass: "C,2 C,2 C,2 C,2 | (F,4 A,4) |",
        },
        underlay: "Bless- ings from a- bove. _",
        additionalUnderlay: [
          "To sup- ply your needs. _",
          "Though their wealth in- crease. _",
        ],
      },
      {
        notes: {
          soprano: "A2 c2 B2 A2 | (d2 F2) A4 |",
          alto: "G2 G2 G2 G2 | (F2 D2) F4 |",
          tenor: "C2 E2 D2 C2 | A,4 D4 |",
          bass: "A,2 A,2 A,2 A,2 | D,4 D,4 |",
        },
        underlay: "Stand in awe, and sin _ not,",
        additionalUnderlay: [
          "Anx- ious and de- spair- _ ing,",
          "In His care con- fid- _ ing,",
        ],
      },
      {
        notes: {
          soprano: "A2 c2 B2 A2 | (d2 B2) A4 |",
          alto: "G2 G2 G2 G2 | (F2 =E2) F4 |",
          tenor: "C2 E2 D2 C2 | (A,2 =G,2) A,4 |",
          bass: "A,2 A,2 A,2 A,2 | D,4- D,4 |",
        },
        underlay: "Bid your heart be still; _ _",
        additionalUnderlay: [
          "Man- y walk in night; _ _",
          "I will sweet- ly sleep, _ _",
        ],
      },
      {
        notes: {
          soprano: "A2 f2 e2 d2 | d4 B4 |",
          alto: "F2 A2 A2 A2 | G4 G4 |",
          tenor: "D2 D2 C2 _C2 | B,4 D4 |",
          bass: "D,2 D,2 E,2 F,2 | G,4 G,4 |",
        },
        underlay: "Through the si- lent watch- es",
        additionalUnderlay: [
          "But to those that fear Him",
          "For the Lord, my Sav- iour,",
        ],
      },
      {
        notes: {
          soprano: "A2 A2 A2 A2 | A8 |]",
          alto: "F2 E2 F2 G2 | F8 |]",
          tenor: "D2 C2 D2 E2 | D8 |]",
          bass: "A,2 A,2 A,2 A,2 | D,8 |]",
        },
        underlay: "Think up- on His will.",
        additionalUnderlay: [
          "God will send His light.",
          "Will in safe- ty keep.",
        ],
      },
    ],
  },
  {
    identifier: "8",
    title: "Faith and Peace",
    psalm: 4,
    tune: "Merrial",
    composer: "Joseph Barnby",
    meter: "4/4",
    key: "A",
    bpm: 88,
    printPage: 12,
    scanLeaf: 17,
    stanzasInScore: 4,
    verses: [
      "On the good and faithful\nGod has set His love;\nWhen they call He sends them\nBlessings from above.",
      "Stand in awe, and sin not,\nBid your heart be still;\nThrough the silent watches\nThink upon His will.",
      "Anxious and despairing,\nMany walk in night;\nBut to those that fear Him\nGod will send His light.",
      "In His care confiding,\nI will sweetly sleep,\nFor the Lord, my Saviour,\nWill in safety keep.",
    ],
    phrases: [
      {
        notes: {
          soprano: "E2 E2 E2 E2 | E4 E4 |",
          alto: "C2 C2 B,2 C D | C4 C4 |",
          tenor: "A,2 A,2 G,2 G,2 | A,4 A,4 |",
          bass: "A,2 E,2 G,2 E,2 | (A,2 E,2) (C,2 A,,2) |",
        },
        underlay: "1.~On the good and faith- ful",
        additionalUnderlay: [
          "2.~Stand in awe, and sin not,",
          "3.~Anx- ious and de- spair- ing,",
          "4.~In His care con- fid- ing,",
        ],
      },
      {
        notes: {
          soprano: "F2 F2 ^E2 F G | (F4 A4) |",
          alto: "C2 C2 C2 C2 | C8 |",
          tenor: "A,2 A,2 G,2 B,2 | (A,2 C2 F2 E2) |",
          bass: "F,,2 A,,2 C,2 C,2 | F,8 |",
        },
        underlay: "God has set His _ love; _",
        additionalUnderlay: [
          "Bid your heart be _ still; _",
          "Man- y walk in _ night; _",
          "I will sweet- ly _ sleep, _",
        ],
      },
      {
        notes: {
          soprano: "A3 A G2 F2 | E4 E4 |",
          alto: "C3 C ^D2 D2 | E4 E4 |",
          tenor: "^D2 F,2 B,2 A,2 | G,4 A,4 |",
          bass: "B,,3 B,, B,,2 B,,2 | (E,2 D,2) (C,2 =C,2) |",
        },
        underlay: "When they call He sends them",
        additionalUnderlay: [
          "Through the si- lent watch- es",
          "But to those that fear Him",
          "For the Lord, my Sav- iour,",
        ],
      },
      {
        notes: {
          soprano: "E3 E E2 E2 | E8 |]",
          alto: "D3 D D2 D2 | C8 |]",
          tenor: "A,2 G,2 F,2 G,2 | A,8 |]",
          bass: "B,,2 B,,2 B,,2 B,,2 | A,,8 |]",
        },
        underlay: "Bless- ings from a- bove.",
        additionalUnderlay: [
          "Think up- on His will.",
          "God will send His light.",
          "Will in safe- ty keep.",
        ],
      },
    ],
  },
  {
    identifier: "9",
    title: "An Entreaty for Guidance",
    psalm: 5,
    tune: "Comfort",
    composer: "English Melody",
    meter: "4/4",
    key: "E",
    bpm: 88,
    printPage: 13,
    scanLeaf: 18,
    stanzasInScore: 3,
    verses: [
      "O Jehovah, hear my words,\nTo my thoughts attentive be;\nHear my cry, my King, my God,\nI will make my prayer to Thee.\nWith the morning light, O Lord,\nThou shalt hear my voice arise,\nAnd expectant I will bring\nPrayer as morning sacrifice.",
      "Thou, Jehovah, art a God\nWho delightest not in sin;\nEvil shall not dwell with Thee,\nNor the proud Thy favor win.\nEvildoers Thou dost hate,\nLying tongues Thou wilt defeat;\nGod abhors the man who loves\nViolence and base deceit.",
      "In the fullness of Thy grace\nTo Thy house I will repair,\nBowing toward Thy holy place,\nIn Thy fear will worship there.\nLead me in Thy righteousness,\nLet my foes assail in vain;\nLest my feet be turned aside,\nMake Thy way before me plain.",
    ],
    phrases: [
      {
        notes: {
          soprano: "G3 G G2 F2 | G3 A (^A2 B2) |",
          alto: "E3 E E2 D2 | E3 F (^^F2 G2) |",
          tenor: "B,3 B, B,2 B,2 | B,3 B, E4 |",
          bass: "E,3 E, E,2 B,,2 | E,3 E, E,4 |",
        },
        underlay: "1.~O Je- ho- vah, hear my words, _",
        additionalUnderlay: [
          "2.~Thou, Je- ho- vah, art a God _",
          "3.~In the full- ness of Thy grace _",
        ],
      },
      {
        notes: {
          soprano: "F3 F F2 E2 | F3 G E4 |",
          alto: "D3 D D2 B,2 | D3 D B,4 |",
          tenor: "A,3 A, A,2 G,2 | A,3 B, G,4 |",
          bass: "B,,3 B,, B,,2 B,,2 | B,,3 B,, E,4 |",
        },
        underlay: "To my thoughts at- ten- tive be;",
        additionalUnderlay: [
          "Who de- light- est not in sin;",
          "To Thy house I will re- pair,",
        ],
      },
      {
        notes: {
          soprano: "G3 G G2 F2 | G3 A (c2 B2) |",
          alto: "E3 E E2 D2 | E3 F (A2 G2) |",
          tenor: "B,3 B, B,2 B,2 | B,3 B, E4 |",
          bass: "E,3 E, E,2 B,,2 | E,3 E, E,4 |",
        },
        underlay: "Hear my cry, my King, my God, _",
        additionalUnderlay: [
          "E- vil shall not dwell with Thee, _",
          "Bow- ing toward Thy ho- ly place, _",
        ],
      },
      {
        notes: {
          soprano: "F3 F F2 E2 | F A2 G E4 |",
          alto: "D3 D D2 B,2 | (D C2) D E4 |",
          tenor: "A,3 A, A,2 G,2 | A,3 B, G,4 |",
          bass: "B,,3 B,, B,,2 B,,2 | B,,3 B,, E,4 |",
        },
        underlay: "I will make my prayer _ to Thee.",
        additionalUnderlay: [
          "Nor the proud Thy fa- _ vor win.",
          "In Thy fear will wor- _ ship there.",
        ],
      },
      {
        notes: {
          soprano: "e3 e e2 B2 | c2 e2 B4 |",
          alto: "G3 G G2 G2 | A2 A2 G4 |",
          tenor: "B,3 B, B,2 E2 | E2 C2 E4 |",
          bass: "E,3 E, E,2 E,2 | E,2 E,2 E,4 |",
        },
        underlay: "With the morn- ing light, O Lord,",
        additionalUnderlay: [
          "E- vil- do- ers Thou dost hate,",
          "Lead me in Thy right- eous- ness,",
        ],
      },
      {
        notes: {
          soprano: "G3 B G2 E2 | F2 G2 E4 |",
          alto: "E3 G E2 B,2 | D2 D2 B,4 |",
          tenor: "E3 E B,2 G,2 | A,2 B,2 G,4 |",
          bass: "B,,3 B,, B,,2 B,,2 | B,,2 B,,2 E,4 |",
        },
        underlay: "Thou shalt hear my voice a- rise,",
        additionalUnderlay: [
          "Ly- ing tongues Thou wilt de- feat;",
          "Let my foes as- sail in vain;",
        ],
      },
      {
        notes: {
          soprano: "e3 e e2 B2 | c2 e2 B4 |",
          alto: "G3 G G2 G2 | A2 A2 G4 |",
          tenor: "B,3 B, B,2 E2 | E2 C2 E4 |",
          bass: "E,3 E, E,2 E,2 | A,2 A,2 E,4 |",
        },
        underlay: "And ex- pect- ant I will bring",
        additionalUnderlay: [
          "God ab- hors the man who loves",
          "Lest my feet be turned a- side,",
        ],
      },
      {
        notes: {
          soprano: "G2 B2 G2 E2 | F2 A G E4 |]",
          alto: "E2 E2 E2 B,2 | D2 C D B,4 |]",
          tenor: "B,2 G,2 B,2 G,2 | A,2 A, B, G,4 |]",
          bass: "B,,2 B,,2 B,,2 B,,2 | B,,2 B,,2 E,4 |]",
        },
        underlay: "Prayer as morn- ing sac- ri- _ fice.",
        additionalUnderlay: [
          "Vi- o- lence and base de- _ ceit.",
          "Make Thy way be- fore me _ plain.",
        ],
      },
    ],
  },
  {
    identifier: "10",
    title: "Confident Access to God",
    psalm: 5,
    tune: "Martyn",
    composer: "Simeon B. Marsh",
    meter: "6/8",
    key: "F",
    bpm: 108,
    printPage: 14,
    scanLeaf: 19,
    stanzasInScore: 3,
    verses: [
      "In the fullness of Thy grace\nTo Thy house I will repair,\nBowing toward Thy holy place,\nIn Thy fear will worship there.\nLead me in Thy righteousness,\nLet my foes assail in vain;\nLest my feet be turned aside,\nMake Thy way before me plain.",
      "False and faithless are my foes,\nIn their mouth no truth is found;\nDeadly are the words they speak,\nAll their thoughts with sin abound.\nBring, O God, their plans to nought,\nHold them guilty in Thy sight,\nFor against Thee and Thy law\nThey have set themselves to fight.",
      "O let all that trust Thy care\nEver glad and joyful be;\nLet them joy who love Thy Name,\nSafely guarded, Lord, by Thee.\nFor a blessing from Thy store\nTo the righteous Thou wilt yield;\nThou wilt compass him about\nWith Thy favor as a shield.",
    ],
    phrases: [
      {
        notes: {
          soprano: "A2 A A2 F | G2 G G2 z |",
          alto: "F2 F F2 F | E2 E E2 z |",
          tenor: "C2 C C2 A, | C2 C C2 z |",
          bass: "F,2 F, F,2 F, | C,2 C, C,2 z |",
        },
        underlay: "1.~In the full- ness of Thy grace",
        additionalUnderlay: [
          "Bow- ing toward Thy ho- ly place,",
          "2.~False and faith- less are my foes,",
          "Dead- ly are the words they speak,",
          "3.~O let all that trust Thy care",
          "Let them joy who love Thy Name,",
        ],
      },
      {
        notes: {
          soprano: "A2 A c2 B | A3 G3 | F3- F2 z :|",
          alto: "F2 F A2 G | F3 E3 | F3- F2 z :|",
          tenor: "C2 C C2 D | C3 B,3 | A,3- A,2 z :|",
          bass: "F,2 F, F,2 B,, | C,3 C,3 | F,3- F,2 z :|",
        },
        underlay: "To Thy house I will re- pair, _",
        additionalUnderlay: [
          "In Thy fear will wor- ship there. _",
          "In their mouth no truth is found; _",
          "All their thoughts with sin a- bound. _",
          "Ev- er glad and joy- ful be; _",
          "Safe- ly guard- ed, Lord, by Thee. _",
        ],
      },
      {
        notes: {
          soprano: "c2 c c2 c | d3 d3 | c3- c2 z |",
          alto: "F2 F F2 F | F3 F3 | F3- F2 z |",
          tenor: "A,2 A, A,2 A, | B,3 B,3 | A,3- A,2 z |",
          bass: "F,2 F, F,2 F, | B,,3 B,,3 | F,3- F,2 z |",
        },
        underlay: "Lead me in Thy right- eous- ness, _",
        additionalUnderlay: [
          "Bring, O God, their plans to nought, _",
          "For a bless- ing from Thy store _",
        ],
      },
      {
        notes: {
          soprano: "c2 c c2 c | d3 d3 | c3- c2 z |",
          alto: "F2 F F2 F | F3 F3 | F3- F2 z |",
          tenor: "A,2 A, A,2 A, | B,3 B,3 | A,3- A,2 z |",
          bass: "F,2 F, F,2 F, | B,,3 B,,3 | F,3- F,2 z |",
        },
        underlay: "Let my foes as- sail in vain; _",
        additionalUnderlay: [
          "Hold them guilt- y in Thy sight, _",
          "To the right- eous Thou wilt yield; _",
        ],
      },
      {
        notes: {
          soprano: "A2 A A2 F | G2 G G2 z |",
          alto: "F2 F F2 F | E2 E E2 z |",
          tenor: "C2 C C2 A, | C2 C C2 z |",
          bass: "F,2 F, F,2 F, | C,2 C, C,2 z |",
        },
        underlay: "Lest my feet be turned a- side,",
        additionalUnderlay: [
          "For a- gainst Thee and Thy law",
          "Thou wilt com- pass him a- bout",
        ],
      },
      {
        notes: {
          soprano: "A2 A c2 B | A3 G3 | F3- F2 z |]",
          alto: "F2 F A2 G | F3 E3 | F3- F2 z |]",
          tenor: "C2 C C2 D | C3 B,3 | A,3- A,2 z |]",
          bass: "F,2 F, F,2 B,, | C,3 C,3 | F,3- F,2 z |]",
        },
        underlay: "Make Thy way be- fore me plain. _",
        additionalUnderlay: [
          "They have set them- selves to fight. _",
          "With Thy fa- vor as a shield. _",
        ],
      },
    ],
  },
];
