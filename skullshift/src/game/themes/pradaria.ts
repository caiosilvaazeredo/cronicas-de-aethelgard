import { MIXO, PHRYG_DOM, type Section, type Theme } from '../score';

// Tema grave: o mesmo motivo a partir do 5 de baixo (tônica de Dó4 a Mi4).
const T: Section = {
  chords: '1 4 7 5 1 4 5/7 1',
  lead: '5,:1.5 6,:0.5 1 3:3 2 1 | 4:3 3 1:2 6,:2 | 7,:1.5 1:0.5 2 4:3 2 7, | 2:4 5,:2 -:2 | 5,:1.5 6,:0.5 1 5:3 4 3 | 6:3 5 4:2 1:2 | 2:2 5, 7, 4:2 2 7, | 1:5 -:3',
  groove: 'arpejo', dyn: 0.55,
};
// Horizonte grave: parte do 6 menor.
const S: Section = {
  chords: '6 4 1 5 6 b3M 4 5',
  lead: '3:4 2 1 6,:2 | 4:3 3 1:4 | 5:4 4 3 1:2 | 2:5 -:3 | 3:2 5 6 5:2 3:2 | 7:3 6 5:2 b3:2 | 4:2 1 4 6:3 5 | 5:3 4 2:3 -',
  groove: 'lento', dyn: 0.42,
};

/**
 * Pradaria dos Ossos: canção de estrada em mixolídio, com sombra de dórico (b3, b6) quando os gnolls caçam.
 * Motivo do mundo: 1 e-2 3 5—— (pontuada, colcheia, nota longa). Volta em todas as fases: invertido no
 * cemitério, em valsa na fazenda, com cor de deserto na caravana.
 * No mixolídio daqui, o acorde "7" já é o b7 maior.
 */
export const PRADARIA: Theme = {
  meter: 4,
  bpm: 108,
  root: 43,
  mode: MIXO,
  intro: ['V'],
  sections: {
    // Tema na região média (tônica de Fá3 a Si3).
    A: {
      chords: '1 7 4 5 1 7 4/5 1',
      lead: "1:1.5 2:0.5 3 5:3 3 2 | 4:3 3 2:4 | 1:1.5 2:0.5 4 6 1':3 7 | 5:3 4 2:4 | 3:1.5 4:0.5 5 1':3 7 5 | 4':3 3' 2':2 7:2 | 1':2 6 1' 5:2 4 2 | 1:5 -:3",
      groove: 'alternado', dyn: 0.55,
    },
    // Volta do tema: duas ocarinas e a sombra do b3 no ponto alto.
    A2: {
      chords: '1 7 4 5 1 b3M 4/7 1',
      lead: "1:1.5 2:0.5 3 5:3 3 5 | 4:1.5 5:0.5 4 2:3 4 5 | 6:1.5 5:0.5 6 1':3 2' 1' | 7:3 6 5:2 -:2 | 3:1.5 4:0.5 5 3':2 2' 1' 5 | b3':3 2' 1':2 7:2 | 6:1.5 5:0.5 4:2 2 4 7,:2 | 1:5 -:3",
      lead2: 'tercas', groove: ['sincopa', 'alternado'], dyn: 0.75, golpe: 'X..x..x.',
    },
    // Horizonte: parte do 2 menor, notas longas.
    B: {
      chords: '2 4 1 7 2 b3M 4 5',
      lead: "6:1.5 1':0.5 2':4 1' 6 | 1':3 6 4:4 | 3':4 2':2 1':2 | 2':3 1' 7:2 -:2 | 2':1.5 3':0.5 4' 3' 2':2 6:2 | 5':3 4' b3':4 | 4':2 b3' 1' 6:2 1':2 | 2':4 5:2 -:2",
      groove: 'arpejo', dyn: 0.6,
    },
    // Uivo: a caça em menor; a segunda ocarina é o bando respondendo.
    U: {
      chords: '1m 4 1m 7 1m b3M 4 5M',
      lead: "^5:4 4 b3 1:2 | 4:3 6 4:2 -:2 | 5:1.5 6:0.5 7 1':3 7 5 | 4:4 2:2 -:2 | ^1':4 7 5 4:2 | b3':3 2' 7:2 5:2 | 6:1.5 5:0.5 4 6 1':3 2' | 2':3 1' 5:2 -:2",
      lead2: '-:8 | -:6 4 5 | -:8 | -:5 2 4 5 | -:8 | -:8 | -:8 | -:6 2 4',
      groove: 'pedal', dyn: 0.8,
    },
    // Só violão.
    V: { chords: '1m 4 b3M/7 5sus', lead: '', groove: ['campanella', 'arpejo'], dyn: 0.35 },
    T,
    S,
    // Uivo grave.
    UL: {
      chords: '1m 4 1m 7 1m b3M 4 5M',
      lead: "^1:4 7, 5, 1:2 | 4:3 b3 1:2 -:2 | 1:1.5 2:0.5 b3 5:3 4 b3 | 4:4 2:2 -:2 | ^5:4 4 b3 1:2 | 7:3 6 5:2 b3:2 | 4:1.5 5:0.5 6 1':3 6 4 | 5:4 2 -:3",
      lead2: '-:8 | -:6 1 2 | -:8 | -:5 7, 2 4 | -:8 | -:8 | -:8 | -:5 5,:1.5 6,:0.5 7,',
      groove: 'pedal', dyn: 0.75,
    },
  },
  form: ['A', 'B', 'A2', 'U', 'V'],

  levels: {
    // Estrada dos Ossos: apresenta o tema; o osso-bumerangue vai e volta na melodia.
    road: {
      sections: {
        R: {
          chords: '4 1 7 4 4 1 2 5',
          lead: "6:1.5 1':0.5 2' 4':3 2' 1' | 3':2 1' 5 3:4 | 4:1.5 5:0.5 7 2':3 7 5 | 6:4 -:1 5 6 7 | 1':2 6 1' 4':3 2' | 3':1.5 2':0.5 1' 5:3 3 5 | 6:2 4 6 2':3 1' | 2':2 7 5:3 -:2",
          groove: 'alternado', dyn: 0.65,
        },
      },
      form: ['A', 'R', 'A2', 'B', 'U', 'A2', 'V'],
    },
    // Oficina da Chave: engrenagem com pausas, leve para pensar.
    key1: {
      transpose: 5, tempo: 0.92,
      sections: {
        K: {
          chords: '1 1/4 7 4 1 2 4/5 1',
          lead: '1 - 3 - 5:2 3 1 | 5 - 3 1 6:2 4:2 | 4 - 2 - 7:2 5 4 | 6:3 5 4:2 -:2 | 1 - 3 - 5:2 6 7 | 6:2 4 2 4:3 5 | 6 - 4 6 5:2 2:2 | 1:1.5 2:0.5 3 1:3 -:2',
          groove: 'alternado', dyn: 0.35, golpe: '..x...x.',
        },
      },
      form: ['T', 'K', 'S', 'K', 'T', 'V'],
    },
    // Estouro da Manada: longe, perto, por cima de você. Galope sem parar.
    stampede: {
      transpose: 2, tempo: 1.18, intro: [],
      sections: {
        E0: { chords: '1m 7 4 1m', lead: '5:6 -:2 | 4:6 -:2 | 6:2 5 4 6:4 | 5:6 -:2', groove: 'pedal', dyn: 0.3, golpe: 'X.xxX.xx' },
        E1: {
          chords: '1m 1m 7 7 b3M b3M 4 5M',
          lead: "1:1.5 2:0.5 b3 5:2 5 4 b3 | 1:3 5 4 b3 2 7, | 7,:1.5 1:0.5 2 4:2 4 5 4 | 2:4 -:2 2 4 | 5:1.5 6:0.5 7 b3':2 b3' 2' 7 | 5:3 7 b3':2 2':2 | 1':1.5 2':0.5 4' 1':2 6 5 4 | 5:3 2 5:2 -:2",
          groove: 'galope', dyn: 0.9, golpe: 'X.xxX.xx',
        },
      },
      form: ['E0', 'A', 'E1', 'B', 'A2', 'E1'],
      grooves: { A: 'galope', A2: 'rasgueado', B: 'galope' },
    },
    // Corrida e tiro: rajadas de notas repetidas.
    gun1: {
      transpose: -5, tempo: 1.15, intro: [],
      sections: {
        T: { ...T, groove: 'galope', dyn: 0.8 },
        S: { ...S, groove: 'sincopa', dyn: 0.6 },
        G: {
          chords: '1 1 7 7 4 4 1m 5M',
          lead: "1 1 1 3 5:2 3 1 | 5:3 6 5:2 3:2 | 7, 7, 7, 2 4:2 2 7, | 4:3 5 4:2 2:2 | 4 4 4 6 1':2 6 4 | 1':3 7 6:2 4:2 | 5:1.5 6:0.5 7 5:2 4 b3:2 | 2:3 5 2:2 -:2",
          groove: 'rasgueado', dyn: 0.9, golpe: 'X..x..x.',
        },
      },
      form: ['T', 'G', 'S', 'G', 'UL', 'T'],
      grooves: { UL: 'galope' },
    },
    // Cemitério de Ossos: lápides em menor; as rochas são o motivo rolando ladeira abaixo.
    boneyard: {
      transpose: -3, tempo: 0.9,
      sections: {
        O: {
          chords: '1m 5 b6M 4 1m 7 b3M/4 5M',
          lead: '5,:3 1 b3:4 | 2:3 1 7,:4 | 1:3 b3 b6:3 5 | 4:3 b3 1:2 -:2 | 1:1.5 2:0.5 b3 5:3 4 b3 | 4:3 2 7,:2 1 2 | b3:2 5:2 4:2 1:2 | 2:2 #7,:2 5,:2 -:2',
          groove: ['lento', 'arpejo'], dyn: 0.4, golpe: 'x.xx.... ........',
        },
        O2: {
          chords: '1m 7 b6M 5M 1m 7 b6M/7 1m',
          lead: "5:1.5 4:0.5 b3 1:3 5, 7, | 4:1.5 b3:0.5 2 7,:3 5, 6, | b3:1.5 2:0.5 1 b6,:3 1 b3 | 2:3 5, #7,:2 2:2 | 1':1.5 7:0.5 5 b3:3 4 5 | 4:1.5 5:0.5 7 4:3 2 7, | 1:2 b3 b6 4:2 2:2 | 1:5 -:3",
          groove: 'marcha', dyn: 0.7, golpe: 'X..x..X.',
        },
      },
      form: ['O', 'O2', 'T', 'UL', 'O', 'O2'],
    },
    // Fazenda dos Gnolls: valsa de quintal; as ovelhas pulam em P2.
    farm: {
      transpose: -2, tempo: 0.9, meter: 3, intro: [],
      sections: {
        P1: {
          chords: '1 4 1 5 6 4 7 1',
          lead: "1:1.5 2:0.5 3 5:3 | 6:2 5 4:3 | 3:1.5 4:0.5 5 1':3 | 7:2 5:4 | 1':2 3' 2' 1':2 | 4':3 2' 1':2 | 2':2 7 4 2:2 | 1:4 -:2",
          groove: 'valsa', dyn: 0.45,
        },
        P1b: {
          chords: '1 4 6 5 2 4 5M 1',
          lead: "1:1.5 2:0.5 3 5:3 | 6:2 1' 6:3 | 3':1.5 2':0.5 1' 6:3 | 7:2 5:4 | 4':2 2' 1' 6:2 | 1':3 6 4:2 | 5:2 #7 2' 5:2 | 1':4 -:2",
          lead2: 'tercas', groove: 'arpejo', dyn: 0.55,
        },
        P2: {
          chords: '4 1 2 5 4 1 5M 1',
          lead: "6 - 6 5 4:2 | 5 - 5 3 1:2 | 4:1.5 5:0.5 6 2':3 | ^7:3 5 -:2 | 1' - 1' 2' 1':2 | 3':2 1' 5 3:2 | 2:2 4 5 #7:2 | 1':3 -:3",
          groove: 'valsa', dyn: 0.4, golpe: '...x.x',
        },
        P3: {
          chords: '6 1 4 1 6 b3M 7 5',
          lead: "3':4 1':2 | 5:5 - | 6:2 1' 4':3 | 3':4 -:2 | 1':4 6:2 | 7:3 b3' 2':2 | 2':2 1' 7 4:2 | 5:4 -:2",
          groove: 'lento', dyn: 0.3,
        },
      },
      form: ['P1', 'P2', 'P1b', 'P3', 'P2', 'P1'],
    },
    // Capim Alto: frases curtas que param de repente; X2 é o bote.
    tallgrass: {
      transpose: -5, tempo: 0.87, intro: [],
      sections: {
        X: {
          chords: '1m 1m 7 1m b6M b6M 4 5M',
          lead: "-:2 5, 1 b3:2 2:2 | 1:3 -:5 | -:2 7, 2 4:2 2:2 | 1:2 5 -:5 | b3:4 4 b3 1:2 | b6:3 5 b3:2 -:2 | -:2 4 5 6:2 1':2 | ^2:2 -:6",
          groove: 'respiro', dyn: 0.3, golpe: '........ .....xx.',
        },
        X2: {
          chords: '1m 7 b3M/4 5M',
          lead: '1:1.5 2:0.5 b3 5:3 b3 5 | 4:1.5 5:0.5 7 4:3 2 4 | 7:2 5 b3 6:2 4:2 | 5:2 5 5 2:2 -:2',
          groove: 'rasgueado', dyn: 0.85, golpe: 'X..x..x.',
        },
      },
      form: ['X', 'X2', 'T', 'X', 'UL', 'X2', 'S'],
      grooves: { T: 'lento' },
    },
    // Caravana: frígio dominante, camelos e chicote.
    caravan: {
      transpose: 4, tempo: 1.15, mode: PHRYG_DOM, intro: [],
      sections: {
        Q1: {
          chords: '1 2 1 7 1 2 4/2 1',
          lead: "1:1.5 2:0.5 3 5:3 3 2 | 4:3 3 2:4 | 1:1.5 2:0.5 3 5 1':3 7 | 7:2 6 5 4:2 2:2 | 3:1.5 4:0.5 5 1':3 7 6 | 2':3 1' 6:2 4:2 | 4:2 5 6 4:2 2:2 | 1:5 -:3",
          groove: 'marcha', dyn: 0.65, golpe: 'X..x..x.',
        },
        Q1b: {
          chords: '1 2 1 7 1 2 4/2 1',
          lead: "1:1.5 2:0.5 3 5:3 3 5 | 6:1.5 5:0.5 4 2:3 3 4 | 5:1.5 6:0.5 7 1':2 2' 1' 7 | 7:3 5 4:2 -:2 | 3:1.5 4:0.5 5 3':2 2' 1' 5 | 2':3 1' 6:2 4:2 | 6:2 4 5 2:2 3 2 | 1:5 -:3",
          lead2: 'tercas', groove: 'galope', dyn: 0.85, golpe: 'X..x..x.',
        },
        Q2: {
          chords: '1 1 2 2 4 4 2 1',
          lead: "3 3 3 4 5:2 4 3 | 1:3 3 5:4 | 4 4 4 5 6:2 5 4 | 2:3 4 6:4 | 1' 1' 1' 2' 1':2 6 4 | 6:3 1' 4:4 | 6:1.5 5:0.5 4 2:3 4 2 | 3:4 5:2 -:2",
          groove: 'rasgueado', dyn: 0.95, golpe: 'X.xx..x.',
        },
        Q3: {
          chords: '4 7 4 1 4 6M 2 1',
          lead: "4:2 6:2 1':4 | 2':3 1' 7:4 | 6:3 5 4:2 6:2 | 5:5 -:3 | 4:1.5 5:0.5 6 1':3 2' 1' | 1':3 2' 1':2 6:2 | 2':2 1' 6 4:2 2:2 | 3:3 2 1:2 -:2",
          groove: 'tremolo', dyn: 0.5,
        },
      },
      form: ['Q1', 'Q2', 'Q1b', 'Q3', 'Q2', 'Q1b'],
    },
    // Moinhos do Vento: rajada que sobe e plana; as pás giram em 3+3+2.
    windmill: {
      transpose: 2,
      sections: {
        W: {
          chords: '1 7 4 1 b3M 7 4 5sus',
          lead: "1 3 5 1':5 | 7:3 5 4:4 | 4 6 1' 4':5 | 3':3 1' 5:4 | b3 5 7 b3':5 | 2':3 1' 7:2 4:2 | 6:1.5 5:0.5 4 1':3 2' 1' | 2':3 1' 5:2 -:2",
          groove: 'campanella', dyn: 0.6,
        },
        W2: {
          chords: '1 1 7 7 4 4 1 5',
          lead: "5:3 3:3 1:2 | 5:3 1':3 7:2 | 4:3 2:3 7,:2 | 4:3 7:3 5:2 | 6:3 4:3 1:2 | 6:3 1':3 4':2 | 3':3 2':3 1':2 | 5:5 -:3",
          groove: 'arpejo', dyn: 0.4,
        },
      },
      form: ['W', 'A', 'W2', 'B', 'W', 'A2'],
      grooves: { B: 'tremolo' },
    },
    // Rei Gnoll: salta (oitavas quebradas), uiva e joga o tronco.
    gnollking: {
      transpose: 5, tempo: 1.18, intro: [],
      sections: {
        T: { ...T, lead2: 'tercas', groove: 'rasgueado', dyn: 0.85, golpe: 'X..x..x.' },
        N: {
          chords: '1m 1m b6M 7 1m b2M 4m 5M',
          lead: "1:1.5 1:0.5 5 1:2 b3 2 1 | 5:1.5 4:0.5 b3 1:3 -:2 | 1:1.5 1:0.5 b6 1:2 b3 4 b3 | 2:1.5 4:0.5 7 4:3 -:2 | 5:1.5 5:0.5 1' 5:2 7 6 5 | b6:3 5 4:2 b2:2 | 4:1.5 5:0.5 b6 1':3 7 b6 | 5:3 #7 5:2 -:2",
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..X.',
        },
        N2: {
          chords: '1m b2M 1m b2M b3M 4 b6M 5M',
          lead: "^5:6 4 b3 | 4:3 b2 4:2 b6:2 | ^1':6 7 5 | b6:4 4:2 -:2 | 7:3 5 b3:2 5:2 | 6:3 4 1':4 | b3':2 1' b6 1':2 b3':2 | 2':3 #7 5:2 -:2",
          groove: 'galope', dyn: 0.9, golpe: 'X.xxX.xx',
        },
      },
      form: ['N', 'UL', 'N2', 'T', 'N', 'N2'],
      grooves: { UL: 'galope' },
    },
    // O Despertar: o sino chama, os primeiros passos tropeçam e depois andam.
    p_vila: {
      transpose: -5, tempo: 0.87, intro: [],
      sections: {
        D1: {
          chords: '1 4 1 4 6 4 7 5sus',
          lead: '5:4 5,:4 | 4:3 3 1:4 | 5:4 6 5 3:2 | 4:5 -:3 | 3:2 2 1 6,:4 | 1:1.5 2:0.5 4 6:3 5 4 | 4:3 2 7,:2 2:2 | 2:5 -:3',
          groove: 'respiro', dyn: 0.25,
        },
        D2: {
          chords: '1 7 4 1 1 7 4/5 1',
          lead: "1:2 - 2 3:2 -:2 | 2:2 - 3 4:2 -:2 | 4:1.5 5:0.5 6 1':3 6 5 | 5:4 3:2 -:2 | 3:2 - 4 5:2 3:2 | 7:3 5 4:2 2:2 | 1 4 6:2 5:2 2:2 | 1:5 -:3",
          groove: 'alternado', dyn: 0.45,
        },
      },
      form: ['D1', 'T', 'D2', 'S', 'T', 'D2'],
    },
    // Sonho da Pradaria: o osso em arco; acordes de terça distante em tremolo.
    p_pradaria: {
      transpose: 3, tempo: 0.9,
      sections: {
        Z: {
          chords: '1 b3M 4 1 b6M b3M 7 5sus',
          lead: "1 3 5 1':3 5 3 | b3 5 7 b3':3 7 5 | 1':4 6:2 4:2 | 3:5 -:3 | 1 b3 b6 1':3 b6 b3 | 5:1.5 6:0.5 7 b3':3 2' 1' | 2':4 7:2 4:2 | 5:5 -:3",
          groove: 'tremolo', dyn: 0.4,
        },
      },
      form: ['Z', 'A', 'U', 'Z', 'B', 'V'],
      grooves: { A: 'arpejo', U: 'sincopa', B: 'campanella' },
    },
    // Vila dos Ossos: casa. Canção de porta aberta e uma roda miúda.
    vila: {
      transpose: 5, tempo: 0.87, intro: [],
      sections: {
        T: { ...T, groove: 'lento', dyn: 0.38 },
        L1: {
          chords: '1 4 1/6 5 4 1 2/5 1',
          lead: '3:3 2 1:2 5,:2 | 6,:3 1 4:2 3:2 | 5:3 4 3:2 1:2 | 2:5 -:3 | 4:1.5 5:0.5 6 4:3 3 1 | 3:3 2 1:2 3:2 | 2:2 4 3 2:2 7,:2 | 1:5 -:3',
          groove: 'arpejo', dyn: 0.3,
        },
        L2: {
          chords: '1 7 4 1 6 4 7 1',
          lead: "1 2 3:2 5:2 3:2 | 4 3 2:2 7,:2 2:2 | 1 2 4:2 6:2 5 4 | 3:3 2 1:2 -:2 | 3 5 6:2 5 3 1:2 | 4:1.5 5:0.5 6 1':3 6 4 | 7:2 5 4 2:2 4:2 | 1:5 -:3",
          groove: 'alternado', dyn: 0.4,
        },
      },
      form: ['L1', 'T', 'L2', 'S', 'L1', 'L2'],
    },
    // Empório: o mercador sorri, gingado e moedas.
    emporio: {
      transpose: -2, tempo: 0.93, intro: [],
      sections: {
        Y: {
          chords: '1 6 2 5M 1 b3M 4/7 1',
          lead: "5:1.5 6:0.5 5 3:2 5 1':2 | 1':3 7 6:2 3:2 | 4:1.5 5:0.5 4 2:2 4 6:2 | 5:3 #4 5:2 -:2 | 1':1.5 2':0.5 1' 5:2 1' 3':2 | b3':3 2' 7:2 5:2 | 6 5 4:2 7:2 5 4 | 3:2 1:4 -:2",
          groove: ['sincopa', 'arpejo'], dyn: 0.3,
        },
        Y2: {
          chords: '4 1 4 5 4 1 2M 5',
          lead: "6:2 1':2 4':4 | 3':3 2' 1':4 | 1':2 6 4 6:4 | 5:5 -:3 | 4':3 3' 1':2 6:2 | 1':3 5 3:4 | 2:2 #4 6 2':2 1':2 | 7:3 6 5:2 -:2",
          groove: 'arpejo', dyn: 0.35,
        },
      },
      form: ['Y', 'A', 'Y2', 'Y', 'B'],
      grooves: { A: 'arpejo', B: 'lento' },
    },
    // Masmorra e arena: grave, em menor, com b2 e b6 de ameaça.
    dungeon: {
      transpose: -1, tempo: 1.04, intro: [],
      sections: {
        J: {
          chords: '1m b6M 1m b2M 1m 7 b6M 5M',
          lead: "1:3 5:1.5 4:0.5 b3 2 1 | 1:3 b3 b6:4 | 5:3 1':1.5 7:0.5 5 4 b3 | 4:3 b2 4:2 -:2 | 5:1.5 6:0.5 7 1':3 7 5 | 4:3 5 7:2 2':2 | b3':3 1' b6:2 1':2 | #7:3 2' 5:2 -:2",
          groove: 'pedal', dyn: 0.75, golpe: 'X..x..x.',
        },
        J2: {
          chords: '4 1m 7 b3M 4 1m b6M 5',
          lead: "-:2 6:2 5 4 1':2 | 5:5 -:3 | -:2 4:2 5 7 4:2 | b3:5 -:3 | -:2 4 6 1':4 | 1':3 7 5:4 | b6:4 5 4 b3:2 | 2:5 -:3",
          groove: 'lento', dyn: 0.35,
        },
      },
      form: ['J', 'U', 'J2', 'A', 'J', 'U', 'J2'],
      grooves: { A: 'marcha', U: 'galope' },
    },
  },
};
