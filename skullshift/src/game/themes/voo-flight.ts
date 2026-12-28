import { AEOLIAN, type Tweak } from '../score';

/**
 * O voo final, noite estrelada, contra o rei inimigo. O motivo dos voos conta a batalha: estrelas
 * (o salto de quinta, com espaço), galope, o salto uma oitava acima, a fanfarra pontuada do rei
 * que o quebra com o b2, e o refrão de volta em tom MAIOR: amanhece (12 s depois de o rei surgir).
 */
export const NOITE: Tweak = {
  mode: AEOLIAN,
  tempo: 1.04,
  sections: {
    estrelas: { chords: '1 6', lead: "-:2 5:1 6:1 5:4 | -:2 5:1 7:1 1':4", groove: 'campanella', dyn: 0.15 },
    // 0. Decolagem no escuro: quintas largas; a dominante no 4º compasso empurra para a cavalgada.
    noite1: {
      chords: '1 6 3 7/5M',
      lead: "1:3 5:5 | 6:1.5 5:1.5 3:5 | 3:3 7:5 | 7:1.5 6:1.5 4:1 #7:2 2':2",
      groove: ['campanella', 'campanella', 'campanella', 'galope'], dyn: 0.22,
    },
    noite2: {
      chords: '6 7 4 5M',
      lead: "6:3 1':5 | 7:1.5 6:1.5 4:5 | 6:3 5:1 4:4 | #7,:2 2:2 5:4",
      groove: ['campanella', 'campanella', 'galope', 'galope'], dyn: 0.32, golpe: '........ ........ X....... X...X.X.',
    },
    // 1. A cavalgada entre as estrelas.
    cavalga: {
      chords: '1 7/1 6 7 1 3 4 5M',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:3 1':3 6:2 | 7:1.5 6:1.5 4:3 -:2 | 1:3 5:3 1':2 | 3':1.5 2':1.5 7:5 | 1':2 7:1 1':1 2':2 1':2 | #7:3 2':5",
      groove: 'galope', dyn: 0.5, golpe: 'X.......',
    },
    lua: {
      chords: '6 7 1 3 6 7 4 5M',
      lead: "1':5 7:1 1':1 2':1 | 2':3 1':1 7:4 | 3':2 1':1 5:5 | 5:1 6:1 7:1 1':1 7:4 | 1':5 2':1 3':1 1':1 | 4':4 3':1 2':3 | 1':2 2':1 3':3 1':2 | 2':3 #7:1 5:1 5:1 #6:1 #7:1",
      groove: ['galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'tremolo'], dyn: 0.6,
      golpe: 'X....... X.....x. X....... X.....x. X....... X.....x. X..x..x. X.x.XxXx',
    },
    // 2. O salto do motivo, agora uma oitava acima. Da segunda vez passa do teto.
    gloria: {
      chords: '1 6 3 7 1 6 4 5M',
      lead: "1':3 5':3 4':2 | 3':1.5 2':1.5 1':5 | 7:3 3':3 5':2 | 4':1.5 3':1.5 2':3 -:2 | 1':3 5':3 5':2 | 6':1.5 5':1.5 3':5 | 4':2 3':1 2':1 1':2 4':2 | 2':3 3':1 2':2 #7:2",
      lead2: 'tercas', groove: 'rasgueado', dyn: 0.9, golpe: 'X..x..x. X..x..x. X..x..x. X..xX.xx',
    },
    // Subida em degraus até a nota longa, e a queda que resolve.
    constelacao: {
      chords: '6 7 1 3 6 7 5M 1',
      lead: "3:3 1':3 3':2 | 4':1.5 3':1.5 2':5 | 5:3 3':3 4':2 | 5':6 3':1 4':1 | 3':2 1':1 3':1 4':2 3':2 | 2':2 7:1 2':1 4':2 2':2 | 5':3 4':1 2':2 #7:2 | 1':6 -:2",
      lead2: 'tercas', groove: ['galope', 'rasgueado'], dyn: 1, golpe: 'X..x..x. X..x..x. X..x..x. X..xX.xx',
    },
    // 3. O rei: fanfarra pontuada, pedal, b2.
    rei: {
      chords: '1 b2M 1 b2M 4 1 b2M 5M',
      lead: "1:1.5 1:0.5 1:1 5:3 -:2 | 6:1.5 5:1.5 4:3 -:2 | 1:1.5 1:0.5 5:1 1':3 -:2 | b2':1.5 1':1.5 6:3 -:2 | 4:1.5 4:0.5 1':1 4':3 -:2 | 3':1.5 2':1.5 1':3 5:2 | b2':3 4':3 b2':2 | #7:2 2':2 5':4",
      lead2: "5:1.5 5:0.5 5:1 1':3 -:2 | 1':1.5 7:1.5 6:3 -:2 | 5:1.5 5:0.5 1':1 3':3 -:2 | 4':1.5 3':1.5 b2':3 -:2 | 1':1.5 1':0.5 4:1 1':3 -:2 | 1':1.5 7:1.5 5:3 3:2 | 4:3 b2':3 6:2 | 5:2 #7:2 2':4",
      groove: ['pedal', 'rasgueado'], dyn: 0.95, golpe: 'X..xX.x. X..xX.xx',
    },
    // Duelo: a ocarina ataca em corrida e o violão responde.
    duelo: {
      chords: '1 7 6 5M 4 7 b2M 5M',
      lead: "5':1 4':1 3':1 4':1 3':1 2':1 1':2 | 7:1 2':1 4':4 -:2 | 3':1 4':1 3':1 2':1 1':1 7:1 6:2 | 5:1 #7:1 2':4 -:2 | 1':1 2':1 3':1 1':1 4':4 | 2':1 3':1 4':1 2':1 5':4 | 6':3 4':3 b2':2 | 2':1 3':1 2':1 1':1 #7:2 2':2",
      lead2: "-:8 | 5:2 2':4 -:2 | -:8 | 5:2 #7:4 -:2 | 6:4 1':4 | 5:4 2':4 | 4':3 b2':3 6:2 | #7:4 5:4",
      groove: ['sincopa', 'rasgueado'], dyn: 1, golpe: 'X..x..x. X..xX.xx',
    },
    // Amanhece: o refrão (gloria) em maior, com o ponto mais alto no b6 e o motivo na 2ª voz.
    aurora: {
      chords: '1M #6m 4M 1M 6 7 1M 1M',
      lead: "1':3 5':3 4':2 | #3':1.5 2':1.5 1':5 | 4':3 1':3 4':2 | 5':1.5 4':1.5 #3':5 | 3':3 6':3 5':2 | 4':3 2':3 4':2 | 5':8 | #3':2 2':1 1':5",
      lead2: "5:3 1':3 1':2 | 1':1.5 #6:1.5 #3:5 | #6:3 #6:3 1':2 | #3':1.5 1':1.5 1':5 | 1':3 3':3 1':2 | 2':3 7:3 2':2 | 1:3 5:3 1':2 | 1':2 7:1 5:5",
      groove: 'rasgueado', dyn: 1, golpe: 'X..x..x. X..xX.xx',
    },
  },
  intro: ['estrelas'],
  stages: [['noite1', 'noite2'], ['cavalga', 'lua'], ['gloria', 'constelacao'], ['rei', 'aurora'], ['duelo', 'aurora'], ['aurora', 'duelo', 'aurora']],
};
