import { PHRYG_DOM, type Theme } from '../score';

/**
 * Duelo: flamenco de provocação em Lá frígio, cadência andaluza (4 b3M 2 1). A é a cutucada (três
 * notas no mesmo lugar e um pulo), com buracos para as palmas. B e D são os dois jogadores: um
 * desafia no grave, o outro responde no agudo. C é a copla, cantada e séria por um instante.
 */
export const VERSUS: Theme = {
  meter: 4,
  bpm: 144,
  root: 45,
  mode: PHRYG_DOM,
  sections: {
    I: { chords: '1 2 1 1', lead: '', groove: ['rasgueado', 'rasgueado', 'rasgueado', 'respiro'], dyn: 0.6, golpe: 'X..x..x. X..x..x. X..x..x. X.x.xxx.' },
    A: {
      chords: '1 1 2 1 4 b3M 2 1',
      lead: "1 1 2 1 3:2 -:2 | 1 1 2 1 5:2 3:2 | 4 4 5 4 6:2 5 4 | 3:1.5 2:0.5 1:3 -:3 | 1' 1' 2' 1' 6:2 4:2 | 5 5 6 5 b3:2 5:2 | 4 5 6 5 4:2 2:2 | ^3:1.5 2:0.5 1:4 -:2",
      groove: ['sincopa', 'sincopa', 'sincopa', 'rasgueado'], dyn: 0.7, golpe: 'X.....xx X..x..x. X.....xx X..x.xx.',
    },
    B: {
      chords: '4 4 b3M b3M 2 2 1 1',
      lead: "4:3 5:3 6:2 | -:4 1' 7 1':2 | b3:3 4:3 5:2 | -:4 7 6 7:2 | 2:3 4:3 6:2 | -:4 2' 1' 2':2 | 3:3 5:3 7:2 | 1':1.5 2':0.5 1' 7 5:2 -:2",
      groove: ['marcha', 'sincopa'], dyn: 0.65, golpe: 'X..x..x. .xx.x.x.',
    },
    C: {
      chords: '4 b3M 2 1 4 7 2 1',
      lead: "1':3 2' 1':2 6:2 | 7:5 6 5:2 | 6:3 7 6:2 4:2 | 5:6 -:2 | 4 5 6:2 1':4 | 2':3 4' 2':2 1' 7 | 6:2 5 4 5:2 6 5 | 3:2 ^2 1:3 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'arpejo'], dyn: 0.4, golpe: 'X....... ........ X....... ....x.x.',
    },
    // Falseta: só violão e palmas.
    R: { chords: '1 2 1 2 4 b3M 2 1', lead: '', groove: ['rasgueado', 'campanella', 'rasgueado', 'galope'], dyn: 0.85, golpe: 'X..x..x. ..x...x.' },
    // Frente a frente: respostas cada vez mais curtas, até os dois descerem juntos a escada.
    D: {
      chords: '1 2 1 2 4 b3M 2 1',
      lead: "1 3 5:2 -:4 | -:4 2' 6 4:2 | 1 3 5 7 1':2 -:2 | -:4 4' 2' 6:2 | 1':1.5 7:0.5 6 5 4:2 1':2 | 7:1.5 6:0.5 5 4 b3:2 7:2 | 6:1.5 5:0.5 4 3 2:2 6:2 | 5 4 3 2 1:2 -:2",
      groove: ['pedal', 'pedal', 'pedal', 'pedal', 'galope', 'galope', 'galope', 'rasgueado'], dyn: 0.85, golpe: 'X..x..x. X.x.xxx.',
    },
    A2: {
      chords: '1 1 2 1 4 b3M 2 1',
      lead: "1 1 2 1 3:2 -:2 | 1 1 2 1 5:2 3:2 | 4 4 5 4 6:2 5 4 | 3:1.5 2:0.5 1:3 -:3 | 1' 1' 2' 1' 4':2 1':2 | 7 7 1' 7 5:2 b3:2 | 4 5 6 5 4:2 2:2 | ^3:1.5 2:0.5 1:2 1':2 -:2",
      lead2: "-:4 1:2 -:2 | -:4 3:2 1:2 | 2 2 3 2 4:2 2:2 | 1:2 -:6 | 6 6 7 6 6:2 6:2 | 5 5 6 5 b3:2 -:2 | 2 3 4 3 2:2 -:2 | -:4 5:2 -:2",
      groove: 'rasgueado', dyn: 1, golpe: 'X.x.xxx. X..x..x.',
    },
  },
  intro: ['I'],
  form: ['A', 'B', 'C', 'R', 'D', 'A2'],
};
