import { HARMONIC, PHRYGIAN, PHRYG_DOM, type Section, type Theme } from '../score';
import { G1, G2, GALOPE_RASG, DANCA, calmo, bravo, furia, volta1, volta2, par, A, B, C, D, E, F, G, cerco, duas, entrada } from './boss-base';
import { FORCA } from './boss-forca';

// ---------- Aranha-Rainha: oito patas (cromatismo rasteiro), o fio e o veneno ----------
const patas = calmo('1 1 2 2 1 7 2 1',
  "5 6 5 b5 5:3 3 | 1:2 3 2 1:3 - | 6 7 6 5 6:3 4 | 2:2 4 3 2:3 - | 5 6 5 b5 5:2 1':2 | 7:3 6 4:2 2:2 | 4:2 3 2 6:3 4 | 5 b5 4 3 1:3 -",
  ['campanella', 'respiro', 'campanella', 'pedal'], 'X.....xx', [0.35, 0.62]);
const fio = bravo('4 4 1 1 6 2 5M 5M',
  "1':3 7 6:2 4:2 | 6:5 5 4:2 | 5:3 4 3:2 5:2 | 1':5 -:3 | 1':2 2' 1' 6:3 5 | 4:2 6:2 2':3 1' | #7:3 5 4':2 #7:2 | 5:6 -:2",
  ['tremolo', 'galope'], G1, [0.62, 0.84]);
const veneno = furia('1 2 1 2 6 4 5M 1',
  "5:0.5 6:0.5 5 3 5 1':3 7 | 6:0.5 7:0.5 6 4 6 2':3 1' | 3' 2' 1' 7 1':2 5:2 | 6 5 4 3 4:2 2:2 | 3:2 6:2 1':2 3':2 | 1':3 6 4:2 6:2 | 5 #7 2' #7 5:2 #7:2 | 1' 1' 2' 1' 1':3 -", 'rasgueado', G2, [0.84, 1]);

// ---------- Príncipes morcego e abelha: o motivo do voo `1:3 5:3 1':2` e um duelo de ocarinas ----------
const asas = calmo('1 1 2 1 6 7 2 1',
  "1:3 5:3 1':2 | 7:2 6 7 5:3 - | 2:3 6:3 2':2 | 1':2 7 6 5:3 - | 1:3 6:3 1':2 | 2':3 7 4:2 7:2 | 6:3 5 4:2 2:2 | 1 1 2 1 5:3 -",
  ['galope', 'pedal'], 'X.....x.', 0.48);
const duelo: Section = {
  ...bravo('4 4 1 1 2 7 6 5M', "4:3 6:3 1':2 | -:4 6 7 6 5 | 3:3 5:3 1':2 | -:4 5 6 5 4 | 6:3 4:3 2':2 | -:4 7 1' 7 5 | 1':3 6:3 3':2 | 5:2 #7:2 5:3 -"),
  lead2: "-:8 | 6 7 6 5 4:4 | -:8 | 5 6 5 4 3:4 | -:8 | 7 1' 7 5 4:4 | -:8 | 2:2 4:2 2:3 -",
};
const enxame = furia('1 2 1 3 6 7 2 1',
  "1' 5 1' 5 1':2 2':2 | 2' 6 2' 6 2':2 1':2 | 3':3 1':3 5:2 | 5:2 7:2 5:2 3:2 | 1:3 6:3 1':2 | 7:3 4:3 2':2 | 2' 1' 6 4 2:2 6:2 | 1':3 5:3 1':2",
  ['galope', 'galope', 'rasgueado', 'galope']);

// ---------- Rei Gnomo (menor harmônica): pulinhos, cogumelo, raízes e feitiço ----------
const gorro = calmo('1 5 1 4 1 6 b2M 5',
  "1 1 2 1 5:2 1:2 | 2 2 4 2 5:2 7,:2 | 1 3 5 3 1':2 5:2 | 6:2 4 6 4:3 - | 5 5 6 5 1':2 3':2 | 1':2 6:2 3:2 6:2 | 4 b2 4 6 b2':3 1' | 7:2 5 4 2:3 -",
  ['alternado', 'marcha', 'alternado', 'respiro'], DANCA, 0.55);
const cogumelo = calmo('6 3M 4 5 6 b7M 5 1',
  "1':3 6 3:2 6:2 | 5:3 3 5:2 1':2 | 6 5 4:2 1':2 6:2 | 5:2 7:2 5:3 - | 3':3 1' 6:2 1':2 | 2':2 b7 2' 4':3 2' | 7:2 2' 7 5:2 4:2 | 5 3 2 7, 1:3 -",
  'sincopa', DANCA, 0.55);
const raizes = bravo('1 1 4 4 5 5 1 5',
  "5:1.5 5:0.5 6 5 1':2 5:2 | 3:1.5 3:0.5 4 3 5:3 - | 6:1.5 6:0.5 7 6 1':2 4':2 | 1':2 6:2 4:3 5 | 7:3 2' 7:2 5:2 | 2':3 4' 2':2 7:2 | 1':2 5:2 3:2 5:2 | 7 5 4 2 5:3 -",
  ['alternado', 'galope']);
const feitico = furia('1 b2M 1 b2M 4 6 5 1',
  "1' 1' 2' 1' 5':3 3' | 4':2 b2' 4' 6:2 b2':2 | 1' 3' 1' 5 3:2 5:2 | 6 4 6 b2' 4':3 - | 4':3 3' 1':2 6:2 | 3':2 1' 3' 6:2 1':2 | 2' 7 5 7 2':2 7:2 | 1' 7 1' 5 1':3 -");

// ---------- Mercador goblin (frígio maior): pechincha (oferta e recusa), moedas, fuga, leilão ----------
const pechincha = calmo('1 2 1 2 4 1 7 1',
  "1 1 2 1 5:3 4 | 4:2 3 2 6,:3 - | 3 3 4 3 1':3 7 | 6:2 5 4 2:3 - | 6:1.5 6:0.5 5 4 1':2 6:2 | 5:2 3 5 1:3 - | 4:3 3 2:2 7,:2 | 1 1 2 1 1:3 -",
  ['sincopa', 'marcha', 'sincopa', 'respiro'], DANCA, 0.55);
const moedas = calmo('4 4 1 1 2 7 2 1',
  "4:3 5 6:2 1':2 | 1':2 7 6 4:3 - | 5:3 4 3:2 5:2 | 1':3 7 5:3 - | 6:3 1' 2':2 6:2 | 7 7 1' 7 4:2 2:2 | 4:2 6:2 2':3 1' | 1' 7 5 3 1:3 -",
  ['campanella', 'alternado', 'campanella', 'respiro'], DANCA, 0.55);
const saco = bravo('1 1 2 2 4 7 2 1',
  "5 5 6 5 3':3 2' | 1':2 7 6 5:3 - | 6:2 5 6 4:3 2 | 6:2 5 4 2:3 - | 4:3 5 6:3 1' | 7:2 4:2 2':2 7:2 | 6:3 5 4:2 2:2 | 3:2 5 3 1:3 -",
  ['sincopa', 'galope']);
// Os lances sobem de tom maior em tom maior antes de o martelo cair no 1.
const leilao = furia('6M 7M 1 1 4 1 2 1',
  "1':3 6 b3':2 1':2 | 7:3 4 #2':2 7:2 | 1' 1' 2' 1' 3':3 2' | 1':2 5 3 5:3 - | 1':3 6 4:2 6:2 | 5:2 1':2 3':3 1' | 2':3 1' 6:2 4:2 | 3 5 1' 3' 1':3 -");

// ---------- Rei Goblin da Tocha (mi frígio maior, o tom do violão flamenco): coroa, pepitas, tocha, incêndio ----------
const ouro = calmo('1 1 2 1 7 2 4 1',
  '1 1 2 1 5:3 4 | 3:2 4 3 1:3 - | 2:3 6, 2:2 4:2 | 3 3 4 3 1:3 - | 4:3 2 7,:2 4:2 | 6:3 5 4:2 2:2 | 4:2 5 4 1:2 6,:2 | 1 7, 5, 7, 1:3 -',
  ['pedal', 'rasgueado', 'pedal', 'respiro'], DANCA, 0.5);
// Conta cada pepita: uma, duas, três...
const pepitas = calmo('4 1 2 1 4 7 2 2',
  "1 - 4 - 6:3 4 | 5 5 3 - 1:3 - | 2 - 4 - 6:3 5 | 5:2 4 3 1:3 - | 6 6 4 6 1':3 6 | 7:2 4:2 2:3 4 | 6:3 5 4 3 2:2 | 6,:2 2:2 4:3 -",
  ['marcha', 'marcha', 'marcha', 'respiro'], DANCA, 0.52);
const tocha = bravo('2 1 2 1 7 4 2 1',
  "6 6 7 6 4:2 2:2 | 3 5 3 1 5:3 - | 4 4 5 4 6:3 7 | 1':3 7 5:2 3:2 | 7:3 5 4:2 2:2 | 1 4 6 4 1':3 7 | 6:3 5 4:2 6:2 | 5 4 3 2 1:3 -",
  ['rasgueado', 'galope']);
// Pega fogo de fora para dentro: dois acordes maiores emprestados antes de chegar ao 1.
const incendio = furia('6M 7M 1 1 4 7 2 1',
  "1':3 6 b3:2 6:2 | 7:3 4 #2:2 4:2 | 5 5 6 5 3:3 5 | 1':2 7 5 3:3 - | 1':2 6 1' 4:2 6:2 | 7 7 5 4 2:2 4:2 | 6:2 4 6 2':3 2' | 1' 5 3 2 1:3 -");

export const BOSS: Theme = {
  meter: 4,
  bpm: 148,
  root: 45,
  mode: PHRYGIAN,
  sections: duas(PHRYGIAN, {
    I: entrada(), cerco: cerco("1:3 3 5:4 | 4:2 2:2 6:3 5 | 1 1 2 1 1':4 | 2 4 6 1' 2':3 -"), A, B, C, E, G, A1: volta1(A), D2: volta2(D),
    ...par('D', D, { 4: "3':3 1' 5:2 -:2", 7: "6:3 4 2':2 3' 2'", 8: "1':2 5 3 1:3 -" }),
    ...par('F', F, { 3: "5:2 1':2 3':3 1'", 4: "2':2 1' 6 1':3 -", 7: "4':3 2' 7:2 2':2", 8: "1':3 5 1':3 -" }),
  }),
  intro: ['I'],
  form: ['A', 'B', 'A', 'C'],
  stages: [['A', 'B', 'A', 'C'], ['D', 'E', 'A1', 'DR'], ['F', 'G', 'cerco', 'D2', 'FR']],
  levels: {
    ...FORCA,
    // Si: teia em campanella e tremolo; cada seção sobe como a aranha pelo fio.
    queen: {
      transpose: 2, tempo: 1,
      sections: duas(PHRYGIAN, {
        ...par('patas', patas, { 3: '6 7 6 5 4:3 2', 4: '4:2 6 4 2:3 -', 7: '6:2 5 4 2:3 4', 8: '3 4 3 2 1:3 -' }),
        ...par('fio', fio, { 3: "3':3 2' 1':2 5:2", 4: '3:5 -:3', 7: "4':3 #7 5:2 #7:2", 8: '#7:6 -:2' }),
        ...par('veneno', veneno, { 3: "5:0.5 6:0.5 5 3 1' 3':3 2'", 4: "2':2 1' 6 4:3 -", 7: "4':2 #7 5 4:2 #7:2", 8: "1' 5 b5 5 1':3 -" }),
        cerco: cerco("5:2 6 5 b5 5:2 - | 6:3 4 2:3 - | 5:2 6 5 7 1':2 - | 4:2 6 1' 2':3 -"),
        patas1: volta1(patas, ['campanella', 'galope']), fio2: volta2(fio, ['tremolo', 'rasgueado']),
      }),
      stages: [['patas', 'B', 'patasR', 'A'], ['fio', 'patas1', 'E', 'fioR'], ['veneno', 'fio2', 'cerco', 'G', 'venenoR']],
    },
    // Ré, o mais rápido: motivo do voo e disparada, sem parar para apresentação.
    princes: {
      transpose: 5, tempo: 1.06,
      sections: duas(PHRYGIAN, {
        ...par('asas', asas, { 3: "4:3 6:3 2':2", 4: "1':1.5 7:1.5 5:4 -", 7: "2':3 1' 6:2 4:2", 8: "5 5 6 5 1':3 -" }),
        ...par('duelo', duelo, { 3: "1':3 5:3 3:2", 7: "3':3 1':3 6:2", 8: "#7:2 2':2 5:3 -" }),
        ...par('enxame', enxame, { 3: "3' 1' 3' 1' 5:2 1':2", 4: "7:3 5:3 7:2", 7: "2':3 1' 6:2 4:2", 8: "5:3 1':3 5 -" }),
        cerco: cerco("1:2 5:2 1':4 | 2':2 1' 6 4:3 - | 3:2 5:2 3':4 | 2':1.5 1':1.5 6:2 2':2 -"),
        asas1: volta1(asas), asas2: volta2(asas, 'galope'),
      }),
      stages: [['asas', 'asasR', 'A'], ['duelo', 'asas1', 'D', 'dueloR'], ['enxame', 'asas2', 'cerco', 'F', 'enxameR']],
    },
    // Si bemol, menor harmônica: dança matreira.
    gnomeking: {
      transpose: 1, tempo: 1.02, mode: HARMONIC,
      sections: duas(HARMONIC, {
        I: entrada('1 5'), quebra: { ...C, chords: '1 b2M 5 1' }, cogumelo,
        ...par('gorro', gorro, { 3: "5 3 5 1' 3':2 1':2", 4: "4 6 4 6 1':3 -", 7: "6 4 6 b2' 4':3 b2'", 8: '7 5 4 2 5:3 -' }),
        ...par('raizes', raizes, { 3: "4:1.5 4:0.5 6 4 1':2 6:2", 4: "4':2 1':2 6:3 -", 7: "3':2 1':2 5:2 3:2", 8: '2:2 4 5 7:3 -' }),
        ...par('feitico', feitico, { 3: "5 3 5 1' 3':2 1':2", 4: "b2' 6 4 6 b2':3 -", 7: "7 5 7 2' 4':2 2':2", 8: "3' 1' 5 3 1:3 -" }),
        cerco: cerco("1 3 5 3 1':3 - | 7 5 2 5 2':3 - | 6 4 1 4 1':2 6:2 | 7:2 2' 7 5:3 -", '1 5.1 4.1 5'),
        gorro1: volta1(gorro, ['alternado', 'galope']), cogumelo1: volta1(cogumelo), raizes2: volta2(raizes), gorro2: volta2(gorro, ['alternado', 'rasgueado']),
      }),
      stages: [['gorro', 'cogumelo', 'gorroR', 'quebra'], ['raizes', 'gorro1', 'cogumelo1', 'raizesR'], ['feitico', 'raizes2', 'cerco', 'gorro2', 'feiticoR']],
    },
    // Dó sustenido, frígio maior: bazar.
    treasury: {
      transpose: 4, tempo: 0.97, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, {
        quebra: { ...C, chords: '1 2 1 7/2' }, moedas,
        ...par('pechincha', pechincha, { 3: '5 5 6 5 3:3 1', 4: '2:2 3 4 6:3 -', 7: "4:3 6 2':2 4:2", 8: '3 5 3 2 1:3 -' }),
        ...par('saco', saco, { 3: "4:3 6 2':3 1'", 4: '4 5 4 3 2:3 -', 7: "2':2 1' 6 4:2 2:2", 8: '5 4 3 2 1:3 -' }),
        ...par('leilao', leilao, { 3: "3' 2' 1' 5 1':2 3':2", 4: "1' 3 5 1' 5:3 -", 7: "6 4 6 2' 4:2 6:2", 8: "5 3 5 1' 1:3 -" }),
        cerco: cerco("3:3 4 5:2 3:2 | 4:3 6 2':3 - | 5:3 4 3:2 1':2 | 7:1.5 6:1.5 4:2 2:2 -", '1 2.1 1 7.1'),
        pechincha1: volta1(pechincha, ['sincopa', 'galope']), moedas1: volta1(moedas), saco2: volta2(saco), pechincha2: volta2(pechincha, ['sincopa', 'rasgueado']),
      }),
      stages: [['pechincha', 'moedas', 'pechinchaR', 'quebra'], ['saco', 'pechincha1', 'moedas1', 'sacoR'], ['leilao', 'saco2', 'cerco', 'pechincha2', 'leilaoR']],
    },
    // Mi, frígio maior: o flamenco do rei da tocha.
    goblinking: {
      transpose: -5, tempo: 1.03, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, {
        quebra: { ...C, chords: '1 2 1 7/2' }, pepitas,
        ...par('ouro', ouro, { 3: '4:3 2 6,:2 2:2', 4: '5 4 3 2 1:3 -', 7: "1':2 6 4 6:2 4:2", 8: '3 2 1 5, 1:3 -' }),
        ...par('tocha', tocha, { 3: "6 4 6 7 2':3 1'", 4: "1' 7 5 4 3:3 -", 7: "4:3 6 2':2 6:2", 8: "5 3 5 7 1':3 -" }),
        ...par('incendio', incendio, { 3: "5 3 5 7 1':2 5:2", 4: "3:2 4 5 1':3 -", 7: "2':2 1' 6 4:2 6:2", 8: '5 3 2 7, 1:3 -' }),
        cerco: cerco("1:3 7, 1:2 3:2 | 4:3 2 6,:3 - | 5:3 4 5:2 1':2 | 7:2 4:2 2:3 -", '1 2.1 1 7'),
        ouro1: volta1(ouro, GALOPE_RASG), pepitas1: volta1(pepitas), tocha2: volta2(tocha), ouro2: volta2(ouro, 'rasgueado'),
      }, -9),
      stages: [['ouro', 'pepitas', 'ouroR', 'quebra'], ['tocha', 'ouro1', 'pepitas1', 'tochaR'], ['incendio', 'tocha2', 'cerco', 'ouro2', 'incendioR']],
    },
  },
};
