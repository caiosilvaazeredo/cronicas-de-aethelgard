import { IONIAN, type Tweak } from '../score';

/**
 * Voo ao Entardecer: o último voo de dia. Maior e dourado, com o 4m e o b6 emprestados do menor: é
 * a saudade no meio do heroísmo. Frases largas sobre cavalgada e cascata, sem rasgueado até o auge.
 * Escrita para os 34 s do voo: a despedida mora no fim do hino, que toca inteiro.
 */
export const ENTARDECER: Tweak = {
  transpose: 0,
  tempo: 0.95,
  mode: IONIAN,
  meter: 4,
  sections: {
    ascende: {
      chords: '6 3 4 5',
      lead: "1:1.5 3:1.5 6:3 5:2 | 7:4 5:1 3:1 5:2 | 4:1.5 6:1.5 1':3 3':2 | 2':5 5:1 6:1 7:1",
      groove: ['campanella', 'campanella', 'alternado', 'alternado'], dyn: 0.5, golpe: 'X.......',
    },
    // Ondas: cavalgada dourada, com o b7 de aventura; a saudade (6, 5) olha para trás no meio do galope.
    dourado: {
      chords: '1 b7M 4 1.5 6 5 4/4m 1',
      lead: "1:1.5 5:1.5 1':3 3':2 | 2':1.5 1':1.5 b7:1 1':4 | 1':1.5 6:1.5 4:3 6:2 | 5:4 -:1 3:1 4:1 5:1 | 3':3 2':1 1':4 | 2':1.5 1':0.5 2':1 7:3 -:2 | 4:2 5:1 6:1 b6:2 1':2 | 5:1 4:1 3:1 1:3 5:1 1':1",
      leadAlt: "1:1.5 5:1.5 1':3 3':2 | 2':1.5 1':1.5 b7:1 1':4 | 4':1.5 3':1.5 1':3 6:2 | 3':4 -:1 1':1 7:1 5:1 | 6:3 7:1 1':4 | 2':1.5 3':0.5 2':1 5:3 -:2 | 6:2 1':1 6:1 b6:2 4:2 | 3:1 4:1 5:1 1':3 -:2",
      gui: "1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, b7,:2 | b7,:1.5 b7,:0.5 b7, 4:1.5 4:0.5 4 b7,:2 | 4:1.5 4:0.5 4 1:1.5 1:0.5 1 4:2 | 5,:1.5 5,:0.5 5, 1:1.5 1:0.5 1 5,:2 | -:8 | -:8 | -:8 | -:8",
      groove: 'galope', dyn: [0.5, 0.64], golpe: 'X.....x.',
    },
    // Auge: sinos de ocarina; o b6 e o b7 empurram de volta para casa.
    horizonte: {
      chords: '4 5 3 6 4 5 b6M b7M',
      lead: "1':3 6:3 1':2 | 2':2 1':1 7:1 5:2 2':2 | 3':3 2':1 7:4 | 1':1 2':1 3':3 -:1 2':2 | 4':4 3':1 1':1 6:2 | 2':1.5 1':1.5 7:1 5:2 -:2 | 1':3 b6:3 1':2 | 2':3 b7:1 1':1 2':3",
      leadAlt: "1':3 6:3 1':2 | 2':2 1':1 7:1 5:2 2':2 | 7:3 1':1 2':4 | 3':1 2':1 1':3 -:1 7:2 | 6:4 1':1 3':1 4':2 | 5':1.5 4':1.5 2':1 7:2 -:2 | 1':3 b3':3 1':2 | 2':3 4':1 3':1 2':3",
      groove: ['galope', 'sincopa'], dyn: [0.7, 0.9], golpe: 'X.x.X.x. X.xXX.xX',
    },
    // O motivo com todo mundo: sobe a frase inteira e resolve pelo 4m.
    ouro: {
      chords: '1 5/1 6 3 4 4m 1/5 1',
      lead: "1:1.5 5:1.5 1':3 3':2 | 2':1.5 1':1.5 5:5 | 1:1.5 6:1.5 1':3 3':2 | 3':1.5 2':1.5 7:5 | 6:1 7:1 1':1 4':3 3':2 | 1':1.5 2':1.5 1':1 b6:4 | 5:1.5 1':1.5 3':2 2':1 7:2 | 1':6 5:1 6:1",
      lead2: "-:3 5:3 1':2 | 7:1.5 5:1.5 3:5 | -:3 6:3 1':2 | 7:1.5 7:1.5 5:5 | 4:1 5:1 6:1 1':3 1':2 | b6:1.5 b6:1.5 b6:1 4:4 | 3:1.5 5:1.5 1':1 7:2 5:2 | 5:6 3:1 4:1",
      groove: ['rasgueado', 'galope'], dyn: 1, golpe: 'X.xXX.xX',
    },
    // Esquadrão final: o sol some, o motivo entorta para o menor. Dois compassos, e o hino entra.
    eclipse: {
      chords: '1m b6M/5M',
      lead: "1:3 5:3 b6:2 | b6:1.5 1':1.5 b3':1 2':2 7:2",
      groove: ['pedal', 'rasgueado'], dyn: [0.78, 0.94], golpe: 'X..x..x. X.xXX.xX',
    },
    // O hino, em quatro compassos: o maior volta, o 4m dói uma vez, e b6, b7, 1 é o último aceno antes da noite.
    hino: {
      chords: '1 4/4m b6M/b7M 1',
      lead: "1':3 5:3 3':2 | 4':1.5 3':1.5 1':1 b6:2 1':2 | b3':1.5 1':1.5 b6:1 2':2 4':2 | 3':3 1':5",
      lead2: "5:3 3:3 1':2 | 6:1.5 1':1.5 6:1 4:2 b6:2 | b6:1.5 b6:1.5 b3:1 b7:2 2':2 | 1':3 5:5",
      groove: 'rasgueado', dyn: 1, golpe: 'X.xXX.xX',
    },
    // Decolagem: um raio de sol, o salto largo e a primeira sombra (4 → 4m). O violão sobe e abre a porta.
    asas: {
      chords: '1 5/1 4 4m/5',
      lead: "1:4 5:4 | 2':3 7:1 1':4 | 6:3 5:3 4:2 | b6:2 4:2 5:2 -:2",
      gui: "-:8 | -:8 | -:8 | -:4 5,:2 6,:1 7,:1",
      groove: ['campanella', 'campanella', 'campanella', 'alternado'], dyn: [0.12, 0.45],
    },
  },
  intro: [],
  stages: [['asas', 'ascende'], ['dourado'], ['horizonte', 'ouro'], ['eclipse', 'hino', 'ouro']],
};
