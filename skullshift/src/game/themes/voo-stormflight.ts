import { AEOLIAN, type Tweak } from '../score';

/**
 * Voo na Tempestade: noite de raios, ondas coladas. Si menor, melodia em rodopio (3+3+2 colcheias),
 * o b2 napolitano como relâmpago. O motivo dos voos (1 5 1' | 2' 1' 5) despenca em espiral e só no
 * fim a tempestade abre em maior.
 */
export const TEMPESTADE: Tweak = {
  transpose: 2,
  tempo: 1.06,
  mode: AEOLIAN,
  meter: 4,
  sections: {
    I: { chords: '1 5M', lead: '-:8 | -:2 ^5:4 4:1 2:1', groove: 'tremolo', dyn: 0.5, golpe: 'X.....xx' },
    // Decolagem: a rajada (três colcheias e o salto) cai, volta mais alta e sobe com o relâmpago.
    Z1: {
      chords: '1 5 6 5M',
      lead: "1:1 2:1 3:1 5:3 3:2 | 5:1.5 4:1.5 2:5 | 1:1 2:1 3:1 6:3 5:2 | 5:1.5 #7:1.5 2':5",
      groove: 'tremolo', dyn: 0.4, golpe: 'X.......',
    },
    Z2: {
      chords: '6 4 b2M 5M',
      lead: '6:3 5:3 3:2 | 4:1.5 3:1.5 1:5 | 4:3 6:3 4:2 | 5:1 4:1 2:1 5:1 4:1 2:1 #7,:2',
      groove: ['tremolo', 'tremolo', 'alternado', 'alternado'], dyn: 0.45, golpe: 'X..x....',
    },
    // Ondas: o motivo sobe e despenca girando.
    A: {
      chords: '1 7 1 5M 1 6 4/5M 1',
      lead: "1:1 2:1 3:1 5:3 1':2 | 2':1.5 1':1.5 7:1 6:1 5:1 4:1 2:1 | 3:1 2:0.5 3:0.5 1:1 3:1 2:0.5 3:0.5 1:1 5:2 | ^5:1.5 4:1.5 2:3 -:2 | 1:1 2:1 3:1 5:3 1':2 | 3':1.5 2':1.5 1':1 7:1 6:1 5:1 4:1 | 6:1 5:1 4:1 6:1 5:1 4:1 2:2 | 1:6 -:2",
      groove: 'galope', dyn: 0.68, golpe: 'X..x..x.',
    },
    // Uivo do vento: notas longas, b2 de relâmpago.
    B: {
      chords: '4 1 b2M 5M 4 3 b2M/5M 5M',
      lead: "^1':4 7:1 6:1 4:2 | 5:4 3:1 4:1 5:2 | b2':4 1':1 7:1 6:2 | #7:3 5:3 2:2 | 1':3 6:1 1':1 2':1 1':2 | 3':3 2':1 7:2 5:2 | b2':2 6:2 5:2 #7:2 | 2':1 #7:1 5:1 2':1 #7:1 5:1 4:2",
      groove: ['tremolo', 'galope'], dyn: 0.68, golpe: 'X..x..x.',
    },
    // Auge: o rodopio no alto, rasgueado e tampo.
    C: {
      chords: '1 7 6 5M 1 4 b2M/5M 1',
      lead: "1':1 5:1 1':1 2':1 1':1 2':1 3':2 | 2':1.5 1':1.5 7:5 | 1':1 6:1 1':1 2':1 1':1 2':1 3':2 | 2':1.5 #7:1.5 5:5 | 3':1 2':1 1':1 3':1 2':1 1':1 5:2 | 4':3 3':1 1':2 6:2 | b2':2 1':1 6:1 2':2 #7:2 | 1':3 7:0.5 6:0.5 5:4",
      lead2: "5:1 3:1 5:1 5:3 1':2 | 7:1.5 6:1.5 4:3 2:2 | 6:1 3:1 6:1 6:3 1':2 | #7:1.5 5:1.5 2:5 | 1':1 7:1 5:1 1':1 7:1 5:1 3:2 | 1':3 7:1 6:2 4:2 | 6:2 4:2 #7:2 5:2 | 5:4 3:4", groove: ['rasgueado', 'pedal', 'rasgueado', 'rasgueado'], dyn: 0.98, golpe: 'X..X..xx X.xxX.xx',
    },
    // O motivo apertado, subindo de acorde em acorde.
    A2: {
      chords: '1 6 4 3 b2M 5M7 1/5M 1',
      lead: "1:3 5:3 1':2 | 3':1.5 2':1.5 1':5 | 4:3 1':3 4':2 | 3':1.5 2':1.5 7:5 | b2':3 4:3 6:2 | 2':3 4':3 2':2 | 3':1 2':1 1':1 3':1 2':1 1':1 #7:2 | 1':6 -:2",
      lead2: "-:3 3:3 5:2 | 1':1.5 7:1.5 6:3 3:2 | 1:3 4:3 1':2 | 7:1.5 6:1.5 5:3 3:2 | 6:3 b2:3 4:2 | #7:3 2':3 #7:2 | 1':1 7:1 5:1 1':1 #7:1 5:1 5:2 | 5:3 3:5", groove: ['galope', 'rasgueado'], dyn: 0.95, golpe: 'X.xxX.xx X..X..xx',
    },
    // Esquadrão final: nota martelada que sobe a cada relâmpago.
    T: {
      chords: '1 b2M 1 5M7',
      lead: "1:1 1:1 1:1 5:3 4:2 | b2:1 b2:1 b2:1 6:3 4:2 | 3:1 3:1 3:1 1':3 7:2 | #7:1 5:1 #7:1 2':1 #7:1 2':1 4':2",
      groove: ['pedal', 'pedal', 'rasgueado', 'rasgueado'], dyn: 0.95, golpe: 'X..X..x.',
    },
    // Triunfo: o motivo em sequência larga e o raio de sol (1 maior).
    V: {
      chords: '1M 4 3 7 6 7 1M/5M 1M',
      lead: "1':3 5:3 #3':2 | 4':3 3':1 1':4 | 3':3 7:3 3':2 | 4':1 3':1 2':1 4':1 3':1 2':3 | 1':1 6:1 1':1 3':3 1':2 | 2':1 1':1 2':1 4':5 | #3':3 2':2 #7:1 5:2 | 1':8",
      lead2: "5:3 #3:3 5:2 | 1':3 7:1 6:4 | 7:3 5:3 7:2 | 2':1 1':1 7:1 2':1 1':1 7:3 | 6:1 3:1 6:1 1':3 6:2 | 7:1 6:1 7:1 2':5 | 1':3 5:1 #7:1 5:1 2:2 | 5:4 #3:4", groove: ['rasgueado', 'galope', 'rasgueado', 'rasgueado'], dyn: 1, golpe: 'X.xxX.xx X..X..xx',
    },
  },
  intro: ['I'],
  stages: [['Z1', 'Z2'], ['A', 'B'], ['C', 'A2'], ['T', 'V', 'C']],
};
