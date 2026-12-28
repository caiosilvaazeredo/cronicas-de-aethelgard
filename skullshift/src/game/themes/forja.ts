import { PHRYG_DOM, type Theme } from '../score';

/**
 * Forja Vulcânica: um martinete (o canto flamenco dos ferreiros, marcado na bigorna).
 * Motivo "martelada": 1 — 5 — 6 em 3+3+2, e a faísca que cai (5. 4 3). Assinatura: tá-ta-TÁ no 1.
 * Harmonia: cadência andaluza (4 b3M 2 1), com 6M e 7 para abrir a janela.
 */
export const FORJA: Theme = {
  meter: 4,
  bpm: 118,
  root: 45,
  mode: PHRYG_DOM,
  sections: {
    // Entrada: só o violão e o martelo.
    I: { chords: '1 2 1 1', lead: '', groove: ['rasgueado', 'rasgueado', 'rasgueado', 'marcha'], dyn: 0.6, golpe: 'X..x..x. X..x..x. X..x..x. X.xxX...' },
    // A: a martelada sobe, a faísca cai; a resposta desce a cadência andaluza.
    A: {
      chords: '1 1 2 4 4 b3M 2 1',
      lead: "1:3 5:3 6:2 | 5:1.5 4:0.5 3:4 3 4 | 2:3 6:3 7:2 | 6:1.5 5:0.5 4:4 -:2 | 4:1.5 4:0.5 6:2 1':3 2' | 7:3 1' 7 5:3 | 6:1.5 5:0.5 4:3 3 2:2 | 1:1.5 1:0.5 1:3 -:3",
      groove: ['rasgueado', 'marcha'], dyn: 0.65, golpe: 'X..x..x. X...x...',
    },
    // A2: o mesmo golpe abre até a oitava, com a 2ª voz.
    A2: {
      chords: '1 1 2 4 7 4 2 1',
      lead: "1:3 5:3 1':2 | 7:1.5 6:0.5 5:4 4 5 | 6:3 2':3 1':2 | 1':1.5 7:0.5 6:4 -:2 | 2':1.5 2':0.5 4':2 3':3 2' | 1':3 2' 1' 6:3 | 4:1.5 5:0.5 6:2 5 4 2:2 | 1:1.5 1:0.5 1:3 -:3",
      lead2: 'tercas', groove: 'rasgueado', dyn: 0.85, golpe: 'X..x..x. X..x..xx',
    },
    // B: o ferreiro canta, sempre entrando depois do tempo.
    B: {
      chords: '4 4 7 7 6M b3M 2 1',
      lead: "-:1 1' 1' 2' 1':3 6 | 4:4 -:2 4 5 | -:1 7 7 1' 7:3 4 | 2:5 -:1 4 5 | 6:2 6 1' b3':3 2' | 7:2 1' 7 5:3 5 | 6:2 5 6 4:2 2:2 | 1:3 2 3:4",
      groove: ['sincopa', 'alternado'], dyn: 0.45, golpe: 'X.....x. ........',
    },
    // C: marteladas que sobem um grau por vez e desabam.
    C: {
      chords: '1 2 1 2 7 4 2 1',
      lead: "3:1.5 3:0.5 3:2 -:1 3 4 3 | 4:1.5 4:0.5 4:2 -:1 4 5 4 | 5:1.5 5:0.5 5:2 -:1 5 6 5 | 6:2 1':3 -:1 6 1' | 2':3 1' 7:2 4:2 | 1':3 7 6:2 4:2 | 6 7 6 5 4:2 2:2 | 1:1.5 1:0.5 1:3 -:3",
      groove: ['pedal', 'rasgueado'], dyn: 0.95, golpe: 'X.xxX... X.xxX.x.',
    },
    // D: a brasa: só violão.
    D: { chords: '1 2 1 2 4 b3M 2 1', lead: '', groove: ['campanella', 'arpejo'], dyn: 0.3 },
  },
  intro: ['I'],
  form: ['A', 'A2', 'B', 'C', 'D', 'A2'],
  levels: {
    // Portões da Forja: procissão solene, batidas no portão; a fervura (G1) e o jato (G2) dos gêiseres.
    forgegate: {
      tempo: 0.93,
      sections: {
        P: {
          chords: '1 2 1 1 4 7 2 1',
          lead: "1:4 5:4 | 6:5 5 4 2 | 3:3 2 3:4 | -:4 1:1.5 1:0.5 1:2 | 4:4 1':4 | 2':5 1' 7 4 | 6:3 5 4:2 2:2 | 1:6 -:2",
          groove: 'marcha', dyn: 0.55, golpe: 'X...x... X...x... X...x... X...X.xX',
        },
        G1: { chords: '1 2 1 2', lead: "3 2 3 4 3:2 -:2 | 4 3 4 5 4:2 -:2 | 5 4 5 6 5 -:1 5 4 | 6 5 6 7 1' 7 1' 2'", groove: 'tremolo', dyn: 0.25 },
        G2: { chords: '4 b3M 2 1', lead: "1':3 2':3 4':2 | b3':3 1' 7:2 5:2 | 6:1.5 5:0.5 4:3 5 4:2 | 3:1.5 3:0.5 3:3 -:3", groove: 'rasgueado', dyn: 1, golpe: 'X..x..x.' },
      },
      form: ['P', 'A', 'G1', 'G2', 'B', 'P', 'G1', 'G2', 'A2'],
    },
    // Fuga da Forja: a onda de lava atrás. Fôlego curto, sem descanso; a tirolesa (F3) é a única esperança.
    chase: {
      transpose: 3, tempo: 1.2,
      sections: {
        F1: {
          chords: '1 1 2 2 4 b3M 2 1',
          lead: "5:1.5 5:0.5 6 5 -:1 5 6 1' | 7:1.5 6:0.5 5:3 -:1 3 4 | 6:1.5 6:0.5 7 6 -:1 6 1' 2' | 2':1.5 1':0.5 6:3 -:1 4 5 | 1' 2' 1':2 -:1 6 1' 2' | b3':3 2' 7:2 5:2 | 6 7 6 5 4:2 2:2 | 1 3 5 1':3 -:2",
          groove: 'galope', dyn: 0.9, golpe: 'X.xxX.xx',
        },
        F2: {
          chords: '1 1 2 7 4 7 2 1',
          lead: "1 2 1 3:3 -:2 | 1 2 1 4:3 -:2 | 2 3 2 6:3 -:2 | 2 4 2 7:3 -:2 | 4 5 4 1':3 6 1' | 2':3 1' 2':2 4':2 | 4':1.5 b3':0.5 2':2 1' 6 5 4 | 3:1.5 4:0.5 5:3 -:3",
          groove: ['pedal', 'rasgueado'], dyn: 0.95, golpe: 'X.x.X.xx X..x..xx',
        },
        F3: {
          chords: '6M b3M 7 4 6M b3M 2 1',
          lead: "1':6 b3':2 | 7:5 1' 7 5 | 2':6 1':2 | 1':4 6:4 | 1':3 b3':3 4':2 | b3':3 2' 7:4 | 2':2 1' 7 6:2 4:2 | 5:5 -:3",
          lead2: 'tercas', groove: 'galope', dyn: 0.6,
        },
        // A lava nos calcanhares: a harmonia sobe degrau por degrau e não acha saída.
        F5: {
          chords: '1 2 b3M 4 5M 6M 7 17',
          lead: "1 3 5 1 3 5 3:2 | 2 4 6 2 4 6 4:2 | b3 5 7 b3 5 7 5:2 | 4 6 1' 4 6 1' 6:2 | 5:3 #7:3 #2':2 | 1':3 b3':3 1':2 | 2':1.5 2':0.5 4':3 2' 1' 7 | 1' 5 3 5 1':2 -:2",
          groove: ['galope', 'rasgueado'], dyn: 0.95, golpe: 'X.xxX.xx X..x..xx',
        },
        // O chão desaba: a cadência andaluza cai uma vez por compasso, depois duas.
        F4: {
          chords: '4 b3M 2 1 4/b3M 2/1 2 1',
          lead: "1' 6 1':2 2' 1' 6:2 | 7 5 7:2 1' 7 5:2 | 6 4 6:2 7 6 4:2 | 5:1.5 5:0.5 5:3 -:3 | 1':2 6:2 7:2 5:2 | 6:2 4:2 5:2 3:2 | 4 5 6 1' 2':4 | 1':1.5 1':0.5 1':3 -:3",
          groove: 'rasgueado', dyn: 1, golpe: 'X.xxX.xx X.xxXxXx',
        },
      },
      intro: [],
      form: ['F1', 'F2', 'A2', 'F3', 'F1', 'F5', 'F4'],
      grooves: { A2: 'galope' },
    },
    // Mina Rachada (quebra-cabeça): a martelada vira valsinha curiosa, com muito ar e quase sem golpe.
    key3: {
      transpose: -2, tempo: 0.85, meter: 3,
      sections: {
        K1: {
          chords: '1 1 2 4 7 4 2 1',
          lead: "1:2 5:3 6 | 5:1.5 4:0.5 3:4 | 2:2 6:3 7 | 6:1.5 5:0.5 4:2 -:2 | 7:2 2':2 1' 7 | 6:3 1':2 6 | 4:1.5 5:0.5 6:2 4 2 | 1:4 -:2",
          groove: 'arpejo', dyn: 0.4,
        },
        K2: {
          chords: '4 4 b3M b3M 2 2 7 1',
          lead: "-:1 4 6 1':3 | -:1 2' 1' 6:3 | -:1 b3 5 7:3 | 5:4 -:2 | -:1 2 4 6:3 | 7 6 4:4 | 2:2 4:3 2 | 3:4 -:2",
          groove: 'valsa', dyn: 0.35, golpe: '...... x.....',
        },
        K3: {
          chords: '6M b3M 4 2 6M b3M 2 1',
          lead: "1':5 7 | 5:6 | -:2 4 5 6:2 | 4:6 | 1':3 b3':3 | 7:2 1' 7:3 | 6:3 4:3 | 5:4 -:2",
          groove: 'respiro', dyn: 0.25,
        },
        K4: { chords: '1 2 1 7 4 b3M 2 1', lead: '', groove: ['campanella', 'arpejo'], dyn: 0.3 },
        // O motivo de cabeça para baixo, como quem tenta o outro lado da pedra.
        K5: {
          chords: '1 1 2 4 7 4 2 1',
          lead: "5:2 1:3 2 | 3:1.5 4:0.5 5:4 | 6:2 2:3 3 | 4:1.5 5:0.5 6:2 -:2 | 4':2 2':2 1' 7 | 1':3 6:2 5 | 4:1.5 3:0.5 2:2 3 2 | 1:4 -:2",
          groove: 'alternado', dyn: 0.45,
        },
      },
      intro: [],
      form: ['K1', 'K2', 'K5', 'K4', 'K2', 'K3', 'K1', 'K4'],
    },
    // Maré de Lava: ondas que sobem e descem; vazante (L3), enchente (L1), maré alta (L2).
    lavatide: {
      transpose: -3, tempo: 0.93,
      sections: {
        L1: {
          chords: '1 1 2 2 7 4 2 1',
          lead: "1 2 3 4 5:3 4 | 3 2 1:4 -:2 | 2 3 4 5 6:3 5 | 4 3 2:4 -:2 | 4 5 6 7 2':3 1' | 1' 7 6:3 -:1 6 7 | 6 7 6 5 4:2 2:2 | 1:5 -:3",
          groove: 'tremolo', dyn: 0.55, golpe: 'X.......',
        },
        L2: {
          chords: '7 4 6M b3M 7 4 2 1',
          lead: "2:3 4:3 7:2 | 1':5 2' 1' 6 | b3':3 1':3 6:2 | b3':2 5':4 4' b3' | 4':5 2':3 | 1':2 2' 1' 6:4 | 2':4 1' 7 6:2 | 5:6 -:2",
          lead2: 'tercas', groove: ['rasgueado', 'sincopa'], dyn: 0.95, golpe: 'X..x..x.',
        },
        L3: {
          chords: '1 1 2 2 4 b3M 2 1',
          lead: '5:6 4:2 | 3:6 -:2 | 4:6 3:2 | 2:6 -:2 | 6:4 5:2 4:2 | 5:4 -:2 b3:2 | 4:3 3 2:4 | 1:6 -:2',
          groove: ['arpejo', 'lento'], dyn: 0.25,
        },
      },
      form: ['L1', 'L2', 'L3', 'A', 'L1', 'L2', 'B'],
      grooves: { A: 'sincopa' },
    },
    // Gêiseres: borbulha, borbulha, JATO; depois a dança 3+3+2 entre as colunas.
    geysers: {
      transpose: 2, tempo: 1.04,
      sections: {
        E1: {
          chords: '1 1 2 4 7 4 2 1',
          lead: "-:1 1:0.5 2:0.5 1 5:3 -:2 | -:1 3:0.5 4:0.5 3 1':3 -:2 | -:1 4:0.5 5:0.5 4 2':2 1' 6:2 | 4:4 -:4 | -:1 2:0.5 3:0.5 2 4:2 2 7:2 | 6:1.5 5:0.5 4:2 -:1 4 5 6 | 2':3 1' 7 6 5 4 | 3:3 2 1:2 -:2",
          groove: 'campanella', dyn: 0.4, golpe: 'x..X....',
        },
        E2: {
          chords: '4 b3M 2 1 7 4 2 1',
          lead: "1' 7 6 1' 7 6 4:2 | 7 6 5 7 6 5 b3:2 | 6 5 4 6 5 4 2:2 | 3:3 5:3 -:2 | 2' 1' 7 2' 1' 7 4:2 | 1':3 6:3 4:2 | 2 4 6 2':3 1' 6 | 5:1.5 5:0.5 5:3 -:3",
          groove: ['rasgueado', 'sincopa'], dyn: 0.7, golpe: 'X..x..x.',
        },
        E3: {
          chords: '1 1 2 4 7 b3M 2 1',
          lead: "1':3 3':3 4':2 | 3':1.5 2':0.5 1':4 -:2 | 2':3 4':3 2':2 | 1':1.5 7:0.5 6:4 -:2 | 7:1.5 7:0.5 2':2 4':3 2' | b3':3 2' 7 5:3 | 6:3 5 4:2 2:2 | 1:1.5 1:0.5 1:3 -:3",
          groove: 'rasgueado', dyn: 1, golpe: 'X..x..xx',
        },
      },
      form: ['E1', 'E2', 'A', 'E1', 'E3', 'D', 'E2', 'B'],
    },
    // Tiro na Forja: rajadas de nota repetida, resposta a galope e recarga (T3) com o violão sozinho.
    forgegun: {
      transpose: 1, tempo: 1.15,
      sections: {
        T1: {
          chords: '1 1 2 2 7 4 2 1',
          lead: "5:0.5 5:0.5 5 -:1 5:0.5 5:0.5 6 5 3:2 | 1 3 5:3 -:3 | 6:0.5 6:0.5 6 -:1 6:0.5 6:0.5 7 6 4:2 | 2 4 6:3 -:3 | 2':0.5 2':0.5 2' -:1 2':0.5 2':0.5 4' 2' 7:2 | 1' 6 4:2 -:1 6 7 1' | 2':3 1' 6 5 4:2 | 3:1.5 3:0.5 3:3 -:3",
          groove: ['pedal', 'rasgueado'], dyn: 0.85, golpe: 'Xx.xX.x. X..x..x.',
        },
        T2: {
          chords: '4 4 b3M b3M 2 7 2 1',
          lead: "4:3 6:3 1':2 | 2':1.5 1':0.5 6:4 -:2 | b3:3 5:3 7:2 | 1':1.5 7:0.5 5:4 -:2 | 2:3 4:3 6:2 | 7:2 6 7 2':3 1' | 6:3 5 4:2 5 4 | 3:5 -:3",
          groove: 'galope', dyn: 0.7, golpe: 'X...X...',
        },
        T3: {
          chords: '1 2 4 7 4 b3M 2 1',
          lead: "-:6 5:0.5 6:0.5 5 | 6:4 -:2 6:0.5 7:0.5 6 | 1':4 -:2 1':0.5 2':0.5 1' | 2':2 4':2 2' 7 4:2 | 6:1.5 7:0.5 6 5 4:2 -:2 | 5:1.5 6:0.5 5 4 b3:2 -:2 | 4 5 6 7 1':2 2':2 | 1':1.5 1':0.5 1':3 -:3",
          groove: 'rasgueado', dyn: 1, golpe: 'X.xxX.xx X..x..xx',
        },
      },
      form: ['T1', 'A', 'T2', 'T3', 'T1', 'C', 'T2'],
    },
    // Ponte de Obsidiana: a nota pisa e afunda meio tom; passos soltos nas lajes; canhão no tampo.
    obsidian: {
      transpose: -4, tempo: 0.9,
      sections: {
        O1: {
          chords: '1 2 1 1 4 b3M 2 1',
          lead: "5:4 b5 4:3 | 4:4 -:4 | 3:3 b3 2:4 | 1:4 -:4 | 1':4 7 6:3 | 7:3 6 5:4 | 6:3 5 4:2 2:2 | 3:5 -:3",
          groove: 'lento', dyn: 0.3, golpe: '........ ....X...',
        },
        O2: {
          chords: '1 2 2 4 7 6M 2 1',
          lead: "1 -:1 3 -:1 5 -:1 6 5 | 4:3 -:5 | 2 -:1 4 -:1 6 -:1 7 6 | 1' 7 6:2 -:4 | 2':2 1' 7 -:1 7 1' 2' | b3':2 1':2 6:4 | 6 -:1 4 -:1 2 -:1 3 4 | 1:4 -:4",
          groove: ['sincopa', 'alternado'], dyn: 0.6, golpe: 'x.x.x.x. X.......',
        },
        // Canhão no tempo 1; a ocarina responde depois do estouro e volta a afundar.
        O3: {
          chords: '4 4 2 2 7 b3M 2 1',
          lead: "-:2 1' 1' 4':3 1' | -:2 6 6 1':4 | -:2 4 4 2':3 6 | 4:4 -:4 | -:2 2' 2' 5':3 4' | b3':4 7:2 5:2 | 6 -:1 4 -:1 2 -:1 4 6 | 5:2 b5 4 3:4",
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..x. X...X...',
        },
      },
      intro: [],
      form: ['O1', 'O2', 'O3', 'O1', 'B', 'O2', 'A'],
    },
    // Bigorna do Ferreiro: canto de trabalho batido na bigorna; a oficina (N2) deixa pensar na chave.
    anvil: {
      tempo: 0.95,
      sections: {
        N1: {
          chords: '1 1 4 2 7 4 2 1',
          lead: "1:1.5 1:0.5 1 2 3:2 -:2 | 3:1.5 3:0.5 3 4 5:2 -:2 | 6:2 5 4 1':3 6 | 4:4 -:4 | 7:1.5 7:0.5 7 6 4:2 -:2 | 6:1.5 6:0.5 6 5 1:2 -:2 | 2:2 4:2 6 5 4:2 | 1:1.5 1:0.5 1:2 -:4",
          groove: 'marcha', dyn: 0.6, golpe: 'X.x...X. X.x...Xx',
        },
        N2: {
          chords: '6M b3M 4 2 6M 7 2 1',
          lead: "1':4 b3':2 1':2 | 7:4 5:4 | 6:4 1':2 6:2 | 4:6 -:2 | b3':3 2' 1':4 | 7:3 6 4:4 | 6 5 4:2 3:2 2:2 | 3:6 -:2",
          groove: 'arpejo', dyn: 0.3,
        },
        N3: { chords: '1 1 2 1 4 b3M 2 1', lead: '', groove: ['pedal', 'marcha'], dyn: 0.5, golpe: 'X.x...X. X.x.X.xx' },
      },
      form: ['N1', 'N2', 'A', 'N3', 'N1', 'B', 'N2'],
    },
    // Coração de Magma: o coração bate no tampo; cada portão acende mais uma seção.
    magma: {
      transpose: -1, tempo: 1.05,
      sections: {
        H1: {
          chords: '1 1 2 2 4 7 2 1',
          lead: "-:2 1 1 2:3 1 | 3:3 2 1:2 -:2 | -:2 2 2 4:3 2 | 6:3 5 4:2 -:2 | -:2 4 4 1':3 6 | 4':2 2':2 7:2 4:2 | -:1 6 7 6 5:2 4:2 | 3:1.5 3:0.5 1:3 -:3",
          groove: 'pedal', dyn: 0.4, golpe: 'Xx..Xx..',
        },
        H2: {
          chords: '1 1 7 4 6M b3M 2 1',
          lead: "5:3 1:3 2:2 | 3:1.5 4:0.5 5:3 -:1 5 6 | 7:3 2:3 3:2 | 4:1.5 5:0.5 6:3 -:1 6 7 | 1':3 b3':3 2' 1' | 7:1.5 1':0.5 7 5 b3:2 5:2 | 6:3 2':3 1' 6 | 1':1.5 1':0.5 1':3 -:3",
          groove: ['rasgueado', 'sincopa'], dyn: 0.75, golpe: 'Xx.xXx.x',
        },
        H3: {
          chords: '4 7 b3M 6M 2 4 2 1',
          lead: "1':2 4':3 3' 2' 1' | 2':3 1' 7:4 | 7:2 b3':3 2' 1' 7 | 1':3 7 6:4 | 6:2 2':3 1' 7 6 | 6:1.5 7:0.5 1':3 -:1 1' 2' | 4':3 2' 1' 6 5 4 | 5:1.5 5:0.5 5:3 -:3",
          lead2: 'tercas', groove: ['rasgueado', 'galope'], dyn: 1, golpe: 'Xx.xXx.x X..x..xx',
        },
      },
      intro: [],
      form: ['H1', 'H2', 'D', 'H1', 'H3', 'B', 'H3'],
    },
    // Bigorna do Minotauro: passo pesado dele (V1), o portão que cai (V2) e o bafo no escuro (V3).
    volcano: {
      transpose: -2, tempo: 0.97,
      sections: {
        V1: {
          chords: '1 1 2 2 7 4 2 1',
          lead: "1:2 1:2 2:3 1 | 3:2 1:4 -:2 | 2:2 2:2 4:3 2 | 6:2 4:4 -:2 | 7:2 7:2 2':3 7 | 1':2 6:4 -:1 6 | 4:2 5 6 4:2 2:2 | 1:1.5 1:0.5 1:4 -:2",
          groove: ['marcha', 'pedal'], dyn: 0.65, golpe: 'X.X.X..x X.X.....',
        },
        V2: {
          chords: '1 6M 7 4 b3M 2 2 1',
          lead: "1:3 5:3 1':2 | b3':3 2' 1':4 | 2:3 7:3 2':2 | 4':3 2' 1':4 | b3':2 2' 7 5:2 7:2 | 2':3 1' 6:2 4:2 | 4:2 5 6 5:2 4:2 | 3:3 2 1:3 -:1",
          lead2: 'tercas', groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..x. X.x.X.xx',
        },
        V3: {
          chords: '1 2 1 2 4 b3M 2 1',
          lead: '1:6 -:2 | 2:6 -:2 | 3:3 2 1:4 | -:8 | 4:6 5:2 | 5:4 -:4 | -:2 4:2 2:4 | 1:5 -:3',
          groove: 'respiro', dyn: 0.25, golpe: 'X.......',
        },
      },
      form: ['V1', 'V2', 'V3', 'A2', 'V1', 'C', 'V2'],
    },
    // Sonho da Forja: martelo distante no ritmo de um coração; o Minotauro acorda em S3.
    p_forja: {
      transpose: -1, tempo: 0.85,
      sections: {
        S1: {
          chords: '1 1 2 4 6M b3M 2 1',
          lead: "1:3 5:5 | -:2 3:2 5:4 | 2:3 6:5 | -:2 6:2 4:4 | 1':5 b3':3 | 7:6 -:2 | 6:2 5:2 4:4 | 3:6 -:2",
          groove: 'respiro', dyn: 0.25, golpe: 'Xx......',
        },
        S2: {
          chords: '4 b3M 6M b3M 4 7 2 1',
          lead: "1':3 2' 1':4 | 7:3 1' 5:4 | 6:3 7 1':2 b3':2 | 7:6 -:2 | 6:3 7 6:2 4:2 | 7:2 6 4 2:4 | 4:2 5 4 2:2 3:2 | 1:6 -:2",
          lead2: 'sextas', groove: ['lento', 'arpejo'], dyn: 0.4, golpe: 'Xx......',
        },
        S3: {
          chords: '1 2 2 4 7 4 2 1',
          lead: "1:1.5 1:0.5 5:3 6 5:2 | 4:3 5 6:2 -:2 | 2:1.5 2:0.5 6:3 7 6:2 | 4:3 5 1':2 -:2 | 4:3 2 7:2 4:2 | 6:1.5 5:0.5 4 6 1':2 6:2 | 6:1.5 5:0.5 4:2 3:2 2:2 | 1:5 -:3",
          groove: 'marcha', dyn: 0.7, golpe: 'Xx..Xx..',
        },
      },
      intro: [],
      form: ['S1', 'S2', 'S3', 'D', 'S2', 'S1'],
    },
    // Calabouço: melodia sempre no contratempo, e a escada que desce (U2).
    dungeon: {
      transpose: 4, tempo: 1.02,
      sections: {
        U1: {
          chords: '1 2 1 2 4 7 2 1',
          lead: "1 5:2 4:2 3:3 | 4 6:2 5:2 4:3 | 5 1':2 7:2 5:3 | 6 5 4:3 -:3 | 1' 2' 1' 6:2 4:3 | 7 2':2 1':2 7:3 | 6 4:2 5 4 2:3 | 1:5 -:3",
          groove: 'sincopa', dyn: 0.65, golpe: 'X..x.X..',
        },
        U2: {
          chords: '1 6M b3M 2 4 b3M 2 1',
          lead: "1':4 7:4 | 6:6 -:2 | 5:4 4:2 b3:2 | 2:6 -:2 | 1':2 6:4 4:2 | 5:2 b3:4 -:2 | 6:2 4:2 2:4 | 3:6 -:2",
          groove: 'campanella', dyn: 0.3,
        },
      },
      intro: [],
      form: ['U1', 'A', 'U2', 'C', 'U1', 'B'],
    },
  },
};
