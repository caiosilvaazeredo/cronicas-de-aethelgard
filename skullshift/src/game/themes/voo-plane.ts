import { PHRYG_DOM, type Tweak } from '../score';

/**
 * Duelo no Céu: flamenco de fogo. Frígio dominante, cadência andaluza (4, b3, 2, 1) e rasgueado.
 * O motivo dos voos cai pelo b2 (2' → 1'), e no triunfo do chefe o 2 vira maior: o céu abre.
 */
export const BRASA: Tweak = {
  transpose: 1,
  tempo: 1.05,
  mode: PHRYG_DOM,
  meter: 4,
  sections: {
    // Chamada: o violão risca o fósforo e a ocarina sobe do grave.
    fosforo: { chords: '1 2', lead: '-:8 | -:4 5,:1 7,:1 2:2', groove: ['rasgueado', 'pedal'], dyn: 0.5, golpe: 'X..x..x.' },
    // Decolagem: sapateado na tônica e salto; sobe uma quarta e trava no b2, sem mostrar o motivo inteiro.
    faisca: {
      chords: '1 2/1 4 2',
      lead: "1:1 1:0.5 1:0.5 5:3 6:1 5:2 | 4:1.5 3:1.5 1:5 | 4:1 4:0.5 4:0.5 1':3 2':1 1':2 | 6:1.5 1':1.5 2':5",
      groove: ['pedal', 'alternado'], dyn: 0.3, golpe: 'X.......',
    },
    // Sobe de degrau em degrau e fica presa no b2: só resolve na etapa seguinte.
    subida: {
      chords: '1 b3M 4 2',
      lead: "1:1.5 2:1.5 3:3 5:2 | 5:1 6:1 7:1 5:1 7:4 | 6:1.5 7:1.5 1':3 2':2 | 4':3 1':1 2':4",
      groove: ['pedal', 'pedal', 'pedal', 'sincopa'], dyn: 0.4, golpe: 'X.....x.',
    },
    // Ondas: tema do duelo, em cavalgada.
    duelo: {
      chords: '1 2/1 4 b3M 1 7 2 1',
      lead: "1:1 1:0.5 1:0.5 5:3 1':3 | 2':1.5 1':1.5 5:5 | 6:1 5:1 6:1 1':3 7:2 | 5:2 4:0.5 5:0.5 4:1 b3:4 | 1:1.5 3:1.5 5:3 1':2 | 2':1 4':3 2':2 1':2 | 2':1.5 1':1.5 6:1 5:1 4:3 | 3:1 4:0.5 3:0.5 2:1 1:5",
      groove: ['sincopa', 'galope'], dyn: 0.65, golpe: 'X.....x.',
    },
    // Canto: a cadência andaluza desce chorando, e volta a subir.
    canto: {
      chords: '4 b3M 2 1 4 b3M 2 1',
      lead: "1':2 7:1 6:1 4:4 | 7:2 6:1 5:1 b3:4 | 6:2 5:1 4:1 2:2 4:2 | 5:3 4:1 3:4 | 4:1.5 6:1.5 1':3 4':2 | ^b3':1.5 2':1.5 7:5 | 6:1.5 7:1.5 6:1.5 5:1.5 4:2 | 5:3 3:3 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'rasgueado'], dyn: 0.7, golpe: 'X..x..x.',
    },
    // Auge: roda de quintas com a ocarina no alto e a segunda voz em terças.
    incendio: {
      chords: '4 7 b3M 6M 2 b3M/2 2 1',
      lead: "1':3 4':3 2':1 b3':1 | 4':1.5 2':1.5 7:3 1':1 2':1 | b3':3 7:3 1':1 2':1 | b3':2 2':1 1':1 6:4 | 6:1.5 1':1.5 2':3 4':2 | 5':3 4':1 2':2 1':2 | 2':1.5 4':1.5 2':1 1':2 6:2 | 1':1 2':1 3':4 1':2",
      lead2: "6:3 1':3 6:1 1':1 | 2':1.5 7:1.5 4:3 5:1 7:1 | 7:3 5:3 5:1 7:1 | 1':2 7:1 6:1 b3:4 | 4:1.5 6:1.5 6:3 2':2 | b3':3 2':1 6:2 6:2 | 6:1.5 2':1.5 6:1 6:2 4:2 | 5:1 5:1 1':4 5:2", groove: 'rasgueado', dyn: 0.9, golpe: 'X..x..x.',
    },
    // O motivo volta de cabeça erguida, por cima da oitava.
    labareda: {
      chords: '1 2 b3M 2/1 1 7 4/2 1',
      lead: "1':3 5:3 1':1 2':1 | 4':1 2':3 1':2 6:2 | b3':3 5:3 7:1 1':1 | 2':1.5 1':1.5 5:5 | 1:0.5 2:0.5 3:1 5:1 7:1 1':2 5:2 | 4':2 2':1 4':1 2':1 1':1 7:2 | 1':1.5 6:1.5 4:1 4:1 6:2 2':1 | 3':3 2':1 1':4",
      lead2: 'sextas', groove: ['rasgueado', 'rasgueado', 'rasgueado', 'galope'], dyn: 1, golpe: 'X.xX.xXx',
    },
    // Chefe: o Diabrete bate asa no grave, martelando o semitom; a 2ª ocarina responde de longe.
    diabrete: {
      chords: '1 2 1 b3M/2 1 2 7 2',
      lead: "1:1.5 1:1.5 2:1 1:4 | 2:1.5 4:1.5 6:3 5:2 | 1:1.5 1:1.5 3:1 5:4 | 5:1 4:1 b3:1 2:5 | 5:1.5 5:1.5 6:1 5:4 | 6:1.5 1':1.5 2':3 1':2 | 7:1 1':1 2':1 4':1 2':2 7:2 | 2':2 1':1 2':1 4':4",
      lead2: "-:5 5:1 6:1 5:1 | -:8 | -:5 1':1 2':1 1':1 | -:4 4:1 6:1 4:2 | 3:1.5 3:1.5 4:1 3:4 | 4:1.5 6:1.5 6:3 6:2 | 4:1 4:1 7:1 7:1 7:2 4:2 | 6:2 6:1 6:1 2':4",
      groove: ['rasgueado', 'pedal', 'rasgueado', 'rasgueado'], dyn: 0.85, golpe: 'X.xX.xX.',
    },
    // Duelo: o motivo sobe para o 4º grau, no galope.
    investida: {
      chords: '4 b3M/4 2 1 4 b3M 2 1',
      lead: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 2':3 6:3 4:2 | 5:1 6:0.5 5:0.5 4:1 3:5 | 4:1 6:1 1':1 4':3 1':2 | b3':1.5 4':1.5 b3':1 7:4 | 2':1 b3':1 2':1 1':1 6:2 4:2 | 5:1 3:1 5:1 7:1 1':4",
      lead2: 'tercas', groove: ['galope', 'galope', 'rasgueado', 'rasgueado'], dyn: 0.95, golpe: 'X.xXx.Xx',
    },
    // Triunfo (12 s depois do Diabrete): fanfarra no alto, o 2 maior (#2), b6 → b7 → 1.
    vitoria: {
      chords: '1 7M 6M 7M 1 7M 6M/7M 1',
      lead: "1':1.5 5:0.5 1':1 3':3 5':2 | 4':1.5 #2':1.5 7:5 | b3':3 1':3 6:2 | #2':1 b3':1 #2':1 4':5 | 5':3 3':3 1':2 | 4':3 #2':1 7:4 | 1':1.5 b3':1.5 1':1 #2':2 4':2 | 5':2 3':1 1':5",
      lead2: "5:1.5 3:0.5 5:1 1':3 1':2 | #2':1.5 7:1.5 4:5 | 1':3 6:3 b3:2 | 7:1 1':1 7:1 #2':5 | 3':3 1':3 5:2 | #2':3 7:1 4:4 | 6:1.5 1':1.5 6:1 7:2 #2':2 | 3':2 1':1 5:5",
      groove: 'rasgueado', dyn: 1, golpe: 'X.xXx.Xx',
    },
  },
  intro: ['fosforo'],
  form: ['duelo', 'canto', 'incendio', 'labareda'],
  stages: [['faisca', 'subida'], ['duelo', 'canto'], ['incendio', 'labareda'], ['diabrete', 'vitoria'], ['investida', 'vitoria'], ['vitoria', 'investida', 'vitoria']],
};
