import { AEOLIAN, DORIAN, HARMONIC, LYDIAN, MIXO, PHRYGIAN, type Section, type Theme } from '../score';

/**
 * Lagoa dos Lagartos: pântano morno, preguiçoso e traiçoeiro. Dó dórico, violão sincopado.
 * MOTIVO (volta em todas as fases): 1-3-5 em 3+3+2 e a 6ª maior esticada, que escorrega para a 5ª
 * ("1:1.5 3:1.5 5 6:3 5"): o lagarto que se ergue, espia e desliza de volta para a água.
 */
const com = (s: Section, o: Partial<Section>): Section => ({ ...s, ...o });
const TRES = 'X..x..x.';

const A: Section = {
  chords: '1/4 1 1/7 5 7 4 1/5 1',
  lead: `1:1.5 3:1.5 5 6:3 5 | -:1 ^3:2 1 7, 1:3 | 1:1.5 3:1.5 5 7:3 6 | 5:3 4 2:2 -:2 |
    -:1 4 5 4 2:2 4:2 | 6:3 4 1':3 7 | 5:1.5 3:1.5 4 2:3 7, | 1:4 -:4`,
  leadAlt: "1:1.5 3:1.5 5 6:3 5 | -:1 ^3:2 1 7, 1:3 | 5:1.5 3:1.5 1 4:3 2 | 5:3 7 2:2 -:2 | -:1 7 6 4 2:2 4:2 | 1':3 6 4:3 6 | 5:1.5 3:1.5 1 2:3 7, | 1:4 -:4",
  gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:4 5 6:2 5',
  groove: 'sincopa', dyn: 0.5,
};
// O tema de volta, com 2ª voz e a sombra do b6 no meio.
const A2: Section = {
  chords: '1/4 1 3/4 5 b6M 7 1/5M 1',
  lead: `1:1.5 3:1.5 5 6:3 5 | -:1 ^3:2 1 7, 1 3 4 | 5:1.5 7:1.5 1' 6:3 5 | -:1 2 4 5 7:2 -:2 |
    1':3 7 5:2 3:2 | 2 4:2 7 6:2 4:2 | 5:3 1 2:1.5 #7,:1.5 5, | 1:4 -:4`,
  leadAlt: "1:1.5 3:1.5 5 6:3 5 | -:1 ^3:2 1 7, 1 3 4 | 7:1.5 5:1.5 3 4:3 6 | -:1 5 7 1' 2':2 -:2 | 3':3 1' b6:2 5 3 | 4 7:2 6 4:2 2:2 | 3:3 1 2:1.5 5:1.5 #7, | 1:4 -:4",
  gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:4 5 4 3 1',
  lead2: 'tercas', groove: ['sincopa', 'alternado'], dyn: 0.62, golpe: TRES,
};
// Sol na água: vira Mi bemol lídio, melodia larga.
const B: Section = {
  chords: '3 4 3.5 4 7 1.3 2 5M',
  lead: `7:3 6 5:2 3:2 | 6:3 5 4:4 | 5:1.5 7:1.5 1' 2':3 1' | 1':3 6 4:2 -:2 |
    -:1 7:2 6 4:2 5 6 | 5:3 4 3:2 1:2 | 2 4:2 5 6:3 4 | 5:4 #7,:2 -:2`,
  leadAlt: "7:3 6 5:2 3:2 | 6:3 5 4:4 | 3':1.5 2':1.5 7 5:3 7 | 6:3 1' 6:2 -:2 | -:1 4 6 7:2 2' 7:2 | 1':3 7 5:2 3:2 | 6 4:2 2 4:3 6 | 5:3 #7 2:2 -:2",
  groove: 'arpejo', dyn: 0.42,
};
// Traiçoeira: o chão cede meio tom (b2M) e a melodia só espia.
const C: Section = {
  chords: '1 b2M 1 b2M 4 4m 1 5M',
  lead: `-:1 1 3 1 5:1.5 4:1.5 - | 4:3 3 b2:2 -:2 | -:1 3 5 3 7:1.5 6:1.5 - | b6:3 5 4:2 -:2 |
    1':1.5 6:1.5 4 5 6:2 4 | b6:3 4 1:2 4:2 | 5:4 -:1 3 2 1 | #7,:3 2 4:2 -:2`,
  leadAlt: "-:1 1 3 1 5:1.5 4:1.5 - | 4:3 3 b2:2 -:2 | -:1 5 3 5 1':1.5 7:1.5 - | b6:2 4 b2:3 -:2 | 4:1.5 6:1.5 1' 7:2 6 4 | b6:2 1' b6 4:2 1:2 | 3:3 -:1 5 4 3:2 | 2:3 4 5:2 -:2",
  groove: ['pedal', 'sincopa'], dyn: 0.66, golpe: 'X.....x. X..x....',
};
// O violão canta o motivo por dentro das bolhas; a ocarina só responde no fim da frase.
const G: Section = { chords: '1 4 1 4 3 7 4 5', lead: '-:8 | -:8 | -:8 | -:4 6 5 4:2 | -:8 | -:8 | -:8 | -:4 7 5 2:2', leadAlt: "-:8 | -:8 | -:8 | -:4 1' 6 4:2 | -:8 | -:8 | -:8 | -:4 5 7 2':2", gui: "1':1.5 3':1.5 5' 6':3 5' | 4':2 6' 4' 1':4 | 1':1.5 3':1.5 5' 7':3 6' | 6':4 -:4 | 7':2 5':2 3':4 | 4':3 2' 7:4 | 6:2 1' 4' 6':4 | 5':4 -:4", groove: 'campanella', dyn: 0.15, golpe: '........ ......x.' };
const P: Section = { chords: '1 4 1 5', lead: '', groove: ['sincopa', 'sincopa', 'sincopa', 'respiro'], dyn: 0.35, golpe: TRES };

// Margem: chamada que olha para baixo e espera, antes de o tema aparecer.
const MARGEM: Section = {
  chords: '1 1 7 4 1 3/4 4/2 5',
  lead: `5:3 3 4:1.5 3:1.5 1 | 5,:2 1:4 -:2 | 4:3 2 3:1.5 2:1.5 7, | 6,:2 1:4 -:2 |
    1:1.5 3:1.5 5 7:3 5 | ^7:2 5 7 1':3 7 | 6 4:2 1 2:1.5 4:1.5 6 | 5:3 4 2:2 -:2`,
  leadAlt: "5:3 3 4:1.5 3:1.5 1 | 5,:2 1:4 -:2 | 2:3 4 7,:1.5 1:1.5 2 | 4:2 1:4 -:2 | 5:1.5 3:1.5 1 5:3 7 | 7:3 5 6:2 1' 6 | 4:1.5 6:1.5 1' 6:2 4 2 | 2:3 5 7,:2 -:2",
  gui: '-:8 | -:8 | -:8 | -:6 5, 7, | -:8 | -:8 | -:8 | -:8',
  groove: 'sincopa', dyn: 0.4,
};

// Refrão da lagoa: o MOTIVO uma terça acima, no relativo maior com sétimas; no c6 o acorde de fora (1M7) empurra o 4.
const REFRAO: Section = {
  chords: '37M 77M 4.6 17 37M 1M7.#3 4 5sus/5M7',
  lead: `3:1.5 5:1.5 7 1':3 7 | 2':3 7 6:2 -:2 | 1':1.5 6:1.5 4 6:3 5 | 5:2 4 3:3 -:2 |
    3:1.5 5:1.5 7 1':3 7 | #3':3 1' 7:2 -:2 | 4':1.5 1':1.5 6 4:3 6 | 5:2 4 2:3 -:2`,
  leadAlt: "3:1.5 5:1.5 7 1':3 7 | 2':3 7 6:2 -:2 | 4:1.5 6:1.5 1' 2':3 1' | 7:2 1' 5:3 -:2 | 7:1.5 5:1.5 3 5:3 7 | #3':3 2' 1':2 -:2 | 4':1.5 3':1.5 1' 6:3 4 | 1':2 7 2:3 -:2",
  groove: ['sincopa', 'alternado'], dyn: 0.68, golpe: TRES,
};
const REFRAO2: Section = com(REFRAO, { lead2: 'tercas', dyn: 0.78 });
// O baixo do quarteto canta: nota do acorde no 1, buraco, e passagem até o acorde seguinte.
const BAIXO_REFRAO = '3,:2 - 3, 5, 3, 2, 1, | 7,,:2 - 7,, 2, 4, 5,:2 | 6,:2 - 6, 1 6, 7,:2 | 1:2 - 1 7, 5, 4,:2 | 3,:2 - 3, 5, 3, 1,:2 | #3,:2 - #3, 5, 7, 5,:2 | 4,:2 - 4, 6, 1 6,:2 | 5,:2 - 5, 5,:2 #7,, 2,';
const BAIXO_MARGEM = '1,:2 - 1, 3, 5, 1:2 | 1:2 - 7, 5,:2 3,:2 | 7,:2 - 7, 4, 2, 4,:2 | 4,:2 - 4, 6, 4, 5, 7, | 1,:2 - 1, 3, 4, 5,:2 | 3,:2 5, 3, 4,:2 6, 4, | 4,:2 1 6, 2,:2 4, 2, | 5,:2 - 5, 4,:2 2,:2';

// Vitórias-régias (3/4, lídio): cada compasso é um pulo; a B afunda.
const FOLHA: Section = {
  chords: '19 2.1 19 2.1 67 27 7 5',
  lead: `1:1.5 3:1.5 5 6:2 | 4:3 -:1 2 3 | 5:1.5 3:1.5 5 7:2 | 6:3 4 -:2 |
    1':2 6 5 3:2 | 4 6:2 5 4:2 | 2:1.5 4:1.5 3 7,:2 | 5,:2 2:2 -:2`,
  leadAlt: "1:1.5 3:1.5 5 6:2 | 4:3 -:1 2 3 | 3:1.5 5:1.5 7 5:2 | 4:3 6 -:2 | -:1 6 1' 6 3:2 | 4:2 6 4 2:2 | 7,:1.5 2:1.5 4 2:2 | 5:2 2:2 -:2",
  groove: 'valsa', dyn: 0.45,
};
const FOLHA2: Section = {
  chords: '1 2 1 2 6 2 5 1',
  lead: `1:1.5 3:1.5 5 6:2 | 4:3 -:1 2 3 | 5:1.5 3:1.5 5 1':2 | 6:3 4 -:2 |
    3 6:2 7 1':2 | 6:2 4 2 4:2 | 5:1.5 2:1.5 7, 2:2 | 1:4 -:2`,
  leadAlt: "1:1.5 3:1.5 5 6:2 | 4:3 -:1 2 3 | 7:1.5 5:1.5 3 5:2 | 6 4 2:2 -:2 | 1':2 6 3 6:2 | 4 6 2':2 6:2 | 7:1.5 5:1.5 2 7,:2 | 1:4 -:2",
  lead2: 'tercas', groove: ['valsa', 'arpejo'], dyn: 0.6, golpe: 'X..x..',
};
const AFUNDA: Section = {
  chords: '3 6 2 5 3 6 2 5',
  lead: `7:2 5 3 5:2 | 6:2 3 1 3:2 | 4:3 3 2:2 | 5:4 -:2 |
    3 5 7:2 5:2 | 1':3 7 6:2 | 6 4 2:2 4:2 | 5:2 2:2 -:2`,
  leadAlt: '7:2 5 3 5:2 | 6:2 3 1 3:2 | 2 4 6:2 4:2 | 7:3 5 -:2 | 5:2 3 5 7:2 | 6:3 5 3:2 | 4:2 2 4 6:2 | 5:2 7,:2 -:2',
  groove: 'arpejo', dyn: 0.5,
};

// Cheia: quatro ondas de 4 compassos, a água sobe, transborda e baixa.
const VAZA: Section = { chords: '1 1.7 4.6 4', lead: "1:3 2 3:4 | 1:3 2 7,:4 | 6,:3 7, 1:4 | 1:2 4:2 6:2 -:2", leadAlt: '1:3 2 3:4 | 1:3 2 7,:4 | 1:3 2 4:4 | 6:2 4:2 1:2 -:2', groove: 'arpejo', dyn: 0.22 };
const SOBE: Section = {
  chords: '3 7 4 5', lead: "3:1.5 5:1.5 7 5:4 | 4 7:2 1' 2':3 7 | 1':2 6 4 6:3 7 | 5:3 7 2':2 -:2",
  leadAlt: "3:1.5 5:1.5 7 5:4 | 4 7:2 1' 2':3 7 | 4:2 6 1' 6:3 4 | 7:2 5:2 2':2 -:2",
  groove: 'campanella', dyn: [0.35, 0.7],
};
const CHEIA: Section = {
  chords: '1 7 b6M 7', lead: "3':3 2' 1':1.5 2':1.5 3' | 2':3 4' 2':1.5 1':1.5 7 | 1':2 3':2 1':3 7 | 2':2 7 4 2:2 -:2",
  leadAlt: "3':3 2' 1':1.5 2':1.5 3' | 2':3 4' 2':1.5 1':1.5 7 | 3':3 1' b6:2 5 3 | 4 7 2':4 -:2",
  lead2: 'sextas', groove: 'tremolo', dyn: 0.95, golpe: 'X...X.x.',
};
const CHEIA2: Section = com(CHEIA, { chords: '1 7 4/5 1', lead: "3':3 2' 1':1.5 5:1.5 7 | 2':3 7 4:1.5 5:1.5 7 | 6:1.5 1':1.5 6 5:1.5 4:1.5 2 | 1:4 -:4", leadAlt: "3':3 2' 1':1.5 5:1.5 7 | 2':3 7 4:1.5 5:1.5 7 | 4:1.5 6:1.5 1' 7:2 5 2 | 1:4 -:4" });
const BAIXA: Section = { chords: '4 1 4 5', lead: "6:3 5 4:2 1:2 | 3:3 2 1:4 | ^6:1.5 5:1.5 4 1:3 2 | 2:4 -:4", leadAlt: "6:3 5 4:2 1:2 | 3:3 2 1:4 | 1':1.5 6:1.5 4 6:3 4 | 5:2 2:2 -:4", gui: '-:8 | -:8 | -:8 | -:4 4 3 2 7,', groove: 'lento', dyn: [0.5, 0.3] };

// Brejo venenoso (frígio): o motivo com a 6ª menor, e a gota que desce por semitons (5 b5 4 3).
const VENENO: Section = {
  chords: '1/2 1 1/2 5M 4 1 2/5M 1',
  lead: `1:1.5 3:1.5 5 6:3 5 | 5 b5 4 3 1:2 -:2 | 1:1.5 3:1.5 5 6 1':2 6 | 5:2 6 5 #7,:2 -:2 |
    4:1.5 6:1.5 1' 7:1.5 6:1.5 4 | 3 5 b5 4 3:2 1:2 | 2:1.5 4:1.5 3 2:1.5 #7,:1.5 2 | 1:3 -:5`,
  leadAlt: "1:1.5 3:1.5 5 6:3 5 | 5 b5 4 3 1:2 -:2 | 5:1.5 1':1.5 7 6:2 4 2 | #7,:2 2 4 5:2 -:2 | -:1 4 6 1' 6:2 4:2 | 5 b5 4 3 5:2 3:2 | 4:1.5 6:1.5 4 5:1.5 #7,:1.5 2 | 1:3 -:5",
  gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:4 5 b5 4 3',
  groove: 'sincopa', dyn: 0.5,
};
const ESPINHO: Section = {
  chords: '1 1 2 2 4 1 2 5M',
  lead: `-:1 5 - 5 b5 5 1' - | 3':3 2' 1':2 -:2 | -:1 4 - 4 3 4 6 - | 2':3 1' 6:2 -:2 |
    4':2 3' 2' 1':2 6:2 | 5:2 b5 5 3:2 1:2 | 4:1.5 2:1.5 4 6:3 4 | 5:3 6 5:2 -:2`,
  leadAlt: "-:1 5 - 5 b5 5 1' - | 3':3 2' 1':2 -:2 | -:1 6 - 6 5 6 4 - | 2':3 6 4:2 -:2 | 1':2 6 4 6:2 1':2 | 5 b5 5 1' 5:2 3:2 | 6:1.5 4:1.5 2 4:3 6 | 5:2 #7 5 2:2 -:2",
  groove: ['pedal', 'pedal', 'marcha', 'marcha'], dyn: 0.75, golpe: 'X..x..x. X.....xx',
};
const BOLHA: Section = {
  chords: '1 b5M 1 b5M 6 2 5M 5M',
  lead: `1:4 -:4 | 2:3 3 2:2 -:2 | 3:4 -:2 1 3 | b5:3 4 2:2 -:2 |
    6:3 5 3:2 1:2 | 4:3 3 2:4 | 5:3 6 5 4 3 2 | #7,:4 -:4`,
  groove: 'respiro', dyn: 0.25, golpe: '......x. ........',
};

// Casa do pescador (mixolídio, grave e morno): assobio de varanda; o caranguejo anda de lado.
const VARANDA: Section = {
  chords: '1 7.2 4 1.3 67 27 7/5 1',
  lead: `5:1.5 1':1.5 2' 3':3 2' | 2':3 6 7:2 -:2 | 6 1':2 2' 4':3 3' | 3':3 2' 1':2 -:2 |
    3':2 1' 6 3':2 5':2 | 4':3 1' 6:2 2':2 | 2':1.5 7:1.5 4 5:1.5 7:1.5 2' | 1':4 -:4`,
  leadAlt: "5:1.5 1':1.5 2' 3':3 2' | 2':3 6 7:2 -:2 | 4':2 3' 1' 6:3 1' | 3':2 5 1':3 -:2 | 1':2 6 1' 3':3 1' | 2':3 4' 6:2 4:2 | 7:1.5 2':1.5 4' 2':2 7:2 | 1':4 -:4",
  groove: 'alternado', dyn: 0.35,
};
const CARANGUEJO: Section = {
  chords: '4 4 1 1 2 6 7 5',
  lead: `-:1 6 1' 6 4:2 6:2 | 1':3 6 1':2 -:2 | -:1 5 1' 5 3:2 5:2 | 1':3 5 3':2 -:2 |
    2' 4':2 3' 2':3 1' | 1':1.5 3':1.5 2' 1':3 6 | 7:2 2':2 4':2 2':2 | 2':3 1' 5:2 -:2`,
  leadAlt: "-:1 6 1' 6 4:2 6:2 | 1':3 6 1':2 -:2 | -:1 3' 5 3' 1':2 5:2 | 1':2 5 3:3 -:2 | 4' 2':2 6 2':3 4' | 3':1.5 1':1.5 6 1':3 3' | 2':2 4':2 2' 1' 7:2 | 5:3 7 2':2 -:2",
  groove: ['sincopa', 'alternado'], dyn: 0.45, golpe: '...x..x. ........',
};
const PORTA: Section = {
  chords: '1/4 1 7 4 2 1/6 7/5 1',
  lead: "1':1.5 3':1.5 5' 6':3 5' | ^3':1.5 1':1.5 7 1':2 -:2 | 2':3 4' 2':3 7 | 1':3 7 6:2 -:2 | -:1 2':2 1' 4':3 2' | 3':2 1' 5 6:1.5 1':1.5 3' | 2':1.5 7:1.5 4 5:1.5 7:1.5 2' | 1':4 -:4",
  lead2: 'sextas', groove: 'arpejo', dyn: 0.45,
};
// O violão remenda a rede cantando; a ocarina lembra (5 1' 2' 3', a memória) e ninguém responde.
const REDE: Section = {
  chords: '4 1.3 4 1 7 4 5sus 5',
  lead: "-:8 | -:8 | -:8 | -:2 5 1' 2' 3':3 | -:8 | -:8 | -:8 | -:4 2' 7 5:2",
  gui: "4:1.5 6:1.5 1' 6:4 | 5:3 6 5:2 3:2 | 6:1.5 1':1.5 2' 1':4 | 5:2 -:6 | 4:3 5 7:2 4:2 | 6:4 4:2 -:2 | 5:1.5 1':1.5 2' 5:4 | -:8",
  groove: ['lento', 'arpejo', 'lento', 'lento'], dyn: 0.12,
};
// Na segunda vez ela só assobia de volta.
const REDE2: Section = com(REDE, { lead: "-:8 | -:8 | -:8 | -:4 5 3 1:2 | -:8 | -:8 | -:8 | -:4 2' 7 5:2", leadAlt: "-:8 | -:8 | -:8 | -:4 3' 1' 5:2 | -:8 | -:8 | -:8 | -:4 5 7 2':2" });

// Fundo da lagoa: o motivo aumentado ao dobro, em câmera lenta; medusas; escuro.
const FUNDO: Section = {
  chords: '1 4.1 1 1.7 1 3 b6M 5',
  lead: "1:3 3:3 5:2 | 6:6 5:2 | ^3:3 1:5 | -:8 | 1:3 3:3 5:2 | 7:6 5:2 | 1':5 7 5:2 | 5:4 -:4",
  leadAlt: "1:3 3:3 5:2 | 6:6 5:2 | 5:3 3:3 1:2 | -:8 | 5:3 1':3 7:2 | 5:6 3:2 | 1:3 3:3 b6:2 | 5:4 -:4",
  gui: '-:8 | -:8 | -:8 | -:2 5:2 6:2 5:2 | -:8 | -:8 | -:8 | -:8',
  groove: ['lento', 'lento', 'lento', 'respiro'], dyn: 0.2,
};
const FUNDO2: Section = com(FUNDO, {
  chords: '1 4 1 7 b6M 4 5M 1',
  lead: "1:3 3:3 5:2 | 6:6 5:2 | 7:3 5:3 3:2 | 4:5 -:3 | 1':3 5:3 3:2 | 6:3 4:3 1:2 | 2:3 5:3 #7,:2 | 1:5 -:3",
  leadAlt: "1:3 3:3 5:2 | 6:6 5:2 | 5:3 3:3 5:2 | 7:5 -:3 | 3':3 1':3 b6:2 | 4:3 6:3 1':2 | 5:3 2:3 #7,:2 | 1:5 -:3",
  gui: '-:8 | -:8 | -:8 | -:5 4 2 7, | -:8 | -:8 | -:8 | -:8',
  groove: 'campanella', dyn: 0.4,
});
const MEDUSA: Section = {
  chords: 'b6M 7 1 1 b6M 4 5 5M',
  lead: "3':3 1':3 5:2 | 2':4 4':2 2':2 | 3':5 2' 1':2 | 5:4 -:4 | 1':3 3':3 5':2 | 4':4 1':2 6:2 | 2':3 1':3 7:2 | 5:4 -:4",
  leadAlt: "3':3 1':3 5:2 | 2':4 4':2 2':2 | 5':4 3':2 1':2 | 5:4 -:4 | b6:3 1':3 3':2 | 6:4 4:2 6:2 | 7:3 2':3 5:2 | #7:4 -:4",
  groove: 'campanella', dyn: 0.5,
};
const ESCURO: Section = {
  chords: '1 b2M 1 b2M 4 4m 1 5M',
  lead: "1:5 -:3 | b2:5 -:3 | 3:3 2:3 1:2 | 4:3 b2:5 | 6:3 4:3 1:2 | b6:3 4:5 | 5:3 3:3 1:2 | #7,:4 -:4",
  groove: 'respiro', dyn: 0.12, golpe: 'X.x..... ........',
};

// Tiro no brejo: o motivo no dobro da velocidade, a galope, sem introdução.
const GALOPE: Section = {
  chords: '17 17 7 7 47 2 2M7.#4 5M',
  lead: `1 3 5 1 6:1.5 5:1.5 3 | 5 5 4 3 1:2 -:2 | 7, 2 4 7, 5:1.5 4:1.5 2 | 4 4 3 2 7,:2 -:2 |
    1 4 6 1 1':1.5 6:1.5 4 | 6 6 5 4 2:2 4:2 | #4:1.5 6:1.5 1' 6 #4 2:2 | #7:1.5 5:1.5 2 5:2 -:2`,
  leadAlt: "1 3 5 1 6:1.5 5:1.5 3 | 5 5 4 3 1:2 -:2 | 2 4 7 2 1':1.5 7:1.5 4 | 7 7 5 4 2:2 -:2 | 1 4 6 4 1':2 6:2 | 4 4 6 4 2:2 6:2 | 1':1.5 6:1.5 #4 1' 6 #4:2 | 5:2 #7 2' 5:2 -:2",
  gui: '1,:1.5 1,:0.5 - 1, 7,, 1, 3, 1, | 1,:1.5 1,:0.5 - 5, 4, 3, 1, 2, | 7,,:1.5 7,,:0.5 - 7,, 2, 7,, 4, 2, | 7,,:1.5 7,,:0.5 - 4, 3, 2, 7,,:2 | 4,:1.5 4,:0.5 - 4, 3, 4, 6, 4, | 2,:1.5 2,:0.5 - 2, 4, 6, 4, 2, | #4,:1.5 #4,:0.5 - #4, 6, #4, 2,:2 | 5,:2 - 5, #7,, 2, 5,:2',
  groove: 'galope', dyn: 0.72, golpe: 'X...x...',
};
const GALOPE2: Section = com(GALOPE, {
  chords: '17 17 7 7 47 b6M 5M 1',
  gui: '1,:1.5 1,:0.5 - 1, 7,, 1, 3, 1, | 1,:1.5 1,:0.5 - 5, 4, 3, 1, 2, | 7,,:1.5 7,,:0.5 - 7,, 2, 7,, 4, 2, | 7,,:1.5 7,,:0.5 - 4, 3, 2, 7,,:2 | 4,:1.5 4,:0.5 - 4, 3, 4, 6, 4, | b6,:1.5 b6,:0.5 - b6, 5, 3, 1,:2 | 5,:1.5 5,:0.5 - 5, #7,, 2, 5,:2 | 1,:2 - 3, 5, 3, 1,:2',
  lead: "1 3 5 1 6:1.5 5:1.5 3 | 5 5 4 3 1:2 -:2 | -:1 4 4 7 5:1.5 4:1.5 2 | 4:2 2 4 7:2 -:2 | 1':1.5 6:1.5 4 6 1' 6:2 | 1':3 b6 5 3 1:2 | 2 5:2 #7 2':2 #7:2 | 1':1.5 5:1.5 3 1:2 -:2",
  leadAlt: "1 3 5 1 6:1.5 5:1.5 3 | 5 5 4 3 1:2 -:2 | 4:1.5 7:1.5 4 2:2 4:2 | 7 6 4 2 7,:2 -:2 | -:1 6 1' 6 4:2 6:2 | b6:1.5 1':1.5 b6 5:2 3:2 | 5 #7 5 2 #7,:2 2:2 | 1:2 3 5 1:2 -:2",
  groove: ['alternado', 'galope'],
  lead2: 'tercas', dyn: 0.85, golpe: TRES,
});
const DISPARO: Section = {
  chords: '1 b6M 7 1 4 1 b6M 5M',
  lead: `5:3 3 5:1.5 7:1.5 5 | 1':3 7 b6:3 5 | 7:3 6 4:1.5 5:1.5 6 | 5:4 -:2 5 7 |
    1':3 6 1':1.5 2':1.5 1' | 5:3 3 5:2 -:2 | b6 1' b6 5 3:1.5 5:1.5 b6 | 5:3 4 2:2 -:2`,
  leadAlt: "5:3 3 5:1.5 7:1.5 5 | 1':3 7 b6:3 5 | 4:1.5 5:1.5 7 2':2 1' 7 | 5:4 -:2 3 5 | 6:3 4 6:1.5 1':1.5 6 | 1':3 5 3:2 -:2 | 3 b6 1' b6 5 3 1:2 | 2:3 5 #7:2 -:2",
  groove: ['sincopa', 'galope', 'sincopa', 'rasgueado'], dyn: [0.85, 1], golpe: 'X..x..x. X..x..x. X..x..x. X.xxX.xx',
};
const EMBOSCADA: Section = {
  chords: '1 b2M.1 1 b2M.1 1 b2M.1 4 5M',
  lead: `-:1 5 5 5 -:4 | 4:1.5 b2:1.5 -:5 | -:1 5 5 7 -:4 | b6:1.5 4:1.5 -:5 |
    -:1 5 5 1' -:4 | b6 5 4 b2 4:2 b2:2 | 1 4 6 4 1':2 6:2 | #7:2 5:2 2:2 -:2`,
  groove: 'pedal', dyn: [0.15, 0.45], golpe: 'X..x.... X.....xx',
};

// Mangue: pulo nos galhos e a tora que rola em colcheias ladeira abaixo.
const RAIZ: Section = {
  chords: '1 4 1 4 3/7 7 1/2 5',
  lead: `1':1.5 5:1.5 3 4 5 3 1 | 4:3 6 1':2 -:2 | 3':1.5 1':1.5 5 6 7 5 3 | 6:2 1' 4' 1':2 -:2 |
    5 7:2 3' 2':3 7 | 2' 1' 7 6 4:2 7:2 | 1' 7 5 3 4:2 2:2 | 5:3 7 5:2 -:2`,
  leadAlt: "1':1.5 5:1.5 3 4 5 3 1 | 4:3 6 1':2 -:2 | 5:1.5 3:1.5 1 3 5 1' 5 | 6:3 1' 4:2 -:2 | -:1 7 5 7 2':3 4' | 2' 7 4 7 2':2 4:2 | 3:2 5 3 4:2 6:2 | 7:3 5 2:2 -:2",
  groove: 'alternado', dyn: 0.55, golpe: 'X.....x.',
};
const COPA: Section = {
  chords: '4 1 4 1 b6M 7 4 5sus/5M',
  lead: `1':3 2' 4':2 1':2 | 3':3 1' 5:4 | 6 1':2 2' 4':3 5' | 5':3 3' 1':2 -:2 |
    3':2 1' 5 1':3 3' | 2':3 4 7:3 2' | 1' 7 6 5 4:2 6:2 | 5:4 -:4`,
  leadAlt: "1':3 2' 4':2 1':2 | 3':3 1' 5:4 | 1':2 6 1' 4':2 6:2 | 5:3 1' 3':2 -:2 | b6:2 1' 3' 1':2 b6:2 | 7:3 2' 4:2 7:2 | 6 1' 4' 1' 6:2 4:2 | 5:4 -:4",
  lead2: 'sextas', groove: 'arpejo', dyn: 0.35,
};
const TORA: Section = {
  chords: '1 7 b6M 5M 1 7 4 5', lead: '',
  gui: "-:8 | -:8 | -:8 | 5' 4' 2' #7 5 4 2 #7, | -:8 | -:8 | -:8 | 2' 7 5 4 2 7, 5,:2",
  groove: ['campanella', 'campanella', 'tremolo', 'rasgueado'], dyn: 0.6, golpe: 'X.x.x... ....x.xx',
};

// Refrão do mangue: o motivo uma oitava acima, com gosto de blues (sétimas menores e a 5ª que escorrega).
const TERREIRO: Section = {
  chords: '17 47.6 17 57/1 47 17.3 27/57 1',
  lead: `1':1.5 3':1.5 5' b5' 4' 3':2 | 4':1.5 3':1.5 1' 6:2 -:2 | 3':1.5 1':1.5 7 5 7 1':2 | 2':1.5 7:1.5 5 1':2 -:2 |
    4':1.5 4':1.5 3' 4':2 6':2 | 5':3 3' 1':2 -:2 | 2':1.5 4':1.5 2' 7 1' 2':2 | 1':4 -:4`,
  leadAlt: "1':1.5 3':1.5 5' b5' 4' 3':2 | 4':1.5 3':1.5 1' 6:2 -:2 | 5':1.5 3':1.5 1' 7 5 7:2 | 4:1.5 5:1.5 7 1':2 -:2 | 6:1.5 1':1.5 3' 4':2 6':2 | 5':2 b5' 4' 3':2 -:2 | 4':1.5 2':1.5 6 7 2' 4':2 | 3':2 1' 7 1':2 -:2",
  groove: ['alternado', 'sincopa'], dyn: 0.72,
};

// Aldeia: dança de roda no terreiro; um chama, todos respondem batendo o pé.
const RODA: Section = {
  chords: '1 4 7 1 1 4 7/5 1',
  lead: `1:1.5 3:1.5 5 5 4 5:2 | 6 5 4 3 1:2 -:2 | 2:1.5 4:1.5 6 5 4 2:2 | 3 2 1 7, 1:2 -:2 |
    5:1.5 5:1.5 7 1' 7 5:2 | 6 1' 6 5 4:2 -:2 | 4 2 4 5 2 4 2 7, | 1:2 1:2 -:4`,
  leadAlt: "1:1.5 3:1.5 5 5 4 5:2 | 6 5 4 3 1:2 -:2 | 7:1.5 4:1.5 2 4 5 4:2 | 5 4 3 1 5:2 -:2 | 1':1.5 1':1.5 7 5 7 5:2 | 4 6 1' 6 4:2 -:2 | 2 4 7 4 5 4 2 7, | 1:2 1:2 -:4",
  gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:4 5, 7, 1:2',
  groove: 'marcha', dyn: 0.55, golpe: 'X.x.X.x. X.x.X.xx',
};
const FESTA: Section = {
  chords: '3/4 7 4 1 3 7 5M 1',
  lead: `7:1.5 5:1.5 7 1':2 7:2 | 2':3 1' 7:2 4:2 | 6:3 1' 4:2 6:2 | 5:4 -:4 |
    7:1.5 5:1.5 7 3':3 2' | 2' 1' 7 6 4:2 7:2 | #7 1' 2' #7 5:2 4:2 | 3:1.5 2:1.5 1 1:2 -:2`,
  leadAlt: "7:1.5 5:1.5 7 1':2 7:2 | 2':3 1' 7:2 4:2 | 4:3 6 1':2 6:2 | 5:2 3:2 -:4 | 5:1.5 7:1.5 5 3':3 1' | 2' 7 4 7 2':2 1' 7 | 5 #7 2' #7 5:2 2:2 | 1:1.5 3:1.5 5 1:2 -:2",
  lead2: 'tercas', groove: ['rasgueado', 'rasgueado', 'sincopa', 'rasgueado'], dyn: 0.85, golpe: 'X..x..x. X..x..x. X..x..x. X.x.X.xx',
};

// Trono do Rei Lagarto (menor harmônico): cavalgada, bote e coroa.
const TRONO: Section = {
  chords: '1/4 6 4/5 5 1 6/4 4/5 1',
  lead: `1:1.5 3:1.5 5 6:3 5 | 1':3 6 5:1.5 6:1.5 1' | 4:1.5 6:1.5 1' 2':3 1' | 7:2 1' 2' 5:2 -:2 |
    1':1.5 3':1.5 2' 1':3 5 | 6:1.5 1':1.5 3' 4':3 3' | 4' 3' 2' 1' 7 1' 2' 7 | 1':3 5 1':2 -:2`,
  leadAlt: "1:1.5 3:1.5 5 6:3 5 | 1':3 6 5:1.5 6:1.5 1' | 6:1.5 4:1.5 1 5:3 7 | 2' 1' 7 5 2:2 -:2 | 5:1.5 1':1.5 5 3:3 5 | 6:1.5 3:1.5 6 1':3 4' | 4':2 1' 6 7:2 2' 7 | 1':3 5 1':2 -:2",
  groove: 'galope', dyn: 0.75, golpe: 'X..x..x.',
};
const BOTE: Section = {
  chords: '1 1 b2M.1 b2M.1 1 1 4 5',
  lead: `-:1 1 1 3 1:2 -:2 | -:1 1 1 5 b5:2 -:2 | -:1 b2 b2 4 b2:2 -:2 | -:1 4 4 6 5:2 4:2 |
    -:1 5 5 1' 5:2 3:2 | -:1 5 5 3' 1':2 5:2 | 1':1.5 2':1.5 3' 4':3 2' | 2':2 7:2 5:2 -:2`,
  groove: 'pedal', dyn: [0.35, 0.7], golpe: 'X....... X..x..xx',
};
const COROA: Section = {
  chords: '1 b2M 1 b2M 4 1 b2M 5',
  lead: "3':3 2' 1':1.5 5:1.5 1' | 4':3 3' b2':2 4':2 | 5':1.5 3':1.5 1' 3':2 5':2 | 4':3 b2' 6:2 -:2 | 6 1' 4' 3' 1':2 6:2 | 5 1' 3' 1' 5:2 3:2 | 4:1.5 6:1.5 b2' 4':3 3' | 2':3 1' 7:2 -:2",
  leadAlt: "3':3 2' 1':1.5 5:1.5 1' | 4':3 3' b2':2 4':2 | 3':1.5 1':1.5 5 1':2 3':2 | b2':3 4' 6:2 -:2 | 4 6 1' 4' 1':2 6:2 | 3' 1' 5 1' 5':2 3':2 | 4':1.5 b2':1.5 6 b2':3 6 | 7:3 1' 2':2 -:2",
  lead2: 'sextas', groove: ['rasgueado', 'rasgueado', 'galope', 'rasgueado'], dyn: 1, golpe: 'X..x..x. X..x.xxx',
};

// Sonho (lídio, 3/4): nado de olhos fechados e, no meio, a arrancada.
const NADO: Section = {
  chords: '1 2.1 1 2.1 6 3 2 5',
  lead: `5:3 1':2 3' | 4':4 2':2 | 5':3 3':2 1' | 2':4 -:2 |
    1':1.5 3':1.5 5' 6':2 | 5':3 3' 7:2 | 6:1.5 2':1.5 3' 4':2 | 2':4 -:2`,
  leadAlt: "5:3 1':2 3' | 4':4 2':2 | 3':3 5':2 3' | 2':4 -:2 | 3':1.5 1':1.5 6 1':2 | 7:3 5 3:2 | 4:1.5 6:1.5 2' 4':2 | 2':4 -:2",
  gui: '-:6 | -:6 | -:6 | -:4 6 4 | -:6 | -:6 | -:6 | -:6',
  groove: 'lento', dyn: 0.22,
};
const MUSGO: Section = {
  chords: '1 2 7 3 6 2 5 1',
  lead: `3':4 2':2 | 2':2 4':4 | 4':2 2':2 7:2 | 5':4 -:2 | 3' 1' 6 1' 3':2 | 4':3 3' 2':2 | 2':2 7:2 5:2 | 1':4 -:2`,
  leadAlt: "3':4 2':2 | 2':2 4':4 | 7:2 2':2 4':2 | 3':4 -:2 | 6 1' 3' 1' 6:2 | 2':3 3' 4':2 | 5':2 2':2 7:2 | 1':4 -:2",
  lead2: 'sextas', groove: 'campanella', dyn: 0.35,
};
const ARRANCADA: Section = {
  chords: '2 2 1 1 2 2 3 5',
  lead: `2':0.5 3':0.5 4':0.5 5':0.5 6':2 4':2 | 6 2' 4':2 -:2 | 1':0.5 2':0.5 3':0.5 4':0.5 5':2 3':2 | 5 1' 3':2 -:2 |
    2':0.5 3':0.5 4':0.5 5':0.5 6':3 5' | 4':3 3' 2':2 | 7:2 3':2 5':2 | 2':4 -:2`,
  groove: ['tremolo', 'arpejo'], dyn: 0.6,
};
const LIMO: Section = { chords: '1 2 1 2', lead: '', groove: 'respiro', dyn: 0.22 };
// Depois da arrancada, o aceno do Xamã (5 4 3 7) fica no ar.
const LIMO2: Section = { chords: '1 2.1 17M 7', lead: "-:6 | -:6 | 5':2 4' 3':3 | 7:4 -:2", groove: 'respiro', dyn: 0.28 };

// O Vau (dupla): enquanto uma ocarina segura a nota, a outra passa; depois trocam; no fim, juntas.
const SEGURA: Section = {
  chords: '1 4 1 4 3/4 7 4/2 5',
  lead: `1:1.5 3:1.5 5 5:4 | 6:8 | 5:3 3 5:3 7 | 1':6 -:2 | 7 5:2 7 1':3 7 | 7:8 | 6:1.5 1':1.5 7 6:2 4:2 | 5:4 -:4`,
  leadAlt: "1:1.5 3:1.5 5 5:4 | 6:8 | 3:3 5 1':3 5 | 1':6 -:2 | 7:2 5 7 6:3 1' | 2':6 -:2 | 1':1.5 6:1.5 4 6:2 2':2 | 7:4 -:4",
  lead2: `5,:8 | 1:1.5 2:1.5 1 4:4 | 1:8 | 4:1.5 5:1.5 6 4:2 1:2 | 3:8 | 2:1.5 4:1.5 3 2:2 4:2 | 4:4 2:4 | 2 3 2 1 7,:2 -:2`,
  groove: 'sincopa', dyn: 0.45,
};
const TROCA: Section = {
  chords: '1 4 1 4 7 3 4 5M',
  lead: `5 4 3 4 5:2 -:2 | -:8 | 7 6 5 3 1':2 -:2 | -:8 | 7:1.5 4:1.5 7 2':2 -:2 | -:4 1' 7 5:2 | 6:1.5 1':1.5 6 4:4 | 5:4 -:4`,
  lead2: `-:8 | 1 2 4 2 1:2 -:2 | -:8 | 6 5 4 2 1:2 -:2 | -:4 2 4 5 4 | 3:1.5 5:1.5 3 3:4 | 1:4 6,:2 1:2 | 2:2 #7,:2 5,:2 -:2`,
  groove: 'arpejo', dyn: 0.35,
};
const JUNTOS: Section = {
  chords: '3 7 1 4 b6M 7 1/5 1',
  lead: `5:1.5 7:1.5 5 3:2 5:2 | 4:3 5 7:2 4:2 | 5:3 3 1':3 7 | 6:3 5 4:2 -:2 |
    1':3 7 5:2 3:2 | 4 7:2 1' 2':3 7 | 1':3 3 4:1.5 2:1.5 7, | 1:4 -:4`,
  leadAlt: "5:1.5 7:1.5 5 3:2 5:2 | 4:3 5 7:2 4:2 | 3:3 5 1':3 5 | 4:2 6 1':3 -:2 | 3':3 1' b6:2 5 3 | 4 7:2 2' 7:2 4:2 | 5:3 3 2:1.5 7,:1.5 5, | 1:4 -:4",
  lead2: 'tercas', groove: ['alternado', 'sincopa'], dyn: 0.7, golpe: TRES,
};

// Masmorra (menor natural): o salto ao b6 que cai no 5; no compasso vazio o violão mostra o motivo da lagoa.
const TOCAIA: Section = {
  chords: '1 1 4 5M 1 3 6/7 5M',
  lead: "1:1.5 6:1.5 5:5 | -:8 | 4 6:2 5 4:2 1:2 | 2:3 3 5,:2 -:2 | 1:1.5 3:1.5 5 7:3 5 | 5:2 7 1' 7:2 5:2 | 6:1.5 1':1.5 6 4:1.5 2:1.5 4 | 5:4 #7,:2 -:2",
  leadAlt: "1:1.5 6:1.5 5:5 | -:8 | 6:2 4 1 4:2 6:2 | 5:3 4 2:2 -:2 | -:1 5 3 5 1':2 7 5 | 7:2 5 3 5:2 7:2 | 1':1.5 6:1.5 3 2:1.5 4:1.5 7 | #7:4 5:2 -:2",
  gui: '-:8 | 1:1.5 3:1.5 5 6:3 5 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8',
  groove: 'sincopa', dyn: 0.6, golpe: 'X..x..x.',
};
const GRADES: Section = {
  chords: '1 7 6 7 1 7 6/7 1',
  lead: `5:3 4 3:1.5 5:1.5 7 | 7:3 2 4:3 5 | 6:3 5 1':2 6:2 | 7 4:2 7 2':2 -:2 |
    1':3 7 5:1.5 3:1.5 5 | 4:1.5 7:1.5 6 4:2 2:2 | 3:1.5 1:1.5 3 2:1.5 4:1.5 7, | 1:4 -:4`,
  leadAlt: "5:3 4 3:1.5 5:1.5 7 | 7:3 2 4:3 5 | 1':3 6 3:2 6:2 | 4 2:2 4 7:2 -:2 | 5:3 3 1:1.5 3:1.5 5 | 7:1.5 4:1.5 2 4:2 7:2 | 6:1.5 3:1.5 1 4:1.5 2:1.5 7, | 1:4 -:4",
  lead2: 'tercas', groove: ['galope', 'galope', 'marcha', 'marcha'], dyn: 0.85, golpe: 'X...x.x.',
};
const PASSOS: Section = {
  chords: '1 b2M 1 b2M.1 4 1 6 5M',
  lead: `-:2 5 3 1:2 -:2 | 4:2 b2:2 -:4 | -:2 5 7 5:2 -:2 | 6:2 4:2 -:4 |
    4 5 6 4 1':2 6:2 | 5:3 4 3:2 1:2 | 3 4 3 1 6,:2 -:2 | #7,:3 1 2:2 -:2`,
  groove: ['pedal', 'respiro'], dyn: 0.35, golpe: 'X..x.... ......xx',
};

export const LAGOA: Theme = {
  meter: 4,
  bpm: 92,
  root: 48,
  mode: DORIAN,
  sections: { P, A, A2, B, C, G, R: REFRAO, R2: REFRAO2 },
  intro: ['P'],
  form: ['A', 'R', 'C', 'G', 'A2', 'R2'],
  levels: {
    swampedge: {
      intro: [],
      sections: { M: com(MARGEM, { chords: '17 17 77M 47 17 37M/4 4/27 57', gui: BAIXO_MARGEM }), R: com(REFRAO, { gui: BAIXO_REFRAO }), R2: com(REFRAO2, { gui: BAIXO_REFRAO }) },
      form: ['M', 'R', 'C', 'A', 'B', 'R2'],
    },
    lilypads: {
      transpose: 2, tempo: 1.2, meter: 3, mode: LYDIAN, intro: [],
      sections: { F: FOLHA, F2: FOLHA2, S: AFUNDA, S2: com(AFUNDA, { groove: 'campanella', lead2: 'tercas', dyn: 0.6 }), L: { chords: '1 2 1 2 6 2 5 5', lead: '', gui: "-:6 | -:6 | -:6 | -:2 6' 4' 2':2 | -:6 | -:6 | -:6 | -:2 5' 2' 7:2", groove: 'campanella', dyn: 0.3 } },
      form: ['F', 'S', 'F2', 'L', 'S2', 'F', 'F2'],
    },
    swamptide: {
      transpose: -2, tempo: 0.98, intro: [],
      sections: { V: VAZA, S: SOBE, X: CHEIA, X2: CHEIA2, Z: BAIXA },
      form: ['V', 'S', 'X', 'Z', 'A', 'V', 'S', 'X2', 'Z'],
    },
    poisonmarsh: {
      transpose: -3, tempo: 0.93, mode: PHRYGIAN, intro: [],
      sections: { V: VENENO, E: ESPINHO, O: BOLHA, V2: com(VENENO, { groove: 'tremolo', dyn: 0.7, golpe: 'X.....x.' }) },
      form: ['V', 'E', 'O', 'V2', 'E'],
    },
    fisherman: {
      transpose: 5, mode: MIXO, intro: [],
      sections: { V: VARANDA, K: CARANGUEJO, D: PORTA, R: REDE, R2: REDE2 },
      form: ['V', 'R', 'K', 'D', 'R2', 'K'],
    },
    deeplagoon: { transpose: -5, tempo: 0.85, intro: [], sections: { F: FUNDO, F2: FUNDO2, M: MEDUSA, E: ESCURO }, form: ['F', 'M', 'E', 'F2'] },
    swampgun: { transpose: 2, tempo: 1.2, sections: { S: GALOPE, S2: GALOPE2, D: DISPARO, E: EMBOSCADA }, intro: [], form: ['S', 'D', 'E', 'S2', 'D'] },
    mangrove: { transpose: -4, tempo: 1.06, intro: [], sections: { R: RAIZ, Y: TERREIRO, K: COPA, T: TORA }, form: ['R', 'Y', 'K', 'T', 'R', 'Y'] },
    lizardvillage: { transpose: -1, tempo: 1.12, intro: [], sections: { R: RODA, R2: com(RODA, { lead2: 'tercas', dyn: 0.7 }), F: FESTA }, form: ['R', 'F', 'C', 'R2', 'F'] },
    lizardking: {
      transpose: -3, tempo: 1.18, mode: HARMONIC, intro: ['I'],
      sections: { I: { chords: '1 b2M 1 5', lead: '', groove: 'rasgueado', dyn: 0.7, golpe: 'X..x..x.' }, T: TRONO, B: BOTE, K: COROA, T2: com(TRONO, { lead2: 'tercas', groove: ['galope', 'galope', 'rasgueado', 'galope'], dyn: 0.9 }) },
      form: ['T', 'B', 'K', 'T2', 'K'],
    },
    p_lagoa: { transpose: 5, tempo: 0.87, meter: 3, mode: LYDIAN, intro: ['L'], sections: { L: LIMO, L2: LIMO2, N: NADO, M: MUSGO, Z: ARRANCADA }, form: ['N', 'M', 'Z', 'L2', 'M'] },
    coop_2: { transpose: 1, tempo: 1.05, intro: [], sections: { S: SEGURA, T: TROCA, J: JUNTOS }, form: ['S', 'T', 'J', 'G', 'S', 'J'] },
    dungeon: { transpose: 2, tempo: 1.12, mode: AEOLIAN, intro: [], sections: { T: TOCAIA, Q: GRADES, P: PASSOS }, form: ['T', 'Q', 'P', 'T', 'Q'] },
  },
};
