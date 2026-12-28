import { IONIAN, type Tweak } from '../score';

/**
 * Voo ao Entardecer: o último voo de dia. Maior e dourado, com o 4m e o b6 emprestados do menor: é
 * a saudade no meio do heroísmo. Frases largas sobre cavalgada e cascata, sem rasgueado até o auge.
 */
export const ENTARDECER: Tweak = {
  transpose: 0,
  tempo: 0.95,
  mode: IONIAN,
  meter: 4,
  sections: {
    // Um raio de sol: cascata de violão e a ocarina toma ar.
    raio: { chords: '1 b7M', lead: '-:8 | -:5 6,:1 b7,:1 2:1', groove: 'campanella', dyn: 0.45 },
    // Decolagem: o motivo, largo, e a primeira sombra (4 → 4m).
    asas: {
      chords: '1 5/1 4 4m',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:3 5:3 4:2 | b6:3 5:1 4:4",
      groove: 'campanella', dyn: 0.3,
    },
    ascende: {
      chords: '6 3 4 5',
      lead: "1:1.5 3:1.5 6:3 5:2 | 7:4 5:1 3:1 5:2 | 4:1.5 6:1.5 1':3 3':2 | 2':5 5:1 6:1 7:1",
      groove: ['campanella', 'campanella', 'alternado', 'alternado'], dyn: 0.5, golpe: 'X.......',
    },
    // Ondas: cavalgada dourada, com o b7 de aventura; o salto do motivo agora passa da oitava.
    dourado: {
      chords: '1 b7M 4 1 6 3 4/4m 1',
      lead: "1:1.5 5:1.5 1':3 3':2 | 2':1.5 1':1.5 b7:1 1':4 | 1':1.5 6:1.5 4:3 6:2 | 5:5 3:1 4:1 5:1 | 6:2 5:1 6:1 1':4 | 7:1.5 6:1.5 5:1 3:4 | 4:2 5:1 6:1 b6:2 1':2 | 5:1 4:1 3:1 1:3 5:1 1':1",
      groove: 'galope', dyn: 0.55, golpe: 'X.....x.',
    },
    // Saudade: olha para trás, em menor.
    saudade: {
      chords: '6 5 4 3 2 4m 1 5',
      lead: "3':3 2':1 1':4 | 2':1.5 1':0.5 2':1 7:5 | 1':3 7:1 6:4 | 7:2 6:1 5:5 | 4:1.5 6:1.5 2':3 1':2 | 1':2 b7:1 b6:1 4:4 | 3:1.5 5:1.5 1':3 2':2 | 2':5 7:1 1':1 2':1",
      groove: ['alternado', 'alternado', 'campanella', 'galope'], dyn: 0.65, golpe: 'X...x...',
    },
    // Auge: sinos de ocarina em duas vozes; o b6 e o b7 empurram de volta para casa.
    horizonte: {
      chords: '4 5 3 6 4 5 b6M b7M',
      lead: "1':3 6:3 1':2 | 2':2 1':1 7:1 5:2 2':2 | 3':3 2':1 7:4 | 1':1 2':1 3':4 2':2 | 4':4 3':1 1':1 6:2 | 2':1.5 1':1.5 7:1 5:4 | 1':3 b6:3 1':2 | 2':3 b7:1 1':1 2':3",
      lead2: "6:3 4:3 6:2 | 7:2 6:1 5:1 2:2 7:2 | 7:4 5:4 | 6:1 7:1 1':4 6:2 | 1':4 1':1 6:1 4:2 | 7:1.5 6:1.5 5:1 2:4 | b6:3 b3:3 b6:2 | b7:3 4:1 4:1 b7:3",
      groove: 'galope', dyn: 0.95, golpe: 'X.xXX.xX',
    },
    // O motivo com todo mundo: sobe a frase inteira e resolve pelo 4m.
    ouro: {
      chords: '1 5/1 6 3 4 4m 1/5 1',
      lead: "1:1.5 5:1.5 1':3 3':2 | 2':1.5 1':1.5 5:5 | 1:1.5 6:1.5 1':3 3':2 | 3':1.5 2':1.5 7:5 | 6:1 7:1 1':1 4':3 3':2 | 1':1.5 2':1.5 1':1 b6:4 | 5:1.5 1':1.5 3':2 2':1 7:2 | 1':6 5:1 6:1",
      lead2: "-:3 5:3 1':2 | 7:1.5 5:1.5 3:5 | -:3 6:3 1':2 | 7:1.5 7:1.5 5:5 | 4:1 5:1 6:1 1':3 1':2 | b6:1.5 b6:1.5 b6:1 4:4 | 3:1.5 5:1.5 1':1 7:2 5:2 | 5:6 3:1 4:1",
      groove: ['rasgueado', 'galope'], dyn: 1, golpe: 'X.xXX.xX',
    },
    // Esquadrão final: o sol some, o motivo entorta para o menor. Curto: o hino não pode demorar.
    eclipse: {
      chords: '1m b6M b6M/b7M 5M',
      lead: "1:3 5:3 b6:2 | b6:1.5 5:1.5 b3:5 | 1':1.5 b3':1.5 1':1 2':4 | 2':3 7:1 5:1 7:1 2':2",
      lead2: "-:8 | -:4 1:1 b3:1 1:2 | b6:1.5 1':1.5 b6:1 b7:4 | 7:3 5:1 2:1 5:1 7:2",
      groove: ['galope', 'galope', 'rasgueado', 'rasgueado'], dyn: 0.9, golpe: 'X.xXX.x.',
    },
    // Triunfo: o maior volta, o hino.
    hino: {
      chords: '1 5 6 3 4 4m 1/5 1',
      lead: "1':3 5:3 3':2 | 2':1.5 3':1.5 2':1 5:4 | 1':2 3':1 1':1 3':2 4':2 | 3':2 2':1 7:5 | 6:1 1':1 4':1 5':3 4':2 | 4':1.5 b3':1.5 1':1 b6:4 | 5:1.5 1':1.5 3':3 2':2 | 1':5 -:1 5:1 5:1",
      lead2: "5:3 3:3 1':2 | 7:1.5 1':1.5 7:1 2:4 | 6:2 1':1 6:1 1':2 1':2 | 7:2 7:1 5:5 | 4:1 6:1 6:1 1':5 | b6:1.5 1':1.5 b6:1 4:4 | 3:1.5 5:1.5 1':1 1':2 7:2 | 3:5 -:3",
      groove: ['rasgueado', 'galope'], dyn: 1, golpe: 'X.xXX.xX',
    },
    // Adeus: b6, b7, 1. O último aceno antes da noite.
    adeus: {
      chords: 'b6M b7M 1 6 2 4m/5 b6M/b7M 1',
      lead: "1':3 b6:2 1':1 b3':2 | 2':3 b7:2 2':1 4':2 | 3':5 2':1 1':2 | 3':3 2':1 1':2 6:2 | 4:1.5 6:1.5 2':3 4':2 | 4':1.5 b3':1.5 1':1 2':4 | b3':1.5 1':1.5 b6:1 2':2 4':2 | 3':3 1':5",
      lead2: "b6:3 b3:2 b6:1 1':2 | b7:3 4:2 b7:1 2':2 | 1':5 7:1 5:2 | 1':3 7:1 6:2 3:2 | 2:1.5 4:1.5 6:3 2':2 | 1':1.5 1':1.5 b6:1 7:4 | b6:1.5 b6:1.5 b3:1 b7:2 2':2 | 1':3 5:5",
      groove: ['galope', 'galope', 'rasgueado', 'galope'], dyn: 1, golpe: 'X.xXX.xX',
    },
  },
  intro: ['raio'],
  form: ['dourado', 'saudade', 'horizonte', 'ouro'],
  stages: [['asas', 'ascende'], ['dourado', 'saudade'], ['horizonte', 'ouro'], ['eclipse', 'hino', 'adeus']],
};
