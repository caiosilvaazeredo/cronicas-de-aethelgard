import { PHRYG_DOM, type Tweak } from '../score';

/**
 * Duelo no Céu: flamenco de fogo. Frígio dominante, cadência andaluza (4, b3, 2, 1) e rasgueado.
 * O motivo dos voos cai pelo b2 (2' → 1'). O auge vai com uma ocarina só: a segunda, o rasgueado cheio e o
 * tampo entram com o Diabrete, e o 2 maior (o céu que abre) só toca na última parte da vida dele.
 */
export const BRASA: Tweak = {
  transpose: 1,
  tempo: 1.05,
  mode: PHRYG_DOM,
  meter: 4,
  sections: {
    // Sobe de degrau em degrau e fica presa no b2: só resolve na etapa seguinte.
    subida: {
      chords: '1 b3M 4 2',
      lead: "5:1.5 6:1.5 3:3 5:2 | 5:1 6:1 7:1 5:1 7:4 | 6:1.5 7:1.5 1':3 2':2 | 4':3 1':1 2':4",
      groove: ['pedal', 'pedal', 'pedal', 'sincopa'], dyn: 0.4, golpe: 'X.....x.',
    },
    // Ondas: tema do duelo, em cavalgada. Cada tema das ondas tem 4 compassos: os dois tocam antes do auge.
    duelo: {
      chords: '1 2/1 4 b3M',
      lead: "1:1 1:0.5 1:0.5 5:3 1':3 | 2':1.5 1':1.5 5:5 | 6:1 5:1 6:1 1':3 7:2 | 5:2 4:0.5 5:0.5 4:1 b3:2 -:2",
      gui: "1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 7,:2 | 2:1.5 2:0.5 2:2 1:1.5 1:0.5 5,:2 | 4:1.5 4:0.5 4 1:1.5 1:0.5 1 4:2 | b3:1.5 b3:0.5 b3 7,:1.5 7,:0.5 7, b3:2",
      groove: ['sincopa', 'galope'], dyn: [0.5, 0.6], golpe: 'X.....x.',
    },
    duelo2: {
      chords: '1 7 2 1',
      lead: "1:1.5 3:1.5 5:3 1':2 | 2':1 4':3 2':2 1':2 | 2':1.5 1':1.5 6:1 5:1 4:3 | 3:1 4:0.5 3:0.5 2:1 1:3 -:2",
      gui: "1:2 3:2 5:2 3:2 | 7,:2 2:2 4:2 b3:2 | 2:2 4:2 6:2 4:2 | 1:2 5,:2 1:2 3:2",
      groove: ['sincopa', 'galope'], dyn: 0.62, golpe: 'X.....x.',
    },
    // Canto: a cadência andaluza desce chorando...
    canto: {
      chords: '4 b3M 2 1',
      lead: "1':2 7:1 6:1 4:4 | 7:2 6:1 5:1 b3:4 | 6:2 5:1 4:1 2:2 4:2 | 5:3 4:1 3:2 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'galope'], dyn: [0.55, 0.62], golpe: 'X..x..x.',
    },
    // ...e volta a subir.
    canto2: {
      chords: '4 b3M 2 1',
      lead: "4:1.5 6:1.5 1':3 4':2 | ^b3':1.5 2':1.5 7:5 | 6:1.5 7:1.5 6:1.5 5:1.5 4:2 | 5:3 3:3 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'rasgueado'], dyn: 0.62, golpe: 'X..x..x.',
    },
    // Auge: roda de quintas com a ocarina no alto, sozinha. O fogo cheio fica para o chefe.
    incendio: {
      chords: '4 7 b3M 6M 2 b3M/2 2 1',
      lead: "1':3 4':3 2':1 b3':1 | 4':1.5 2':1.5 7:3 1':1 2':1 | b3':3 7:3 1':1 2':1 | b3':2 2':1 1':1 6:2 -:2 | 6:1.5 1':1.5 2':3 4':2 | 5':3 4':1 2':2 1':2 | 2':1.5 4':1.5 2':1 1':2 6:2 | 1':1 2':1 3':2 -:2 1':2",
      groove: ['galope', 'rasgueado'], dyn: [0.66, 0.82], golpe: 'X..x..x.',
    },
    // O motivo volta de cabeça erguida, por cima da oitava.
    labareda: {
      chords: '1 2 b3M 2/1 1 7 4/2 1',
      lead: "1':3 5:3 1':1 2':1 | 4':1 2':3 1':2 6:2 | b3':3 5:3 7:1 1':1 | 2':1.5 1':1.5 5:3 -:2 | 1:0.5 2:0.5 3:1 5:1 7:1 1':2 5:2 | 4':2 2':1 4':1 2':1 1':1 7:2 | 1':1.5 6:1.5 4:1 4:1 6:2 2':1 | 3':3 2':1 1':4",
      leadAlt: "1':3 5:3 1':1 2':1 | 4':1 2':3 1':2 6:2 | 5':3 b3':3 2':1 1':1 | 6:1.5 2':1.5 1':3 -:2 | 5:0.5 6:0.5 7:1 1':1 3':1 5':2 3':2 | 2':2 4':1 2':1 7:1 2':1 4:2 | 6:1.5 1':1.5 4':1 2':1 6:2 4:1 | 5:3 7:1 1':4",
      groove: ['galope', 'rasgueado'], dyn: [0.76, 0.84], golpe: 'X.x.X.x.',
    },
    // Chefe: o Diabrete bate asa no grave, martelando o semitom; a 2ª ocarina responde de longe.
    diabrete: {
      chords: '1 2.1 1 b3M/2 1 2 7 2',
      lead: "1:1.5 1:1.5 2:1 1:4 | 2:1.5 4:1.5 6:3 5:2 | 1:1.5 1:1.5 3:1 5:4 | 5:1 4:1 b3:1 2:3 -:2 | 5:1.5 5:1.5 6:1 5:4 | 6:1.5 1':1.5 2':3 1':2 | 7:1 1':1 2':1 4':1 2':2 7:2 | 2':2 1':1 2':1 4':2 -:2",
      lead2: "-:5 5:1 6:1 5:1 | -:8 | -:5 1':1 2':1 1':1 | -:4 4:1 6:1 4:2 | 3:1.5 3:1.5 4:1 3:4 | 4:1.5 6:1.5 6:3 6:2 | 4:1 4:1 7:1 7:1 7:2 4:2 | 6:2 6:1 6:1 2':2 -:2",
      gui: "1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 1:2 | 1:1.5 1:0.5 1 2:1.5 2:0.5 2 1:2 | 1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 1:2 | b3:1.5 b3:0.5 b3:2 2:1.5 2:0.5 2:2 | 1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 7,:2 | 2:1.5 2:0.5 2 6,:1.5 6,:0.5 6, 2:2 | 7,:1.5 7,:0.5 7, 4:1.5 4:0.5 4 7,:2 | 2:1.5 2:0.5 2 6,:1.5 6,:0.5 6, 2:2",
      groove: ['rasgueado', 'pedal', 'rasgueado', 'rasgueado'], dyn: [0.66, 0.78], golpe: 'X.xX.xX.',
    },
    // Duelo: o motivo sobe para o 4º grau, no galope.
    investida: {
      chords: '4 b3M/4 2 1 4 b3M 2 1',
      lead: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 2':3 6:3 4:2 | 5:1 6:0.5 5:0.5 4:1 3:3 -:2 | 4:1 6:1 1':1 4':3 1':2 | b3':1.5 4':1.5 b3':1 7:4 | 2':1 b3':1 2':1 1':1 6:2 4:2 | 5:1 3:1 5:1 7:1 1':4",
      leadAlt: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 6:3 2':3 4':2 | 3':1 4':0.5 3':0.5 2':1 1':3 -:2 | 6:1 1':1 4':1 1':3 6:2 | 7:1.5 b3':1.5 5':1 b3':4 | 4':1 b3':1 2':1 1':1 2':2 6:2 | 1':1 5:1 7:1 2':1 1':4",
      groove: ['galope', 'rasgueado'], dyn: 0.84, golpe: 'X.xXx.Xx',
    },
    // A mesma investida na segunda parte da vida: agora a dois.
    investida2: {
      chords: '4 b3M/4 2 1 4 b3M 2 1',
      lead: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 2':3 6:3 4:2 | 5:1 6:0.5 5:0.5 4:1 3:3 -:2 | 4:1 6:1 1':1 4':3 1':2 | b3':1.5 4':1.5 b3':1 7:4 | 2':1 b3':1 2':1 1':1 6:2 4:2 | 5:1 3:1 5:1 7:1 1':4",
      leadAlt: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 6:3 2':3 4':2 | 3':1 4':0.5 3':0.5 2':1 1':3 -:2 | 6:1 1':1 4':1 1':3 6:2 | 7:1.5 b3':1.5 5':1 b3':4 | 4':1 b3':1 2':1 1':1 2':2 6:2 | 1':1 5:1 7:1 2':1 1':4",
      lead2: 'tercas', groove: ['galope', 'rasgueado'], dyn: 0.92, golpe: 'X.xXx.Xx',
    },
    // A última parte da vida: o incêndio do auge, agora com tudo pegando fogo.
    incendio2: {
      chords: '4 7 b3M 6M 2 b3M/2 2 1',
      lead: "1':3 4':3 2':1 b3':1 | 4':1.5 2':1.5 7:3 1':1 2':1 | b3':3 7:3 1':1 2':1 | b3':2 2':1 1':1 6:2 -:2 | 6:1.5 1':1.5 2':3 4':2 | 5':3 4':1 2':2 1':2 | 2':1.5 4':1.5 2':1 1':2 6:2 | 1':1 2':1 3':2 -:2 1':2",
      lead2: "6:3 1':3 6:1 1':1 | 2':1.5 7:1.5 4:3 5:1 7:1 | 7:3 5:3 5:1 7:1 | 1':2 7:1 6:1 b3:2 -:2 | 4:1.5 6:1.5 6:3 2':2 | b3':3 2':1 6:2 6:2 | 6:1.5 2':1.5 6:1 6:2 4:2 | 5:1 5:1 1':2 -:2 5:2",
      groove: 'rasgueado', dyn: 0.94, golpe: 'X.xX.xXx',
    },
    // Triunfo (12 s depois do Diabrete): fanfarra no alto, o 2 maior (#2), b6 → b7 → 1.
    vitoria: {
      chords: '1 7M 6M 7M 1 7M 6M/7M 1',
      lead: "1':1.5 5:0.5 1':1 3':3 5':2 | 4':1.5 #2':1.5 7:5 | b3':3 1':3 6:2 | #2':1 b3':1 #2':1 4':3 -:2 | 5':3 3':3 1':2 | 4':3 #2':1 7:4 | 1':1.5 b3':1.5 1':1 #2':2 4':2 | 5':2 3':1 1':5",
      lead2: "5:1.5 3:0.5 5:1 1':3 1':2 | #2':1.5 7:1.5 4:5 | 1':3 6:3 b3:2 | 7:1 1':1 7:1 #2':3 -:2 | 3':3 1':3 5:2 | #2':3 7:1 4:4 | 6:1.5 1':1.5 6:1 7:2 #2':2 | 3':2 1':1 5:5",
      groove: 'rasgueado', dyn: 1, golpe: 'X.xXx.Xx',
    },
    // Decolagem: sapateado na tônica e salto; sobe uma quarta e trava no b2, sem mostrar o motivo inteiro.
    faisca: {
      chords: '1 2.1 4 2',
      lead: "1:1 1:0.5 1:0.5 5:3 6:1 5:2 | 4:1.5 6:1.5 2:3 -:2 | 4:1 4:0.5 4:0.5 1':3 2':1 1':2 | 6:1.5 1':1.5 2':3 -:2",
      groove: ['pedal', 'pedal', 'alternado', 'galope'], dyn: [0.15, 0.5], golpe: 'X....... ........ X...x... X..x..xx',
    },
  },
  intro: [],
  form: ['duelo', 'canto', 'incendio', 'labareda'],
  stages: [['faisca', 'subida'], ['duelo', 'canto', 'duelo2', 'canto2'], ['incendio', 'labareda'], ['diabrete', 'investida'], ['incendio2', 'investida2'], ['vitoria', 'incendio2', 'vitoria']],
};
