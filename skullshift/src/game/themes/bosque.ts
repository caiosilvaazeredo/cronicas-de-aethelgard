import { LYDIAN, type Section, type Theme } from '../score';

/** Escala do musgo: menor com a quarta aumentada (o mesmo #4 brincalhão do bosque, agora desconfiado). */
const MUSGO = [0, 2, 3, 6, 7, 9, 10];

/** A roda, melodia principal. */
const RODA: Section = {
  chords: '1 2 1 5 6 b4M 1/5 1',
  lead: `5:1.5 4:0.5 5 3 1:2 2 3 | 4:1.5 3:0.5 4 2 6:3 - | 5:1.5 4:0.5 5 3 1:2 2 3 | 5:2 7 6 5:3 - |
    6:1.5 5:0.5 6 3 1':2 7 6 | 6:1.5 1':0.5 2' 1' 6:2 b4:2 | 5:1.5 4:0.5 5 3 2:2 7,:2 | 1:3 5, 1:2 -:2`,
  groove: 'alternado', dyn: 0.6,
};

/**
 * Bosque dos Gnomos: dança de roda em Ré lídio. Motivo do mundo, "o pulinho": 5 #4 5 3 1 (pontuado,
 * o gnomo se vira, tropeça na quarta aumentada e cai na tônica). Em 3/4 ele cabe exato num compasso.
 */
export const BOSQUE: Theme = {
  meter: 4,
  bpm: 116,
  root: 50,
  mode: LYDIAN,
  sections: {
    /** Violão chama a roda. */
    V: { chords: '1 2 1 5', lead: '', groove: 'alternado', dyn: 0.4, golpe: 'X...x... X...x.x.' },
    /** O tema: pulinho, um degrau abaixo, e a resposta que sobe até a quarta natural (surpresa). */
    A: RODA,
    /** A roda cheia: segunda ocarina e o desvio b6-b7-1. */
    A2: {
      chords: '1 2 1 5 b6M b7M 1/5 1',
      lead: `^5:1.5 4:0.5 5 3 1:2 2 3 | 4:1.5 3:0.5 4 2 6:3 - | ^5:1.5 4:0.5 5 3 1 2 3 4 | 5:2 7 6 5:3 - |
        1':1.5 b7:0.5 b6 b3 1':3 b7 | 2':1.5 1':0.5 b7 b4 2:2 b4:2 | 5:1.5 4:0.5 5 3 2:2 7,:2 | 1:3 5, 1:2 -:2`,
      lead2: `3:1.5 2:0.5 3 1 5,:2 7, 1 | 2:1.5 1:0.5 2 6, 4:3 - | 3:1.5 2:0.5 3 1 5, 7, 1 2 | 2:2 5 4 2:3 - |
        b6:1.5 5:0.5 b3 1 b6:3 5 | b7:1.5 b6:0.5 b4 2 b7,:2 2:2 | 3:1.5 2:0.5 3 1 5,:2 5,:2 | 5,:3 - 5,:2 -:2`, groove: ['sincopa', 'marcha'], dyn: 0.8, golpe: 'X..x..x.',
    },
    /** O pulinho no lado escuro (relativo menor), para as fases de perigo. */
    A3: {
      chords: '6 2 6 3 b4M 1 2/5 6',
      lead: `3:1.5 2:0.5 3 1 6,:2 7, 1 | 2:1.5 1:0.5 2 4 6:3 - | 3:1.5 2:0.5 3 1 6,:2 1 3 | 5:2 4 3 5:3 - |
        6:1.5 5:0.5 6 1' b4:2 6 b4 | 5:1.5 4:0.5 3 5 1':3 7 | 6:1.5 5:0.5 4 6 5 4 2:2 | 3:3 2 1 7, 1:2`,
      groove: 'marcha', dyn: 0.75, golpe: 'X..x..x.',
    },
    /** As árvores velhas: grave, frases longas, a partir do relativo menor. */
    B: {
      chords: '6 3 b4M 1 6 2 5sus 5',
      lead: `6,:3 1 3:3 2 | 5:3 4 3:3 - | b4:3 3 2:1.5 1:0.5 2 3 | 3:2 1:2 5,:3 - |
        6,:3 1 3:3 5 | 6:3 5 4:2 2:2 | 5:2 1':3 7 6:2 | 7:2 6 4 5:3 -`,
      groove: 'arpejo', dyn: 0.45,
    },
    /** Cochichos atrás das folhas: chamadas curtas, silêncio, acordes de outro lugar. */
    C: {
      chords: '1 b3M 1 b6M 1 b3M 2 5',
      lead: `5 - 5 4 5 - -:2 | 5 - 5 b4 5 b3 -:2 | 3 - 3 2 3 5 -:2 | 1' - 1' b7 b6:2 -:2 |
        5 - 5 4 5 1' -:2 | b7 - b7 b6 5:2 -:2 | 6:1.5 4:0.5 2 4 6:2 2':2 | 7 6 4 2 5:3 -`,
      groove: 'lento', dyn: 0.25, golpe: '......x. ........',
    },
    /** Todo mundo batendo o pé. */
    D: {
      chords: '1 2 1 5 1 2 b7M/5 1',
      lead: `1' 1' 7 6 5:1.5 4:0.5 5:2 | 6 6 5 4 2:1.5 4:0.5 6:2 | 5 3 5 1' 5:1.5 4:0.5 3:2 | 2 4 5 7 5:3 - |
        1' 1' 7 6 5 6 7 1' | 6 6 1' 2' 6:1.5 5:0.5 4:2 | b7:1.5 5:0.5 b4 2 5:1.5 7,:0.5 2:2 | 1:1.5 5,:0.5 1 3 1:2 -:2`,
      groove: ['rasgueado', 'marcha'], dyn: 0.95, golpe: 'X..x..xx X..xX.x.',
    },
  },
  intro: ['V'],
  form: ['A', 'B', 'A2', 'C', 'D'],
  levels: {
    /** Entrada do Bosque: passo de caminhada curioso; no fim da frase a tora rola escada abaixo. */
    woods: {
      tempo: 0.97,
      sections: {
        W: {
          chords: '1 5 6 3 b4M 1 2 5',
          lead: `1:2 3:2 5:3 4 | 5:2 2:2 7,:3 - | 1:2 3:2 6:3 5 | 5:1.5 4:0.5 3 2 3:3 - |
            b4:2 6:2 1':3 7 | 5:2 3 2 1:2 5:2 | 6:1.5 5:0.5 4 3 2:2 4:2 | 5:2 4 3 2 1 7, -`,
          groove: 'alternado', dyn: 0.5, golpe: 'X....... ....x...',
        },
      },
      form: ['W', 'A', 'C', 'B', 'W', 'A2'],
    },
    /** Bosque do Lenhador: machadadas espaçadas e ovelhas pastando. Leve, sem pressa. */
    key4: {
      transpose: -2, tempo: 0.88,
      sections: {
        K1: {
          chords: '1 2/5 1 6 b4M 1 2 5',
          lead: `5 - 3 - 1:1.5 2:0.5 3:2 | 4 - 2 - 7,:2 2:2 | 5 - 3 - 1:1.5 2:0.5 3 5 | 6:3 5 3:2 -:2 |
            b4 - 6 - 1':2 6:2 | 5 - 3 - 1:2 5:2 | 4:1.5 5:0.5 6 5 4:2 2:2 | 5 - 4 - 5:2 -:2`,
          groove: 'arpejo', dyn: 0.35, golpe: 'X...x... ........',
        },
        A: { ...RODA, groove: 'arpejo', dyn: 0.4 },
        K2: {
          chords: 'b4M 1 b4M 3 6 2 5sus 5',
          lead: `6:4 5:2 b4:2 | 5:3 3 1:3 - | 6:3 1' 7:2 6:2 | 5:4 3:2 -:2 |
            1:3 2 3:2 5:2 | 4:3 3 2:2 6,:2 | 2:4 1:2 5,:2 | 7,:2 2 4 5:3 -`,
          groove: 'lento', dyn: 0.25,
        },
      },
      intro: [],
      form: ['K1', 'A', 'K2', 'C', 'K1', 'B'],
      grooves: { C: 'respiro' },
    },
    /** Cogumelos Saltitantes: valsa ligeira; a melodia cai, amassa e volta cada vez mais alto. */
    mushrooms: {
      meter: 3, transpose: 2, tempo: 1.2,
      sections: {
        M1: {
          chords: '1 1 2 2 1 6 2/5 1',
          lead: `5:1.5 4:0.5 5 3 1:2 | 1:2 5:3 - | 4:1.5 3:0.5 4 2 6,:2 | 2:2 6:3 - |
            5:1.5 4:0.5 5 3 1:2 | 1:2 ^1':3 7 | 6:1.5 5:0.5 4 2 4 5 | 3:2 1:2 -:2`,
          groove: 'valsa', dyn: 0.6, golpe: 'X..... ..x...',
        },
        M2: {
          chords: 'b4M 1 b4M 1 b7M b4M 2 5',
          lead: `1 b4 6 1':2 6 | 5:3 3 1 - | 1 b4 6 1':2 7 | 5:3 4 3 - |
            2 b4 b7:3 5 | 6:3 b4 1 - | 2 4 6 1' 6 4 | 5:4 -:2`,
          groove: ['marcha', 'valsa'], dyn: 0.75, golpe: 'X..x.. X.....',
        },
        M3: {
          chords: '1 b3M b6M b2M 1 b3M 2 5',
          lead: `3:3 5:3 | 5:3 b7:3 | b6:3 1':3 | b6:3 b4:3 | 5:3 3:3 | 5:2 b4 b3:3 | 4:2 6 4:2 2 | 5:5 -`,
          groove: 'arpejo', dyn: 0.3,
        },
        M4: {
          chords: '1 5 6 3 b4M 1 2/5 1',
          lead: `1' 7 1' 5 3 5 | 7 6 7 5 2:2 | 6 5 6 3 1 3 | 5:3 4 3:2 |
            6 b4 6 1':2 6 | 5 4 5 3 1:2 | 4 5 6 5 4 2 | 1:4 -:2`,
          lead2: `3 2 3 3 1 3 | 5 4 5 2 7,:2 | 3 3 3 1 6, 1 | 3:3 2 7,:2 | b4 1 b4 6:2 b4 | 3 2 3 1 5,:2 | 2 3 4 2 2 7, | 5,:4 -:2`, groove: ['rasgueado', 'valsa'], dyn: 0.95, golpe: 'X..x.x',
        },
        M5: {
          chords: '6 6 2 2 b4M b4M 5 5',
          lead: `3:2 6:2 5 3 | 1:3 -:3 | 4:2 6:2 5 4 | 2:3 -:3 | 1':2 6:2 b4 6 | 6:2 b4:2 1:2 | 2:2 5:2 7:2 | 5:4 -:2`,
          groove: 'marcha', dyn: 0.5,
        },
      },
      intro: [],
      form: ['M1', 'M2', 'M5', 'M1', 'M3', 'M4', 'M2'],
    },
    /** Copas das Árvores: notas longas ao vento sobre a cascata do violão; depois, de galho em galho. */
    treetops: {
      transpose: 1, tempo: 0.95,
      sections: {
        T1: {
          chords: '1 1 b7M b7M b4M 1 2 5',
          lead: `5:6 4 5 | 3:4 1:2 3:2 | 2:6 3 b4 | b4:3 3 2:3 - |
            1':6 7 6 | 5:4 3:2 5:2 | 6:3 5 4:2 6:2 | 2':3 1' 7:2 -:2`,
          groove: 'campanella', dyn: 0.5,
        },
        T2: {
          chords: '1 2 3 b4M 5 6 2 5',
          lead: `1 3 5:2 4:1.5 5:0.5 3:2 | 2 4 6:2 5:1.5 6:0.5 4:2 | 3 5 7:2 6:1.5 7:0.5 5:2 | b4 6 1':3 7 6 5 |
            5 7 2':3 1' 7 6 | 1':1.5 7:0.5 6 5 3:2 6:2 | 6:1.5 5:0.5 4 6 5 4 2:2 | 5:5 -:3`,
          groove: 'sincopa', dyn: 0.7,
        },
      },
      intro: [],
      form: ['T1', 'T2', 'A', 'B', 'T1', 'A2'],
      grooves: { A: 'campanella' },
    },
    /** Torre do Escalador: valsa que sobe um degrau por compasso, descansa e enxerga lá do alto. */
    key5: {
      meter: 3, transpose: -1, tempo: 0.92,
      sections: {
        E1: {
          chords: '1 2 3 b4M 1 2 5 5',
          lead: `1:1.5 7,:0.5 1 2 3:2 | 2:1.5 1:0.5 2 3 4:2 | 3:1.5 2:0.5 3 4 5:2 | 6:3 b4 1:2 |
            3:1.5 2:0.5 3 5 1':2 | 6:1.5 5:0.5 4 3 2:2 | 5:2 4 3 2:2 | 5:4 -:2`,
          groove: 'arpejo', dyn: 0.4,
        },
        E2: {
          chords: '6 3 b4M 1 6 3 2 5',
          lead: '3:4 1:2 | 5:3 3 7,:2 | 1:4 b4:2 | 3:4 -:2 | 3:3 6 5:2 | 5:3 4 3:2 | 4:2 3 2 6:2 | 5:4 -:2',
          groove: 'lento', dyn: 0.25,
        },
        E3: {
          chords: '1 2 1 5 6 b4M 2/5 1',
          lead: `5:1.5 4:0.5 5 3 1:2 | 4:1.5 3:0.5 4 2 6,:2 | 5:1.5 4:0.5 5 3 1:2 | 2:2 5:3 - |
            6:1.5 5:0.5 6 1' 6:2 | 6:1.5 5:0.5 b4 3 1:2 | 4:1.5 5:0.5 6 5 2 7, | 1:4 -:2`,
          groove: 'valsa', dyn: 0.45,
        },
        E4: { chords: '1 b3M b6M 5', lead: '', groove: 'campanella', dyn: 0.3 },
        E5: {
          chords: 'b4M 5 3 6 b4M 5 1 1',
          lead: `1':3 7 6:2 | 7:3 6 5:2 | 5:3 4 3:2 | 3:4 -:2 | b4:2 6:2 1':2 | 2':3 1' 7:2 | 5:3 4 3:2 | 1:4 -:2`,
          lead2: `6:3 5 b4:2 | 5:3 4 2:2 | 3:3 2 7,:2 | 1:4 -:2 | 1:2 b4:2 6:2 | 5:3 5 5:2 | 3:3 2 1:2 | 5,:4 -:2`, groove: 'arpejo', dyn: 0.5,
        },
      },
      intro: [],
      form: ['E1', 'E3', 'E2', 'E4', 'E1', 'E5'],
    },
    /** Rio de Toras: galope na correnteza; no meio, as lanternas de papel da lembrança. */
    logriver: {
      transpose: -3, tempo: 1.15,
      sections: {
        R1: {
          chords: '6 6 b4M 5 6 3 b4M/5 1',
          lead: `6:1.5 5:0.5 6 3 6,:2 1 3 | 3:1.5 2:0.5 3 5 6:3 - | 1':1.5 7:0.5 6 b4 6:2 b4:2 | 5:1.5 4:0.5 2 4 5:3 - |
            6:1.5 5:0.5 6 7 1':3 6 | 7:1.5 6:0.5 5 3 5:3 3 | b4 6 1':2 7 5 2:2 | 1:3 2 3:2 -:2`,
          groove: 'galope', dyn: 0.8, golpe: 'X...x...',
        },
        R2: {
          chords: 'b6M b6M b3M 1 b6M b6M 5sus 5',
          lead: `1':4 b7:2 b6:2 | b6:3 5 b3:3 - | 5:4 b4:2 b3:2 | 3:6 -:2 |
            1:3 b3 5:2 b6:2 | 1':3 b7 b6:2 1':2 | 2':4 1':2 6:2 | 7:3 6 5:3 -`,
          groove: 'campanella', dyn: 0.3,
        },
        R3: {
          chords: '1 b7M b4M 1 1 b7M 2 5',
          lead: `1' 1' 5 1' 7:1.5 6:0.5 5:2 | b7 b7 5 b7 b4:1.5 5:0.5 2:2 | b4 b4 6 1' 6:1.5 5:0.5 b4:2 | 3 2 3 5 1:3 - |
            1' 1' 5 1' 7:1.5 6:0.5 5:2 | b7 b7 b4 b7 2':1.5 1':0.5 b7:2 | 6 4 6 2' 1':1.5 6:0.5 4:2 | 5:3 4 5 6 7 -`,
          groove: ['rasgueado', 'galope'], dyn: 1, golpe: 'X..x..x.',
        },
      },
      intro: ['V'],
      form: ['R1', 'A3', 'R3', 'R2', 'R1', 'D'],
      grooves: { V: 'galope', A3: 'galope', D: ['rasgueado', 'galope'] },
    },
    /** Tiro no Bosque: rajadas de nota repetida sobre pedal, com o susto do b2. */
    acorngun: {
      transpose: 1, tempo: 1.18,
      sections: {
        N1: {
          chords: '1 1 b2M 1 1 b7M b6M 5',
          lead: `5:0.5 5:0.5 5 4 5 1':2 5:2 | 3:0.5 3:0.5 3 2 3 5:3 - | b4:0.5 b4:0.5 b4 b6 b4 b2:2 b4:2 | 3:0.5 3:0.5 3 2 1:3 -:2 |
            5:0.5 5:0.5 5 4 5 1':2 7 6 | b7:0.5 b7:0.5 b7 b4 b7 2':3 - | 1':0.5 1':0.5 1' b7 b6 b3:2 b6:2 | 5:0.5 5:0.5 5 4 2 5:3 -`,
          groove: 'pedal', dyn: 0.85, golpe: 'X..x..x. X..xx.x.',
        },
        N2: {
          chords: '6 b4M 6 3M 6 b4M 2 5',
          lead: `6:3 5 3:3 6 | 1':3 6 b4:3 - | 6:1.5 5:0.5 3 5 6:2 1':2 | 7:3 6 #5:3 - |
            1':3 7 6:2 3:2 | b4:1.5 6:0.5 1' 2' 1':2 6:2 | 4:1.5 5:0.5 6 1' 2':3 1' | 7:2 6 4 5:3 -`,
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..x.',
        },
      },
      intro: ['V'],
      form: ['N1', 'A', 'N2', 'C', 'N1', 'D'],
      grooves: { V: 'pedal', A: 'sincopa', C: 'tremolo', D: ['rasgueado', 'galope'] },
    },
    /** Musgo Traiçoeiro: o pulinho em menor, quase parado; passos na ponta do pé entre os montinhos. */
    moss: {
      mode: MUSGO, transpose: -2, tempo: 0.85,
      sections: {
        S1: {
          chords: '1 1 2 1 3 5 2 1',
          lead: `5:1.5 4:0.5 5 3 1:2 -:2 | -:4 5:1.5 4:0.5 5 - | 6:3 4 2:2 -:2 | -:4 3:2 1:2 |
            5:3 6 7:2 -:2 | 5:1.5 4:0.5 5:2 2:2 -:2 | 4:3 3 2:2 6,:2 | 1:5 -:3`,
          groove: 'respiro', dyn: 0.15,
        },
        S2: {
          chords: '1 2 1 2 3 2 5M 1',
          lead: `1 - 3 - 4 - 5 - | 6 - 5 - 4 - 2 - | 1 - 3 - 4 5 1' - | 6:2 4:2 2:3 - |
            5 - 6 - 7 - 1' - | 2' - 1' - 6 - 4 - | 5:1.5 4:0.5 3 2 #7,:3 - | 1:3 5, 1:2 -:2`,
          groove: 'lento', dyn: 0.35, golpe: '..x...x. ........',
        },
        S3: {
          chords: '1 7M 3 2 1 7M 5M 1',
          lead: `1:3 5 4:2 3:2 | 2:3 3 2:2 7,:2 | 5:3 6 5:2 3:2 | 4:3 3 2:3 - |
            1':3 5 6:2 5:2 | 7:3 5 b4:2 2:2 | 5:1.5 4:0.5 3 2 #7,:2 2:2 | 1:5 -:3`,
          groove: 'arpejo', dyn: 0.5,
        },
        S4: { chords: '1 3 2 5M', lead: '', groove: 'respiro', dyn: 0.1, golpe: '........ ......xx' },
      },
      intro: [],
      form: ['S1', 'S2', 'S3', 'S4', 'S2'],
    },
    /** Vila dos Gnomos: valsa de aldeia, briga no portão e o sino que bate seis vezes. */
    gnomevillage: {
      meter: 3, transpose: -2, tempo: 1.05,
      sections: {
        P1: {
          chords: '1 5 1 2 b4M 1 2/5 1',
          lead: `3 4 5:2 3 1 | 2 3 5:2 2 7, | 3 4 5:2 6 5 | 4:3 3 2 - |
            6 5 b4:2 6 1' | 5 4 3:2 1 3 | 4 3 4 5 2 7, | 1:2 5,:2 1:2`,
          groove: 'valsa', dyn: 0.6, golpe: 'X..... X...x.',
        },
        P2: {
          chords: '1 3 b4M 1 b3M 1 2 5',
          lead: `5:2 5:2 5:2 | 5:2 5:2 5:2 | 6:2 5 3 b4:2 | 1:4 -:2 | 5:2 5:2 5:2 | 5:2 5:2 5:2 | 6:2 5 4 2 4 | 5:4 -:2`,
          groove: 'respiro', dyn: 0.25, golpe: 'x.x.x. x.x.x. ...... ......',
        },
        P3: {
          chords: '6 6 2 2 b4M 1 2 5',
          lead: `6 3 6 1' 7 6 | 3:1.5 5:0.5 6:3 - | 6 2 4 6 5 4 | 2:1.5 3:0.5 4:3 - |
            b4 6 1' 6 b4 6 | 5 3 5 1':2 5 | 4:1.5 5:0.5 6 4 2 4 | 5:4 -:2`,
          groove: ['pedal', 'rasgueado'], dyn: 0.9, golpe: 'X..x..',
        },
        P4: {
          chords: '1 b7M b4M 1 1 b7M 2/5 1',
          lead: `5:1.5 4:0.5 5 3 1:2 | 2:1.5 3:0.5 b4 2 b7:2 | 6:1.5 5:0.5 b4 6 1':2 | 5:3 4 3 - |
            5:1.5 4:0.5 5 1' 5:2 | b7:1.5 6:0.5 5 b4 2:2 | 4 5 6 5 4 2 | 1:3 -:3`,
          lead2: `3:1.5 2:0.5 3 1 5,:2 | b7,:1.5 1:0.5 2 b7, b4:2 | b4:1.5 3:0.5 1 b4 6:2 | 3:3 2 1 - |
            3:1.5 2:0.5 3 5 3:2 | b4:1.5 3:0.5 2 2 b7,:2 | 2 3 4 2 2 7, | 5,:3 -:3`, groove: 'sincopa', dyn: 0.75, golpe: 'X..x..',
        },
      },
      intro: [],
      form: ['P1', 'P3', 'P2', 'P4', 'P1', 'P3'],
    },
    /** Árvore do Rei Gnomo: marcha pomposa de rei pequeno, que vira rancor em Sol# menor. */
    gnomeking: {
      transpose: -3, tempo: 0.94,
      sections: {
        Q1: {
          chords: '1 b3M 1 2 b4M b6M 5 1',
          lead: `1:1.5 1:0.5 1:2 5:3 4 | 5:1.5 b4:0.5 b3:2 b3 b4 5 - | 1:1.5 1:0.5 1:2 5:2 1':2 | 6:3 5 4:3 - |
            b4:1.5 b4:0.5 b4:2 6:2 1':2 | 1':1.5 b7:0.5 b6:2 b3:3 - | 2:1.5 4:0.5 5:2 2:2 7:2 | 1':3 5 1:2 -:2`,
          groove: 'marcha', dyn: 0.75, golpe: 'X.x.X.x. X...X.xx',
        },
        Q2: {
          chords: '6 b7M 6 3M b4M b7M 3M 6',
          lead: `6,:1.5 7,:0.5 1 3 6:3 5 | b4:3 5 b4:2 2:2 | 3:1.5 2:0.5 1 3 6:2 1':2 | 7:3 6 #5:3 - |
            1':3 7 6:2 b4:2 | 2':3 1' b7:2 b4:2 | 3:1.5 #5:0.5 7:2 6 #5 3:2 | 6:5 -:3`,
          groove: ['galope', 'rasgueado'], dyn: 0.95, golpe: 'X..x..x.',
        },
      },
      intro: ['V'],
      form: ['Q1', 'A3', 'Q2', 'C', 'Q1', 'D'],
      grooves: { V: 'pedal', A3: 'pedal', C: 'tremolo' },
    },
    /** Sonho do Bosque: o tema em câmera lenta, com risadinhas entre as folhas. */
    p_bosque: {
      transpose: -4, tempo: 0.85,
      sections: {
        Y1: {
          chords: '1 2 1 b3M b4M 1 b6M 5',
          lead: `5:3 4 5:2 3:2 | 4:3 3 2:3 - | 5:3 4 5:2 1':2 | b7:4 5:3 - |
            6:3 5 b4:2 6:2 | 5:3 3 1:3 - | b6:3 5 b4:2 b3:2 | 2:5 -:3`,
          groove: 'campanella', dyn: 0.3,
        },
        A: { ...RODA, groove: 'lento', dyn: 0.35 },
        Y2: {
          chords: '1 b6M 1 b6M b3M b7M 2 5',
          lead: `3:3 - 5:0.5 4:0.5 5 3 - | b3:3 - b6:0.5 5:0.5 b6 b3 - | 5:3 - 1':0.5 7:0.5 1' 5 - | b6:3 - -:4 |
            5:3 b7 b6:2 5:2 | b4:3 5 2:3 - | 4:2 2 4 6:3 5 | 5:5 -:3`,
          groove: 'respiro', dyn: 0.2,
        },
      },
      intro: [],
      form: ['Y1', 'Y2', 'B', 'Y1', 'A'],
    },
    /** Masmorra do bosque: arpejos que dobram esquinas (b3, b6, b7) e um riff desconfiado. */
    dungeon: {
      transpose: -1, tempo: 1.08,
      sections: {
        X1: {
          chords: '1 b3M b4M 1 b6M b7M 2 5',
          lead: `1 3 5:1.5 4:0.5 5:2 3:2 | b3 5 b7:1.5 b6:0.5 5:2 b3:2 | b4 6 1':1.5 b7:0.5 6:2 b4:2 | 5:1.5 4:0.5 3 2 3:3 - |
            b6 1' b6 b3 1:2 b3:2 | b4 b7 b4 2 2:2 b4:2 | 4 6 2':1.5 1':0.5 6:2 4:2 | 5:3 4 5:2 -:2`,
          groove: 'sincopa', dyn: 0.8, golpe: 'X..x..x.',
        },
        X2: {
          chords: '6 6 b4M b4M 6 6 2 5',
          lead: `6,:2 - 1 3:3 - | -:4 3 2 1 6, | b4:2 - 6 1':3 - | -:4 6 5 b4 1 |
            6,:2 - 1 6:3 5 | 3:3 5 3:3 - | 4 5 6 4 2:2 4:2 | 5:1.5 4:0.5 5 6 7:2 -:2`,
          groove: 'pedal', dyn: 0.6, golpe: 'X....... ......xx',
        },
      },
      intro: [],
      form: ['X1', 'X2', 'A3', 'C', 'X1', 'D'],
      grooves: { C: 'tremolo' },
    },
  },
};
