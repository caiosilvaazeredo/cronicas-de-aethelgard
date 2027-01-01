import { DORIAN, MIXO, type Section, type Theme } from '../score';

/**
 * REINO DAS ASAS: a corte inimiga vista por quem invade. Dórico em 4/4, marcha nobre e tensa.
 * Dois motivos:
 *  corte: `1:1.5 2:.5 3:2 5:3 4:1`, passo de cerimônia que sobe e para antes do topo;
 *  voo:   o salto 1-5-1' das fases de voo, aqui em sequência que sobe um andar por vez (seção C).
 */

/** Sequência do voo: 1-5-1', 3-7-3', 4-1'-4' e o auge no 5'. */
const VOO =
  "1:3 5:3 1':2 | 2':1.5 1':1.5 7:5 | 3:3 7:3 3':2 | 4':1.5 3':1.5 1':4 - | 4:3 1':3 4':2 | 5':1.5 4':1.5 3':3 1':2 | 1':4 b6 7 1':2 | 2':1.5 1':1.5 #7:3 -:2";
const VOO_AC = '1 7 3 4 4 1 4m 5M';

const CORTE =
  "1:1.5 2:0.5 3:2 5:3 4:1 | 4:1.5 3:0.5 2:2 7,:4 | 1:1.5 2:0.5 3:2 1':3 7:1 | 6:2 5:1 6:1 4:3 - | 3:1.5 4:0.5 5:2 7:3 6:1 | 7:1.5 1':0.5 2':3 3':1 2':2 | 1':2 6:2 #7:2 2':2 | 1':1.5 5:0.5 1:4 -:2";
/** Voltas ímpares: a mesma cabeça, outra resposta. */
const CORTE_IMPAR =
  "1:1.5 2:0.5 3:2 5:3 4:1 | 4:1.5 3:0.5 2:2 7,:4 | 3:1.5 4:0.5 5:2 1':3 5 | 6:2 7 1' 6:3 - | 7:1.5 1':0.5 3':2 2':3 7 | 4:1.5 5:0.5 7:2 2':3 1' | 6:2 1':2 #7:2 5:2 | 1':1.5 5:0.5 1:4 -:2";
const VOO_IMPAR =
  "1:3 5:3 1':2 | 2':1.5 1':1.5 7:5 | 5:3 7:3 3':2 | 1':1.5 3':1.5 4':4 - | 6:3 1':3 4':2 | 3':1.5 2':1.5 1':3 5:2 | 1':4 3' 1' b6:2 | 5:1.5 2':1.5 #7:3 -:2";
const CORTE_AC = '1 7 1 4 3 7 4/5M 1';
/** Na volta, a resposta sobe mais e a cadência termina no salto do voo. */
const CORTE_VOLTA =
  "1:1.5 2:0.5 3:2 5:3 4:1 | 4:1.5 3:0.5 2:2 7,:4 | 1:1.5 2:0.5 3:2 1':3 7:1 | 6:2 5:1 6:1 4:3 -:1 | 5:1.5 6:0.5 7:2 3':3 2':1 | 2':1.5 3':0.5 4':3 2':1 7:2 | 1':2 b6:2 #7:2 5:2 | 1:1.5 5:1.5 1':5";

const sections: Record<string, Section> = {
  // Tema: a corte desfila; enquanto o canto segura a nota, o grave anda por grau até o acorde seguinte.
  A: { chords: CORTE_AC, lead: CORTE, leadAlt: CORTE_IMPAR, gui: '-:5 3 2 1 | -:4 7, 1 2 7, | -:5 1 2 3 | -:5 4 5 4 | -:5 3 2 1 | -:4 7, 1 2 3 | 4:2 3 4 5:2 #7,:2 | 1:2 -:4 5, #7,', groove: ['marcha', 'marcha', 'marcha', 'sincopa'], dyn: 0.55, golpe: 'X.....x. X...x.x.' },
  A2: { chords: '1 7 1 4 3 7 b6M/5M 1', lead: CORTE_VOLTA, leadAlt: "1:1.5 2:0.5 3:2 5:3 4:1 | 4:1.5 3:0.5 2:2 7,:4 | 3:1.5 4:0.5 5:2 1':3 2' | 1':2 6 1' 4:3 - | 3':1.5 2':0.5 7:2 5:3 7 | 2':1.5 1':0.5 7:2 4':3 3' | 3':2 1':2 2':2 #7:2 | 1':1.5 5:0.5 1:4 -:2", lead2: 'sextas', groove: ['sincopa', 'alternado'], dyn: 0.72, golpe: 'X..x..x.' },
  // Contraste: o salão visto da janela, frase larga no relativo maior; o baixo desce 3 2 1 7.
  B: {
    chords: '37M 7.2 4.1 1.7 37M 7.2 4m 5M',
    lead: "5:3 7:1 3':4 | 2':3 1':1 7:4 | 6:3 7:1 1':2 6:2 | 5:5 -:1 3 4 | 5:3 7:1 3':3 2':1 | 4':3 3':1 2':2 7:2 | 1':3 7:1 b6:2 5:1 4:1 | 5:3 #7:1 2':2 -:2",
    leadAlt: "5:3 7:1 3':4 | 2':3 1':1 7:4 | 1':3 6:1 4':2 1':2 | 3':5 -:1 5 7 | 3':3 2' 7:2 5:2 | 2':3 4' 2':2 7:2 | b6:3 1' 4:2 b6:2 | #7:3 5 2:2 -:2",
    groove: 'arpejo',
    dyn: 0.44,
  },
  // As asas lá em cima.
  C: { chords: VOO_AC, lead: VOO, leadAlt: VOO_IMPAR, groove: 'galope', dyn: 0.85, golpe: 'X..x..x.' },
  C2: { chords: '1 7 3 4 4 1 b6M 5M', lead: VOO_IMPAR, leadAlt: VOO, lead2: 'sextas', groove: ['rasgueado', 'galope'], dyn: 0.98, golpe: 'X..x..xx' },
  // Corredor vazio: o invasor prende a respiração.
  D: {
    chords: '1 5m.7 4.6 1.5 2 4 b2M 5M',
    lead: "3:6 2 1 | 2:4 7,:4 | 1:1.5 4:0.5 6:4 -:2 | 5:5 -:3 | 4:6 3 2 | 4:2 6:5 5 | b6:5 5 b6 1' | #7:4 5:2 -:2",
    leadAlt: "3:6 2 1 | 2:4 7,:4 | 4:1.5 6:0.5 1':4 -:2 | 3:5 -:3 | 6:6 5 4 | 1':2 6:5 5 | 4:5 b6 5 4 | 2:4 5:2 -:2",
    gui: '-:8 | -:8 | -:8 | -:5 5 4 3 | -:8 | -:8 | -:8 | -:8',
    groove: ['respiro', 'lento'],
    dyn: 0.22,
  },
};

export const REINO: Theme = {
  meter: 4,
  bpm: 116,
  root: 45,
  mode: DORIAN,
  sections,
  form: ['A', 'B', 'C', 'A2', 'D', 'C2'],
  levels: {
    // Portal: toque de clarim no portão e guardas que mergulham (salto curto para cima, queda longa).
    wingsgate: {
      transpose: -2,
      sections: {
        P: {
          chords: '1 1 4 4 1 7 b6M 5M',
          lead: "1 1:0.5 1:0.5 5:4 -:2 | 1 1:0.5 1:0.5 1':4 -:2 | 1' 1':0.5 1':0.5 4':3 3':1 2':2 | 1':5 -:3 | 5:3 4 3:2 5:2 | 4:3 3 2:2 4:2 | 3:3 2 1:2 3:2 | 2:4 #7,:2 -:2",
          leadAlt: "1 1:0.5 1:0.5 5:4 -:2 | 1 1:0.5 1:0.5 1':4 -:2 | 4' 4':0.5 4':0.5 1':3 6 1':2 | 4:5 -:3 | 3:3 5 1':2 5:2 | 2':3 1' 7 5 4:2 | 1:3 b6 5:2 3:2 | 2:4 5:2 -:2",
          groove: ['marcha', 'marcha', 'marcha', 'rasgueado'],
          dyn: 0.6,
          golpe: 'X.x.X... X.x.X.xx',
        },
        S: {
          chords: '1 7 b6M 5M 1 4 3/5M 1',
          lead: "1':0.5 2':0.5 3':3 5:4 | 7:0.5 1':0.5 2':3 4:4 | b6:0.5 7:0.5 1':3 3:4 | 5:0.5 b6:0.5 #7:3 2:3 - | 5 7 1':2 3':4 | 4':0.5 3':0.5 1':3 6:4 | 5:2 7:2 2':2 #7:2 | 1':5 -:3",
          leadAlt: "1':0.5 2':0.5 3':3 5:4 | 7:0.5 1':0.5 2':3 4:4 | 3':0.5 1':0.5 b6:3 1':4 | 2':0.5 1':0.5 #7:3 5:3 - | 1' 5 3':2 1':4 | 6:0.5 7:0.5 1':3 4':4 | 3':2 7:2 #7:2 2':2 | 1':5 -:3",
          groove: 'sincopa',
          dyn: 0.8,
          golpe: 'X..x..x.',
        },
      },
      form: ['P', 'S', 'C', 'A', 'B', 'C'],
    },
    // Castelo: cerco sobre pedal; quando o portão cede, a harmonia abre no quarto grau maior.
    wingcastle: {
      transpose: 2,
      tempo: 1.05,
      sections: {
        K: {
          chords: '1 1 4.1 1 b6M 7 1 5M',
          lead: "1:2 3 1 5:3 3 | 1:2 3 5 1':3 7 | 6:1.5 7:0.5 1':2 6:2 4:2 | 5:6 -:2 | 1':2 b6 1' 3':3 2' | 2':2 7 2' 4':3 3' | 3':1.5 2':0.5 1':2 5:2 3:2 | 2:3 4 #7:2 -:2",
          leadAlt: "1:2 3 1 5:3 3 | 1:2 3 5 1':3 7 | 1':1.5 2':0.5 4':2 1':2 6:2 | 5:2 3:4 -:2 | b6:2 1' 3' 1':3 b6 | 7:2 2' 4' 2':3 7 | 1':1.5 7:0.5 5:2 3':2 1':2 | 2':3 1' #7:2 -:2",
          groove: 'pedal',
          dyn: 0.85,
          golpe: 'X...X... X...X.xx',
        },
        V: {
          chords: '4 1 4 7 4 1/3 7 5M',
          lead: "1':2 6:2 4:3 5 | 5:5 3 5:2 | 1':2 6:2 4':3 3' | 2':5 -:3 | 4':2 1':2 6:3 7 | 1':2 5:2 7:2 3':2 | 2':3 1' 7:2 4:2 | 5:4 #7:2 -:2",
          leadAlt: "1':2 6:2 4:3 5 | 5:5 3 5:2 | 6:2 4:2 1':3 2' | 7:5 -:3 | 1':2 4':2 3':3 1' | 5:2 1':2 3':2 7:2 | 4':3 3' 2':2 7:2 | #7:4 5:2 -:2",
          groove: 'alternado',
          dyn: 0.6,
        },
      },
      form: ['A', 'K', 'V', 'A2', 'D', 'K'],
    },
    // Câmara Real (quebra-cabeça): a corte vira minueto de caixinha, leve e com muito ar.
    wingkey: {
      transpose: -2,
      tempo: 0.86,
      meter: 3,
      mode: DORIAN,
      sections: {
        W1: {
          chords: '1 7 1 4 3 7 4/5M 1',
          lead: "1:1.5 2:0.5 3:2 5:2 | 4:3 3 2:2 | 3:1.5 4:0.5 5:2 1':2 | 6:4 -:2 | 7:1.5 6:0.5 5:2 3:2 | 4:1.5 5:0.5 4:2 2:2 | 1:1.5 2:0.5 4 #7,:2 2 | 1:4 -:2",
          leadAlt: "1:1.5 2:0.5 3:2 5:2 | 4:3 3 2:2 | 5:1.5 4:0.5 3:2 1':2 | 1':2 6:2 -:2 | 3':1.5 2':0.5 7:2 5:2 | 2':1.5 7:0.5 4:2 7:2 | 6 1' 6 #7:2 5 | 1':4 -:2",
          groove: 'valsa',
          dyn: 0.3,
        },
        W2: {
          chords: '3 4 3 7 b6M 3 2 5M',
          lead: "5:2 7:3 6 | 6:2 1':3 7 | 7:1.5 1':0.5 3':3 2' | 2':4 -:2 | 1':2 b6:3 1' | 7:2 5:3 3 | 4:1.5 5:0.5 6:2 4:2 | 5:3 -:3",
          leadAlt: "5:2 7:3 6 | 6:2 1':3 7 | 3':1.5 2':0.5 7:3 5 | 4:4 -:2 | b6:2 1':3 3' | 5:2 7:3 5 | 2':1.5 1':0.5 6:2 4:2 | #7:3 -:3",
          groove: 'arpejo',
          dyn: 0.38,
        },
        // O salto do voo em passo de dança.
        W3: {
          chords: '1 5m.7 4.6 1.5 3 7 4m 5M',
          lead: "1:2 5:2 1':2 | 2' 1' 5:4 | 4:2 1':2 6:2 | 5 6 3:3 - | 3:2 7:2 3':2 | 4' 3' 2':4 | 1':2 b6:2 4:2 | 2 3 5:2 -:2",
          leadAlt: "1:2 5:2 1':2 | 2' 1' 5:4 | 6:2 1':2 4':2 | 3' 2' 1':3 - | 7:2 3':2 7:2 | 2' 1' 7:4 | b6:2 4:2 b6:2 | 2' #7 5:2 -:2",
          groove: ['lento', 'arpejo'],
          dyn: 0.25,
        },
        // O violão dança sozinho, e o baixo desce 1 7 6 5.
        W4: { chords: '1 5m.7 4.6 1.5 2 7 b6M/5M 1', lead: '', gui: "5':2 3':2 5':2 | 4':3 2':3 | 6':2 4' 6' 1'':2 | 5':4 -:2 | 4':2 6':2 5' 4' | 2':3 4':3 | 1'':2 b6' #7' 5' 2' | 5' 3':3 -:2", groove: 'campanella', dyn: 0.2 },
        // A memória passa por uma janela (5 1' 2' 3') e ninguém responde.
        W5: {
          chords: 'b6M 7.2 1 1.3 4 1.3 2 5M',
          lead: "1':4 b6:2 | 2':3 7:3 | -:1 5 1' 2' 3':2 | 3':4 -:2 | 1':3 6:3 | 5:4 -:2 | 6:2 5 4:3 | 5:4 -:2",
          leadAlt: "1':4 b6:2 | 2':3 7:3 | -:1 5 1' 2' 3':2 | 3':4 -:2 | 4':3 1':3 | 3':2 7:2 -:2 | 4:2 5 6:3 | 2':4 -:2",
          groove: ['respiro', 'lento'],
          dyn: 0.22,
        },
      },
      form: ['W1', 'W2', 'W3', 'W4', 'W5', 'W3'],
    },
    // Correntes: nota longa que plana e rajada de notas curtas que empurra para cima.
    wingwinds: {
      transpose: 1,
      tempo: 1.03,
      sections: {
        V1: {
          chords: '17 77M 49 4.6 17 77M 47 57',
          lead: "5:5 6:0.5 7:0.5 1' 2' | 2':6 1' 7 | 1':5 7:0.5 1':0.5 2' 3' | 4':5 -:3 | 3':4 1':2 5:2 | 2':4 7:2 4:2 | 6:3 5:0.5 4:0.5 6:2 1':2 | 7:3 5:2 -:3",
          leadAlt: "5:5 6:0.5 7:0.5 1' 2' | 2':6 1' 7 | 6:5 7:0.5 1':0.5 3' 4' | 1':5 -:3 | 5:4 3':2 1':2 | 7:4 2':2 4':2 | 1':3 7:0.5 1':0.5 6:2 4:2 | 5:3 2:2 -:3",
          groove: 'campanella',
          dyn: 0.4,
        },
        V2: {
          chords: '1 1 b6M 7 1 4 7 5M',
          lead: "1 2 3 5 1':4 | 5 3 5 1' 3':4 | 3':2 1':2 b6:3 7 | 7 1' 2':2 4:3 - | 1 2 3 5 1':3 2' | 4':3 3' 1':2 6:2 | 2':3 1' 7:2 2':2 | #7:5 -:3",
          leadAlt: "1 2 3 5 1':4 | 5 3 5 1' 3':4 | 1':2 b6:2 3':3 1' | 4' 3' 2':2 7:3 - | 3 5 7 1' 3':3 2' | 1':3 4' 3':2 1':2 | 7:3 1' 2':2 4':2 | 5:5 -:3",
          groove: 'tremolo',
          dyn: 0.75,
          golpe: 'X.....x.',
        },
      },
      form: ['V1', 'V2', 'C', 'A', 'V1', 'C'],
      grooves: { A: 'sincopa' },
    },
    // Tiro Real: rajadas 3+3+2 na mesma nota e um canto longo por cima do galope.
    winggun: {
      transpose: -1,
      tempo: 1.16,
      sections: {
        T1: {
          chords: '1 1 7 4 1 1 2M7 5M',
          lead: "5:1.5 5:1.5 3 1:2 3 4 | 5:1.5 5:1.5 7 1':4 | 4:1.5 4:1.5 2 7,:2 2 3 | 4:1.5 6:1.5 1' 6:3 - | 1':1.5 1':1.5 7 5:2 7 1' | 3':1.5 3':1.5 2' 1':4 | 1':1.5 6:1.5 1' 2':2 1' 6 | 2':1.5 #7:1.5 5:3 -:2",
          leadAlt: "5:1.5 5:1.5 3 1:2 3 4 | 5:1.5 5:1.5 7 1':4 | 7:1.5 7:1.5 4 2:2 4 5 | 6:1.5 4:1.5 6 1':3 - | 3':1.5 3':1.5 1' 5:2 1' 2' | 1':1.5 1':1.5 7 5:4 | 1':1.5 6:1.5 #4 6:2 1' 2' | #7:1.5 2':1.5 5:3 -:2",
          groove: ['galope', 'galope', 'galope', 'rasgueado'],
          dyn: 0.85,
          golpe: 'X..x..x. X..x..xx',
        },
        T2: {
          chords: '4 4 1 1 b6M 7 2 5M',
          lead: "1':6 6 1' | 4':4 3':2 1':2 | 3':4 2':2 1':2 | 5:5 -:1 5 7 | 1':6 b6 1' | 2':4 4':3 3' | 2':3 1' 6:3 4 | #7:5 -:3",
          leadAlt: "1':6 6 1' | 4':4 3':2 1':2 | 5:3 1' 3':4 | 1':5 -:1 1' 2' | 3':4 1':2 b6:2 | 4':3 2' 7:4 | 6:3 1' 2':3 4' | 5:5 -:3",
          groove: ['tremolo', 'galope'],
          dyn: 0.7,
        },
        // Recarga: só o violão, seco, antes da última carga.
        R: { chords: '1 b2M.1 1 5M', lead: '', gui: '-:8 | -:8 | -:8 | 5,:1.5 5,:1.5 #7, 2 4 5:2', groove: ['pedal', 'pedal', 'pedal', 'rasgueado'], dyn: [0.25, 0.7], golpe: 'X....... X....... X...X... X.x.X.xx' },
      },
      form: ['T1', 'T2', 'C2', 'R', 'T1', 'A2', 'C2'],
      grooves: { A2: 'galope' },
    },
    // Guarda Real: a corte de armadura, grave e com b2; a ponte cresce até os dois motivos juntos.
    wingguard: {
      transpose: -4,
      tempo: 0.93,
      sections: {
        G1: {
          chords: '1 b2M.1 1 b6M 4 1 b2M/5M 1',
          lead: "1:1.5 1:0.5 3:2 5:3 4 | 4:1.5 3:0.5 b2:2 4:4 | 1:1.5 1:0.5 5:2 1':3 7 | b6:3 5 3:3 - | 4:1.5 5:0.5 6:2 1':3 2' | 3':3 2' 1':2 5:2 | 4':2 b2':2 #7:2 2':2 | 1':1.5 5:0.5 1:4 -:2",
          leadAlt: "1:1.5 1:0.5 3:2 5:3 4 | 4:1.5 3:0.5 b2:2 4:4 | 5:1.5 5:0.5 1':2 3':3 1' | b6:3 1' 3:3 - | 6:1.5 5:0.5 4:2 1':3 6 | 5:3 1' 3':2 1':2 | b2':2 4':2 2':2 #7:2 | 1':1.5 5:0.5 1:4 -:2",
          groove: 'pedal',
          dyn: 0.75,
          golpe: 'X...X.x.',
        },
        G2: {
          chords: '1 1 b6M b6M 4 4 5M 5M',
          lead: "1:6 2 3 | 5:5 -:3 | 3:6 4 5 | b6:5 -:3 | 4:3 6:3 1':2 | 4':4 3':2 1':2 | 2':3 1' #7:4 | 2':3 3' 2':2 -:2",
          leadAlt: "1:6 2 3 | 5:5 -:3 | b6:6 5 4 | 3:5 -:3 | 6:3 4:3 6:2 | 1':4 6:2 4:2 | 5:3 #7 2':4 | 2':3 1' #7:2 -:2",
          groove: ['respiro', 'respiro', 'lento', 'lento', 'arpejo', 'arpejo', 'tremolo', 'tremolo'],
          dyn: [0.2, 0.65],
        },
        // Voo em cima, corte embaixo.
        G3: {
          chords: '1 5m 3 7 4 1 b6M 5M',
          lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 3:3 7:3 3':2 | 4':1.5 3':1.5 2':4 - | 4:3 1':3 4':2 | 5':3 4' 3':2 1':2 | 3':3 1':3 b6:2 | 2':3 #7:3 -:2",
          leadAlt: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 5:3 7:3 5':2 | 4':1.5 2':1.5 7:4 - | 6:3 1':3 4':2 | 3':3 1' 5:2 3':2 | 1':3 3':3 1':2 | #7:3 5:3 -:2",
          lead2: '-:4 1:1.5 2:0.5 3:2 | 2:4 2:1.5 3:0.5 2:2 | -:4 3:1.5 4:0.5 5:2 | 4:4 2:1.5 3:0.5 4:2 | -:4 4:1.5 5:0.5 6:2 | 5:4 3:1.5 4:0.5 5:2 | b6:4 3:1.5 4:0.5 3:2 | 5:4 2:2 -:2',
          groove: ['rasgueado', 'marcha'],
          dyn: 0.95,
          golpe: 'X..x..x. X...X.xx',
        },
      },
      form: ['G1', 'G2', 'G3', 'G1', 'B', 'G3'],
    },
    // Sonho das Asas: a mesma corte em maior (mixolídio), e o motivo do voo nascendo devagar.
    p_asas: {
      transpose: -2,
      tempo: 0.88,
      mode: MIXO,
      sections: {
        N1: {
          chords: '1 7 4 1 6 4 b6M 7',
          lead: "5:4 3 4 5:2 | 4:5 2 4:2 | 6:3 5 4:2 1:2 | 3:5 -:3 | 1':4 6 7 1':2 | 1':2 6:2 4:4 | b6:3 5 b3:2 1:2 | 2:5 -:3",
          leadAlt: "5:4 3 4 5:2 | 4:5 2 4:2 | 1':3 6 4:2 6:2 | 5:5 -:3 | 3':4 1' 7 6:2 | 4':2 1':2 6:4 | 1':3 b6 b3:2 b6:2 | 4:5 -:3",
          groove: 'lento',
          dyn: 0.25,
        },
        N2: {
          chords: '1 5m.7 4.6 1.5 7 4 2 5M',
          lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 4:3 6:3 1':2 | 3':1.5 2':1.5 1':4 - | 2':3 7:3 2':2 | 4':3 3' 1':4 | 6:3 4:3 6:2 | 5:5 -:3",
          leadAlt: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:3 1':3 4':2 | 3':1.5 2':1.5 5:4 - | 4':3 2':3 7:2 | 6:3 7 1':4 | 4:3 6:3 2':2 | 5:5 -:3",
          groove: 'campanella',
          dyn: 0.55,
        },
        N3: {
          chords: '1 7 1 4 6 7 4/5M 1',
          lead: "1:1.5 2:0.5 3:2 5:3 4 | 4:1.5 3:0.5 2:2 4:4 | 1:1.5 2:0.5 3:2 1':3 7 | 6:3 5 4:3 - | 3:1.5 4:0.5 6:2 1':3 7 | 7:1.5 1':0.5 2':3 1' 7:2 | 1':2 6:2 #7:2 2':2 | 1':1.5 5:0.5 1:4 -:2",
          leadAlt: "1:1.5 2:0.5 3:2 5:3 4 | 4:1.5 3:0.5 2:2 4:4 | 3:1.5 4:0.5 5:2 1':3 5 | 4:3 5 6:3 - | 1':1.5 7:0.5 6:2 3':3 1' | 2':1.5 1':0.5 7:3 5 4:2 | 6:2 1':2 2':2 #7:2 | 1':1.5 5:0.5 1:4 -:2",
          gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5, 7,',
          groove: 'alternado',
          dyn: 0.4,
        },
        // No fim do sonho, a sombra de quem guia: 5 4 b3 e a sensível grave, em menor; o 1 maior apaga.
        N2b: {
          chords: '1 5m.7 4.6 1.5 7 4 1m/5M 1',
          lead: "1:3 5:3 1':2 | 2':1.5 1':1.5 5:5 | 6:3 1':3 4':2 | 3':1.5 2':1.5 1':4 - | 2':3 7:3 2':2 | 4':3 3' 1':4 | 5:3 4 b3 #7,:3 | 1:5 -:3",
          groove: 'campanella',
          dyn: 0.42,
        },
      },
      form: ['N1', 'N2', 'N3', 'N1', 'N2b'],
    },
    // Masmorra: o gesto das masmorras (salto ao b6, queda no 5, e a ocarina cala enquanto o violão repete no fundo);
    // depois o passo que para e escuta, com a corte ao longe.
    dungeon: {
      transpose: -3,
      tempo: 0.96,
      sections: {
        X1: {
          chords: '1 1.5 1 4 1 7 b6M 5M',
          lead: "1 -:1 b6:3 5:3 | -:8 | 1 -:1 3 5 1':3 -:1 | 6 -:1 5 6 4:3 - | 5 -:1 7 5 3':3 -:1 | 2' -:1 1' 2' 7:4 | 1':1.5 7:0.5 b6:3 5 3:2 | 2:3 3 5:2 -:2",
          leadAlt: "1 -:1 b6:3 5:3 | -:8 | 3 -:1 5 3 1':3 -:1 | 1' -:1 7 6 4:3 -:1 | 3' -:1 2' 1' 5:3 -:1 | 7 -:1 1' 7 4':3 - | 3':1.5 2':0.5 1':3 b6 3:2 | 5:3 #7 2:2 -:2",
          gui: '-:8 | 1 -:1 b6:3 5:3 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8',
          groove: 'sincopa',
          dyn: 0.6,
          golpe: 'X....x.. X....xx.',
        },
        X2: {
          chords: '1 5m.7 b6M 1.5 4 1.3 2 5M',
          lead: "-:2 5:4 4 3 | -:2 2:4 3 4 | -:2 1 3 b6:4 | 5:5 -:3 | -:2 6:4 5 4 | -:2 3:3 4 5:2 | 4:3 6 2':4 | #7:4 5:2 -:2",
          leadAlt: "-:2 5:4 4 3 | -:2 2:4 3 4 | -:2 3 5 1':4 | 3:5 -:3 | -:2 1':4 7 6 | -:2 5:3 3 5:2 | 6:3 4 2':4 | 5:4 2:2 -:2",
          groove: ['respiro', 'lento'],
          dyn: 0.25,
        },
      },
      form: ['X1', 'X2', 'C', 'X1', 'B'],
      // O pizzicato não cavalga: pontua, e o órgão passa por cima.
      grooves: { C: 'sincopa' },
    },
  },
};
