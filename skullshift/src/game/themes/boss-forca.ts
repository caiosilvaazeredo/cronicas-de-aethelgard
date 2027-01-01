import { AEOLIAN, PHRYGIAN, type Section, type Theme } from '../score';
import { G0, G1, GALOPE_RASG, calmo, bravo, furia, volta1, volta2, par, ANDA, A, C, cerco, duas, entrada } from './boss-base';

/** Chefes de força: cada rei tem o seu peso. Motivo e ferramentas em boss-base.ts. */
// ---------- Minotauro ferreiro: bigorna, fole e chifres ----------
const martelo = calmo('1 1 2 1 1 3 2 1',
  "1:3 1 1:2 5:2 | 3:2 4 2 1:3 - | 2:3 2 2:2 6:2 | 5:4 3:2 -:2 | 1':3 1' 1':2 7:2 | 5:2 7:2 5:2 3:2 | 4:3 5 6:2 4:2 | 3 2 1:5 -",
  ['marcha', 'respiro', 'marcha', 'respiro'], 'X...X... X.......', 0.5);
martelo.gui = ANDA;
const fole = bravo('6 7 1 1 6 4 2 5M',
  "6:3 5 3:2 6:2 | 7:3 5 4:2 7:2 | 1' 1' 2' 1' 5:3 4 | 3:2 4 3 1:3 - | 1':3 3' 1':2 6:2 | 4:2 6:2 1':2 4':2 | 2':3 1' 6:2 2':2 | 5:5 -:3",
  ['marcha', 'galope']);
const chifres = furia('1 2 1 2 4 3 2 1',
  "1 1 2 1 1' 1' 2' 1' | 6:3 4 6:2 2':2 | 1' 1' 2' 1' 5':3 4' | 2':3 1' 6:4 | 4':3 3' 1':2 6:2 | 5:2 7:2 3':3 1' | 2':2 1' 6 4:2 6:2 | 1' 5 3 2 1:3 -");

// O recurso dele: metais, guitarra e peso no mesmo riff, em três oitavas, sem acorde por cima, e a virada em tercina no fim. O peso é bater menos.
const CHIFRADA = "1 1 5 1 b5 4 3 1 | 1 1 5 1 6 5 4 3 | 2 2 6 2 6 5 4 2 | 3 3 5 3 5:0.667 6:0.667 5:0.666 4:0.667 2:0.667 #7,:0.666";
const uniss: Section = { chords: '1 1 2 1/5M', lead: "1' 1' 5' 1' b5' 4' 3' 1' | 1' 1' 5' 1' 6' 5' 4' 3' | 2' 2' 6' 2' 6' 5' 4' 2' | 3' 3' 5' 3' 5':0.667 6':0.667 5':0.666 4':0.667 2':0.667 #7:0.666", lead2: CHIFRADA.replace('#7,', '5'), gui: CHIFRADA, groove: 'respiro', golpe: 'X..x..x. X..x..x. X..x..x. X...xxXx', dyn: 0.65 };

// ---------- Rei Tubarão (eólio, 3/4): o único rei em três, no balanço do mar. A barbatana ronda e some, a maré
// enche, o arpão sobe de uma vez, a mordida fecha em 3 + 3. Cada seção cresce como onda ----------
const barbatana: Section = {
  chords: '1 1.7 6 1 6 4 b2M 5M',
  lead: "1:3 3:2 2 | 1:3 -:3 | 1:3 3:2 4 | 5:3 -:3 | 6:3 5:2 3 | 4:2 6 1':3 | b2':3 1':2 6 | 5:4 -:2",
  groove: ['pedal', 'respiro', 'pedal', 'respiro', 'pedal', 'pedal', 'valsa', 'valsa'], golpe: 'X..... ......', dyn: [0.3, 0.62],
  gui: "-:6 | -:3 1 7, 6, | -:6 | -:3 1 2 3 | -:6 | -:6 | -:6 | -:3 5, 6, #7,",
};
const mare: Section = {
  chords: '6 7 1 1.3 4 5m 6 5M',
  lead: "3:2 4 6:3 | 7:2 6 4:3 | 5:2 6 1':3 | 5:2 3 1:2 - | 4:2 5 1':3 | 2':3 7:2 5 | 3':3 1':2 6 | #7:4 -:2",
  groove: ['valsa', 'valsa', 'valsa', 'arpejo', 'valsa', 'valsa', 'sincopa', 'sincopa'], golpe: 'X.....', dyn: [0.38, 0.66],
};
const arpao: Section = {
  chords: '1 6 3 7 1 4 b2M 5M',
  lead: "1:2 5 3':3 | 1':2 6 3:3 | 5:2 7 3':3 | 2':2 7 4:2 - | 1':2 5 3':3 | 4':3 2':2 1' | b2':2 6 4:2 6 | #7:2 2' 5:2 -",
  groove: ['galope', 'sincopa'], golpe: 'X..X.x', dyn: [0.66, 0.86],
};
const mordida: Section = {
  chords: '1 1 b2M b2M 4 6 b2M/5M 1',
  lead: "1' 5 1' 3':3 | 1' 5 1' 5':2 3' | 4' b2' 4' b2':3 | 6 4 6 4':2 b2' | 4':2 3' 1' 6 4 | 3':2 1' 6:3 | b2':2 6 #7:2 2' | 1':3 1:2 -",
  lead2: 'tercas', groove: 'rasgueado', golpe: 'X.xX.x X.xXxx', dyn: [0.86, 1],
};
// O recurso dele: antes da mordida, o mar some. Uma pancada, silêncio, e a barbatana subindo.
const some: Section = { chords: 'b2M 5M', lead: "b2':1 -:5 | -:3 5 6 #7", groove: 'respiro', golpe: 'X..... ......', dyn: 0.18, corte: true };
const cercoMar: Section = {
  chords: '1 6.1 4.1 5M.1 1 6.1 4.1 5M',
  lead: "5:4 3:2 | 6:3 5 4 3 | 4:3 6:2 1' | #7:4 -:2 | 1':4 5:2 | 3':3 1':2 6 | 4':3 1':2 6 | #7:3 2':2 -",
  groove: ['pedal', 'pedal', 'pedal', 'pedal', 'pedal', 'pedal', 'galope', 'rasgueado'], golpe: 'X..... X..... X..x.. X..x.. X..x.. X..x.. X.xX.x X.xXxx', dyn: [0.45, 0.95],
};

// ---------- Rei Gnoll: o uivo (salto de oitava), a debandada, o osso gigante ----------
const uivo = calmo('1 1 2 1 6 4 7 1',
  "1:2 ^1':5 5 | 5 4 3:2 1:3 - | 2:2 ^2':5 1' | 5 6 5 3 1:3 - | 6:2 ^3':4 2' 1' | 1':2 6:2 4:3 5 | 7:3 4 2:2 4:2 | 5 4 2 1:4 -",
  ['galope', 'pedal'], 'X.....x.', 0.5);
const debandada = bravo('1 3 4 2 1 3 2 1',
  "5 5 3 5 1':2 5:2 | 7 7 5 7 3':2 7:2 | 6 6 4 6 1':2 6:2 | 2':3 1' 6:3 - | 1':2 5 1' 3':2 1':2 | 5:3 7 5:2 3:2 | 4:2 2 4 6:2 2':2 | 1':5 -:3");
const osso = furia('1 2 6 1 4 7 2 1',
  "1 1 2 1 1':3 5 | 2' 2' 1' 6 4:3 2 | 3:2 5 1' 3':3 2' | 1' 5 3 5 1':3 - | ^1':3 6 4:2 1':2 | 2':2 7 2' 4:2 7:2 | 6:2 4 6 2':3 2' | 1' 1' 2' 1' 1:3 -");
// O recurso dele: a célula do baixo que não muda, teimosa como passo de matilha; só a melodia anda.
const matilha: Section = {
  chords: '1 1 1 1', lead: "1 5 1':6 | 3 4 5:6 | 1 5 3':4 1':2 | 7:0.5 1':0.5 7:0.5 5:0.5 4 b5 4 3 1:2",
  gui: Array(4).fill('1:1.5 1:0.5 5, 7, 1:2 b2 5,').join(' | '), groove: 'rasgueado', golpe: 'X..xX.x.', dyn: 0.75,
};

// ---------- Rei Lagarto: língua (apojatura que estala no contratempo), poças, bote ----------
// O trítono do pântano (b5M) no 2º compasso.
const lingua = calmo('1 b5M 1 2 7 1 2 1',
  "1:3 2 1:2 7,:2 | 2 ^b5 - 4 2:3 - | 3 ^1' - 7 5:3 4 | 4:2 6 4 2:3 - | 7:3 6 4:2 2:2 | 3:2 4 5 1':3 5 | 6:2 4 5 4:2 2:2 | 1 1 2 1 1:3 -",
  ['respiro', 'pedal'], 'X....... X..xx...', 0.5);
const pocas = calmo('4 6 1 1 4 6 2 5M',
  "6:3 5 4:2 1:2 | 3:3 4 6:2 1':2 | 5:2 b5 4 3:2 5:2 | 1':3 5 3:3 - | 4:2 6:2 1':3 3' | 3':2 1':2 6:3 5 | 4:2 6:2 2':3 1' | 5:2 #7:2 5:3 -",
  ['tremolo', 'respiro', 'tremolo', 'sincopa'], G0, 0.5);
const bote = bravo('1 2 1 2 3 4 2 1',
  "1 1 2 1 1':3 5 | 2:2 3 2 2':3 6 | 5 ^1' 5 3 5:2 1':2 | 6:2 4 3 2:3 - | 5:3 7 3':2 7:2 | 1':3 6 4':2 1':2 | 2':2 1' 6 4:2 6:2 | 5 4 3 2 1:3 -");
const chicote = furia('1 1 2 2 6 4 7 1',
  "1' 5' - 4' 3':2 1':2 | 5 5 6 5 1':3 5 | 2' ^4' - 3' 2':2 6:2 | 4 4 5 4 2':3 1' | 3':3 1' 6:2 3':2 | 4':2 3' 1' 6:2 4:2 | 7:2 2':2 4':3 2' | 1' 1' 2' 1' 1':3 -");
// O recurso dele: a frase que dobra de velocidade e, de repente, o corte: uma pancada e a língua sozinha.
const dobra: Section = {
  chords: '1 2 1 2 1 5M', lead: "5:3 4 5:4 | 4:3 6 2:4 | 3:3 4 1':4 | 6:2 4:2 2:3 - | 3 5 1' 5 3':2 1':2 | 2' #7 2' #7 5:4",
  groove: ['marcha', 'marcha', 'marcha', 'marcha', 'campanella', 'tremolo'], golpe: G1, dyn: [0.66, 0.9],
};
const corte: Section = { chords: '1 2', lead: "1':1 -:7 | -:5 2 4 b5", groove: 'respiro', golpe: 'X....... ........', dyn: 0.18, corte: true };

// ---------- Troll do Vau (coop): passos pesados, e duas ocarinas como a dupla (frente e costas) ----------
const pedagio = calmo('1 1 2 1 4 1 2 1',
  "1:2 1:2 2:2 1:2 | 5:3 4 3:2 1:2 | 2:2 2:2 4:2 2:2 | 5:2 4 3 1:3 - | 6:3 4 1':2 6:2 | 5:2 3 5 1':3 - | 6:2 4:2 2:2 4:2 | 1:2 4 2 1:3 -",
  ['marcha', 'respiro', 'marcha', 'respiro'], 'X...X... X.......', 0.5);
const dupla: Section = {
  ...bravo('1 1 2 2 6 4 2 5M', "1 1 2 1 5:3 - | 1':3 7 5:3 - | 2:2 4 6 4:3 - | 2':3 1' 6:3 - | 1':3 3' 1':2 6:2 | 4':3 3' 1':2 6:2 | 2':2 1' 6 4:2 6:2 | #7:5 -:3", ['marcha', 'galope']),
  lead2: "-:4 3 3 4 3 | 5:2 -:2 3 3 4 3 | -:4 4 4 6 4 | 6:2 -:2 4 4 2 4 | 6:3 1' 6:2 3:2 | 1':3 1' 6:2 4:2 | 6:2 6 4 2:2 4:2 | 5:5 -:3",
};
const investida = furia('1 3 2 1 6 7 2 1',
  "1 3 5 1' 3':3 1' | 7:2 5:2 3':3 2' | 2:2 2:2 4:2 2':2 | 5:2 5:2 1':3 - | 3':2 3':2 4':2 3':2 | 4' 4' 5' 4' 2':2 7:2 | 6:2 2':2 4':3 2' | 1' 5 3 2 1':3 -");
// O recurso dele: o chão numa nota só, e a dupla cantando por cima, larga.
const ponte: Section = {
  chords: '1 2.1 7.1 1', lead: "5':4 3':4 | 4':6 2':2 | 2':4 7:2 4':2 | 3':6 -:2", lead2: '5:4 3:4 | 4:6 2:2 | 2:4 -:2 4:2 | 3:6 -:2',
  gui: Array(4).fill('1:2 1 1:2 1 1 1').join(' | '), groove: 'respiro', golpe: 'X..X..X.', dyn: 1,
};

export const FORCA: NonNullable<Theme['levels']> = {
  // Sol, pesado: o martelo cai e o compasso seguinte fica ressoando.
  volcano: {
    transpose: -2, tempo: 0.95,
    sections: duas(PHRYGIAN, {
      ...par('martelo', martelo, { 3: '2:3 4 6:2 4:2', 4: '5:3 3 1:3 -', 7: "6:3 4 2':2 6:2", 8: '5:2 3:2 1:3 -' }),
      ...par('fole', fole, { 4: "3 5 1' 5 1:3 -", 7: "4:3 6 2':2 4':2", 8: '#7:5 -:3' }),
      ...par('chifres', chifres, { 1: "5:2 3:2 1':3 5", 4: "2':2 6 1' 2':3 -", 7: "6:2 2':2 4':3 2'", 8: "3' 1' 5 3 1:3 -" }),
      uniss, cerco: cerco("5:3 3 1:2 3:2 | 4:3 2 6:3 - | 5:3 7 1':4 | 6:2 4:2 2':2 6 -"),
      martelo1: volta1(martelo, ['marcha', 'galope']), martelo2: volta2(martelo, ['marcha', 'rasgueado']),
    }),
    stages: [['martelo', 'A', 'marteloR', 'B'], ['fole', 'martelo1', 'D', 'uniss', 'foleR'], ['chifres', 'G', 'cerco', 'martelo2', 'uniss', 'chifresR']],
  },
  // Lá eólio, 3/4: o mar.
  sharkking: {
    mode: AEOLIAN, meter: 3, tempo: 1.01,
    sections: duas(AEOLIAN, {
      I: { ...entrada('1 b2M 5M'), golpe: 'X.xX.x' }, quebra: { ...C, chords: '1 b2M 1 5M', golpe: 'X.xX.x X.xXxx', dyn: [0.5, 0.72] },
      ...par('barbatana', barbatana, { 3: "3:3 1':2 7", 4: '5:3 -:3', 6: "1':3 6:2 4", 7: "b2':2 6 4:2 b2" }),
      ...par('arpao', arpao, { 3: "7:2 5 3':3", 4: "4':2 2' 7:2 -", 6: "1':2 6 4':3", 7: "b2':3 4':2 b2'", 8: "2':2 #7 5:2 -" }),
      ...par('mordida', mordida, { 3: "b2' 6 b2' 4':3", 4: "4' b2' 6 4:2 -", 6: "1':2 3' 6:3", 8: "3' 1' 5 1:2 -" }),
      mare, some, cerco: cercoMar,
      barbatana1: { ...volta1(barbatana, ['galope', 'pedal']), golpe: 'X..X.x' }, mare1: { ...volta1(mare, ['galope', 'sincopa']), golpe: 'X..X.x', dyn: [0.7, 0.88] },
      arpao2: { ...volta2(arpao, GALOPE_RASG), golpe: 'X.xX.x X.xXxx' }, mare2: { ...volta2(mare, 'rasgueado'), golpe: 'X.xX.x' },
    }, 0, 6),
    stages: [['barbatana', 'mare', 'barbatanaR', 'quebra'], ['arpao', 'mare1', 'arpaoR', 'barbatana1'], ['mordida', 'arpao2', 'cerco', 'mare2', 'some', 'mordidaR']],
  },
  // Dó: uivo e cavalgada na pradaria, desde o primeiro compasso.
  gnollking: {
    transpose: 3, tempo: 1.04,
    sections: duas(PHRYGIAN, {
      ...par('uivo', uivo, { 3: "2:2 ^2':4 1' 6", 4: '5:2 3 2 1:3 -', 7: "7:2 ^2':4 1' 7", 8: '5 4 2 5 1:3 -' }),
      ...par('debandada', debandada, { 3: "1' 1' 6 1' 4':2 1':2", 4: '6:3 5 4:3 -', 7: "6 6 4 6 2':2 4':2", 8: "3':2 1':3 -:3" }),
      ...par('osso', osso, { 3: "6 6 1' 6 3':3 1'", 4: "5 3 5 1' 3':3 -", 7: "4':3 2' 6:2 2':2", 8: "1':2 5 3 1:3 -" }),
      matilha, cerco: cerco("1:2 ^1':6 | 6 5 4:3 -:3 | 3:2 ^3':6 | 2':2 1' 6 4':3 -"),
      uivo1: volta1(uivo), uivo2: volta2(uivo),
    }),
    stages: [['uivo', 'matilha', 'uivoR', 'B'], ['debandada', 'matilha', 'E', 'uivo1', 'debandadaR'], ['osso', 'uivo2', 'cerco', 'F', 'ossoR']],
  },
  // Si bemol, meio tom acima da fase: sinuoso, com estalos de língua no silêncio.
  lizardking: {
    transpose: 1, tempo: 0.98,
    sections: duas(PHRYGIAN, {
      pocas, dobra, corte,
      ...par('lingua', lingua, { 3: "5 ^1' - 7 3:3 4", 4: "6:2 4 6 2':3 -", 7: '4:2 6 4 2:2 4:2', 8: '3 ^5 - 2 1:3 -' }),
      ...par('bote', bote, { 3: "3 ^1' 3 5 1':2 3':2", 4: "4 ^2' - 1' 6:3 -", 7: "4 ^2' 4 6 2':2 4':2", 8: "3':2 1' 5 1:3 -" }),
      ...par('chicote', chicote, { 3: "4 ^2' - 1' 6:2 2':2", 4: "4':2 2' 6 4:3 -", 7: "4':3 2' 7:2 2':2", 8: "1' 5' - 4' 1':3 -" }),
      cerco: cerco("1 ^5 - 4 3:4 | 4 ^6 - 5 4:3 - | 3 ^1' - 7 5:4 | 6 ^2' - 1' 6:2 4:2"),
      lingua1: volta1(lingua, ['alternado', 'galope']), pocas2: volta2(pocas, ['tremolo', 'rasgueado']), bote2: volta2(bote),
    }),
    stages: [['lingua', 'pocas', 'linguaR', 'A'], ['bote', 'dobra', 'corte', 'lingua1', 'E', 'boteR'], ['chicote', 'bote2', 'cerco', 'corte', 'pocas2', 'chicoteR']],
  },
  // Fá sustenido grave: passos do troll, um compasso de chão entre eles, e a dupla respondendo.
  coop_boss: {
    transpose: -3, tempo: 0.96,
    sections: duas(PHRYGIAN, {
      ...par('pedagio', pedagio, { 3: '4:2 4:2 6:2 4:2', 4: '3:2 2 3 5:3 -', 7: "2':2 6:2 4:2 2:2", 8: '3:2 4 2 1:3 -' }),
      ...par('dupla', dupla, { 7: "4':2 2' 6 2':2 4:2" }),
      ...par('investida', investida, { 3: "6:2 6:2 2':2 6:2", 4: "5 5 6 5 1':3 -", 7: "4':3 2' 6:2 4:2", 8: "3':2 1' 5 1:3 -" }),
      ponte, cerco: cerco("1:2 1:2 5:4 | 6:2 6:2 4:3 - | 3:2 3:2 1':4 | 2':2 1':2 6:2 4:2"),
      pedagio1: volta1(pedagio, ['marcha', 'galope']), dupla2: volta2(dupla, ['marcha', 'rasgueado']),
    }),
    stages: [['pedagio', 'A', 'pedagioR', 'B'], ['dupla', 'pedagio1', 'D', 'duplaR'], ['investida', 'dupla2', 'cerco', 'ponte', 'G', 'investidaR']],
  },
};
