import { HARMONIC, type Theme } from '../score';

/**
 * A luta contra o Xamã Hex, em Ré menor. Dois motivos brigam:
 *   HEX (de centro.ts), que cai:      5 4 3 7,   aqui com a nota repetida, mordendo
 *   MEMÓRIA (de memory.ts), que sobe: 5, 1 2 3 5
 * Etapa 0: Hex manda. Etapa 1: fúria flamenca e o duelo dos dois motivos, compasso a compasso.
 * Etapa 2: a memória vence em Ré MAIOR (#3, #6), sempre ameaçada pelo 6 e pelo 4 menores.
 * Cada etapa recomeça do começo quando a vida muda de parte: por isso todas abrem direto no tema.
 */
export const FINAL: Theme = {
  meter: 4,
  bpm: 144,
  root: 50,
  mode: HARMONIC,
  sections: {
    IN: { chords: '1 b2M 1 5M', lead: "-:8 | -:8 | -:8 | -:4 2 4 5 7", groove: 'rasgueado', dyn: 0.6, golpe: 'X..X..x.' },
    // ---- Etapa 0: o traidor ----
    HX: {
      chords: '1/5M 1 6M 5M 1 4 b2M 5M',
      lead: "5:1.5 5:0.5 5 4 3 7,:3 | 1 2 3 5:3 4 3 | 6:1.5 6:0.5 6 5 4 1:3 | 7, 1 2 5:4 - | 1':1.5 1':0.5 1' b7 5 3:3 | 4 5 6 1':3 b7 6 | b2':3 1' 6 4:3 | 7:2 5:2 2:3 -",
      leadAlt: "5:1.5 5:0.5 5 4 3 7,:3 | 1 2 3 5:3 4 3 | 1':1.5 1':0.5 1' b7 6 3:3 | 2 4 5 7:4 - | 5:1.5 5:0.5 5 b7 1' 5:3 | 6:3 5 4 1':3 | b2':1.5 1':0.5 b2' 1' 6 4:3 | 7:2 2':2 5:3 -",
      gui: "1:3 2 1 7,:3 | 1:1.5 1:0.5 1 5,:1.5 5,:0.5 5, 1:2 | 6,:3 5, 6, 3:3 | 5,:1.5 5,:0.5 5, 7,:1.5 7,:0.5 7, 5,:2 | 1:3 b7, 1 5,:3 | 4,:1.5 4,:0.5 4, 1:1.5 1:0.5 1 4,:2 | b2:3 1 b2 6,:3 | 5,:1.5 5,:0.5 5, 7,:1.5 7,:0.5 7, 2:2",
      groove: 'pedal', dyn: 0.55, golpe: 'X.....x.',
    },
    HX2: {
      chords: '1/5M 1 6M 4 b2M 1 4/5M 1',
      lead: "5:1.5 5:0.5 5 4 3 7,:3 | 1 2 3 5:3 4 3 | 1':1.5 1':0.5 1' b7 6 3:3 | 4 5 6 4:3 3 2 | 4:1.5 4:0.5 4 3 b2 6,:3 | 5, 1 3 5:3 4 3 | 4:2 6:2 5 4 2 7, | 1:6 -:2",
      groove: ['pedal', 'marcha'], dyn: 0.58, golpe: 'X.....x.',
    },
    // O vórtice: círculo de quintas girando para baixo, mundo após mundo, até o salto do fim.
    VO: {
      chords: '1 4 b7M 3M 6M 2 5M 5M',
      lead: "1 2 3 5:3 3:2 | 6:3 5 4:4 | b7, 1 2 4:3 2:2 | 5:3 4 3:4 | 6, b7, 1 3:3 1:2 | 4:3 3 2:4 | 5, 7, 2 4:3 2:2 | 5 6 7 2':4 -",
      groove: 'campanella', dyn: 0.5,
    },
    // Ossian canta por cima, notas largas: o único respiro da luta.
    CO: {
      chords: '6M b7M 1 1 4 b2M 5M 5M',
      lead: "3:4 6:4 | b7:6 1' 2' | 1':5 b7 5:2 | 3:6 -:2 | 4:4 1':4 | b2':5 1' 6:2 | 7:3 6 5:2 4:2 | 2:2 5:2 7:3 -",
      groove: 'sincopa', dyn: 0.42, golpe: 'X.......',
    },
    // ---- Etapa 1: a fúria e o duelo ----
    FU: {
      chords: '1 b7M 6M 5M 1 b7M 6M 5M',
      lead: "1':3 5:3 3:2 | b7:3 4:3 2:2 | 6:3 3:3 1:2 | 5 6 7 2':3 7:2 | 1':3 2' 1' 7 1' 5 | b7:3 1' b7 6 b7 4 | 6:3 5 4 3 4 6 | 5:6 -:2",
      leadAlt: "1':3 5:3 3:2 | b7:3 4:3 2:2 | 1':3 6:3 3:2 | 7 6 5 2:3 4:2 | 3':3 2' 1' 5 1' 5 | 2':3 1' b7 4 b7 2' | 1':3 b7 6 3 6 1' | 7:6 -:2",
      groove: 'rasgueado', dyn: 0.72, golpe: 'X..X..x.',
    },
    FU2: {
      chords: '1 b7M 6M 5M 4 1 5M 1',
      lead: "1':3 5:3 3:2 | b7:3 4:3 2:2 | 6:3 3:3 1:2 | 5 6 7 2':3 7:2 | 1':3 b7 6 5 6 4 | 5:3 4 3 2 3 1 | 2 3 4 6:3 5 7 | 1':3 5 3 1:2 -",
      lead2: 'sextas', groove: 'rasgueado', dyn: 0.8, golpe: 'X..X..x.',
    },
    HX3: {
      chords: '1/5M 1 6M 5M 1 4 b2M 5M',
      lead: "5:1.5 5:0.5 5 4 3 7,:3 | 1 2 3 5:3 4 3 | 6:1.5 6:0.5 6 5 4 1:3 | 7, 1 2 5:4 - | 1':1.5 1':0.5 1' b7 5 3:3 | 4 5 6 1':3 b7 6 | b2':3 1' 6 4:3 | 7:2 5:2 2:3 -",
      lead2: 'sextas', groove: 'galope', dyn: 0.75, golpe: 'X.xxX.xx',
    },
    // Ossian (sobe) e Hex (cai), um compasso cada, cada vez mais alto, até correrem juntos.
    DU: {
      chords: '1 1/5M 4 5M 6M b7M 4/5M 5M',
      lead: "5, 1 2 3:3 5:2 | 5:3 4 3 7,:3 | 1 3 4 6:3 4:2 | 7:3 6 5 2:3 | 3 5 6 1':3 6:2 | 2':3 1' b7 4:3 | 1' b7 6 4 2 4 5 7 | 2':5 -:3",
      lead2: '-:3 1:3 3:2 | 3:3 2 1 5,:3 | -:3 4:3 1:2 | 2:3 4 2 7,:3 | -:3 6:3 3:2 | 4:3 6 5 2:3 | 6 5 4 1 7, 2 2 4 | 7:5 -:3',
      groove: ['galope', 'pedal'], dyn: [0.62, 0.82], golpe: 'X..x..x.',
    },
    // ---- Etapa 2: o triunfo desesperado ----
    TR: {
      chords: '1M 5M #6m 4M 1M 6M b7M 1M',
      lead: "5, 1 2 #3:3 5:2 | 7:3 #6 5:4 | 1 #3 5 1':3 #6:2 | #6:3 5 4:4 | 5, 1 2 #3:3 5:2 | 1':3 b7 6:2 3:2 | 4 b7 1' 2':3 1':2 | 1':6 -:2",
      leadAlt: "5, 1 2 #3:3 5:2 | 7:3 #6 5:4 | 1':3 7 #6:2 #3:2 | 4 5 #6 1':3 4:2 | 5 1' 7 1':3 5:2 | 3':3 2' 1':2 6:2 | 2':3 1' b7:2 4:2 | 1':6 -:2",
      groove: 'rasgueado', dyn: 1, golpe: 'X.xxX.xx',
    },
    TR2: {
      chords: '1M 4 1M 5M #6m 4M 2m/5M 1M',
      lead: "5:3 #3 5 1':3 | 1':3 b7 6 4:3 | #3 5 #6 1':3 5:2 | 7:3 1' 2':3 - | 1':3 7 #6:2 #3:2 | 4:3 5 #6:2 1':2 | 2':2 1' #6 5:2 7:2 | 1':6 -:2",
      groove: ['galope', 'rasgueado'], dyn: 0.88, golpe: 'X..X..x.',
    },
    // O último golpe de Hex, em menor; a subida cromática (5 6 #6 7) devolve o maior.
    XX: {
      chords: '1/5M 1 6M 5M b2M 4 5M 5M',
      lead: "5:1.5 5:0.5 5 4 3 7,:3 | 1 2 3 5:3 4 3 | 1':1.5 1':0.5 1' b7 6 3:3 | 7, 1 2 5:4 - | b2':3 1' 6 4:3 | 6:3 5 4 1:3 | 5 6 #6 7:3 5:2 | 2':3 7 5 2:2 -",
      groove: ['pedal', 'galope'], dyn: [0.62, 0.94], golpe: 'X..x..x.',
    },
    TR3: {
      chords: '1M 5M #6m 4M 1M 6M b7M 1M',
      lead: "5, 1 2 #3:3 5:2 | 7:3 #6 5:4 | 1 #3 5 1':3 #6:2 | #6:3 5 4:4 | 5, 1 2 #3:3 5:2 | 1':3 b7 6:2 3:2 | 4 b7 1' 2':3 1':2 | 1':3 5 #3 5,:2 -",
      lead2: '-:3 1:3 #3:2 | 2:3 1 7,:4 | -:3 #3:3 1:2 | 1:3 1 #6,:4 | -:3 1:3 #3:2 | 3:3 2 1:2 6,:2 | -:3 4:3 3:2 | #3:3 -:5',
      groove: 'rasgueado', dyn: 1, golpe: 'X.xxX.xx',
    },
  },
  intro: ['IN'],
  form: ['HX', 'HX2', 'VO', 'CO'],
  stages: [
    ['HX', 'HX2', 'VO', 'CO'],
    ['FU', 'HX3', 'DU', 'FU2'],
    ['TR', 'TR2', 'XX', 'TR3'],
  ],
};
