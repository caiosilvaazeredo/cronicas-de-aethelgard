import { AEOLIAN, type Tweak } from '../score';

/**
 * O voo final, noite estrelada, contra o rei inimigo. O motivo dos voos conta a batalha: estrelas
 * (o salto de quinta, com espaço), galope, o salto uma oitava acima, a fanfarra pontuada do rei
 * que o quebra com o b2. O auge vai com uma ocarina; a segunda entra com o rei. O tom MAIOR (aurora)
 * espera a última parte da vida dele: amanhece quando a luta está ganha.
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
    // Só na segunda tentativa: mais dois ou quatro compassos de noite, sempre com a dominante no fim do par.
    noite2: {
      chords: '6 5M 4 5M',
      lead: "6:3 1':5 | 2':1.5 #7:1.5 5:3 -:2 | 6:3 5:1 4:4 | #7,:2 2:2 5:4",
      groove: ['campanella', 'galope'], dyn: 0.35, golpe: '........ X....... X....... X...X.X.',
    },
    // 1. A cavalgada entre as estrelas: o salto do motivo em passo largo.
    cavalga: {
      chords: '1 7/1 6 7',
      lead: "1:1.5 5:1.5 1':3 7:2 | 2':3 7:1 5:4 | 6:3 1':3 6:2 | 7:1.5 6:1.5 4:3 -:2",
      groove: 'galope', dyn: [0.42, 0.5], golpe: 'X.......',
    },
    cavalga2: {
      chords: '1 3 4 5M',
      lead: "1:1.5 5:1.5 1':3 3':2 | 3':1.5 2':1.5 7:5 | 1':2 7:1 1':1 2':2 1':2 | #7:3 2':3 -:2",
      groove: 'galope', dyn: 0.55, golpe: 'X.......',
    },
    lua: {
      chords: '6 7 1.3 3 6 7 4 5M',
      lead: "1':5 7:1 1':1 2':1 | 2':3 1':1 7:4 | 3':2 1':1 5:5 | 5:1 6:1 7:1 1':1 7:2 -:2 | 1':5 2':1 3':1 1':1 | 4':4 3':1 2':3 | 1':2 2':1 3':3 1':2 | 2':3 #7:1 5:1 5:1 #6:1 #7:1",
      leadAlt: "1':5 7:1 1':1 2':1 | 2':3 1':1 7:4 | 5:2 1':1 3':5 | 2':1 1':1 7:1 5:1 3:2 -:2 | 6:5 7:1 1':1 3':1 | 2':4 4':1 2':3 | 4':2 3':1 1':3 6:2 | 5:3 #7:1 2':1 5:1 #6:1 #7:1",
      groove: ['galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'tremolo'], dyn: [0.5, 0.62],
      golpe: 'X....... X.....x. X....... X.....x. X....... X.....x. X..x..x. X.x.XxXx',
    },
    // 2. O salto do motivo, agora uma oitava acima. Da segunda vez passa do teto. Uma ocarina só: o coro é do chefe.
    gloria: {
      chords: '1 6 3 7 1 6 4 5M',
      lead: "1':3 5':3 4':2 | 3':1.5 2':1.5 1':5 | 7:3 3':3 5':2 | 4':1.5 3':1.5 2':3 -:2 | 1':3 5':3 5':2 | 6':1.5 5':1.5 3':5 | 4':2 3':1 2':1 1':2 4':2 | 2':3 3':1 2':2 #7:2",
      groove: ['galope', 'rasgueado'], dyn: [0.66, 0.84], golpe: 'X..x..x.',
    },
    // Subida em degraus até a nota longa, e a queda que resolve.
    constelacao: {
      chords: '6 7 1.3 3 6 7 5M 1',
      lead: "3':3 1':3 3':2 | 4':1.5 3':1.5 2':5 | 5:3 3':3 4':2 | 5':4 -:2 3':1 4':1 | 3':2 1':1 3':1 4':2 3':2 | 2':2 7:1 2':1 4':2 2':2 | 5':3 4':1 2':2 #7:2 | 1':6 -:2",
      groove: ['galope', 'rasgueado'], dyn: [0.76, 0.86], golpe: 'X..x..x.',
    },
    // 3. O rei: fanfarra pontuada, pedal, b2.
    rei: {
      chords: '1 b2M.1 1 b2M.1 4 1 b2M 5M',
      lead: "1:1.5 1:0.5 1:1 5:3 -:2 | 6:1.5 5:1.5 4:3 -:2 | 1:1.5 1:0.5 5:1 1':3 -:2 | b2':1.5 1':1.5 6:3 -:2 | 4:1.5 4:0.5 1':1 4':3 -:2 | 3':1.5 2':1.5 1':3 5:2 | b2':3 4':3 b2':2 | #7:2 2':2 5':4",
      lead2: "5:1.5 5:0.5 5:1 1':3 -:2 | 1':1.5 7:1.5 6:3 -:2 | 5:1.5 5:0.5 1':1 3':3 -:2 | 4':1.5 3':1.5 b2':3 -:2 | 1':1.5 1':0.5 4:1 1':3 -:2 | 1':1.5 7:1.5 5:3 3:2 | 4:3 b2':3 6:2 | 5:2 #7:2 2':4",
      groove: ['pedal', 'rasgueado'], dyn: 0.97, golpe: 'X..xX.x. X..xX.xx',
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
      lead: "1':3 5':3 4':2 | #3':1.5 2':1.5 1':5 | 4':3 1':3 4':2 | 5':1.5 4':1.5 #3':3 -:2 | 3':3 6':3 5':2 | 4':3 2':3 4':2 | 5':8 | #3':2 2':1 1':5",
      lead2: "5:3 1':3 1':2 | 1':1.5 #6:1.5 #3:5 | #6:3 #6:3 1':2 | #3':1.5 1':1.5 1':3 -:2 | 1':3 3':3 1':2 | 2':3 7:3 2':2 | 1:3 5:3 1':2 | 1':2 7:1 5:5",
      groove: 'rasgueado', dyn: 1, golpe: 'X..x..x. X..xX.xx',
    },
    // As mesmas duas melodias do auge, com a segunda ocarina e o violão inteiro: uma para cada parte da vida do rei.
    constelacao2: {
      chords: '6 7 1.3 3 6 7 5M 1',
      lead: "3':3 1':3 3':2 | 4':1.5 3':1.5 2':5 | 5:3 3':3 4':2 | 5':4 -:2 3':1 4':1 | 3':2 1':1 3':1 4':2 3':2 | 2':2 7:1 2':1 4':2 2':2 | 5':3 4':1 2':2 #7:2 | 1':6 -:2",
      leadAlt: "3':3 1':3 3':2 | 4':1.5 3':1.5 2':5 | 3':3 1':3 5:2 | 7:4 -:2 1':1 2':1 | 1':2 6:1 1':1 3':2 1':2 | 4':2 2':1 4':1 2':2 7:2 | 2':3 4':1 5':2 2':2 | 1':6 -:2",
      lead2: 'tercas', groove: ['galope', 'rasgueado'], dyn: 0.94, golpe: 'X..x..x. X..xX.xx',
    },
    gloria2: {
      chords: '1 6 3 7 1 6 4 5M',
      lead: "1':3 5':3 4':2 | 3':1.5 2':1.5 1':5 | 7:3 3':3 5':2 | 4':1.5 3':1.5 2':3 -:2 | 1':3 5':3 5':2 | 6':1.5 5':1.5 3':5 | 4':2 3':1 2':1 1':2 4':2 | 2':3 3':1 2':2 #7:2",
      leadAlt: "1':3 5':3 4':2 | 3':1.5 2':1.5 1':5 | 5':3 3':3 7:2 | 2':1.5 3':1.5 4':3 -:2 | 3':3 1':3 5':2 | 4':1.5 3':1.5 1':5 | 6:2 1':1 2':1 4':2 1':2 | #7:3 2':1 4':2 2':2",
      lead2: 'tercas', groove: 'rasgueado', dyn: 1, golpe: 'X..xx.x. X..xX.xx',
    },
  },
  intro: ['estrelas'],
  stages: [['noite1', 'noite2'], ['cavalga', 'lua', 'cavalga2'], ['gloria', 'constelacao'], ['rei', 'constelacao2'], ['duelo', 'gloria2'], ['aurora', 'duelo', 'aurora']],
};
