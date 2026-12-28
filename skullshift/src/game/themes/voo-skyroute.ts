import { MIXO, type Tweak } from '../score';

/**
 * Rota do Vento: primeiro voo de dia no reino inimigo. Dó mixolídio, claro e largo. O motivo dos voos
 * (1 5 1' | 2' 1' 5) nasce truncado na decolagem, abre inteiro nas ondas e, no auge, aparece virado
 * (1' 5 1') e abrindo até o 3 e o 4 agudos, com a cadência heroica b6-7-1.
 */
export const VENTO: Tweak = {
  transpose: 3,
  tempo: 1,
  mode: MIXO,
  meter: 4,
  sections: {
    // Entrada: a cascata do violão e um impulso da ocarina.
    I: { chords: '1 5', lead: '-:8 | -:4 5,:1 1:1 2:2', groove: 'campanella', dyn: 0.45 },
    // Decolagem: o motivo ainda sem chegar ao alto.
    D1: {
      chords: '1 4 1 5',
      lead: '1:3 5:3 3:2 | 4:1.5 3:1.5 1:5 | 1:3 5:3 6:2 | 5:1.5 4:1.5 2:5',
      groove: 'campanella', dyn: 0.35,
    },
    // As rodas saem do chão; mergulho no fim para tomar impulso.
    D2: {
      chords: '5 1 4 5M',
      lead: "2:3 5:3 7:2 | 1':1.5 7:1.5 5:5 | 6:3 1':3 6:2 | #7:3 6:1 5:2 2:2",
      groove: ['alternado', 'campanella', 'alternado', 'alternado'], dyn: 0.5, golpe: 'X.......',
    },
    // Ondas: o motivo inteiro, a galope.
    A: {
      chords: '1 7 4 5 1 2 7 1',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:1.5 5:1.5 4:3 6:2 | 5:1.5 4:1.5 2:4 -:1 | 1:3 5:3 1':2 | 2':1.5 1':1.5 6:5 | 7:1.5 6:1.5 5:1 4:2 2:2 | 1:6 -:2",
      groove: 'galope', dyn: 0.6, golpe: 'X...x...',
    },
    // Entre as nuvens: região do 6 menor, síncope, um clarão lídio (2M).
    B: {
      chords: '6 4 1 5M 6 2M 4/5M 5sus/5M',
      lead: "3:1 6:3 5:1 3:3 | 4:1 6:3 1':4 | 5:1 3:3 2:1 1:3 | 2:4 5:4 | 3:1 6:3 #7:1 1':3 | 2':3 1':1 6:2 #4:2 | 6:1.5 1':1.5 6:1 5:1 6:1 #7:2 | 1':3 #7:3 5:2",
      groove: ['galope', 'galope', 'campanella', 'galope'], dyn: 0.62, golpe: 'X..x..x.',
    },
    // Auge: o motivo virado, no alto; cada volta chega um grau acima, até o 4' do 6º compasso.
    S: {
      chords: '1 7 4 1 6 4 b6M/7 1',
      lead: "1':3 5:1 1':1 3':3 | 2':1.5 1':1.5 7:2 2':3 | 1':3 6:1 1':1 2':3 | 3':1.5 2':1.5 5:5 | 1':3 6:1 1':1 3':3 | 4':3 3':1 2':1 1':3 | 1':2 b6:1 1':1 2':2 7:1 2':1 | 1':5 5:1 6:1 7:1",
      lead2: "5:3 3:1 5:1 1':3 | 7:1.5 6:1.5 4:2 7:3 | 6:3 4:1 6:1 6:3 | 1':1.5 7:1.5 3:5 | 6:3 3:1 6:1 1':3 | 1':3 1':1 7:1 6:3 | b6:2 b3:1 b6:1 7:2 4:1 7:1 | 3:5 3:1 4:1 5:1", groove: ['galope', 'galope', 'galope', 'rasgueado'], dyn: 0.98, golpe: 'X.x.X.x. X.x.X.xx',
    },
    // O motivo de volta, com contracanto escrito e final para cima.
    A2: {
      chords: '1 7 4 5 1 2 7 1',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:1.5 5:1.5 4:3 6:2 | 5:1.5 4:1.5 2:4 -:1 | 1:3 5:3 1':2 | 2':1.5 1':1.5 6:5 | 7:1.5 1':1.5 7:1 5:2 7:2 | 1':6 -:2",
      lead2: '-:3 3:3 3:2 | 4:3 -:1 7,:1 2:3 | 4:1.5 3:1.5 1:3 4:2 | 2:1.5 2:1.5 7,:3 5,:2 | -:3 3:3 5:2 | 4:3 2:1 4:1 2:1 4:2 | 4:1.5 4:1.5 4:1 2:2 4:2 | 3:1.5 4:1.5 5:5',
      groove: ['galope', 'rasgueado'], dyn: 0.92, golpe: 'X.x.X.xx X..x..x.',
    },
    // Esquadrão final: o céu escurece (tom menor), pedal, e a dominante empurra.
    T: {
      chords: '1m b6M 4m/7 5M',
      lead: "1:1.5 5:1.5 b6:3 5:2 | b6:1.5 1':1.5 b6:3 4:2 | 4:1.5 b6:1.5 1':1 7:2 5:2 | 5:1 6:1 #7:2 2':4",
      groove: ['pedal', 'pedal', 'rasgueado', 'rasgueado'], dyn: 0.92, golpe: 'X..x..x.',
    },
    // Triunfo: fanfarra que abre no 3 agudo e o motivo virado voltando no 5º compasso.
    V: {
      chords: '1 4 7 5 1 2M b3M/7 1',
      lead: "1':2 1':1 5:1 1':1 3':3 | 4':1.5 3':1.5 1':5 | 7:2 7:1 5:1 7:1 2':3 | 2':1.5 1':1.5 5:5 | 1':3 5:3 3':2 | 2':1.5 1':1.5 6:3 #4:2 | b3':3 1':1 7:2 2':2 | 1':8",
      lead2: "5:2 5:1 3:1 5:1 1':3 | 1':1.5 6:1.5 6:5 | 4:2 4:1 2:1 4:1 7:3 | 7:1.5 5:1.5 2:5 | 1:3 3:3 1':2 | 6:1.5 6:1.5 #4:3 2:2 | 7:3 5:1 4:2 7:2 | 5:4 3:4", groove: ['galope', 'rasgueado'], dyn: 1, golpe: 'X..x..xx X.x.X.xx',
    },
  },
  intro: ['I'],
  stages: [['D1', 'D2'], ['A', 'B'], ['S', 'A2'], ['T', 'V', 'S']],
};
