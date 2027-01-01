import { HARMONIC, type Section, type Theme } from '../score';

/**
 * Santuário do Xamã: assombrado e triste. O motivo é o do HEX: longa, duas curtas e a queda de 3 para
 * a sensível (`5:3 4 3 7,:3`). É o avesso do motivo da memória (`5, 1 2 3 5`), que passa como fantasma
 * em A, C e nas fases, e volta inteiro no trono. A luta (final.ts) nasce daqui, no mesmo Ré menor.
 */
const S: Record<string, Section> = {
  // Tema: o lamento de Hex; a segunda frase sobe até o 1 agudo e desaba.
  A: {
    chords: '1/5M 1 4 5M 1/5M 1 6/5M 1',
    lead: "5:3 4 3 7,:3 | 1:3 2 3:4 | 6:3 5 4 1:3 | 2:6 -:2 | 5:3 4 3 7,:3 | 5, 1 2 3:3 5:2 | 1':3 b7 6 5 2 7, | 1:6 -:2",
    leadAlt: "5:3 4 3 7,:3 | 1:3 2 3:4 | 4:2 5 6 1':4 | 7:3 6 5:2 -:2 | 1':2 5 3 2 5 7,:2 | 1 3 5 1':3 5:2 | 6:3 1' 7 5 2 7, | 1:6 -:2",
    gui: '-:8 | -:8 | -:8 | -:6 5, 7, | -:8 | -:8 | -:8 | -:8',
    groove: 'arpejo', dyn: 0.5,
  },
  // Contraste: a luz do relativo maior, em tremolo, que sobe e não se sustenta.
  B: {
    chords: '3M b7M 6M 5M 4 1 2 5M',
    lead: "b7:3 1' b7:2 5:2 | 4:3 5 4:2 2:2 | 6:3 b7 1':2 3:2 | 2':4 1' 7 -:2 | 1':3 b7 6:2 4:2 | 5:3 4 3:2 1:2 | 2:3 3 4:2 6:2 | 5:5 -:3",
    leadAlt: "b7:3 1' b7:2 5:2 | 4:3 5 4:2 2:2 | 1':3 6 3':2 1':2 | 7:4 5:2 -:2 | 6:3 5 4:2 6:2 | 1':3 5 3:2 5:2 | 4:3 6 2':2 6:2 | 2:5 -:3",
    groove: 'tremolo', dyn: 0.68,
  },
  // Volta do tema a duas vozes, com outro fim: a cadência napolitana.
  A2: {
    chords: '1/5M 1 4 5M 1/5M 6M b2M/5M 1',
    lead: "5:3 4 3 7,:3 | 1 2 3 5:3 4 3 | 6:3 5 4 1:3 | 2 3 4 2:3 -:2 | 5:3 4 3 7,:3 | 1 3 6 1':3 6:2 | 6:3 4 5 4 2 7, | 1:6 -:2",
    leadAlt: "5:3 4 3 7,:3 | 1 2 3 5:3 4 3 | 4:2 5 6 1':3 6 | 5 6 7 2':3 -:2 | 1':2 5 2 5 7:3 | 3':3 1' 6:2 3:2 | b2':3 6 7 5 2 7, | 1:6 -:2",
    lead2: 'sextas', groove: ['arpejo', 'alternado'], dyn: 0.62,
  },
  // Ponte: a memória tenta subir do grave e para antes da resposta.
  C: {
    chords: '1 b2M 1 b2M.1 4 1.3 2 5M',
    lead: '-:4 5, 1 2 3 | b2:6 -:2 | -:4 5, 1 3 5 | 4:6 -:2 | 6:4 4:2 1:2 | 3:6 -:2 | 4:3 3 2:2 6,:2 | 7,:6 -:2',
    leadAlt: "-:4 5, 1 2 3 | b2:6 -:2 | -:4 1 3 5 1' | 6:6 -:2 | 4:4 1:2 4:2 | 5:6 -:2 | 2:3 3 4:2 2:2 | 5:6 -:2",
    groove: 'lento', dyn: 0.28,
  },
};

export const CENTRO: Theme = {
  meter: 4,
  bpm: 88,
  root: 47,
  mode: HARMONIC,
  lp: 3000,
  sections: S,
  form: ['A', 'B', 'A2', 'C'],
  levels: {
    // Escadaria da Maré: corrida e pulo. O baixo sobe um degrau por compasso, e a melodia com ele.
    stairs: {
      transpose: 1,
      tempo: 1.2,
      sections: {
        S: {
          chords: '1 2 3M 4 5M 6 4/5M 1',
          lead: "1:1.5 2:0.5 3:2 5:3 - | 2:1.5 3:0.5 4:2 6:3 - | 3:1.5 4:0.5 5:2 b7:3 - | 4:1.5 5:0.5 6 b7 1':3 - | 2':3 1' 7:2 5:2 | 1':1.5 b7:0.5 6:2 3:3 - | 4:1.5 5:0.5 6:2 5 4 2 7, | 1:6 -:2",
          leadAlt: "1:1.5 2:0.5 3:2 5:3 - | 2:1.5 3:0.5 4:2 6:3 - | 3:1.5 5:0.5 b7:2 3':3 - | 1':1.5 b7:0.5 6 4 1':3 - | 7:2 2' 7 5:2 7:2 | 3':1.5 2':0.5 1':2 6:3 - | 6:1.5 5:0.5 4:2 2 5 7 2' | 1':6 -:2",
          groove: 'galope', dyn: 0.72, golpe: 'X..x..x.',
        },
        // Descida pelas nove correntes partidas: cada elo cai, e o último puxa de volta para cima.
        S2: {
          chords: '6M 3M 4 1 b2M 1 4 5M',
          lead: "1':2 b7 6 3:3 - | b7:2 6 5 3:3 - | 6:2 5 4 1:3 - | 5:2 4 3 1:3 - | 4:2 3 b2 6,:3 - | 5, 1 2 3:3 5:2 | 4 5 6 1':3 6:2 | 5 6 7 2':3 7:2",
          leadAlt: "1':2 b7 6 3:3 - | b7:2 6 5 3:3 - | 1':2 6 4 6:3 - | 5:2 1' b7 5:3 - | b2':2 1' 6 4:3 - | 3 5 1' 3':3 1':2 | 6 5 4 1':3 6:2 | 7 6 5 7:3 -:2",
          groove: ['marcha', 'alternado'], dyn: 0.6, golpe: 'X...x...',
        },
      },
      form: ['S', 'A', 'S', 'S2', 'B'],
      grooves: { A: 'alternado', B: 'galope' },
    },
    // Mausoléu: marcha fúnebre em volta da urna; depois as assombrações, uma de cada lado.
    mausoleum: {
      tempo: 1.08,
      sections: {
        U: {
          chords: '1/6M 1 6M 5M 1 b2M 5M 1',
          lead: "5:2 5:1.5 5:0.5 6:2 5:2 | 3:1.5 2:0.5 3:2 1:4 | 1:2 1:1.5 1:0.5 3:2 2 1 | 2:3 1 7,:3 - | 5:2 5:1.5 5:0.5 1':2 b7:2 | 6:3 5 4:2 b2:2 | 7,:1.5 1:0.5 2:2 5:2 4:2 | 3:2 2:2 1:3 -",
          leadAlt: "5:2 5:1.5 5:0.5 6:2 5:2 | 3:1.5 2:0.5 3:2 1:4 | 3:2 3:1.5 3:0.5 6:2 5 3 | 2:3 4 5:3 - | 1':2 1':1.5 1':0.5 b7:2 5:2 | 4:3 6 b2':2 6:2 | 7:1.5 6:0.5 5:2 4:2 2:2 | 3:2 2:2 1:3 -",
          groove: 'marcha', dyn: 0.55, golpe: 'X..xX...',
        },
        // Pergunta no grave (esquerda), resposta no agudo (direita), e as duas juntas.
        V: {
          chords: '1 5M.1 1 5M.1 4 1 b2M 5M',
          lead: "5, 1 5, 1 3:3 - | 5 #4 5 6 5:3 - | 1 3 1 3 5:3 - | 7 6 5 4 2:3 - | 1':3 1' b7 6 4:2 | 5:3 5 4 3 1:2 | 4:3 3 b2:2 6,:2 | 7,:5 -:3",
          leadAlt: "5, 1 5, 1 3:3 - | 5 #4 5 6 5:3 - | 3 5 3 5 1':3 - | 2' 1' 7 6 5:3 - | 6:3 6 5 4 1:2 | 1':3 1' b7 5 3:2 | b2':3 1' 6:2 4:2 | 5:5 -:3",
          groove: 'pedal', dyn: 0.75, golpe: 'X..X..x.',
        },
      },
      form: ['U', 'A', 'V', 'B', 'U', 'V'],
      grooves: { A: 'alternado' },
    },
    // Casa das Portas: valsa que engana. P termina na porta errada (sexto grau); P2 acha a lua (maior).
    doors: {
      transpose: 2,
      tempo: 1.15,
      meter: 3,
      sections: {
        P: {
          chords: '1 1 4 5M 3M 4 5M 6',
          lead: "5:2 4 3 7,:2 | 1:3 3:3 | 6:2 5 4 1:2 | 2:4 -:2 | 5:2 b7 1' b7:2 | 6:2 5 4:3 | 2:2 4 3 7,:2 | 1:4 -:2",
          leadAlt: "5:2 4 3 7,:2 | 1:3 3:3 | 4:2 5 6 1':2 | 7:4 -:2 | b7:2 5 b7 3':2 | 1':2 6 4:3 | 5:2 4 2 7,:2 | 3:4 -:2",
          groove: 'valsa', dyn: 0.45,
        },
        P2: {
          chords: '1 1 4 5M b2M 1 5M 1M',
          lead: "1':2 b7 6 5:2 | 1:2 2 3 5:2 | 4 5 6:2 1':2 | 2:4 -:2 | 6:2 5 4 b2:2 | 5:2 3 1:3 | 2 3 4 2 7,:2 | 1:5 -",
          leadAlt: "1':2 b7 6 5:2 | 1:2 2 3 5:2 | 6:2 4 6 1':2 | 5:4 -:2 | 6 1' b2':2 6:2 | 5:3 1' 5:2 | 7:2 5 4 2:2 | 1:5 -",
          lead2: '3:2 2 1 5,:2 | 5,:3 1:3 | 1:2 4:2 6:2 | 7,:4 -:2 | 4:3 6,:3 | 3:2 1 5,:3 | 7, 1 2 7, 5,:2 | 5,:5 -',
          groove: ['valsa', 'arpejo'], dyn: 0.52,
        },
        // A lua vermelha: doce no começo, armadilha no fim.
        Q: {
          chords: '6M b7M 3M 3M 4 b2M 5M7 5M',
          lead: "1':3 b7 6 5 | 4:3 2 3 4 | 5:3 b7 5:2 | 3:4 -:2 | 1':3 b7 6 4 | b2':3 1' 6 4 | 7:2 6 5 4:2 | 2:4 -:2",
          leadAlt: "1':3 b7 6 5 | 4:3 2 3 4 | b7:3 1' b7:2 | 5:4 -:2 | 6:3 5 4 1' | 4:3 5 6 b2' | 7:2 2' 1' 7:2 | 5:4 -:2",
          groove: 'campanella', dyn: 0.6,
        },
        // Corredor vazio: a memória pergunta e a porta não abre.
        R: {
          chords: '1 2.4 1 b2M.1 6M 4 5M 5M.7',
          lead: '-:3 5, 1 3 | 2:4 -:2 | -:3 5, 1 5 | 4:4 -:2 | 3:3 1:2 3 | 4:2 3 1:3 | 2:3 5,:3 | 7,:4 -:2',
          leadAlt: "-:3 5, 1 3 | 2:4 -:2 | -:3 1 3 5 | 6:4 -:2 | 1':3 6:2 3 | 4:2 5 6:3 | 5:3 2:3 | 7,:4 -:2",
          groove: 'lento', dyn: 0.3,
        },
        // O violão tenta a valsa sozinho e também dá na porta errada (6); a P2 de depois acha a lua.
        G: {
          chords: '1/5M 1 4 5M 6M 2 5M 6',
          lead: '',
          gui: "5':2 4' 3' 7:2 | 1':3 3':3 | 4':2 6':2 1'':2 | 7':4 -:2 | 1'':2 b7' 6' 3':2 | 4':3 2':3 | 5':2 4' 2' 7:2 | 1':4 -:2",
          groove: 'valsa', dyn: 0.35,
        },
      },
      form: ['P', 'P2', 'Q', 'R', 'G', 'P2'],
    },
    // Biblioteca: páginas que viram, sem pressa. A frase de E para antes do nome: o último livro é branco.
    library: {
      transpose: 3,
      tempo: 0.92,
      sections: {
        E: {
          chords: '1 b7M 6M 5M 1 4.6 5M.7 5M',
          lead: "5 3 2 3 1:2 -:2 | 4 2 1 2 b7,:2 -:2 | 3 1 b7, 1 6,:2 -:2 | 5,:2 7,:2 2:3 - | 5 3 2 3 5:2 1':2 | 1':3 b7 6:2 4:2 | 5 2 1 2 7,:3 - | -:8",
          leadAlt: "5 3 2 3 1:2 -:2 | 4 2 1 2 b7,:2 -:2 | 3 5 6 5 3:2 -:2 | 5:2 4 2 7,:3 - | 1 3 2 3 5:2 1':2 | 6:3 5 4:2 1:2 | 2 5 4 2 5,:3 - | -:8",
          gui: '-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:1 5 4 2 7,:2 5,:2',
          groove: 'arpejo', dyn: 0.4,
        },
        // A chave no alto das estantes: um raio de luz em maior.
        F: {
          chords: '6M 3M 4 1 6M b7M 3M 5M',
          lead: "1':3 b7 5:4 | 5:3 4 3:4 | 4:3 5 6:2 1':2 | 5:6 -:2 | 6:3 5 3:4 | 4:2 5 4 2:4 | 3:2 5:2 b7:4 | 7:2 5:2 2:3 -",
          leadAlt: "1':3 b7 5:4 | 5:3 4 3:4 | 6:3 1' 4:2 6:2 | 3:6 -:2 | 1':3 b7 6:4 | b7:2 1' b7 4:4 | 5:2 b7:2 3':4 | 2':2 7:2 5:3 -",
          groove: 'campanella', dyn: 0.45,
        },
      },
      form: ['E', 'A', 'F', 'E', 'C'],
      grooves: { A: 'lento' },
    },
    // Casa Sem Luz: quase nada. Um coração no tampo, notas raras; em K as três velas se acendem.
    dark: {
      transpose: -1,
      tempo: 0.85,
      sections: {
        // O mesmo lamento, só um fio: quem aquece a casa é K.
        A: { ...S.A, dyn: 0.25 },
        N: {
          chords: '1 1 b2M 1 4 1 2 5M',
          lead: '-:4 5,:2 1:2 | 3:6 -:2 | -:4 4:2 b2:2 | 1:6 -:2 | -:8 | -:4 5, 1 2 3 | 2:6 -:2 | -:8',
          leadAlt: '-:4 5,:2 1:2 | 3:6 -:2 | -:4 4:2 b2:2 | 1:6 -:2 | -:8 | -:4 1 3 4 5 | 4:6 -:2 | -:8',
          groove: 'respiro', dyn: 0.12, golpe: 'Xx...... ........',
        },
        K: {
          chords: '1 1 3M 3M 6M 4 5M 1M',
          lead: "5, 1 3:4 -:2 | -:8 | 3 5 b7:4 -:2 | 5:2 4 3 2:2 -:2 | 1 3 6:4 5:2 | 4:3 5 6:2 1':2 | 7:3 6 5:2 2:2 | 1:2 #3:4 -:2",
          leadAlt: "5, 1 3:4 -:2 | -:8 | 5 b7 1':4 -:2 | b7:2 5 4 3:2 -:2 | 3 6 1':4 b7:2 | 6:3 5 4:2 6:2 | 5:3 4 2:2 7,:2 | 1:2 #3:4 -:2",
          gui: '-:8 | -:2 5, 1 3:4 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8',
          groove: 'lento', dyn: [0.3, 0.55],
        },
      },
      form: ['N', 'A', 'N', 'K'],
      grooves: { A: 'lento' },
    },
    // Trono do Xamã: a revelação. H é a memória inteira, em maior, até Hex escurecer o fim; T é ele.
    finale: {
      transpose: 3,
      sections: {
        T: {
          chords: '1/5M b2M 1 5M 6M 4 b2M 5M',
          lead: "5:3 4 3 7,:3 | b2:3 4 6:4 | 5:3 6 5 3:3 | 2:3 3 2 7,:2 5 | 1':3 b7 6 3:3 | 4:3 5 6 1':3 | b2':3 1' 6 4:3 | 7:2 5:2 2:3 -",
          groove: 'pedal', dyn: 0.8, golpe: 'X.....x.',
        },
        H: {
          chords: '1M 5M #6m 4M 1M 4 5M 1',
          lead: '5, 1 2 #3:3 5:2 | 2:3 1 7,:4 | 1 #3 5 #6:3 5:2 | 4:3 #3 2:4 | 5, 1 2 #3:3 5:2 | 6:3 5 4:2 1:2 | 2:3 3 2:2 7,:2 | 1:6 -:2',
          groove: 'arpejo', dyn: 0.42,
        },
        // A memória tenta de novo, agora em menor e sobre o chão de Hex; no compasso 7 ele a interrompe com a própria
        // queda (5 4 3 7,), e a dominante presa devolve o maior de H. Quem responde de vez é a luta (final.ts).
        H2: {
          chords: '1 5M.7 6M 4 1 2.4 5M 5M',
          lead: "5, 1 2 3:3 5:2 | 2:3 1 7,:4 | 1 3 5 6:3 5:2 | 4:3 3 1:4 | 5, 1 2 3:3 5:2 | 6:3 5 4:2 2:2 | 5:3 4 3 7,:3 | 2:6 -:2",
          leadAlt: "5, 1 2 3:3 5:2 | 2:3 1 7,:4 | 6:3 5 3:2 1:2 | 4 5 6 1':3 6:2 | 5:3 3 1:4 | 4:3 5 6:2 2:2 | 5:3 4 3 7,:3 | 2:6 -:2",
          groove: ['arpejo', 'arpejo', 'arpejo', 'arpejo', 'tremolo', 'tremolo', 'tremolo', 'tremolo'], dyn: [0.42, 0.72],
        },
      },
      form: ['H', 'A', 'T', 'H2'],
    },
  },
};
