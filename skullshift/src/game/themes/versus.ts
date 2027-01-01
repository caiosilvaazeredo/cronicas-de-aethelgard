import { PHRYG_DOM, type Theme } from '../score';

/**
 * Duelo: flamenco de provocação em Lá frígio, cadência andaluza (4 b3M 2 1). A é a cutucada (três
 * notas no mesmo lugar e um pulo), com buracos para as palmas, e volta logo a duas vozes (A2). B e D são os dois
 * jogadores: em B cantam um por cima do outro e acabam juntos; em D um desafia no grave e o outro responde no agudo. C é
 * a copla, cantada e séria por um instante. Só A e Fim descem por 2 1:
 * as outras seções acabam pela dominante, para a partida repetida não soar igual a cada 8 compassos.
 */
export const VERSUS: Theme = {
  meter: 4,
  bpm: 144,
  root: 45,
  mode: PHRYG_DOM,
  sections: {
    A: {
      chords: '1 1 2 1 4 b3M 2 1',
      lead: "1 1 2 1 3:2 -:2 | 1 1 2 1 5:2 3:2 | 4 4 5 4 6:2 5 4 | 3:1.5 2:0.5 1:3 -:3 | 1' 1' 2' 1' 6:2 4:2 | 5 5 6 5 b3:2 5:2 | 4 6 5 6 4:2 2:2 | ^3:1.5 2:0.5 1:4 -:2",
      leadAlt: "1 1 2 1 3:2 -:2 | - 3 5 3 1':2 5:2 | 6:1.5 5:0.5 4 2 6:2 -:2 | 5 4 3 2 1:2 -:2 | 1' 6 1' 4' 1':2 6:2 | 7 5 7 b3' 7:2 5:2 | 6 4 6 2' 6:2 4:2 | ^3:1.5 2:0.5 1:4 -:2",
      groove: ['sincopa', 'sincopa', 'sincopa', 'rasgueado'], dyn: [0.6, 0.75], golpe: 'X.....xx X..x..x. X.....xx X..x.xx.',
    },
    // O duelo cantado: um jogador canta largo enquanto o outro responde picado; depois os dois juntos, e o baixo anda por baixo.
    B: {
      chords: '1 2 7 1 6M b3M 4 5M',
      lead: "1':4 -:4 | 6:3 4 6:4 | 7:2 1' 7 4:4 | 5:6 -:2 | b3':5 1' 6:2 | 7:3 1' 7:4 | 4':5 b3' 1':2 | #7:6 -:2",
      lead2: "-:4 5 3 5 4 | 4:4 2 4 2 4 | 4:4 2 7, 2:2 | 3:2 4 2 1:4 | 1':5 6 4:2 | 5:3 6 5:4 | 1':5 7 6:2 | 5:6 -:2",
      gui: '1:4 1 3 5 3 | 2:2 4 2 6,:4 | 7,:4 4 2 7,:2 | 1 2 3 5 1:4 | 6,:4 6, 1 4 1 | b3:2 5 b3 7,:4 | 4:4 4 2 1 6, | 5,:4 5, #7, 2 5',
      groove: ['marcha', 'sincopa'], dyn: [0.65, 0.95], golpe: 'X..x..x. .xx.x.x.',
    },
    C: {
      chords: '4 b3M 2 1.3 4 7 4/5M 1',
      lead: "1':3 2' 1':2 6:2 | 7:5 6 5:2 | 6:3 7 6:2 4:2 | 5:6 -:2 | 4 5 6:2 1':4 | 2':3 4' 2':2 1' 7 | 6:2 5 4 5:2 6 5 | 3:2 ^2 1:3 -:2",
      leadAlt: "1':3 2' 1':2 6:2 | 7:5 6 5:2 | 2':3 1' 6:2 4:2 | 3:6 -:2 | 4 5 6:2 1':4 | 2':3 1' 7:2 4:2 | 6:2 4 6 #7:2 2' #7 | 1':3 5 3:2 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'arpejo'], dyn: 0.4, golpe: 'X....... ........ X....... ....x.x.',
    },
    // Falseta: violão e palmas. Ele risca, responde a si mesmo em escala, e no fim faz o câmbio (b3M para 6M) antes de parar no ar.
    R: {
      chords: '1 2 1 2.1 4 b3M/6M 4/b3M 5M',
      lead: "-:8 | 1' 2' 1' 6 4:4 | -:8 | 2' 4' 2' 1' 6:4 | -:8 | -:8 | -:8 | -:4 2' #7 6 5",
      groove: ['rasgueado', 'sincopa', 'rasgueado', 'sincopa', 'galope', 'galope', 'rasgueado', 'rasgueado'], dyn: [0.65, 0.85], golpe: 'X..x..x. ..x...x.',
    },
    // Frente a frente: um no grave, outro no agudo, respostas cada vez mais curtas. Foge do 1 e acaba na dominante.
    D: {
      chords: '6M 7M 1 1 6M 7M 4 5M',
      lead: "6, 1 b3:2 -:4 | -:4 #2' 4' 7:2 | 1 3 5:2 -:4 | -:4 3' 1' 5:2 | 6 1' b3':2 1' 6 b3:2 | 7 #2' 4':2 #2' 7 4:2 | 6:1.5 4:0.5 6 1' 4':2 1':2 | #7:2 2':2 5:2 -:2",
      groove: ['pedal', 'pedal', 'pedal', 'pedal', 'galope', 'galope', 'galope', 'rasgueado'], dyn: [0.72, 0.92], golpe: 'X..x..x. X.x.xxx.',
    },
    // A cutucada de volta, a duas vozes, com a provocação respondida.
    A2: {
      chords: '1 1 2 1 4 b3M',
      lead: "1 1 2 1 3:2 -:2 | 1 1 2 1 5:2 3:2 | 6:1.5 5:0.5 4 6 2':2 -:2 | 1' 7 5 4 3:2 -:2 | 1' 1' 2' 1' 4':2 1':2 | 7 7 1' 7 5:2 b3:2",
      lead2: "-:4 1:2 -:2 | -:4 3:2 1:2 | 4:1.5 2:0.5 2 4 6:2 -:2 | 5 5 3 2 1:2 -:2 | 6 6 7 6 6:2 6:2 | 5 5 6 5 b3:2 -:2",
      groove: 'rasgueado', dyn: 1, golpe: 'X.x.xxx. X..x..x.',
    },
    // Recuo: a roda abre, sobram as palmas, e a provocação recomeça sem parecer um passo atrás.
    Fim: {
      chords: '4/7 1',
      lead: "4 5 6 5 4:2 2:2 | ^3:1.5 2:0.5 1:2 -:4",
      groove: ['galope', 'respiro'], dyn: [0.8, 0.5], golpe: 'X..x..x. X.x.xxx.',
    },
  },
  intro: [],
  form: ['A', 'A2', 'B', 'C', 'R', 'D', 'A2', 'Fim'],
};
