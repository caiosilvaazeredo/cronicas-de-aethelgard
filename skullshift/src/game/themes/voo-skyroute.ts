import { MIXO, type Tweak } from '../score';

/**
 * Rota do Vento: primeiro voo de dia no reino inimigo. Dó mixolídio, claro e largo. É a dona do motivo dos voos
 * (1 5 1' | 2' 1' 5): nasce truncado na decolagem, abre inteiro nas ondas e, no auge, aparece virado (1' 5 1').
 * Escrita para os 34 s do voo: 4 compassos de decolagem, 4 a 6 de ondas, 6 de auge, 2 de nuvem e 4 de triunfo.
 */
export const VENTO: Tweak = {
  transpose: 3,
  tempo: 1,
  mode: MIXO,
  meter: 4,
  sections: {
    // Só na segunda tentativa (o andamento já entra rápido): a subida ganha mais dois ou quatro compassos.
    D2: {
      chords: '5 1 4 5M',
      lead: "2:3 5:3 7:2 | 1':1.5 7:1.5 5:3 -:2 | 6:3 1':3 6:2 | #7:3 6:1 5:2 2:2",
      groove: ['alternado', 'galope'], dyn: [0.42, 0.55], golpe: 'X.......',
    },
    // Ondas: o motivo inteiro, a galope.
    A: {
      chords: '1 7 4 5M 1 2 7 1',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:1.5 5:1.5 4:3 6:2 | 5:1.5 4:1.5 2:3 -:2 | 1:3 5:3 1':2 | 2':1.5 1':1.5 6:5 | 7:1.5 6:1.5 5:1 4:2 2:2 | 1:6 -:2",
      leadAlt: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 4:1.5 6:1.5 1':3 6:2 | 7:1.5 6:1.5 5:3 -:2 | 1':3 5:3 3:2 | 4:1.5 6:1.5 2':5 | 4':1.5 2':1.5 7:1 6:2 4:2 | 1:6 -:2",
      gui: "1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 7,:2 | 7,:1.5 7,:0.5 7, 4:1.5 4:0.5 4 7,:2 | 4:1.5 4:0.5 4 1:1.5 1:0.5 1 4:2 | 5,:1.5 5,:0.5 5, #7,:1.5 #7,:0.5 #7, 2:2 | -:8 | -:8 | -:8 | -:8",
      groove: 'galope', dyn: [0.55, 0.66], golpe: 'X...x...',
    },
    // Entre as nuvens: região do 6 menor, síncope, um clarão lídio (2M).
    B: {
      chords: '6 4 1 5M 6 2M 4/5M 5sus/5M',
      lead: "3:1 6:3 5:1 3:3 | 4:1 6:3 1':4 | 5:1 3:3 2:1 1:3 | 2:4 5:4 | 3:1 6:3 #7:1 1':3 | 2':3 1':1 6:2 #4:2 | 6:1.5 1':1.5 6:1 5:1 6:1 #7:2 | 1':3 #7:3 5:2",
      groove: ['galope', 'galope', 'campanella', 'galope'], dyn: 0.62, golpe: 'X..x..x.',
    },
    // Auge: o motivo virado, no alto; cada volta chega um grau acima, até o 4' do 6º compasso. Uma ocarina só.
    S: {
      chords: '1 7 4 1.3 6 4 b6M/7 1',
      lead: "1':3 5:1 1':1 3':3 | 2':1.5 1':1.5 7:2 2':3 | 1':3 6:1 1':1 2':3 | 3':1.5 2':1.5 5:3 -:2 | 1':3 6:1 1':1 3':3 | 4':3 3':1 2':1 1':3 | 1':2 b6:1 1':1 2':2 7:1 2':1 | 1':5 5:1 6:1 7:1",
      leadAlt: "1':3 5:1 1':1 3':3 | 2':1.5 1':1.5 7:2 2':3 | 4':3 1':1 6:1 1':3 | 5:1.5 6:1.5 1':3 -:2 | 3':3 1':1 3':1 1':3 | 2':1.5 1':1.5 6:1 1':4 | b6:2 1':1 b3':1 4':2 2':1 7:1 | 1':5 5:1 6:1 7:1",
      groove: ['galope', 'galope', 'galope', 'rasgueado', 'galope', 'rasgueado'], dyn: [0.72, 0.92], golpe: 'X.x.X.x. X.x.X.xx',
    },
    // O motivo de volta, com contracanto escrito e final para cima.
    A2: {
      chords: '1 7 4 5 1 2 7 1',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:1.5 5:1.5 4:3 6:2 | 5:1.5 4:1.5 2:4 -:1 | 1:3 5:3 1':2 | 2':1.5 1':1.5 6:5 | 7:1.5 1':1.5 7:1 5:2 7:2 | 1':6 -:2",
      lead2: '-:3 3:3 3:2 | 4:3 -:1 7,:1 2:3 | 4:1.5 3:1.5 1:3 4:2 | 2:1.5 2:1.5 7,:3 5,:2 | -:3 3:3 5:2 | 4:3 2:1 4:1 2:1 4:2 | 4:1.5 4:1.5 4:1 2:2 4:2 | 3:1.5 4:1.5 5:5',
      groove: ['galope', 'rasgueado'], dyn: 0.92, golpe: 'X.x.X.xx X..x..x.',
    },
    // Esquadrão final: dois compassos de nuvem preta (tom menor, pedal) e a dominante já empurra.
    T: {
      chords: '1m b6M/5M',
      lead: "1:1.5 5:1.5 b6:3 5:2 | b6:1.5 1':1.5 b6:1 #7:2 2':2",
      groove: ['pedal', 'rasgueado'], dyn: [0.8, 0.95], golpe: 'X..x..x. X..X..Xx',
    },
    // Triunfo: quatro compassos, inteiro antes do pouso. Fanfarra até o 4' e um clarão lídio (2M) antes de casa.
    V: {
      chords: '1 4 2M/5M 1',
      lead: "1':2 1':1 5:1 1':1 3':3 | 4':1.5 3':1.5 1':5 | 2':1.5 1':1.5 6:1 #7:2 2':2 | 3':1.5 2':0.5 1':6",
      lead2: "5:2 5:1 3:1 5:1 1':3 | 1':1.5 1':1.5 6:5 | 6:1.5 6:1.5 #4:1 5:2 #7:2 | 1':1.5 7:0.5 5:6",
      groove: 'rasgueado', dyn: 1, golpe: 'X.x.X.xx X.xXx.Xx',
    },
    // Decolagem: parte do silêncio, e cada compasso sobe mais um pouco. O motivo ainda sem chegar ao alto.
    D1: {
      chords: '1 4 1.3 5M',
      lead: "-:2 1:1 2:1 5:4 | 4:1.5 3:1.5 1:5 | 1:3 5:3 6:2 | 5:1.5 6:1.5 #7:3 -:2",
      groove: ['campanella', 'campanella', 'alternado', 'galope'], dyn: [0.12, 0.5], golpe: '........ ........ X....... X...X.X.',
    },
    // Se o último esquadrão demora a cair: a festa segue, com a segunda ocarina.
    S2: {
      chords: '1 7 4 1 6 4 b6M/7 1',
      lead: "1':3 5:1 1':1 3':3 | 2':1.5 1':1.5 7:2 2':3 | 1':3 6:1 1':1 2':3 | 3':1.5 2':1.5 5:3 -:2 | 1':3 6:1 1':1 3':3 | 4':3 3':1 2':1 1':3 | 1':2 b6:1 1':1 2':2 7:1 2':1 | 1':5 5:1 6:1 7:1",
      lead2: "5:3 3:1 5:1 1':3 | 7:1.5 6:1.5 4:2 7:3 | 6:3 4:1 6:1 6:3 | 1':1.5 7:1.5 3:3 -:2 | 6:3 3:1 6:1 1':3 | 1':3 1':1 7:1 6:3 | b6:2 b3:1 b6:1 7:2 4:1 7:1 | 3:5 3:1 4:1 5:1",
      groove: ['galope', 'rasgueado'], dyn: 1, golpe: 'X.x.X.x. X.x.X.xx',
    },
  },
  intro: [],
  stages: [['D1', 'D2'], ['A', 'B'], ['S', 'A2'], ['T', 'V', 'S2', 'A2']],
};
