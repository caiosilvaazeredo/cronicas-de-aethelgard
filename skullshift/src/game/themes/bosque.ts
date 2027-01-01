import { LYDIAN, type Section, type Theme } from '../score';

/** Escala do musgo: menor com a quarta aumentada (o mesmo #4 brincalhão do bosque, agora desconfiado). */
const MUSGO = [0, 2, 3, 6, 7, 9, 10];

/** A roda, melodia principal. */
const RODA: Section = {
  chords: '1 2 1 5 6 b4M 1/5 1',
  lead: `5:1.5 4:0.5 5 3 1:2 2 3 | 4:1.5 3:0.5 4 2 6:3 - | 5:1.5 4:0.5 5 3 1:2 2 3 | 5:2 7 6 5:3 - |
    6:1.5 5:0.5 6 3 1':2 7 6 | 6:1.5 1':0.5 2' 1' 6:2 b4:2 | 5:1.5 4:0.5 5 3 2:2 7,:2 | 1:3 5, 1:2 -:2`,
  leadAlt: `5:1.5 4:0.5 5 3 1:2 2 3 | 4:1.5 3:0.5 4 2 6:3 - | 5:1.5 4:0.5 5 1' 5:2 3:2 | 7:1.5 6:0.5 5 4 5:3 -
    | -:1 6 5 6 1':2 6:2 | 1':1.5 6:0.5 b4 6 1' 2' 1':2 | 5 3 1 3 2:2 5,:2 | 1:3 5, 1:2 -:2`,
  gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5, 6,:0.5 7,:0.5`,
  groove: 'alternado', dyn: [0.54, 0.66],
};

/** As árvores velhas: grave, frases longas, a partir do relativo menor. */
const VELHAS: Section = {
  chords: '6 3.5 b4M 1.3 6 2.4 5sus 5',
  lead: `6,:3 1 3:3 2 | 5:3 4 3:3 - | b4:3 3 2:1.5 1:0.5 2 3 | 3:2 1:2 5,:3 - |
    -:1 6, 7, 1 3:3 5 | 6:2 5 4 6 4 2:2 | 5:2 1':3 7 6:2 | 7:2 6 4 5:3 -`,
  leadAlt: `6,:3 1 3:3 2 | 5:3 4 3:3 - | 6,:2 1 2 b4:2 6:2 | 5:2 3 2 1:3 -
    | -:2 3:2 6:3 5 | 4 6:3 5 4 2:2 | 5:2 1':4 6:2 | 7,:2 2 4 5:3 -`,
  groove: 'arpejo', dyn: [0.38, 0.52],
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
      leadAlt: `^5:1.5 4:0.5 5 3 1:2 2 3 | 4:1.5 3:0.5 4 2 6:3 - | ^5:1.5 4:0.5 5 1' 5 4 3 5 | 7:2 2' 7 5:3 -
        | 1':1.5 b7:0.5 b6 b3 1':3 b7 | 2':1.5 1':0.5 b7 b4 2:2 b4:2 | 5 1' 5 3 2:2 7,:2 | 1:3 5, 1:2 -:2`,
      lead2: `3:1.5 2:0.5 3 1 5,:2 7, 1 | 2:1.5 1:0.5 2 6, 4:3 - | 3:1.5 2:0.5 3 1 5, 7, 1 2 | 2:2 5 4 2:3 - |
        b6:1.5 5:0.5 b3 1 b6:3 5 | b7:1.5 b6:0.5 b4 2 b7,:2 2:2 | 3:1.5 2:0.5 3 1 5,:2 5,:2 | 5,:3 - 5,:2 -:2`, groove: ['sincopa', 'marcha'], dyn: [0.7, 0.85], golpe: 'X..x..x.',
    },
    /** O pulinho no lado escuro (relativo menor), para as fases de perigo. */
    A3: {
      chords: '6 2 6 3 b4M 1 2/5 6',
      lead: `3:1.5 2:0.5 3 1 6,:2 7, 1 | 2:1.5 1:0.5 2 4 6:3 - | 3:1.5 2:0.5 3 1 6,:2 1 3 | 5:2 4 3 5:3 - |
        6:1.5 5:0.5 6 1' b4:2 6 b4 | 5:1.5 4:0.5 3 5 1':3 7 | 6:1.5 5:0.5 4 6 5 4 2:2 | 3:3 2 1:2 -:2`,
      leadAlt: `3:1.5 2:0.5 3 1 6,:2 7, 1 | 2:1.5 1:0.5 2 4 6:3 - | 1:1.5 7,:0.5 1 3 6:2 3:2 | 7 6 5 4 5:3 -
        | -:1 b4 6 1' 6:2 b4:2 | 5:1.5 4:0.5 5 3 1:3 7, | 2:1.5 1:0.5 2 4 5 4 2:2 | 1:3 7, 6,:2 -:2`,
      groove: 'marcha', dyn: 0.75, golpe: 'X..x..x.',
    },
    B: VELHAS,
    /** Cochichos atrás das folhas: chamadas curtas, silêncio, acordes de outro lugar. */
    C: {
      chords: '1 b3M 1 b6M 1 b3M 2 5',
      lead: `5 - 5 4 5 - -:2 | 5 - 5 b4 5 b3 -:2 | 3 - 3 2 3 5 -:2 | 1' - 1' b7 b6:2 -:2 |
        5 - 5 4 5 1' -:2 | b7 - b7 b6 5:2 -:2 | 6:1.5 4:0.5 2 4 6:2 2':2 | 7 6 4 2 5:3 -`,
      leadAlt: `5 - 5 4 5 - -:2 | 5 - 5 b4 5 b3 -:2 | 1 - 1 7, 1 3 -:2 | b6 - b6 5 b3:2 -:2
        | 3 - 3 2 3 5 -:2 | 5 - 5 b4 b3:2 -:2 | 4:1.5 6:0.5 2' 6 4:2 2:2 | 5 4 2 7, 5,:3 -`,
      gui: `-:6 5 3 | -:6 b7, b3 | -:6 1' 5 | -:6 b6 b3 | -:6 5 3 | -:6 b7 5 | -:8 | -:8`,
      groove: 'lento', dyn: [0.2, 0.32], golpe: '......x. ........',
    },
    /** Todo mundo batendo o pé. */
    D: {
      chords: '1 2 1 5 1 2 b7M/5 1',
      lead: `3 3 5 4 3:1.5 2:0.5 1:2 | 6 6 5 4 2:1.5 4:0.5 6:2 | 5 3 5 1' 5:1.5 4:0.5 3:2 | 2 4 5 7 5:3 - |
        1' 1' 7 6 5:1.5 6:0.5 5:2 | 6 6 1' 2' 6:1.5 5:0.5 4:2 | b7:1.5 5:0.5 b4 2 5:1.5 7,:0.5 2:2 | 1:1.5 5,:0.5 1 3 1:2 -:2`,
      leadAlt: `3 3 5 4 3:1.5 2:0.5 1:2 | 6 6 5 4 2:1.5 4:0.5 6:2 | 5 3 5 6 5:2 3:2 | 7 6 5 4 5:3 -
        | -:1 5 1' 5 7 6 5:2 | 6 4 6 1' 2':3 1' | b7 5 b4 2 5:2 2:2 | 1:1.5 5,:0.5 1 3 1:2 -:2`,
      groove: ['rasgueado', 'marcha'], dyn: [0.82, 1], golpe: 'X..x..xx X..xX.x.',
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
            -:1 b4 5 6 1':3 7 | 5:2 3 2 1:2 5:2 | 6:1.5 5:0.5 4 3 2:2 4:2 | 5:2 4 3 2 1 7, -`,
          leadAlt: `1:2 3:2 5:3 4 | 5:2 2:2 7,:3 - | 6:2 1':2 6:3 3 | 5:1.5 4:0.5 3 5 7:3 -
            | 6:1.5 5:0.5 6 1' b4:2 1:2 | 3:2 5 3 1':2 5:2 | 4:1.5 5:0.5 6 4 2:2 6,:2 | 5:2 4 3 2 1 7, -`,
          groove: ['respiro', 'respiro', 'lento', 'lento', 'alternado', 'alternado', 'alternado', 'alternado'], dyn: [0.3, 0.56], golpe: 'X....... ....x...',
        },
        // O mesmo passeio com companhia: a 2ª voz anda quando a flauta segura a nota.
        W2: {
          chords: '1 5 6 3 b4M 1 2 5',
          lead: `1:2 3:2 5:3 4 | 5:2 2:2 7,:3 - | 1:2 3:2 6:3 5 | 5:1.5 4:0.5 3 2 3:3 - |
            -:1 b4 5 6 1':3 7 | 5:2 3 2 1:2 5:2 | 6:1.5 5:0.5 4 3 2:2 4:2 | 5:2 4 3 2 1 7, -`,
          lead2: `5,:4 3 2 1:2 | 7,:2 5,:2 5,:2 4,:2 | 6,:2 1:2 3 2 1 7, | 3:2 7,:2 5, 7, 1 7, |
            b4,:4 6, 1 b4:2 | 3:2 1 7, 5,:2 1:2 | 4:1.5 3:0.5 2 1 6,:2 2:2 | 7,:2 2 1 7, 6, 5, -`,
          groove: 'alternado', dyn: [0.6, 0.72], golpe: 'X....... ....x...',
        },
        B: { ...VELHAS, dyn: [0.5, 0.28] },
      },
      // A roda cheia logo depois do tema: o melhor toca antes de o passeio acabar.
      intro: [],
      form: ['W', 'A', 'A2', 'C', 'W2', 'B'],
    },
    /** Bosque do Lenhador: machadadas espaçadas e ovelhas pastando. Leve, sem pressa. */
    key4: {
      transpose: -2, tempo: 0.88,
      sections: {
        K1: {
          chords: '1 2/5 1 6 b4M 1 2 5',
          lead: `5 - 3 - 1:1.5 2:0.5 3:2 | 4 - 2 - 7,:2 2:2 | 5 - 3 - 1:1.5 2:0.5 3 5 | 6:3 5 3:2 -:2 |
            b4 - 6 - 1':2 6:2 | 5 - 3 - 1:2 5:2 | 4:1.5 5:0.5 6 5 4:2 2:2 | 5 - 4 - 5:2 -:2`,
          leadAlt: `5 - 3 - 1:1.5 2:0.5 3:2 | 4 - 2 - 7,:2 2:2 | 3 - 5 - 1':1.5 7:0.5 5:2 | 3:1.5 2:0.5 1 3 1:2 -:2
            | 1' - 6 - b4:2 6:2 | 3 - 5 - 3:2 1:2 | 6:1.5 5:0.5 4 3 2:2 4:2 | 5 - 4 - 5:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:6 1 3 | -:8 | -:8 | -:8 | -:6 5, 7,`,
          groove: 'arpejo', dyn: 0.35, golpe: 'X...x... ........',
        },
        A: { ...RODA, groove: 'arpejo', dyn: 0.4 },
        // O lenhador descansa: o violão canta e a ocarina só responde no buraco.
        K2: {
          chords: 'b4M 1 b4M 3 6 2 5sus 5',
          lead: `-:8 | -:4 5 4 5:2 | -:8 | -:4 7:2 5:2 | -:8 | -:4 6:1.5 5:0.5 4:2 | -:8 | -:4 5 4 2 -`,
          leadAlt: `-:8 | -:4 5 4 5:2 | -:8 | -:5 7 6 5 | -:8 | -:4 4 5 6:2 | -:8 | -:4 2 4 5 -`,
          gui: `1':3 2' b4':4 | 3':1.5 2':0.5 3' 5' 1':4 | b4':2 6':4 5':2 | 5':4 3':2 -:2
            | 6:1.5 5:0.5 6 1' 3':4 | 4':3 3' 2':4 | 1':4 2':4 | 7:4 -:4`,
          groove: 'respiro', dyn: 0.3,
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
          leadAlt: `5:1.5 4:0.5 5 3 1:2 | 1:2 5:3 - | 6:1.5 5:0.5 4 2 6,:2 | 4:2 6:3 -
            | -:1 5 4 5 3:2 | 1:2 3:3 5 | 4 5 6 5 4 2 | 3:2 1:2 -:2`,
          gui: `-:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:4 5, 7,`,
          groove: 'valsa', dyn: 0.6, golpe: 'X..... ..x...',
        },
        M2: {
          chords: 'b4M 1 b4M 1 b7M b4M 2 5',
          lead: `1 b4 6 1':2 6 | 5:3 3 1 - | 1 b4 6 1':2 7 | 5:3 4 3 - |
            2 b4 b7:3 5 | 6:3 b4 1 - | 2 4 6 1' 6 4 | 5:4 -:2`,
          leadAlt: `1 b4 6 1':2 6 | 5:3 3 1 - | b4 6 1' 6:2 5 | 3:3 4 5 -
            | b4 b7 5 b4:3 | 6:2 b4 1:2 - | 6 4 2 4 5 6 | 7:2 5:2 -:2`,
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
          groove: 'marcha', dyn: [0.5, 0.72],
        },
      },
      intro: [],
      form: ['M1', 'M2', 'M5', 'M4', 'M3', 'M1', 'M2'],
    },
    /** Copas das Árvores: notas longas ao vento sobre a cascata do violão; depois, de galho em galho. */
    treetops: {
      transpose: 1, tempo: 0.95,
      sections: {
        T1: {
          chords: '1 1 b7M b7M b4M 1 2 5',
          lead: `5:6 4 5 | 3:4 1:2 3:2 | 2:6 3 b4 | b4:3 3 2:3 - |
            1':6 7 6 | 5:4 3:2 5:2 | 6:3 5 4:2 6:2 | 2':3 1' 7:2 -:2`,
          leadAlt: `5:6 4 5 | 3:4 1:2 3:2 | b4:6 3 2 | 2:3 3 b4:3 -
            | 6:6 7 1' | 5:2 3:4 5:2 | 6 4:3 5 6 4:2 | 7:3 6 5:2 -:2`,
          groove: ['respiro', 'respiro', 'lento', 'lento', 'campanella', 'campanella', 'campanella', 'campanella'], dyn: [0.3, 0.56],
        },
        T2: {
          chords: '1 2 3 b4M 5 6 2 5',
          lead: `1 3 5:2 4:1.5 5:0.5 3:2 | 2 4 6:2 5:1.5 6:0.5 4:2 | 3 5 7:2 6:1.5 7:0.5 5:2 | b4 6 1':3 7 6 5 |
            -:1 5 7 2':2 1' 7 6 | 1':1.5 7:0.5 6 5 3:2 6:2 | 6:1.5 5:0.5 4 6 5 4 2:2 | 5:5 -:3`,
          leadAlt: `1 3 5:2 4:1.5 5:0.5 3:2 | 2 4 6:2 5:1.5 6:0.5 4:2 | 5 7 1':2 7:1.5 6:0.5 5:2 | 6 5 b4:3 5 6 1'
            | 2':2 7 5 6 5 4 2 | 3:1.5 5:0.5 6 1' 6:2 3:2 | 4:1.5 5:0.5 6 4 2 4 6:2 | 5:4 -:4`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:5 5, 6, 7,`,
          groove: 'sincopa', dyn: [0.6, 0.76],
        },
        // T3, o refrão: o vento de T1 em cima e os pulos de T2 embaixo, feitos para tocar juntos.
        T3: {
          chords: '1 1 b7M b4M 1 6 2/5 1',
          lead: `5:4 4:0.5 5:0.5 3 5:2 | 1':5 7 6 5 | b7:4 b4 b7 2':2 | 1':5 - b4 6 |
            5:4 4:0.5 5:0.5 3 5:2 | 1':3 7 6:2 3:2 | 6:2 2':2 7:2 5:2 | 1':4 5:2 -:2`,
          leadAlt: `5:4 4:0.5 5:0.5 3 5:2 | 1':5 7 6 5 | 2':4 b4 b7 2':2 | 6:5 - 6 1' |
            5:4 3:2 5:2 | 1':2 7:2 6:4 | 4:2 6:2 7:2 2':2 | 1':4 5:2 -:2`,
          lead2: `1 3 1:2 5,:1.5 1:0.5 3:2 | 3 5 3:2 1:1.5 3:0.5 1:2 | 2 b4 2:2 b7,:1.5 2:0.5 b4:2 | b4 6 b4:2 1:1.5 b4:0.5 1:2 |
            1 3 1:2 5,:1.5 1:0.5 3:2 | 6, 1 3:2 1:1.5 3:0.5 1:2 | 2 4 2:2 5:1.5 4:0.5 2:2 | 3 5 3:2 1 5, 1 -`,
          groove: ['alternado', 'sincopa'], dyn: [0.84, 1], golpe: 'X..x..x.',
        },
      },
      intro: [],
      // O refrão chega aos 35 s, com o voo de galho em galho ainda no ar; depois a mata escurece e cresce de novo.
      form: ['T1', 'T2', 'T3', 'B', 'A', 'A2'],
      grooves: { A: 'campanella' },
    },
    /** Torre do Escalador: valsa que sobe um degrau por compasso, descansa e enxerga lá do alto. */
    key5: {
      meter: 3, transpose: -1, tempo: 0.92,
      sections: {
        E1: {
          chords: '1 2 3 b4M 1 2 5 5',
          lead: `1:1.5 7,:0.5 1 2 3:2 | 2:1.5 1:0.5 2 3 4:2 | 3:1.5 2:0.5 3 4 5:2 | 6:3 b4:2 - |
            3:2 3 5 1':2 | 6:3 5 4:2 | 5 4 3 4 2:2 | 5:4 -:2`,
          leadAlt: `1:1.5 7,:0.5 1 2 3:2 | 2:1.5 1:0.5 2 3 4:2 | 5:1.5 4:0.5 5 7 5:2 | 6:2 1':3 -
            | -:2 5 3 5:2 | 4:3 5 6:2 | 7:2 5 4 2:2 | 5:4 -:2`,
          groove: 'arpejo', dyn: 0.4,
        },
        E2: {
          chords: '6 3.5 b4M 1.3 6 3.5 2 5',
          lead: `3:4 1:2 | 5:3 3 7,:2 | 1:4 b4:2 | 3:4 -:2 | -:1 3:2 6 5:2 | 5:3 4 3:2 | 4:2 3 2 6:2 | 5:4 -:2`,
          leadAlt: `3:4 1:2 | 5:3 3 7,:2 | 6:4 b4:2 | 5:4 -:2
            | 6:3 7 1':2 | 7:3 5 3:2 | 2:2 3 4 6:2 | 5:4 -:2`,
          groove: 'lento', dyn: 0.25,
        },
        E3: {
          chords: '1 2 1 5 6 b4M 2/5 1',
          lead: `3:2 5:3 1' | 6:2 4:3 2 | 1:2 3:3 5 | 2':2 7:3 - |
            1' 7 6:2 3:2 | b4:2 6:3 5 | 4 5 6 4 2 7, | 1:4 -:2`,
          leadAlt: `3:2 5:3 1' | 6:2 4:3 2 | 1:2 5:3 3 | 5:2 7:3 -
            | 6:2 3:3 5 | 6 5 b4:2 1:2 | 6 5 4 2 5 7, | 1:4 -:2`,
          groove: 'valsa', dyn: 0.45,
        },
        E4: { chords: '1 b3M b6M 5', lead: '', groove: 'campanella', dyn: 0.3 },
        // Lá do alto: notas longas, o baixo desce a escada que a melodia subiu; a lembrança (5 1 2 3) passa sem resposta.
        E6: {
          chords: '1 5.7 6 3.5 b4M7M 1.3 1 5',
          lead: `5:6 | 7:4 5:2 | 6:6 | 5:4 -:2 | 1':4 6:2 | 5:5 - | -:1 5, 1 2 3:2 | -:6`,
          leadAlt: `5:6 | 7:4 5:2 | 3:4 6:2 | 7:4 -:2 | 6:6 | 3:5 - | -:1 5, 1 2 3:2 | -:6`,
          gui: `-:6 | -:6 | -:6 | -:4 6 5 | -:6 | -:6 | -:6 | -:6`,
          groove: 'lento', dyn: 0.22,
        },
        E5: {
          chords: 'b4M 5 3 6 b4M 5 1 1',
          lead: `1':3 7 6:2 | 7:3 6 5:2 | 5:3 4 3:2 | 3:4 -:2 | b4:2 6:2 1':2 | 2':3 1' 7:2 | 5:3 4 3:2 | 1:4 -:2`,
          lead2: `6:3 5 b4:2 | 5:3 4 2:2 | 3:3 2 7,:2 | 1:4 -:2 | 1:2 b4:2 6:2 | 5:3 5 5:2 | 3:3 2 1:2 | 5,:4 -:2`, groove: 'arpejo', dyn: 0.5,
        },
      },
      intro: [],
      form: ['E1', 'E3', 'E2', 'E4', 'E6', 'E1', 'E5'],
    },
    /** Rio de Toras: galope na correnteza; no meio, as lanternas de papel da lembrança. */
    logriver: {
      transpose: -3, tempo: 1.15,
      sections: {
        R1: {
          chords: '6 6 b4M 5 6 3 b4M/5 1',
          lead: `6:1.5 5:0.5 6 3 6,:2 1 3 | 3:1.5 2:0.5 3 5 6:3 - | 1':1.5 7:0.5 6 b4 6:2 b4:2 | 5:1.5 4:0.5 2 4 5:3 - |
            -:1 5 6 7 1':3 6 | 7:1.5 6:0.5 5 3 5:3 3 | b4 6 1':2 7 5 2:2 | 1:3 2 3:2 -:2`,
          leadAlt: `6:1.5 5:0.5 6 3 6,:2 1 3 | 3:1.5 2:0.5 3 5 6:3 - | 6:1.5 5:0.5 b4 6 1':2 6:2 | 7 6 5 7 5:3 -
            | -:1 3 6 7 1':3 6 | 5:1.5 4:0.5 3 5 7:2 5:2 | 6 b4 1 b4 5 4 2:2 | 1:3 2 3:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5, 7,`,
          groove: ['galope', 'galope', 'galope', 'marcha'], dyn: 0.8, golpe: 'X...x...',
        },
        R2: {
          chords: 'b6M b6M b3M 1 b6M b6M 5sus 5',
          lead: `1':4 b7:2 b6:2 | b6:3 5 b3:3 - | 5:4 b4:2 b3:2 | 3:6 -:2 |
            1:3 b3 5:2 b6:2 | 1':3 b7 b6:2 1':2 | 2':4 1':2 6:2 | 7:3 6 5:3 -`,
          groove: 'campanella', dyn: [0.22, 0.42],
        },
        R3: {
          chords: '1 b7M b4M 1 1 b7M 2 5',
          lead: `5 5 3 5 4:1.5 3:0.5 1:2 | b7 b7 5 b7 b4:1.5 5:0.5 2:2 | b4 b4 6 1' 6:1.5 5:0.5 b4:2 | 3:3 5 1:3 - |
            1' 1' 5 1' 7:1.5 6:0.5 5:2 | b7:2 b4 b7 2':1.5 1':0.5 b7:2 | 6 4 6 2' 1':1.5 6:0.5 4:2 | 5:3 4 5 6 7 -`,
          leadAlt: `5 5 3 5 4:1.5 3:0.5 1:2 | b7 b7 5 b7 b4:1.5 5:0.5 2:2 | 6 6 b4 6 1':2 6:2 | 5:1.5 4:0.5 3 2 1:3 -
            | -:1 5 1' 5 7:1.5 6:0.5 5:2 | b4 b7 2':3 1' b7:2 | 6 4 2 4 6:2 1':2 | 7:3 6 5:3 -`,
          groove: ['rasgueado', 'galope'], dyn: [0.9, 1], golpe: 'X..x..x.',
        },
      },
      intro: [],
      form: ['R1', 'A3', 'R3', 'R2', 'R1', 'D'],
      // O galope freia antes de cada onda: no fim do A3 o violão dá um compasso de ar e o R3 explode.
      grooves: { A3: ['galope', 'sincopa', 'galope', 'sincopa', 'galope', 'sincopa', 'galope', 'respiro'], D: ['rasgueado', 'marcha'] },
    },
    /** Tiro no Bosque: rajadas de nota repetida sobre pedal, com o susto do b2. */
    acorngun: {
      transpose: 1, tempo: 1.18,
      sections: {
        N1: {
          chords: '1 1 b2M.1 1 1 b7M.1 b6M 5',
          lead: `5:0.5 5:0.5 5 4 5 1':2 5:2 | 3:0.5 3:0.5 3 2 3 5:3 - | b4:0.5 b4:0.5 b4 b6 b4 b2:2 b4:2 | 3:0.5 3:0.5 3 2 1:3 -:2 |
            5:0.5 5:0.5 5 4 5 1':2 7 6 | b7:0.5 b7:0.5 b7 b4 b7 2':3 - | 1':0.5 1':0.5 1' b7 b6 b3:2 b6:2 | 5:0.5 5:0.5 5 4 2 5:3 -`,
          leadAlt: `5:0.5 5:0.5 5 4 5 1':2 5:2 | 3:0.5 3:0.5 3 2 3 5:3 - | b4:0.5 b4:0.5 b4 b2 b4 b6:2 b4:2 | 5:0.5 5:0.5 5 3 1:2 -:3
            | 3:0.5 3:0.5 3 2 3 5:2 1':2 | 2':0.5 2':0.5 2' b7 b4 b7:3 - | b6:0.5 b6:0.5 b6 5 b3 b6:2 1':2 | 7 5 4 2 5:3 -`,
          gui: `-:8 | -:8 | -:8 | -:6 1:0.5 1:0.5 1 | -:8 | -:8 | -:8 | -:8`,
          groove: 'pedal', dyn: 0.85, golpe: 'X..x..x. X..xx.x.',
        },
        N2: {
          chords: '6 b4M 6 3M 6 b4M 2 5',
          lead: `6:3 5 3:3 6 | 1':3 6 b4:3 - | 6:1.5 5:0.5 3 5 6:2 1':2 | 7:3 6 #5:3 - |
            1':3 7 6:2 3:2 | b4:1.5 6:0.5 1' 2' 1':2 6:2 | 4:1.5 5:0.5 6 1' 2':3 1' | 7:2 6 4 5:3 -`,
          leadAlt: `6:3 5 3:3 6 | 1':3 6 b4:3 - | 3:1.5 2:0.5 1 3 6:2 3:2 | 7:2 #5:2 3:3 -
            | -:2 1':2 7:2 6:2 | 1' 6 b4 6 2' 1' 6:2 | 4:1.5 6:0.5 2':2 1' 6 4:2 | 7:2 6 4 5:3 -`,
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..x.',
        },
        A: { ...RODA, groove: 'sincopa', dyn: [0.68, 0.8] },
        // A toca: cai tudo e fica um pingo que não muda; o baixo desce por meios-tons e a banda volta por cima dele.
        Toca: {
          chords: '1 1.7 1.b7 b4M.6 b6M 1.5 5sus 5',
          lead: `5 - 5 4 5:2 -:2 | -:8 | 5 - 5 4 5 1' -:2 | -:4 6 5 6:2 |
            1':3 b7 1':4 | 5:2 1' 5 3:2 5:2 | 2':3 1' 5:2 1':2 | 7:2 6 4 5:3 -`,
          leadAlt: `5 - 5 4 5:2 -:2 | -:8 | 5 - 5 4 3 5 -:2 | -:4 1' 7 6:2 |
            b3:2 5 b7 1':4 | 1':3 5 3:2 5:2 | 1':3 2' 5:2 2':2 | 7:3 6 5:3 -`,
          gui: `1' 5 5 1' 5 5 1' 5 | 1' 5 5 1' 5 5 1' 5 | 1' 5 5 1' 5 5 1' 5 | 1' 5 5 1' 5 5 1' 5 |
            1' 5 5 1' 5 5 1' 5 | 1' 5 5 1' 5 5 1' 5 | 1' 5 5 1' 5 5 1' 5 | -:2 5 7 2' 5 7 2'`,
          groove: 'respiro', dyn: [0.2, 0.72],
        },
      },
      intro: [],
      form: ['N1', 'A', 'N2', 'Toca', 'N1', 'D'],
      grooves: { D: ['rasgueado', 'galope'] },
    },
    /** Musgo Traiçoeiro: o pulinho em menor, quase parado; passos na ponta do pé entre os montinhos. */
    moss: {
      mode: MUSGO, transpose: -2, tempo: 0.85,
      sections: {
        S1: {
          chords: '1 1 2 1 3 5 2 1',
          lead: `5:1.5 4:0.5 5 3 1:2 -:2 | -:4 5:1.5 4:0.5 5 - | 6:3 4 2:2 -:2 | -:4 3:2 1:2 |
            5:3 6 7:2 -:2 | 5:1.5 4:0.5 5:2 2:2 -:2 | 4:3 3 2:2 6,:2 | 1:5 -:3`,
          leadAlt: `5:1.5 4:0.5 5 3 1:2 -:2 | -:4 5:1.5 4:0.5 5 - | 4:3 3 2:2 -:2 | -:4 5:2 3:2
            | 7:3 6 5:2 -:2 | -:1 5 4 5 2:2 -:2 | 4:3 3 2:2 6,:2 | 1:5 -:3`,
          gui: `-:8 | 1 - 5, - -:4 | -:8 | 1 - 3 - -:4 | -:8 | -:8 | -:8 | -:8`,
          groove: 'respiro', dyn: 0.15,
        },
        S2: {
          chords: '1 2 1 2 3 2 5M 1',
          lead: `1 - 3 - 4 - 5 - | 6 - 5 - 4 - 2 - | 1 - 3 - 4 5 1' - | 6:2 4:2 2:3 - |
            5 - 6 - 7 - 1' - | 2' - 1' - 6 - 4 - | 5:1.5 4:0.5 3 2 #7,:3 - | 1:3 5, 1:2 -:2`,
          leadAlt: `1 - 3 - 4 - 5 - | 6 - 5 - 4 - 2 - | 5 - 3 - 4 3 1 - | 2:2 4:2 6:3 -
            | 7 - 5 - 6 - 3 - | 4 - 6 - 2' - 1' - | #7:1.5 6:0.5 5 4 2:3 - | 1:3 5, 1:2 -:2`,
          groove: 'lento', dyn: 0.35, golpe: '..x...x. ........',
        },
        S3: {
          chords: '1 7M 3 2 1 7M 5M 1',
          lead: `1:3 5 4:2 3:2 | 2:3 3 2:2 7,:2 | 5:3 6 5:2 3:2 | 4:3 3 2:3 - |
            -:1 1':2 5 6:2 5:2 | 7:3 5 b4:2 2:2 | 5:1.5 4:0.5 3 2 #7,:2 2:2 | 1:5 -:3`,
          leadAlt: `1:3 5 4:2 3:2 | 2:3 3 2:2 7,:2 | 3:3 5 1':2 5:2 | 6 4:3 2:3 -
            | -:2 5 6 5:2 3:2 | 2:3 3 b4:2 7:2 | 5:1.5 4:0.5 2 4 #7,:2 2:2 | 1:5 -:3`,
          groove: 'arpejo', dyn: [0.4, 0.56],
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
          leadAlt: `3 4 5:2 3 1 | 2 3 5:2 2 7, | 5 4 3:2 5 1' | 6:3 4 2 -
            | 1' 6 b4:2 5 6 | 5 3 1:2 3 5 | 6 5 4 2 5 7, | 1:2 5,:2 1:2`,
          groove: 'valsa', dyn: 0.6, golpe: 'X..... X...x.',
        },
        P2: {
          chords: '1 3 b4M 1 b3M 1 2 5',
          lead: `5:2 5:2 5:2 | 5:2 5:2 5:2 | 6:2 5 3 b4:2 | 1:4 -:2 | 5:2 5:2 5:2 | 5:2 5:2 5:2 | 6:2 5 4 2 4 | 5:4 -:2`,
          gui: `-:6 | -:6 | -:6 | -:4 5 5 | -:6 | -:6 | -:6 | -:6`,
          groove: 'respiro', dyn: 0.25, golpe: 'x.x.x. x.x.x. ...... ......',
        },
        P3: {
          chords: '6 6 2 2 b4M 1 2 5',
          lead: `6 3 6 1' 7 6 | 3:1.5 5:0.5 6:3 - | 6 2 4 6 5 4 | 2:1.5 3:0.5 4:3 - |
            - b4 6 1' 6 b4 | 5 3 5 1':2 5 | 4:1.5 5:0.5 6 4 2 4 | 5:4 -:2`,
          leadAlt: `6 3 6 1' 7 6 | 3:1.5 5:0.5 6:3 - | 4 2 4 6 1' 6 | 4:1.5 5:0.5 2:3 -
            | 1' 6 b4 6 5 b4 | 3 5 1' 3:2 1 | 6:1.5 5:0.5 4 6 5 4 | 7:4 -:2`,
          groove: ['pedal', 'rasgueado'], dyn: 0.9, golpe: 'X..x..',
        },
        P4: {
          chords: '1 b7M b4M 1 1 b7M 2/5 1',
          lead: `3:1.5 4:0.5 5 1' 5:2 | 2:1.5 3:0.5 b4 2 b7:2 | 6:1.5 5:0.5 b4 6 1':2 | 5:3 4 3 - |
            3:1.5 4:0.5 5 3' 1':2 | b7:1.5 6:0.5 5 b4 2:2 | 4 5 6 5 4 2 | 1:3 -:3`,
          leadAlt: `3:1.5 4:0.5 5 1' 5:2 | 2:1.5 3:0.5 b4 2 b7:2 | b4:1.5 5:0.5 6 b4 1':2 | 5 4 5 3:2 -
            | 3:1.5 4:0.5 5 3' 1':2 | b7 5 b7 2':2 b7 | 4 5 6 5 4 2 | 1:3 -:3`,
          lead2Alt: `1:1.5 2:0.5 3 5 3:2 | b7,:1.5 1:0.5 2 b7, b4:2 | 1:1.5 3:0.5 b4 1 6:2 | 3 2 3 1:2 -
            | 1:1.5 2:0.5 3 5 3:2 | b4 2 b4 b7:2 b4 | 2 3 4 2 2 7, | 5,:3 -:3`,
          lead2: `1:1.5 2:0.5 3 5 3:2 | b7,:1.5 1:0.5 2 b7, b4:2 | b4:1.5 3:0.5 1 b4 6:2 | 3:3 2 1 - |
            1:1.5 2:0.5 3 5 3:2 | b4:1.5 3:0.5 2 2 b7,:2 | 2 3 4 2 2 7, | 5,:3 -:3`, groove: 'sincopa', dyn: 0.75, golpe: 'X..x..',
        },
        // O gnomo mais velho puxa uma valsa no violão; a ocarina só comenta.
        P5: {
          chords: '6 3.5 b4M 1.3 2 6 b7M 5',
          lead: `-:6 | -:6 | -:6 | -:3 5 4 3 | -:6 | -:6 | -:6 | -:4 5 4`,
          leadAlt: `-:6 | -:6 | -:6 | -:4 1' 5 | -:6 | -:6 | -:6 | -:3 2 4 2`,
          gui: `6:1.5 7:0.5 1':2 3':2 | 3' 2' 7:4 | 6 b4' 3' 1':3 | 3':3 -:3
            | 4':1.5 3':0.5 2':2 6:2 | 1' 7 6:4 | b7 2' b4':2 3' 2' | 7:4 -:2`,
          groove: 'valsa', dyn: 0.35,
        },
      },
      intro: [],
      form: ['P1', 'P3', 'P2', 'P4', 'P5', 'P1', 'P3'],
    },
    /** Árvore do Rei Gnomo: marcha pomposa de rei pequeno, que vira rancor em Sol# menor. */
    gnomeking: {
      transpose: -4, tempo: 0.94,
      sections: {
        Q1: {
          chords: '1 b3M 1 2 b4M b6M 5 1',
          lead: `1:1.5 1:0.5 1:2 5:3 4 | 5:1.5 b4:0.5 b3:2 b3 b4 5 - | 1:1.5 1:0.5 1:2 5:2 1':2 | 6:3 5 4:3 - |
            b4:1.5 b4:0.5 b4:2 6:2 1':2 | 1':1.5 b7:0.5 b6:2 b3:3 - | 2:1.5 4:0.5 5:2 2:2 7:2 | 1':3 5 1:2 -:2`,
          leadAlt: `1:1.5 1:0.5 1:2 5:3 4 | 5:1.5 b4:0.5 b3:2 b3 b4 5 - | 1:1.5 1:0.5 1:2 3:2 5:2 | 4:1.5 3:0.5 2:2 6:3 -
            | b4:1.5 b4:0.5 b4:2 1':2 6:2 | b6:1.5 5:0.5 b3:2 1:3 - | 2:1.5 4:0.5 5:2 7:2 2':2 | 1':3 5 1:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5,:0.5 5,:0.5 5,`,
          groove: 'marcha', dyn: 0.75, golpe: 'X.x.X.x. X...X.xx',
        },
        Q2: {
          chords: '6 b7M 6 3M b4M b7M 3M 6',
          lead: `6,:1.5 7,:0.5 1 3 6:3 5 | b4:3 5 b4:2 2:2 | 3:1.5 2:0.5 1 3 6:2 1':2 | 7:3 6 #5:3 - |
            -:1 1':2 7 6:2 b4:2 | 2':3 1' b7:2 b4:2 | 3:1.5 #5:0.5 7:2 6 #5 3:2 | 6:5 -:3`,
          leadAlt: `6,:1.5 7,:0.5 1 3 6:3 5 | b4:3 5 b4:2 2:2 | 1:1.5 7,:0.5 6,:2 3:2 6:2 | #5 6 #5 6 7:3 -
            | -:1 b4 6 1' 6:2 b4:2 | b7:1.5 1':0.5 2':4 b4:2 | 7:1.5 #5:0.5 3:2 #5 6 7:2 | 6:5 -:3`,
          groove: ['galope', 'rasgueado'], dyn: [0.84, 1], golpe: 'X..x..x.',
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
            -:1 6:2 5 b4:2 6:2 | 5:3 3 1:3 - | b6:3 5 b4:2 b3:2 | 2:5 -:3`,
          leadAlt: `5:3 4 5:2 3:2 | 4:3 3 2:3 - | 3:3 2 1:2 5:2 | 5:4 b3:3 -
            | 6 1':3 6:2 b4:2 | 3:1.5 4:0.5 5 3 1:3 - | b6:2 1' b6 b3:4 | 2:5 -:3`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:5 2 4 5`,
          groove: 'campanella', dyn: 0.3,
        },
        A: { ...RODA, groove: 'lento', dyn: 0.35 },
        Y2: {
          chords: '1 b6M 1 b6M b3M/b6M b7M 1/5 5',
          lead: `3:3 - 5:0.5 4:0.5 5 3 - | b3:3 - b6:0.5 5:0.5 b6 b3 - | 5:3 - 1':0.5 7:0.5 1' 5 - | b6:3 - -:4 |
            5:3 b7 b6:2 b3:2 | b4:3 5 2:3 - | 5:3 4 3 7,:3 | 2:5 -:3`,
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
            -:1 1' b6 b3 1:2 b3:2 | b4 b7 b4 2 2:2 b4:2 | 4 6 2':1.5 1':0.5 6:2 4:2 | 5:3 4 5:2 -:2`,
          leadAlt: `1 3 5:1.5 4:0.5 5:2 3:2 | b3 5 b7:1.5 b6:0.5 5:2 b3:2 | 6 b4 6:1.5 1':0.5 6:2 b4:2 | 3:1.5 4:0.5 5 3 1:3 -
            | b3 b6 1' b6 b3:2 1:2 | b4 2 b4 b7 5:2 b4:2 | 6 4 2:1.5 4:0.5 6:2 2':2 | 7:3 6 5:2 -:2`,
          groove: 'sincopa', dyn: 0.8, golpe: 'X..x..x.',
        },
        X2: {
          chords: '6 6 b4M.6 b4M.6 6 6 2 5',
          lead: `6,:2 - 1 3:3 - | -:4 3 2 1 6, | b4:2 - 6 1':3 - | -:4 6 5 b4 1 |
            6,:2 - 1 6:3 5 | 3:3 5 3:3 - | 4 5 6 4 2:2 4:2 | 5:1.5 4:0.5 5 6 7:2 -:2`,
          leadAlt: `6,:2 - 1 3:3 - | -:4 3 2 1 6, | 6:2 - b4 1:3 - | -:4 6 5 b4 1
            | 6,:2 - 3 1':3 6 | 3:1.5 5:0.5 3:2 6,:3 - | 6 5 4 2 4:2 6:2 | 5:1.5 4:0.5 5 6 7:2 -:2`,
          gui: `-:8 | 3:2 6,:2 -:4 | -:8 | b4:2 1:2 -:4 | -:8 | -:8 | -:8 | -:8`,
          groove: 'pedal', dyn: 0.6, golpe: 'X....... ......xx',
        },
        // Porta: o gesto das masmorras (salto ao b6, cai no 5) e o compasso calado que o violão responde.
        Porta: {
          chords: 'b6M.1/1 1 b2M.1 5',
          lead: `1 b6:3 5:2 -:2 | -:8 | b2 b6:3 b4:2 -:2 | -:8`,
          gui: `-:8 | -:1 5 4 3 1:4 | -:8 | -:1 5 4 2 7,:2 5,:2`,
          groove: 'respiro', dyn: [0.35, 0.5], golpe: 'X....... ......xx',
        },
      },
      intro: ['Porta'],
      form: ['X1', 'X2', 'A3', 'C', 'X1', 'D'],
      grooves: { C: 'tremolo' },
    },
  },
};
