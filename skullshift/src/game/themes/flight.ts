import { DORIAN, type Theme } from '../score';
import { NOITE } from './voo-flight';
import { BRASA } from './voo-plane';
import { ENTARDECER } from './voo-duskflight';
import { VENTO } from './voo-skyroute';
import { TEMPESTADE } from './voo-stormflight';

/**
 * Voo: sempre para a frente. Motivo comum dos cinco voos: 1:3 5:3 1':2 | 2':1.5 1':1.5 5:5.
 * Cada etapa abre mais o salto: na decolagem ele cresce (quinta, sexta) e nunca chega à oitava;
 * nas ondas chega; no auge o motivo inteiro sobe uma quarta; no chefe quebra e depois se refaz.
 */
export const FLIGHT: Theme = {
  meter: 4,
  bpm: 156,
  root: 45,
  mode: DORIAN,
  sections: {
    // Vento nas cordas, antes do primeiro salto.
    vento: { chords: '1sus 1', lead: '', groove: 'campanella', dyn: 0.05 },
    // 0. Decolagem: o salto tenta 5ª, depois 6ª. No fim as asas fecham e o voo mergulha...
    sobe1: {
      chords: '1 1 7 4',
      lead: "1:3 5:5 | 5:1.5 6:1.5 5:1 3:4 | 2:3 7:5 | 6:1.5 5:1.5 4:3 -:2",
      groove: 'campanella', dyn: 0.12,
    },
    sobe2: {
      chords: 'b6M 7 4 5M',
      lead: "3:3 1':5 | 7:1.5 6:1.5 4:5 | 4:2 5:1 6:3 1':2 | 5:3 4:1 3:1 2:1 #7,:2",
      groove: ['alternado', 'alternado', 'galope', 'galope'], dyn: 0.2, golpe: '........ ........ X....... X...X.X.',
    },
    // 1. Ondas: ...e abre na oitava. O motivo inteiro, a galope.
    onda: {
      chords: '1 7/1 4 5m 1 3 b6M/7 1',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:3 1':3 6:2 | 5:1 6:1 7:4 -:2 | 1:3 5:3 1':2 | 3':1.5 2':1.5 7:5 | 1':3 7:1 2':2 7:2 | 1':6 -:2",
      groove: 'galope', dyn: 0.35, golpe: 'X.......',
    },
    // Planar: notas longas por cima da cavalgada.
    plana: {
      chords: 'b6M 7 1 5m b6M 7 4 5M',
      lead: "3':5 2':1 1':2 | 2':5 1':1 7:2 | 1':3 5:1 6:1 7:1 1':2 | 7:2 6:1 5:3 -:2 | 3':5 4':1 3':1 1':1 | 4':5 3':1 2':2 | 1':2 6:1 1':3 6:2 | #7:3 2':2 #7:1 5:1 6:1",
      groove: ['galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'galope', 'tremolo'], dyn: 0.45,
      golpe: 'X....... X.....x. X....... X.....x. X....... X.....x. X..x..x. X.x.XxXx',
    },
    // 2. Auge: o motivo uma quarta acima, descendo em degraus, com a segunda ocarina.
    auge: {
      chords: '4 1 3 7 b6M 7 1/5M 1',
      lead: "4:3 1':3 4':2 | 5':1.5 4':1.5 1':5 | 3:3 7:3 3':2 | 4':1.5 3':1.5 7:5 | 1':2 3':1 1':1 3':2 4':2 | 2':2 4':1 2':1 4':2 3':2 | 5':3 4':1 2':2 #7:2 | 1':6 -:2",
      lead2: "1:3 6:3 1':2 | 3':1.5 2':1.5 5:5 | 7,:3 5:3 7:2 | 2':1.5 1':1.5 5:5 | b6:2 1':1 b6:1 1':4 | 7:2 2':1 7:1 2':2 7:2 | 3':3 2':1 #7:2 5:2 | 5:3 3:3 -:2", groove: 'rasgueado', dyn: 0.85, golpe: 'X..x..x. X..x..x. X..x..x. X..xX.xx',
    },
    // O céu inteiro: arpejo que se abre até a nota longa mais alta.
    ceu: {
      chords: '1 4 7 5m b6M 3 4 5M',
      lead: "5:3 1':3 3':2 | 4':1.5 3':1.5 1':5 | 2':3 4':3 3':1 2':1 | 7:2 2':1 5:3 -:2 | 1':3 3':3 4':2 | 5':5 4':1 3':1 2':1 | 4':2 3':1 1':3 6:2 | 2':3 #7:3 2':2",
      lead2: "3:3 5:3 1':2 | 6:1.5 1':1.5 6:5 | 7:3 2':3 1':1 7:1 | 5:2 7:1 2:3 -:2 | b6:3 1':3 1':2 | 3':2 2':1 3':2 2':1 1':1 7:1 | 1':2 1':1 6:3 4:2 | #7:3 5:3 #7:2", groove: ['galope', 'rasgueado'], dyn: 0.95, golpe: 'X..x..x. X..x..x. X..x..x. X..xX.xx',
    },
    // 3. Chefe: pedal, b2 e o motivo aos pedaços.
    chefe: {
      chords: '1 b2M 1 b2M b6M 7 b2M 5M',
      lead: "1:1 1:1 5:1 1:1 1':3 -:1 | b2':1.5 1':1.5 b6:3 -:2 | 5:1 5:1 1':1 5:1 3':3 -:1 | 4':1.5 3':1.5 b2':3 -:2 | 3':2 1':1 3':1 4':2 3':2 | 2':2 7:1 2':1 4':2 2':2 | 4':3 b2':3 4':2 | 5':5 4':1 2':1 #7:1",
      groove: ['pedal', 'rasgueado'], dyn: 0.9, golpe: 'X..xX.x. X..xX.xx',
    },
    // ...que se refaz; da segunda vez o assento sobe em vez de cair, e o acorde vira maior.
    vence: {
      chords: '1 7/1 4 5m b6M 7 1M 1M',
      lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 4:3 1':3 4':2 | 2':1.5 1':1.5 5':5 | 3':3 1':3 3':2 | 4':3 2':3 4':2 | 5':5 4':1 #3':1 2':1 | 1':6 -:2",
      lead2: "1:3 3:3 5:2 | 7:1.5 6:1.5 3:5 | 4:3 6:3 1':2 | 7:1.5 5:1.5 7:5 | 1':3 b6:3 1':2 | 2':3 7:3 2':2 | #3':5 2':1 1':1 7:1 | #3:6 -:2",
      groove: ['rasgueado', 'galope', 'rasgueado', 'rasgueado'], dyn: 1, golpe: 'X..x..x. X..xX.xx',
    },
  },
  intro: ['vento'],
  form: ['onda', 'auge', 'ceu'],
  stages: [['sobe1', 'sobe2'], ['onda', 'plana'], ['auge', 'ceu'], ['chefe', 'vence']],
  levels: { flight: NOITE, plane: BRASA, duskflight: ENTARDECER, skyroute: VENTO, stormflight: TEMPESTADE },
};
