import { DORIAN, LYDIAN, PHRYG_DOM, type Section, type Theme } from '../score';

/**
 * Céu de Brasa: ilhas de nuvem num céu de fogo. Motivo do mundo, a rajada: três notas que giram e um
 * salto que fica pendurado no ar (`5 4 5 1':3 7:2`). O auge (C) é um eco do voo: `1:3 5:3 1':2`.
 */

// A: a rajada pergunta, sobe uma terça, e a resposta chega ao alto antes de pousar.
const A: Section = {
  chords: '1 4 7 3 1 3 5M 1',
  lead: `5 4 5 1':3 7:2 | 6:3 5 4:4 | 7 6 7 2':3 1':2 | 7:3 6 5:2 -:2
       | 5 4 5 1':3 2':2 | 3':3 2' 1':2 5:2 | 2':3 1' #7:2 5:2 | 1':5 -:3`,
  leadAlt: "5 4 5 1':3 7:2 | 6:3 5 4:4 | 7 1' 7 4':3 2':2 | 7:3 1' 5:2 -:2 | -:1 5 1' 5 3':3 2' | 5 7 1' 3':3 2':2 | 2':2 1' #7 5:2 2:2 | 1:5 -:3",
  gui: '-:8 | -:8 | -:8 | -:6 3 2 | -:8 | -:8 | -:8 | -:5 5, 6, #7,',
  groove: ['arpejo', 'alternado'],
  dyn: [0.48, 0.62],
};
// C: decola (eco do motivo de voo), com o b6 maior emprestado antes do ponto mais alto.
const C: Section = {
  chords: '1 7 3 4 b6M 7 5M 1',
  lead: "1:3 5:3 1':2 | 2':5 1' 7:2 | 3:3 7:3 3':2 | 1':4 7 6 -:2 | 1':3 3':3 1':2 | 4':5 3' 2':2 | #7:2 1' 2':3 5:2 | 1':2 5:2 1:3 -",
  leadAlt: "1:3 5:3 1':2 | 2':5 1' 7:2 | 5:3 7:3 3':2 | 4':4 1' 6 -:2 | 3':5 4' 3':2 | 4':3 3' 2':2 4':2 | 2':3 3' 2':2 #7:2 | 1':5 -:3",
  // Escrita à mão: a terça automática bateria F# com o Fá do b6 maior.
  lead2: "-:3 3:3 5:2 | 7:5 6 4:2 | -:3 5:3 7:2 | 6:4 4:2 -:2 | b6:3 1':3 b6:2 | 2':5 1' 7:2 | 5:3 #7:3 2:2 | 5:2 3:2 -:4",
  groove: 'galope',
  dyn: [0.86, 1],
  golpe: 'X..x..x.',
};

// ---- winds: a rajada em roda (3/4) ----
const V: Section = {
  chords: '1 1 4 4 7 7 3 5M 1 1 4 4 b6M 7 5M 1',
  lead: `5 4 5 1':3 | 7:3 5:3 | 6 5 6 1':3 | 6:3 4:3 | 7 6 7 2':3 | 2' 1' 7 4:3 | 5 4 5 7:3 | #7:4 -:2
       | 5 4 5 1':3 | 1' 7 1' 3':3 | 4':3 3' 2' 1' | 6:4 5 4 | 1':2 7 b6:3 | 7:2 1' 2':3 | 2':2 1' #7:3 | 1':4 -:2`,
  leadAlt: "5 4 5 1':3 | 7:3 5:3 | 6 1' 6 4':3 | 1' 2' 1':2 6:2 | 7 4 7 2':3 | 2' 7 4:4 | 3 5 7 5:3 | #7:2 5:2 -:2 | -:1 5 4 5 1':2 | 3':2 2' 1':3 | 6 5 6 1':3 | 4':2 3' 1':3 | 3' 2' 1' b6:3 | 7:2 4 2':3 | 2' 1' #7 5:3 | 1:4 -:2",
  groove: 'valsa',
  dyn: [0.42, 0.62],
};

// ---- firewinds: a rajada quente (frígio maior) ----
const F1: Section = {
  chords: '1 2 1 2 4 7 2 1',
  lead: "5 4 5 1':3 7:2 | 6:3 5 4:4 | 5 6 5 3':3 1':2 | 2':2 1' 7 6:3 - | 4':3 3' 2':2 1':2 | 2':3 1' 7:2 4:2 | 6 5 6 2':3 7:2 | 1':5 -:3",
  leadAlt: "5 4 5 1':3 7:2 | 6:3 5 4:4 | 5 6 5 3':3 2':2 | 4':2 1' 6 4:3 - | 6 5 6 4':3 1':2 | 2' 1' 2' 7:3 4 5 | 6 4 6 7:3 2':2 | 1':5 -:3",
  groove: ['rasgueado', 'tremolo'],
  dyn: 0.7,
};

// ---- cloudcastle: a fanfarra dos diabretes ----
const K1: Section = {
  chords: '1 1 7 3 4 1 5M 1',
  lead: `1:3 1 3:2 5:2 | 1':4 7:2 5:2 | 4:3 4 5:2 7:2 | 5:5 -:3
       | 6:3 6 7:2 1':2 | 3':4 1':2 5:2 | #7:3 5 #7:2 2':2 | 1':5 -:3`,
  leadAlt: "1:3 1 3:2 5:2 | 1':4 7:2 5:2 | 7:3 7 1':2 2':2 | 3':5 -:3 | 4':3 4' 3':2 1':2 | 5:2 1':2 3':4 | 2':3 #7 5:2 #7:2 | 1':5 -:3",
  groove: 'marcha',
  dyn: 0.7,
  golpe: 'X...x.x.',
};

// ---- skykey: caixinha de música (lídio) ----
const Y1: Section = {
  chords: '1 2 1 5 6 2 5 1',
  lead: `5 4 5 1':3 7:2 | 6:4 -:4 | 5 4 5 3:3 1:2 | 2:4 -:4
       | 3 2 3 6:3 5:2 | 4:3 5 6:2 4:2 | 5:3 4 2:4 | 1:5 -:3`,
  leadAlt: "5 4 5 1':3 7:2 | 6:4 -:4 | 1' 7 1' 5:3 3:2 | 5:4 -:4 | 3':3 2' 1':2 6:2 | 4:3 5 6:2 2':2 | 7:3 5 2:4 | 1:5 -:3",
  gui: '-:8 | -:4 2 4 6:2 | -:8 | -:4 5, 7, 2:2 | -:8 | -:8 | -:8 | -:8',
  groove: 'arpejo',
  dyn: 0.35,
};

export const CEU: Theme = {
  meter: 4,
  bpm: 120,
  root: 45,
  mode: DORIAN,
  sections: {
    I: { chords: '1 4', lead: '', groove: 'campanella', dyn: 0.4 },
    A,
    // B: planar. Notas longas, região mais baixa, a partir do IV maior; o baixo desce 4 3 2 3.
    B: {
      chords: '4 1.3 7.2 3 4 2 5M 5M.#7',
      lead: `6:4 4:2 1:2 | 3:4 2 3 5:2 | 7:4 5:2 2:2 | 5:5 -:3
           | 6:3 7 1':4 | 6:2 7 6 4:4 | 2:2 5:2 #7:4 | ^2':3 1' #7:2 -:2`,
      leadAlt: "6:4 4:2 1:2 | 3:4 2 3 5:2 | 4:3 5 7:2 2':2 | 7 1' 5:4 -:2 | 1':4 6:2 4:2 | 6:3 1' 2':4 | 5:2 #7 1' 2':4 | #7:6 -:2",
      gui: '-:8 | -:8 | -:8 | -:5 1 2 3 | -:8 | -:8 | -:8 | -:8',
      groove: 'campanella',
      dyn: [0.34, 0.5],
    },
    // A2: a rajada volta com outra voz, e a resposta passa pelo b6 maior antes de pousar.
    A2: {
      chords: '1 4 7 3 b6M 7 5M 1',
      lead: "5 4 5 1':3 7:2 | 6:3 5 4:4 | 7 6 7 2':3 1':2 | 7:3 6 5:2 -:2 | 1':3 b6 1':2 3':2 | 2' 1' 2' 4':3 2':2 | 2':2 #7 1' 2':2 5:2 | 1':2 5 4 5:2 -:2",
      leadAlt: "5 4 5 1':3 7:2 | 6:3 5 4:4 | 7 6 7 4':3 3':2 | 3':3 2' 7:2 -:2 | b6:2 7 1' 3':2 1':2 | 2':3 4' 3' 2' 1' 7 | #7:2 5 #7 2':2 5:2 | 1':3 5 1:2 -:2",
      lead2: 'tercas',
      groove: ['alternado', 'tremolo'],
      dyn: [0.64, 0.8],
    },
    C,
    // D: o vazio entre as ilhas. O violão canta a rajada; a ocarina só responde de longe.
    D: { chords: '1 4 3 7 b6M 3/7 2 5M', lead: '-:8 | -:8 | -:8 | -:4 2 4 7:2 | -:8 | -:8 | -:8 | -:4 2 5 #7:2', leadAlt: "-:8 | -:8 | -:8 | -:4 7 2' 4:2 | -:8 | -:8 | -:8 | -:4 #7 2' 5:2", gui: "5' 4' 5' 1'':3 7':2 | 6':3 5' 4':4 | 5':2 3':2 5':2 7':2 | 4':2 2':2 -:4 | 1'':3 b6' 3':4 | 5':3 3' 4':2 2':2 | 4':3 6' 2':4 | 5':2 #7':2 -:4", groove: 'campanella', dyn: [0.38, 0.22] },
  },
  intro: ['I'],
  form: ['A', 'B', 'A2', 'C', 'D'],
  levels: {
    // Santuário das Nuvens: chamado e eco, como sino longe; depois o céu se abre.
    sky: {
      tempo: 0.94,
      sections: {
        S: {
          chords: '1 1.3 4 4.6 3 7.2 4 5',
          lead: `1':3 5:5 | -:4 3:2 5:2 | 6:3 4:5 | -:4 1':2 6:2 | 7:3 5 3:4 | 2:3 3 4:4 | 6:2 5 4 3:2 4:2 | 5:6 -:2`,
          leadAlt: "1':3 5:5 | -:4 3:2 5:2 | 6:3 1':5 | -:4 4:2 6:2 | 7:3 5 3':4 | 2':3 1' 7:4 | 6:2 4 6 1':2 6:2 | 5:2 7:4 -:2",
          lead2: '-:8 | 5:3 3 -:4 | -:8 | 6:3 4 -:4 | -:8 | -:8 | -:8 | -:8',
          groove: ['respiro', 'lento'],
          dyn: [0.26, 0.42],
        },
      },
      // Duas subidas por volta; o D se desfaz e o sino do S recomeça do quase nada.
      intro: [],
      form: ['S', 'A', 'C', 'B', 'A2', 'D'],
      grooves: { A: 'arpejo', B: 'lento' },
    },
    // Nuvens de Brasa: a melodia pisa e o chão some (nota, buraco, nota), sempre correndo.
    emberclouds: {
      transpose: 2,
      tempo: 1.08,
      sections: {
        N: {
          chords: '1 7 1 4 3 7 b6M 5M',
          lead: `1 - 3 - 5 - 1':2 | 7 - 5 - 4 - 2:2 | 3 - 5 - 1' - 7:2 | 6:3 5 4:2 -:2
               | 3' - 2' 1' 7:2 5:2 | 2' - 1' 7 4:2 2:2 | 1 3 b6 1':5 | #7:3 1' 5:2 -:2`,
          leadAlt: "1 - 3 - 5 - 1':2 | 7 - 5 - 4 - 2:2 | 5 - 1' - 3' - 2':2 | 6 - 1' - 4:2 -:2 | 3' - 5 7 3':2 2':2 | 4' - 2' 7 4:2 7:2 | b6 1' 3' 1':5 | 2':3 1' #7:2 -:2",
          groove: ['sincopa', 'alternado'],
          dyn: 0.6,
        },
        N2: {
          chords: '4.1 1 4.1 1 2 4 5sus 5M',
          lead: "6 5 4 6:2 1':3 | 7 6 5 3:5 | 4 5 6 1':2 3':3 | 1' 7 5 3:4 - | 2 4 6 2':2 4':3 | 1' 7 6 4:5 | 2' 1' 2' 5:5 | #7:4 -:4",
          leadAlt: "6 5 4 6:2 1':3 | 7 6 5 3:5 | 6 1' 4' 3':2 1':3 | 3' 2' 1' 5:4 - | 4 6 2' 4':2 2':3 | 4' 3' 1' 6:5 | 5 1' 2' 5:5 | 2:4 -:4",
          groove: 'pedal',
          dyn: 0.75,
        },
      },
      intro: [],
      form: ['N', 'A', 'C', 'B', 'N', 'N2'],
      grooves: { A: 'sincopa', B: 'tremolo' },
    },
    // Correntes do Céu: valsa rodopiando; V2 plana, V3 é o vento levando para cima.
    winds: {
      meter: 3,
      tempo: 1.2,
      sections: {
        V,
        V2: {
          chords: '4 4 1 1 2 2 5M 5M 4 4 3 3 7 7 5M 5M',
          lead: `4:6 | 6:3 1':3 | 5:6 | 3:3 5:3 | 6:4 5 4 | 2:3 4:3 | 2:2 3 2:3 | #7,:4 -:2
               | 4:6 | 6:3 1':3 | 3':5 2' | 7:3 5:3 | 2':5 1' | 7:3 4:3 | 5:3 2':3 | #7:4 -:2`,
          leadAlt: "4:6 | 6:3 1':3 | 5:6 | 3:3 1:3 | 4:4 5 6 | 2':3 6:3 | 5:2 4 2:3 | 5:4 -:2 | 6:6 | 4:3 1':3 | 7:5 1' | 3':3 7:3 | 4':5 3' | 2':3 7:3 | #7:3 2':3 | 5:4 -:2",
          groove: 'campanella',
          dyn: 0.4,
        },
        // Vb: a mesma cabeça de V, outra resposta; o b6 vira IV, mais claro, com a 2ª voz.
        Vb: {
          chords: V.chords.replace('b6M', '4'),
          lead: `5 4 5 1':3 | 7:3 5:3 | 1' 7 1' 4':3 | 4' 3' 1':2 6:2 | 7 6 7 2':3 | 4' 3' 2' 7:3 | 5:2 7 3':3 | 2':4 -:2
               | -:1 5 1' 3':3 | 1':2 5:4 | 6:2 1' 4':3 | 1' 7 6 4:3 | 1':2 4' 6:3 | 2' 1' 7 4:3 | 5 #7 2' #7:3 | 1':4 -:2`,
          leadAlt: `5 4 5 1':3 | 7:3 5:3 | 6 4 6 1':3 | 4':2 3' 1':3 | 2':2 7 4:3 | 7 1' 2' 4':3 | 3':2 5 7:3 | 5:4 -:2
               | 5 1' 5 3':3 | 1' 7 5 1':3 | 4':3 1':3 | 6:2 1' 4:3 | 4' 1' 6 1':3 | 7 2' 7 4':3 | 2':2 #7 5:3 | 1':4 -:2`,
          lead2: 'tercas',
          groove: ['valsa', 'tremolo'],
          dyn: 0.7,
        },
        V3: {
          chords: '1 1 3 3 4 4 7 7 b6M b6M 7 7 1 4 5M 1',
          lead: `1:3 5:3 | 1':5 7 | 3:3 7:3 | 3':5 2' | 4:3 6:3 | 1':5 7 | 2':3 7:3 | 4:2 5 7:3
               | 1':2 7 1':3 | 3':3 1':3 | 2':2 1' 2':3 | 4':3 2':3 | 3':2 2' 1':3 | 6:3 1':3 | #7:2 1' 2':3 | 1':4 -:2`,
          leadAlt: "1:3 5:3 | 1':5 7 | 5:3 7:3 | 3':5 4' | 4':3 1':3 | 6:5 1' | 2':3 4':3 | 4':2 3' 2':2 - | 1':2 b6 3':3 | 1':3 b6:3 | 7:2 1' 2':3 | 4':2 3' 2':3 | 3':2 4' 3':3 | 1':3 4':3 | 2':2 1' #7:3 | 1':4 -:2",
          groove: 'galope',
          dyn: 0.9,
          golpe: 'X..x..',
        },
        V4: { chords: '1 1.7 4.6 b6M 1.5 4 2 5M', lead: '', groove: 'campanella', dyn: 0.3 },
      },
      intro: [],
      form: ['V', 'V2', 'V3', 'Vb', 'V4'],
    },
    // Chuva de Meteoros: aviso no alto e queda em arpejo; M2 são as fagulhas antes do estrondo.
    meteor: {
      transpose: -2,
      tempo: 1.05,
      sections: {
        M: {
          chords: '1 1 b2M 1 4 b6M 5sus 5M',
          lead: "1':4 5 3 1:2 | -:2 1 2 3:2 5:2 | b2':3 1' b6:2 4:2 | 5:5 -:3 | 4':3 1' 6 4:3 | 3':3 1' b6 3:3 | 2':3 1' 5 2:3 | 5 5 #7 2':2 #7:2 -",
          leadAlt: "1':4 5 3 1:2 | -:2 1 2 3:2 5:2 | 4':3 b2' b6:2 4:2 | 3:5 -:3 | 6:3 1' 4':3 1' | b6:3 1' 3' b6:3 | 5 1' 2' 1' 5:4 | 2' #7 5 #7:4 -",
          groove: 'pedal',
          dyn: 0.8,
          golpe: 'X....... X...x...',
        },
        M2: {
          chords: '1 4.1 1 4.1 b6M 7 4 5M',
          lead: "5 1' 5 -:5 | 6 1' 6 -:5 | 5 3' 5 -:5 | 6 1' 6 4:4 - | b6 1' 3' 1':5 | 7 2' 4' 2':5 | 6 1' 4' 1':5 | 2':2 #7:2 5:3 -",
          leadAlt: "5 1' 5 -:5 | 6 1' 6 -:5 | 1' 3' 1' -:5 | 1' 4' 1' 6:4 - | 3' 1' b6 1':5 | 4' 2' 7 2':5 | 4 6 1' 4':5 | #7:2 2':2 5:3 -",
          gui: "-:8 | -:4 1' 6 4:2 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8",
          groove: 'tremolo',
          dyn: [0.25, 0.55],
        },
      },
      intro: [],
      form: ['M2', 'M', 'C', 'A', 'M2', 'M', 'D'],
      grooves: { A: ['pedal', 'arpejo'], C: 'rasgueado' },
    },
    // Tiro no Céu de Brasa: a rajada vira rajada de tiro (nota repetida), galope sem parar.
    embergun: {
      transpose: 2,
      tempo: 1.17,
      sections: {
        G1: {
          chords: '1 1 7 7 b6M 7 2 5M',
          lead: "5 5 5 1':3 7:2 | 5:2 3 4 5:2 -:2 | 7 7 7 2':3 1':2 | 7:2 4 5 7:2 -:2 | 1' 1' 1' 3':3 2':2 | 2' 2' 2' 4':3 3':2 | 2':2 1' 6 4:2 6:2 | #7:4 -:4",
          leadAlt: "5 5 5 1':3 7:2 | 5:2 3 4 5:2 -:2 | 2' 2' 2' 4':3 2':2 | 7:2 1' 2' 4:2 -:2 | 3' 3' 3' 1':3 b6:2 | 4' 4' 4' 2':3 7:2 | 6:2 4 6 2':2 1':2 | #7:4 -:4",
          gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:4 5 4 2 #7,',
          groove: ['rasgueado', 'galope'],
          dyn: 0.85,
          golpe: 'X..x..x.',
        },
        G2: {
          chords: '4 4 1 1 2 7 5sus 5M',
          lead: "4:3 6:3 1':2 | 6:3 5 4:4 | 3:3 5:3 1':2 | 5:3 4 3:3 - | 4:3 6:3 2':2 | 4':3 2' 7:4 | 5 1' 2':2 4' 2' 1':2 | #7:5 -:3",
          leadAlt: "4:3 6:3 1':2 | 6:3 5 4:4 | 5:3 1':3 3':2 | 1' 7 5:5 - | 2':3 4' 2':2 6:2 | 7:3 2' 4':3 - | 5 1' 2':2 5 1' 2':2 | 2' 1' #7:4 -:2",
          groove: 'galope',
          dyn: 0.7,
        },
      },
      intro: [],
      form: ['G1', 'G2', 'A', 'C', 'G1', 'D'],
      grooves: { A: 'pedal', D: 'pedal' },
    },
    // Ventos de Fogo: flamenco no ar; F3 guarda o fôlego e o jato estoura para cima.
    firewinds: {
      mode: PHRYG_DOM,
      tempo: 1.1,
      sections: {
        F1,
        F2: {
          chords: '4 7M 6M 1 4 7 6M 5M',
          lead: "4:3 6:3 1':2 | 7:4 5:2 4:2 | 6:3 7 1':2 6:2 | 5:5 -:3 | 6:3 1':3 4':2 | 2':4 1' 7:3 | 1':2 b3' 1' 6:4 | #7:5 -:3",
          leadAlt: "4:3 6:3 1':2 | 7:4 5:2 4:2 | 1':3 b3' 1':2 6:2 | 3':5 -:3 | 4':3 1':3 6:2 | 7:2 2' 4' 2':4 | b3':2 1' 6 b3':4 | 5:5 -:3",
          groove: ['campanella', 'arpejo'],
          dyn: 0.45,
        },
        F3: {
          chords: '1 1 2 2 1 1 2 1',
          lead: `-:5 1 2 3 | 5:4 -:4 | -:5 4 5 6 | 2':4 -:4
               | -:5 5 1' 3' | 5':4 3':2 1':2 | 4':3 2' 6:4 | 5:6 -:2`,
          leadAlt: "-:5 1 2 3 | 5:4 -:4 | -:5 6 5 4 | 6:4 -:4 | -:5 3' 1' 5 | 3':4 4':2 5':2 | 4':3 2' 6 4 2:2 | 3:6 -:2",
          gui: '-:8 | -:4 5 4 3 1 | -:8 | -:4 6 4 2 1 | -:8 | -:8 | -:8 | -:8',
          groove: 'pedal',
          dyn: [0.4, 0.75],
          golpe: '.....xxx X.......',
        },
        // F1b: a volta ímpar de F1 (e vice-versa): a mesma rajada nunca responde igual duas vezes seguidas.
        F1b: { ...F1, chords: '1 2 1 2 4 7 4/7 1', lead: F1.leadAlt!, leadAlt: F1.lead, lead2: 'sextas', groove: 'galope', dyn: 0.9, golpe: 'X..x..x.' },
        F4: { chords: '4 b3M7/6M 4/b3M 2/1 4 7 2.1 1', lead: '', groove: ['rasgueado', 'campanella'], dyn: 0.35 },
      },
      intro: [],
      form: ['F1', 'F2', 'F3', 'F1b', 'F4'],
    },
    // Castelo nas Nuvens: marcha de guarda pontuada; K2 é o mosteiro atrás dos portões.
    cloudcastle: {
      transpose: 1,
      tempo: 0.93,
      sections: {
        K1,
        K2: {
          chords: 'b6M 3 4 1 b6M 7 5sus 5M',
          lead: `1':4 b6:2 1':2 | 7:4 5:4 | 6:4 4:2 6:2 | 5:6 -:2
               | 1':3 b6 1':2 3':2 | 4':4 3':2 2':2 | 1':4 5:4 | #7:4 -:4`,
          leadAlt: "1':4 b6:2 1':2 | 7:4 5:4 | 1':4 6:2 4:2 | 3:6 -:2 | 3':3 1' b6:2 1':2 | 2':4 4':2 2':2 | 5:4 1':4 | #7:4 -:4",
          gui: '-:8 | -:8 | -:8 | -:6 3 5 | -:8 | -:8 | -:8 | -:8',
          lead2: 'sextas',
          groove: 'lento',
          dyn: 0.35,
        },
        K1b: { ...K1, lead: K1.leadAlt!, leadAlt: K1.lead, lead2: 'tercas', groove: ['marcha', 'rasgueado'], dyn: 0.9 },
      },
      form: ['K1', 'K2', 'K1b', 'A', 'C', 'D'],
      grooves: { A: 'marcha', D: 'lento' },
    },
    // Cofre das Nuvens: caixinha de música em lídio, com muito silêncio para pensar.
    skykey: {
      mode: LYDIAN,
      tempo: 0.85,
      sections: {
        Y1,
        Y2: {
          chords: '6 3 2 5 6 3 2 5',
          lead: `1':3 7 6:2 3:2 | 5:4 3:4 | 6:3 5 4:2 2:2 | 5:4 -:4
               | 1':3 2' 3':4 | 7:3 5 3:4 | 4:2 6:2 1' 7 6:2 | 7:4 -:4`,
          leadAlt: "1':3 7 6:2 3:2 | 5:4 3:4 | 4:3 6 2':2 6:2 | 7:4 -:4 | 3':3 2' 1':4 | 5:3 7 3':4 | 2':2 6:2 4 5 6:2 | 5:4 -:4",
          groove: 'alternado',
          dyn: 0.4,
        },
        // A memória passa (5 1' 2' 3') e ninguém responde.
        Y3: {
          chords: '1 b7M 1 b7M 6 2 5sus 5',
          lead: "5:4 3:4 | 2:6 -:2 | -:2 5 1' 2' 3':3 | 2':4 -:4 | 6:3 1' 3':4 | 2':3 1' 6:4 | 5:4 1':2 2':2 | 7:5 -:3",
          groove: 'lento',
          dyn: 0.25,
        },
        // O violão dá corda na caixinha sozinho.
        Y4: { chords: '1 3.5 6 2 1 3.5 2 5', lead: "-:8 | -:8 | -:8 | -:4 4 6 2':2 | -:8 | -:8 | -:8 | -:4 2 5 7:2", leadAlt: "-:8 | -:8 | -:8 | -:4 6 2' 4:2 | -:8 | -:8 | -:8 | -:4 5 7 2':2", gui: "3':2 5':2 7':4 | 5':4 3':4 | 7':3 5' 3':4 | 6':2 4':2 -:4 | 3':2 5':2 1'':4 | 7':6 -:2 | 6':3 4' 2':4 | 5':2 2':2 -:4", groove: 'arpejo', dyn: 0.25 },
        Y1b: { ...Y1, lead: Y1.leadAlt!, leadAlt: Y1.lead, lead2: 'tercas', groove: 'campanella', dyn: 0.4 },
      },
      intro: [],
      form: ['Y1', 'Y2', 'Y4', 'Y1b', 'Y3', 'Y4'],
    },
    // Enxame de Brasa: zumbido em semitons (Z1) e voo em ziguezague (Z2); golpe grave = canhão.
    emberbees: {
      transpose: 3,
      tempo: 1.13,
      sections: {
        Z1: {
          chords: '1 1 4 4 2 7 b6M 5M',
          lead: "5:0.5 #4:0.5 5 1':2 5:0.5 #4:0.5 5 3:2 | 5:0.5 #4:0.5 5 3':3 1':3 | 6:0.5 5:0.5 6 1':2 6:0.5 5:0.5 6 4:2 | 6:5 -:3 | 2':0.5 #1':0.5 2' 4':3 2':3 | 2':0.5 1':0.5 7 4:2 7:2 2':2 | 1':0.5 7:0.5 1' 3':2 b6:4 | #7:5 -:3",
          leadAlt: "5:0.5 #4:0.5 5 1':2 5:0.5 #4:0.5 5 3:2 | 5:0.5 #4:0.5 5 3':3 1':3 | 1':0.5 7:0.5 1' 4':2 1':0.5 7:0.5 1' 6:2 | 4:5 -:3 | 2':0.5 #1':0.5 2' 6:2 2':0.5 #1':0.5 2' 4:2 | 7:0.5 6:0.5 7 2':2 4':4 | 3':0.5 2':0.5 3' 1':2 b6:4 | 5:5 -:3",
          groove: 'tremolo',
          dyn: 0.65,
          golpe: '........ ........ ........ X...X...',
        },
        Z2: {
          chords: '1 b6M 3 4 1 7 2 5M',
          lead: "1 3 2 4 3:2 5:2 | 3 5 4 3 b6:2 1':2 | 5 7 6 1' 7:2 3':2 | 4':3 3' 1':3 - | 3' 1' 2' 7 1':2 5:2 | 2' 7 1' 6 7:2 4:2 | 4 6 2' 6 4:2 2:2 | 5:4 -:4",
          leadAlt: "1 3 2 4 3:2 5:2 | 3 5 4 3 b6:2 1':2 | 7 5 1' 7 3':2 7:2 | 6:3 4 1':3 - | 1' 5 7 5 3':2 1':2 | 7 4 1' 7 2':2 4':2 | 2' 6 4 6 2:2 4:2 | #7:4 -:4",
          groove: 'sincopa',
          dyn: 0.75,
        },
      },
      intro: [],
      form: ['Z1', 'A', 'C', 'B', 'Z1', 'Z2'],
      grooves: { A: ['tremolo', 'alternado'], B: 'arpejo', C: ['tremolo', 'galope'] },
    },
    // Sonho das Terras de Fogo: a rajada em câmera lenta e brasas subindo em arpejo.
    p_fogo: {
      transpose: -1,
      tempo: 0.85,
      sections: {
        P1: {
          chords: '1 1.7 4.6 4 3 7 b6M 5sus',
          lead: `5:2 4:2 5:4 | 1':6 7:2 | 6:2 5:2 6:4 | 4:6 -:2
               | 5:2 4:2 5:4 | 2':6 1':2 | 3':4 1':2 b6:2 | 5:6 -:2`,
          leadAlt: "5:2 4:2 5:4 | 1':6 7:2 | 6:2 1':2 4':4 | 1':6 -:2 | 7:2 5:2 3:4 | 4:6 7:2 | 1':4 b6:2 3:2 | 2:6 -:2",
          groove: 'lento',
          dyn: 0.3,
        },
        // Na volta das brasas, quem guia o sonho acena: 5 4 3 e a sensível grave.
        P2: {
          chords: 'b6M 7 1 1 b6M 7 1/5M 5M',
          lead: "1 3 b6:4 -:2 | 2 4 7:4 -:2 | 3 5 1':6 | 7:3 6 5:3 - | 1 3 b6 1':5 | 2 4 7 2':5 | 5:3 4 3 #7,:3 | 2:4 -:4",
          leadAlt: "1 3 b6:4 -:2 | 2 4 7:4 -:2 | 5 1' 3':6 | 1':3 7 5:3 - | 3 b6 1' 3':5 | 4 7 2' 4':5 | 5:3 4 3 #7,:3 | 5:4 -:4",
          groove: 'campanella',
          dyn: [0.3, 0.45],
        },
        C: { ...C, groove: 'tremolo', dyn: 0.65, golpe: undefined },
      },
      form: ['P1', 'P2', 'C', 'B', 'D'],
      grooves: { B: 'arpejo' },
    },
    // Masmorra: o céu visto de dentro da pedra. O gesto das masmorras (salto ao b6, queda no 5,
    // a ocarina cala e o violão repete no fundo); melodia grave, com a sensível.
    dungeon: {
      transpose: 2,
      tempo: 0.93,
      sections: {
        Q1: {
          chords: '1 1.5 b6M 5M 1 4 b6M 5M',
          lead: '1:2 b6:3 5:3 | -:8 | 1:3 3 b6:4 | 5:3 4 #7,:2 -:2 | 1 2 3 5:3 4:2 | 4:3 3 1:4 | 1:2 3:2 b6:3 5 | 5:5 -:3',
          leadAlt: "1:2 b6:3 5:3 | -:8 | 1':3 b6 3:4 | 2:3 3 5:2 -:2 | 3:2 4 5 1':4 | 6:3 5 4:4 | b6:3 5 3:2 1:2 | 2:5 -:3",
          gui: '-:8 | 1:2 b6:3 5:3 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8',
          groove: ['pedal', 'sincopa'],
          dyn: 0.55,
        },
        Q2: {
          chords: '4 1 7 3 2 7 5sus 5M',
          lead: "6:4 -:2 5 4 | 5:3 3 1:4 | 7:4 -:2 6 5 | 5:3 4 3:3 - | 6:3 7 2':4 | 2':3 1' 7:4 | 1':3 2' 1':2 5:2 | #7:4 -:4",
          leadAlt: "6:4 -:2 5 4 | 5:3 3 1:4 | 7:4 -:2 1' 2' | 3':3 7 5:3 - | 4:3 6 2':4 | 4':3 2' 7:4 | 5:2 1':2 2':4 | 5:4 -:4",
          groove: 'respiro',
          dyn: 0.35,
        },
      },
      form: ['Q1', 'Q2', 'A', 'Q1', 'D', 'B'],
      grooves: { A: 'sincopa', B: 'lento', D: 'tremolo' },
    },
  },
};
