import { DORIAN, HARMONIC, LYDIAN, MIXO, type Theme } from '../score';

/**
 * Ilhas da Maré: aventura que começa. Lá dórico em 3/4.
 * Motivo "a onda": sobe uma quinta e volta balançando (1:2 5 5:2 4), ritmo de remo 2+1+2+1 na ocarina
 * contra o 2+2+2 do violão. Ele reaparece, inteiro ou transformado, em todas as fases.
 */
export const MARE: Theme = {
  meter: 3,
  bpm: 104,
  root: 45,
  mode: DORIAN,
  sections: {
    // Só violão: o mar antes da viagem.
    Onda: { chords: '1 4 1 4', lead: '', groove: 'arpejo', dyn: 0.35 },
    // Tema: a onda sobe, quebra e volta para casa.
    A: {
      chords: '1 7.2 3 5m 1 4.6 7/5m 1',
      lead: "1:2 5 5:2 4 | 4:2 3 2:3 | 3:2 4 5:2 6 | 5:4 -:2 | 1:2 5 1':2 7 | 6:1.5 7:0.5 6 4:3 | 4:2 5 2:2 7, | 1:4 -:2",
      leadAlt: "1:2 5 5:2 4 | 4:2 3 2:3 | 5:2 7 5:2 3 | 2:4 -:2 | -:1 1 3 5:2 4 | 1':3 7 6:2 | 7:2 4 5:2 7, | 1:4 -:2",
      gui: '-:6 | -:6 | -:6 | -:3 3 2 7, | -:6 | -:6 | -:6 | -:6',
      groove: 'arpejo', dyn: 0.5,
    },
    // Volta do tema a duas vozes; agora a onda passa do alto.
    A2: {
      chords: '1 7 3 4 1 3 7/5M 1',
      lead: "1:2 5 5:2 4 | 4:2 3 2:3 | 3:2 4 5:2 7 | 6:4 -:2 | 1:2 5 1':2 2' | 3':3 1' 2' 7 | 2':2 7 5:2 #7 | 1':5 -",
      leadAlt: "1:2 5 5:2 4 | 4:2 3 2:3 | 3:2 5 7:2 1' | 1':4 -:2 | -:1 1' 7 5:2 3 | 5:2 7 3':3 | 2':3 #7 1' 2' | 1':5 -",
      gui: "-:6 | -:6 | -:6 | -:2 1 4 6 1' | -:6 | -:6 | -:6 | -:6",
      lead2: 'tercas', groove: ['valsa', 'arpejo'], dyn: 0.65,
    },
    // Horizonte: relativo maior, notas longas, desce pela cadência andaluza.
    B: {
      chords: '3 7.2 4.1 1.7 3.5 7.4 b6M 5M',
      lead: "5:4 3 5 | 7:3 1' 7:2 | 6:4 4 6 | 5:3 - 5 6 | 7:4 1' 7 | 2':3 1' 7:2 | 1':3 7 b6:2 | #7:3 5:2 -",
      leadAlt: "5:4 3 5 | 7:3 1' 7:2 | 6:3 1' 6:2 | 5:4 -:2 | -:1 5 7 3':3 | 2':3 7 4:2 | 1':3 b6 3:2 | 2:2 5 #7:2 -",
      groove: 'lento', dyn: 0.4,
    },
    // Ponte: o violão canta a onda e a ocarina só responde no fim de cada frase.
    C: {
      chords: '1 5M b6M 3 4 1 b6M 5M',
      lead: "-:6 | -:6 | -:3 3 5:2 | 7:4 -:2 | -:6 | -:6 | -:3 1' b6:2 | 5:2 #4 5:2 -",
      leadAlt: "-:6 | -:6 | -:3 1' b6 1' | 5:4 -:2 | -:6 | -:6 | -:3 b6 1':2 | 5:3 #7,:2 -",
      gui: "1':2 5' 5':2 4' | 2':2 4' 2':3 | -:6 | -:6 | 4':2 6' 6':2 5' | 5':2 3' 1':3 | -:6 | -:6",
      groove: 'campanella', dyn: 0.35,
    },
    // Velas abertas: refrão.
    D: {
      chords: '1 1 7 7 3 7 4/5M 1',
      lead: "1':2 5 1':2 7 | 1':2 7 5:3 | 7:2 4 7:2 1' | 2':3 - 1' 2' | 3':3 2' 1' 7 | 2':2 1' 7:3 | 1':2 6 #7:2 2' | 1':5 -",
      leadAlt: "1':2 5 1':2 7 | 1':2 7 5:3 | 2':2 7 4:3 | 4:2 7 2':2 - | -:1 5 7 3':3 | 2':3 1' 6:2 | 4:2 6 5:2 #7 | 1':5 -",
      groove: 'rasgueado', dyn: [0.78, 0.95], golpe: 'X..x.. X..x.x',
    },
  },
  intro: ['Onda'],
  form: ['A', 'B', 'A2', 'C', 'D', 'A2'],
  levels: {
    // Primeira fase: a ocarina chama, o violão responde; depois a viagem abre.
    shore: {
      sections: {
        Chamado: {
          chords: '1 4 1 4 3 7 4 5M',
          lead: "5 5:0.5 6:0.5 5 3:3 | 4:3 -:3 | 5 5:0.5 7:0.5 5 1':3 | 6:3 -:3 | 7 7:0.5 1':0.5 7 5:3 | 2':2 1' 7:3 | 6:1.5 5:0.5 4 6:2 1' | #7:4 -:2",
          leadAlt: "5 5:0.5 6:0.5 5 3:3 | 4:3 -:3 | 3 3:0.5 4:0.5 5 1':3 | 1':3 -:3 | 7 7:0.5 2':0.5 7 3':3 | 2':2 7 4:3 | 4 4:0.5 5:0.5 6 1':3 | #7:4 -:2",
          gui: '-:6 | -:3 4 4:0.5 5:0.5 4 | -:6 | -:3 6 6:0.5 7:0.5 6 | -:6 | -:6 | -:6 | -:6',
          groove: 'alternado', dyn: 0.6,
        },
        Chamado2: {
          chords: '1 4 1 4 3 7 4 5M',
          lead: "5 5:0.5 6:0.5 5 3:3 | 4:3 -:3 | 5 5:0.5 7:0.5 5 1':3 | 6:3 -:3 | 7 7:0.5 1':0.5 7 5:3 | 2':2 1' 7:3 | 6:1.5 5:0.5 4 6:2 1' | #7:4 -:2",
          leadAlt: "5 5:0.5 6:0.5 5 3:3 | 4:3 -:3 | 3 3:0.5 4:0.5 5 1':3 | 1':3 -:3 | 7 7:0.5 2':0.5 7 3':3 | 2':2 1' 2':3 | 6 6:0.5 7:0.5 1' 6:3 | #7:4 -:2",
          lead2: "-:6 | -:3 4 4:0.5 5:0.5 4 | -:6 | -:3 6 6:0.5 7:0.5 6 | 5:3 3:3 | 7:2 5 4:3 | 4:3 4:3 | 5:4 -:2",
          lead2Alt: "-:6 | -:3 6 6:0.5 5:0.5 4 | -:6 | -:3 1' 1':0.5 7:0.5 6 | 5:3 5:3 | 7:2 5 4:3 | 4:3 4:3 | 5:4 -:2",
          groove: 'galope', dyn: 0.75,
        },
      },
      form: ['A', 'Chamado', 'D', 'B', 'A2', 'Chamado2', 'D'],
    },
    // Perseguição cômica ao caranguejo: mixolídio, passinhos de lado em cromatismo, pausas secas.
    crabs: {
      transpose: 3, tempo: 1.13, mode: MIXO, intro: [],
      sections: {
        Pinca: {
          chords: '1 7 4 1 1 7 4/5M 1',
          lead: "1 - 5 5 - 4 | 4 - 3 2:2 - | 4 - 5 6 - 5 | 5 - 3 1:2 - | 1 - 5 1' - 5 | 7 1' 7 4:2 3 | 6 - 4 5 #4 5 | 1:2 5, 1:2 -",
          leadAlt: "1 - 5 5 - 4 | 4 - 3 2:2 - | 6 - 5 4 - 6 | 5 3 1 5,:2 - | 1 3 5 1':2 - | 2' - 7 4:2 5 | 6 - 4 #7 - 2' | 1':2 5 1':2 -",
          groove: 'marcha', dyn: 0.6,
        },
        Pinca2: {
          chords: '1 7 4 1 6 5 4/5M 1',
          lead: "1 - 5 5 - 4 | 4 - 3 2:2 - | 4 - 5 6 - 1' | 3':2 1' 5:2 - | 1 - 6 1' - 6 | 7 1' 7 2':2 7 | 6 1' 6 5 6 #7 | 1' - 5 1':2 -",
          leadAlt: "1 - 5 5 - 4 | 4 - 3 2:2 - | 1' - 6 4 - 6 | 5:2 3 1:2 - | - 3 6 1' - 6 | 7 2' 7 5:2 4 | 4 6 1' #7 5 #7 | 1' 5 3 1:2 -",
          lead2: 'tercas', groove: 'sincopa', dyn: 0.75, golpe: 'X..x.x',
        },
        DeLado: {
          chords: '6 2 6 2 4 1 2M 5M',
          lead: "6:0.5 #5:0.5 6 1':2 - 6 | 6:0.5 #5:0.5 6 4:3 - | 1':0.5 7:0.5 1' 3':2 - 1' | 2':2 1' 6:2 - | 1':1.5 7:0.5 6 4:2 6 | 5:1.5 4:0.5 3 5:3 | 6 #4 6 2':2 1' | #7:2 6 5:2 -",
          leadAlt: "6:0.5 #5:0.5 6 1':2 - 6 | 6:0.5 #5:0.5 6 4:3 - | 6:0.5 #5:0.5 6 3':2 - 1' | 2':2 6 4:2 - | 6:1.5 5:0.5 4 1':2 6 | 5:2 3 1:3 | 2 #4 6 #4:2 6 | 5:2 #7 2':2 -",
          groove: 'sincopa', dyn: 0.55,
        },
        Areia: {
          chords: '4 1 2 6 4 1 7 5M',
          lead: "6:4 5 4 | 3:3 5:3 | 4:4 3 2 | 1:4 -:2 | 6:3 1':2 2' | 3':4 1':2 | 2':2 1' 7:3 | 5:4 -:2",
          gui: '-:6 | -:6 | -:6 | -:3 1 3 4 | -:6 | -:6 | -:6 | -:3 5, 6, #7,',
          groove: 'valsa', dyn: 0.35,
        },
      },
      form: ['Pinca', 'DeLado', 'Pinca2', 'Areia', 'Pinca', 'DeLado', 'Pinca2'],
    },
    // A maré enche e vaza: a dinâmica da música é a da água.
    hightide: {
      transpose: -2, tempo: 0.97, intro: [],
      sections: {
        Baixa: {
          chords: '1 4.1 1 5m.7 b6M 3.5 4 5M',
          lead: "1:4 2:2 | 4:3 -:3 | 3:4 2 1 | 2:4 -:2 | 1:4 3:2 | 5:3 -:3 | 6:2 5 4:3 | 5:6",
          gui: '-:6 | -:3 1 4 6 | -:6 | -:6 | -:6 | -:3 7 6 5 | -:6 | -:6',
          groove: 'lento', dyn: [0.3, 0.15],
        },
        Enche: {
          // O baixo sobe por grau em sentido próprio (1 4 5 6), em vez de dobrar a melodia.
          chords: '1 2.4 3.5 4.6 5m.7 7.2 5M.#7 5M',
          lead: "1:2 3 5:3 | 2:2 4 6:3 | 3:2 5 7:3 | 1':5 - | 5:2 7 2':3 | 4':4 3' 2' | 2':2 #7 5:3 | 2':3 1' #7 5",
          leadAlt: "1:2 3 5:3 | 2:2 4 6:3 | 3:2 5 7:2 5 | 6:2 4 1':2 - | -:1 5 7 2':3 | 4':3 2' 7:2 | 5:2 #7 2':3 | #7:3 5:2 -",
          groove: 'tremolo', dyn: [0.35, 0.85],
        },
      },
      form: ['Baixa', 'Enche', 'D', 'B', 'A', 'Enche', 'D', 'A2'],
    },
    // Naufrágio: lamento pelo navio e tábuas que somem (a melodia foge do tempo forte, compasso sim, compasso não).
    wreck: {
      transpose: 3, tempo: 1.04, intro: [],
      sections: {
        Lamento: {
          chords: '1 b6M 3.5 7.4 1.3 b6M.1 4m 5M',
          lead: "5:3 4 3:2 | 3:4 -:2 | 5:3 4 3:2 | 2:4 -:2 | 1:2 2 3:3 | b6:3 5 3:2 | 4:3 b6 1':2 | #7:3 5:2 -",
          leadAlt: "5:3 4 3:2 | 3:4 -:2 | 7:3 5 3:2 | 4:4 -:2 | -:1 5 3 1:3 | 1:2 3 b6:3 | 1':3 b6 4:2 | 5:3 #7,:2 -",
          gui: '-:6 | -:6 | -:6 | -:3 7, 2 4 | -:6 | -:6 | -:6 | -:6',
          groove: 'arpejo', dyn: 0.4,
        },
        Tabuas: {
          chords: '1 5M 1 4 3 7 b6M 5M',
          lead: "- 5:2 4 3 1 | #7,:2 2 5:3 | - 5:2 6 7 5 | 6:2 4 1':2 - | - 7:2 1' 7 5 | 4:2 7 2':3 | - 1':2 7 b6 5 | #7:3 5:2 -",
          leadAlt: "- 5:2 4 3 1 | #7,:2 2 5:3 | - 5:2 3 5 1' | 6:3 4:2 - | - 5:2 7 3' 2' | 7:2 4 2':3 | - 1':2 b6 5 3 | 2:3 #7,:2 -",
          groove: 'sincopa', dyn: 0.75, golpe: 'X.x..x',
        },
        Tabuas2: {
          chords: '1 5M 1 4 5m.7 2 b6M 5M',
          lead: "- 5:2 4 3 1 | #7,:2 2 5:3 | - 1':2 7 5 1' | 6:2 1' 6:2 - | - 7:2 1' 7 5 | 4:2 6 2':3 | - 1':2 7 b6 5 | #7:3 5:2 -",
          leadAlt: "- 5:2 4 3 1 | #7,:2 2 5:3 | - 1':2 7 5 1' | 1':2 2' 1':2 - | - 7:2 2' 7 5 | 2':2 1' 2':3 | - 3':2 1' b6 5 | #7:2 2' #7:2 -",
          lead2: '- 3:2 2 1 1 | 5,:2 #7, 2:3 | - 5:2 5 3 5 | 4:2 6 4:3 | - 5:2 5 5 2 | 2:2 4 6:3 | - b6:2 5 3 3 | 5:3 2:2 -',
          groove: ['sincopa', 'galope'], dyn: 0.85, golpe: 'X.x..x',
        },
      },
      form: ['Lamento', 'Tabuas', 'A', 'C', 'Lamento', 'Tabuas2', 'A2'],
      grooves: { A: 'alternado' },
    },
    // Convés pirata: giga fanfarrona e tiro de canhão (nota, silêncio, estrondo no tampo).
    deck: {
      transpose: 2, tempo: 1.12, intro: [],
      sections: {
        Giga: {
          chords: '1 1 7 7 1 3 4/5M 1',
          lead: "1' 7 1' 5:2 4 | 3 4 5 1:3 | 2 3 4 7:2 5 | 4 3 2 7,:2 - | 1 2 3 5:2 1' | 7 5 7 3':2 1' | 6 4 6 #7 5 #7 | 1':4 -:2",
          leadAlt: "1' 7 1' 5:2 4 | 3 4 5 1:3 | 7 1' 2' 7:2 4 | 2 4 5 4:2 - | - 3 5 1':2 5 | 3':2 2' 7:2 5 | 4 6 1' #7 2' #7 | 1':2 5 1:2 -",
          groove: 'marcha', dyn: 0.75, golpe: 'X..x..',
        },
        Giga2: {
          chords: '1 1 7 7 b6M 3 b6M/7 1',
          lead: "1' 7 1' 5:2 4 | 3 4 5 1:3 | 2 3 4 7:2 5 | 4 3 2 4:2 - | 1 2 3 b6:2 1' | 7 5 7 3':2 1' | b6 1' b6 7 2' 7 | 1':4 -:2",
          leadAlt: "1' 7 1' 5:2 4 | 3 4 5 1:3 | 2 3 4 2':2 7 | 4 5 4 2:2 - | 3 4 5 1':2 3' | 3' 2' 3' 7:2 5 | b6 5 b6 7 1' 2' | 1':2 5 1':2 -",
          lead2: 'tercas',
          groove: 'galope', dyn: 0.85, golpe: 'X..x..',
        },
        Canhao: {
          chords: '1 1 b2M.1 1 4 4 b6M 5M',
          lead: "5 -:2 5 4 5 | 1':3 -:3 | b2':2 1' b6:3 | 5:3 -:3 | 6 -:2 6 5 6 | 1':3 -:3 | 3':2 1' b6:3 | 5:2 #7 2':2 5",
          leadAlt: "5 -:2 5 4 5 | 1':3 -:3 | b6:2 4 b2':3 | 1':3 -:3 | 6 -:2 6 1' 6 | 4:3 -:3 | 1':2 b6 3':3 | 2':2 #7 5:2 -",
          groove: ['rasgueado', 'pedal'], dyn: 0.9, golpe: 'X..... X..X.x',
        },
      },
      form: ['Giga', 'Canhao', 'A2', 'Giga2', 'B', 'Canhao', 'D'],
      grooves: { A2: 'galope', B: 'arpejo' },
    },
    // Debaixo d'água: 4/4 lento, lídio, em Fá grave. A onda em câmera lenta, bolhas e muito silêncio.
    undersea: {
      transpose: -4, tempo: 0.85, mode: LYDIAN, meter: 4, intro: [],
      sections: {
        Fundo: {
          chords: '1 2.1 17M 2.1 6 3 2 5',
          lead: "1:4 5:3 4 | 4:5 -:3 | 3:4 5:2 7:2 | 6:5 -:3 | 1':4 7:2 6:2 | 5:5 -:3 | 6:3 5 4:4 | 5:5 -:3",
          leadAlt: "1:4 5:3 4 | 4:5 -:3 | 7:3 5:3 3:2 | 4:5 -:3 | 3:4 6:2 1':2 | 7:5 -:3 | 6:2 4:2 2:4 | 5:5 -:3",
          gui: '-:8 | -:8 | -:8 | -:5 2 4 6 | -:8 | -:8 | -:8 | -:8',
          groove: 'lento', dyn: 0.35,
        },
        Bolhas: {
          chords: '6 7 1 2 6 7 2 5',
          lead: "3':4 2':2 1':2 | 7:5 -:3 | 1':3 7 5:4 | 4:5 -:3 | 1':2 3':2 5':4 | 4':3 2' 7:4 | 6:3 7 2':4 | 2':2 7:2 5:3 -",
          leadAlt: "3':4 2':2 1':2 | 7:5 -:3 | 5:3 7 1':4 | 6:5 -:3 | -:1 6 1':2 3':4 | 2':3 4' 7:4 | 4':4 2':2 6:2 | 7:2 2':2 5:3 -",
          groove: 'campanella', dyn: 0.6,
        },
        Agua_viva: {
          chords: '6 b6M 1 7 6 b6M 2 17M',
          lead: "-:3 6 1':4 | -:3 b6 1':4 | -:3 5 3:4 | 2:5 -:3 | -:3 6 3':4 | -:3 1' b6:4 | 6:4 4:4 | 5:5 -:3",
          groove: 'respiro', dyn: 0.25,
        },
        Fundo2: {
          chords: '1 2.1 1 2.1 6 3 2/5 1',
          lead: "1:4 5:3 4 | 4:5 -:3 | 3:4 5:2 7:2 | 6:5 -:3 | 1':4 3':2 1':2 | 7:5 -:3 | 6:3 4 5:3 2 | 1:3 5:3 -:2",
          leadAlt: "1:4 5:3 4 | 4:5 -:3 | 5:4 7:2 1':2 | 6:5 -:3 | 3':4 1':2 6:2 | 5:5 -:3 | 4:3 6 7:3 5 | 1':3 5:3 -:2",
          lead2: 'sextas', groove: 'arpejo', dyn: 0.6,
        },
      },
      form: ['Fundo', 'Bolhas', 'Agua_viva', 'Fundo2', 'Bolhas'],
    },
    // Comportas: enigma leve. Uma frase sobe, a outra desce, como as alavancas; e o facho do farol.
    floodgates: {
      transpose: 1, tempo: 0.94, intro: [],
      sections: {
        Alavanca: {
          chords: '4 1 4 1 3 7 4 5m',
          lead: "4:2 6 1':2 - | 1':2 5 3:2 - | 4:2 6 2':2 - | 1':3 -:3 | 3:2 5 7:2 - | 2':2 7 4:2 - | 6:2 5 4:2 6 | 7:2 5 2:2 -",
          leadAlt: "4:2 6 1':2 - | 1':2 5 3:2 - | 1':2 6 4:2 - | 5:3 -:3 | -:1 7 5 3:2 - | 4:2 7 2':2 - | 1':2 6 4:2 1 | 2:2 5 7:2 -",
          gui: '-:6 | -:6 | -:6 | -:3 5, 1 2 | -:6 | -:6 | -:6 | -:6',
          groove: 'valsa', dyn: 0.35,
        },
        Farol: {
          chords: '3 4 1.5 1 3 4.6 7 5M',
          lead: "7:4 5:2 | 6:4 -:2 | 5:3 3:3 | 1:4 -:2 | 7:3 1' 2':2 | 1':4 6:2 | 7:2 5 4:3 | 5:2 #7 5:2 -",
          leadAlt: "7:4 5:2 | 6:4 -:2 | 1':3 5:3 | 3:4 -:2 | -:1 5 7 3':3 | 1':2 6 4:3 | 2:2 4 7:3 | #7:3 5:2 -",
          gui: '-:6 | -:6 | -:6 | -:4 1 2 | -:6 | -:6 | -:6 | -:6',
          groove: 'arpejo', dyn: 0.45,
        },
        // A memória (5, 1 2 3) passa no meio do facho e ninguém responde.
        Farol2: {
          chords: '3 4 1.5 1 3 4.6 7 5M',
          lead: "7:4 5:2 | 6:4 -:2 | 5:3 - 5,:2 | 1 2 3:3 - | 7:3 1' 2':2 | 1':4 6:2 | 7:2 5 4:3 | 5:2 #7 5:2 -",
          leadAlt: "7:4 5:2 | 6:4 -:2 | 1':3 5:3 | 3:4 -:2 | -:1 5 7 3':3 | 1':2 6 4:3 | 2:2 4 7:3 | #7:3 5:2 -",
          groove: 'arpejo', dyn: 0.45,
        },
      },
      form: ['Alavanca', 'A', 'Farol', 'A2', 'C', 'Alavanca', 'B', 'Farol2'],
      formAlt: ['Alavanca', 'Farol', 'A', 'C', 'Farol2', 'B', 'Alavanca', 'A2'],
      grooves: { A: 'lento', A2: 'valsa' },
    },
    // Mastros: cada compasso sobe uma verga; o meio balança com vertigem; o fim é vento na vela.
    masts: {
      transpose: 5, tempo: 1.08, intro: [],
      sections: {
        Subida: {
          chords: '1 4 7 3 1 4 5M 5M',
          lead: "5,:2 1 3:3 | 6,:2 1 4:3 | 7,:2 2 4:2 5 | 5:3 3:2 - | 1:2 3 5:3 | 4:2 6 1':3 | 2':3 1' #7:2 | 5:2 4 2:2 -",
          leadAlt: "5,:2 1 3:3 | 6,:2 1 4:3 | 2:2 4 7:3 | 5:2 3 5:2 - | -:1 3 5 1':3 | 1':2 6 4:3 | 5:2 #7 2':3 | #7:2 5 2:2 -",
          groove: 'campanella', dyn: [0.35, 0.65],
        },
        Vertigem: {
          chords: '3 7.2 4.1 1 3 7.4 b6M 5M',
          lead: "5:4 4 3 | 2:4 4:2 | 6:3 5 4:2 | 3:3 1:2 - | 5 3 5 7:3 | 4 2 4 7:3 | b6:3 1':2 b6 | 5:4 -:2",
          gui: '-:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:2 5 4 2 #7,',
          groove: ['valsa', 'respiro'], dyn: 0.35,
        },
        Vento: {
          chords: '1 7 4 4 1 7 3/5M 1',
          lead: "5:2 5 5:2 6 | 4:2 5 7:3 | 6:2 4 6:2 1' | 1':3 6:2 - | 5:2 5 5:2 1' | 2':3 1' 7:2 | 5:2 3 5:2 #7 | 1':5 -",
          leadAlt: "5:2 5 5:2 6 | 4:2 5 7:3 | 4:2 6 4:2 6 | 1':2 6 4:2 - | 5:2 5 5:2 3 | 7:3 1' 2':2 | 3:2 5 #7:2 5 | 1':5 -",
          groove: 'galope', dyn: 0.85, golpe: 'X..x..',
        },
        Vento2: {
          chords: '1 7 4 4 1 7 3/5M 1',
          lead: "5:2 5 5:2 6 | 4:2 5 7:3 | 6:2 4 6:2 1' | 1':3 6:2 - | 5:2 5 5:2 1' | 2':3 1' 7:2 | 5:2 3 5:2 #7 | 1':3 5:2 -",
          leadAlt: "5:2 5 5:2 6 | 4:2 5 7:3 | 1':2 6 1':2 2' | 1':2 7 6:2 - | 5:2 5 1':2 2' | 2':2 1' 7:3 | 5:2 3 #7:2 2' | 1':3 5:2 -",
          lead2: "3:2 3 3:2 4 | 2:2 2 4:3 | 4:2 1 4:2 6 | 6:3 4:3 | 3:2 3 3:2 5 | 7:3 5 4:2 | 3:2 1 2:3 | 3:5 -",
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..x..',
        },
      },
      form: ['Subida', 'A', 'Vertigem', 'Vento', 'C', 'Subida', 'A', 'Vento2'],
      grooves: { A: 'alternado' },
    },
    // Recife: coral que queima (b2, b6 e pedal) contra o brilho da água; o Rei já ronda.
    reef: {
      transpose: -1, tempo: 1.02, intro: [],
      sections: {
        Brasa: {
          chords: '1 b2M.1 1 7.1 1 b2M.1 5M 1',
          lead: "5:2 b6 5:2 3 | 4:3 b2:3 | 1:2 3 5:2 4 | 2:4 -:2 | 5:2 b6 1':2 b6 | b6:3 4:3 | 5:2 #7 2':2 #7 | 1':4 -:2",
          leadAlt: "5:2 b6 5:2 3 | 4:3 b2:3 | 3:2 5 1':2 b6 | 7:4 -:2 | -:1 5 3 1:2 3 | 4:3 b6:3 | 2':2 #7 5:2 #7 | 1':4 -:2",
          groove: 'pedal', dyn: 0.7,
        },
        Brasa2: {
          chords: '1 b2M 1 7 b6M b2M 5M 1',
          lead: "5:2 b6 5:2 3 | 4:3 b2:3 | 1:2 3 5:2 4 | 2:4 -:2 | b6:2 5 1':2 b6 | b6:3 4:3 | 5:2 #7 2':2 #7 | 1':4 -:2",
          leadAlt: "5:2 b6 5:2 3 | 4:3 b2:3 | 5:2 7 1':2 5 | 4:4 -:2 | 1':2 b6 1':2 3' | b2':3 b6:3 | #7:2 2' #7:2 5 | 1':4 -:2",
          lead2: '3:3 1:3 | b2:3 b2:3 | 1:3 3:3 | 7,:4 -:2 | 3:3 1:3 | 4:3 b2:3 | 2:3 5:3 | 5:4 -:2',
          groove: 'galope', dyn: 0.85,
        },
        Coral: {
          chords: '3 4 3 4 b6M 7 1 5M',
          lead: "5:4 7:2 | 6:4 -:2 | 5:2 7 3':3 | 1':3 6:2 - | 3':3 1' b6:2 | 7:3 2':3 | 1':4 5:2 | #7:4 -:2",
          leadAlt: "5:4 7:2 | 6:4 -:2 | 3:2 5 7:3 | 1':4 -:2 | -:1 b6 1' 3':3 | 2':3 7 4:2 | 3:2 5 1':3 | #7:4 -:2",
          gui: '-:6 | -:3 1 4 6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:2 5, 2 5 #7',
          groove: 'campanella', dyn: 0.35,
        },
      },
      form: ['Coral', 'Brasa', 'D', 'A', 'Coral', 'Brasa2', 'B'],
      grooves: { A: 'sincopa', B: 'tremolo' },
    },
    // Rei Tubarão: a onda vira marcha em 4/4, Mi menor harmônico, a corda mais grave do violão.
    sharkking: {
      transpose: -5, tempo: 1.15, mode: HARMONIC, meter: 4, intro: ['Encalhe'],
      sections: {
        Rei: {
          chords: '1 1 6.1 5.1 1 b2M.1 5 1',
          lead: '1:2 5:2 5:1.5 4:0.5 3:2 | 1:3 7, 1:4 | 6:2 5 3:2 1:3 | 7,:2 2:2 5:3 - | 1:2 5:2 5:1.5 6:0.5 5:2 | 4:3 5 6:2 4:2 | 5:2 4 2:2 7,:3 | 1:6 -:2',
          leadAlt: '1:2 5:2 5:1.5 4:0.5 3:2 | 1:3 7, 1:4 | 3:2 4 3:2 1:3 | 2:2 4 5:3 -:2 | 5:2 3:2 1:1.5 4:0.5 5:2 | 6:3 5 4:2 b2:2 | 7,:2 1 2:2 5,:3 | 1:6 -:2',
          groove: 'pedal', dyn: [0.35, 0.55], golpe: 'X.......',
        },
        Rei2: {
          chords: '1 1 4 1 6 b2M 5 1',
          lead: "1:2 5:2 5:1.5 4:0.5 3:2 | 1:3 7, 1:4 | 4:2 6:2 6:1.5 5:0.5 4:2 | 5:3 3 1:3 - | 6:2 1':2 1':1.5 7:0.5 6:2 | 4:3 5 6:2 4:2 | 5:2 4 2:2 5:3 | 1':6 -:2",
          leadAlt: "1:2 5:2 5:1.5 4:0.5 3:2 | 1:3 7, 1:4 | 6:2 5:2 4:1.5 3:0.5 4:2 | 5:3 6 5:3 - | 1':2 6:2 6:1.5 5:0.5 6:2 | 6:3 5 4:2 6:2 | 7:2 5 7:2 5:3 | 1':6 -:2",
          lead2: '5,:2 3:2 3:1.5 2:0.5 1:2 | 5,:3 5, 3,:4 | 1:2 4:2 4:1.5 3:0.5 1:2 | 3:3 1 5,:3 - | 1:2 3:2 3:1.5 2:0.5 1:2 | b2:3 3 4:2 b2:2 | 2:2 2 7,:2 2:3 | 5:6 -:2',
          groove: 'marcha', dyn: 0.9, golpe: 'X...x...',
        },
        Arpao: {
          chords: '4 1 5 1 4 1 b2M 5',
          lead: "4:1.5 4:0.5 3 4 6:4 | 5:1.5 5:0.5 4 5 3:4 | 2:1.5 2:0.5 3 2 5:4 | 3:3 2 1:3 - | 1':3 6 4:4 | 5:3 3 1:4 | b2:2 4:2 6:3 5 | 5:4 7,:2 -:2",
          leadAlt: "4:1.5 4:0.5 3 4 6:4 | 5:1.5 5:0.5 4 5 3:4 | 7,:1.5 7,:0.5 1 2 5:4 | 3:3 4 5:3 - | 1':1.5 1':0.5 6 1' 4:4 | 5:1.5 5:0.5 3 5 1:4 | 6:2 4:2 b2:3 4 | 5:2 7:2 5:2 -:2",
          groove: 'rasgueado', dyn: 1, golpe: 'X..x..x.',
        },
        Encalhe: {
          chords: '1 6 4 5 1 6 b2M 5',
          lead: "5,:5 -:3 | 6,:3 1 3:4 | 1:4 6,:4 | 7,:5 -:3 | 1:3 3 5:4 | 3:4 1:4 | 4:3 3 b2:4 | 7,:4 -:4",
          gui: '-:8 | -:8 | -:8 | -:5 5 4 2 | -:8 | -:8 | -:8 | -:4 2 4 5 7',
          groove: 'respiro', dyn: 0.15,
        },
        Cardume: {
          chords: '1 b7M 6 5 1 5.7 1.b7/4M.#6 5',
          lead: "5:3 4 3:2 5:2 | 4:3 3 2:4 | 3:3 2 1:2 3:2 | 2:4 5:3 - | 1':3 b7 5:4 | 7:3 5 2:4 | 5:3 3 4:3 #6 | 5:2 4 2 7,:3 -",
          leadAlt: "5:3 4 3:2 5:2 | 4:3 3 2:4 | 1:3 3 6:2 5:2 | 2:3 4 5:3 - | 1':3 5 3:4 | 2:3 4 5:2 7:2 | 1':3 5 4:2 1:2 | 7,:2 2 4 5:3 -",
          groove: 'galope', dyn: 0.75, golpe: 'X..x.x..',
        },
      },
      form: ['Rei', 'Cardume', 'Arpao', 'Encalhe', 'Cardume', 'Rei2', 'Arpao'],
    },
    // Sonho: a onda sobre o acorde de 4º grau, que nunca chega em casa.
    p_mare: {
      transpose: 3, tempo: 0.88, intro: [],
      sections: {
        Fumaca: {
          chords: '4 1.3 4 1 b6M 3.5 7 4',
          lead: "1:2 5 6:3 | 5:4 -:2 | 1:2 5 1':3 | 5:4 -:2 | 1':3 b6 5:2 | 3:4 -:2 | 4:2 3 2:3 | 1:4 -:2",
          leadAlt: "1:2 5 6:3 | 5:4 -:2 | 4:2 6 1':3 | 5:4 -:2 | -:1 3 5 b6:3 | 7:4 -:2 | 4:2 2 7,:3 | 1:4 -:2",
          groove: 'lento', dyn: 0.2,
        },
        Areal: {
          chords: '1 1.7 b6M b6M 4 4.3 b2M 5M',
          lead: "3:4 2:2 | 5:4 -:2 | 1':4 b6:2 | 3:4 -:2 | 6:3 5 4:2 | 1':4 -:2 | b6:3 5 4:2 | 5:3 4 2 -",
          leadAlt: "3:4 2:2 | 5:4 -:2 | b6:4 5:2 | 1:4 -:2 | 4:3 5 6:2 | 1':4 -:2 | 4:3 b2 b6,:2 | #7,:3 2 5 -",
          gui: '-:6 | -:6 | -:6 | -:3 b6, 1 3 | -:6 | -:6 | -:6 | -:6',
          groove: 'arpejo', dyn: 0.4,
        },
        // O Xamã guia o sonho: o aceno dele (5 4 3 7,) fecha torto.
        Areal2: {
          chords: '1 1.7 b6M b6M 4 4.3 b2M 5M',
          lead: "3:4 2:2 | 5:4 -:2 | 1':4 b6:2 | 3:4 -:2 | 6:3 5 4:2 | 1':4 -:2 | 4:3 -:3 | 5:2 4 3 #7,:2",
          leadAlt: "3:4 2:2 | 5:4 -:2 | b6:4 5:2 | 1:4 -:2 | 4:3 5 6:2 | 1':4 -:2 | 4:3 b2 b6,:2 | #7,:3 2 5 -",
          groove: 'arpejo', dyn: 0.4,
        },
      },
      form: ['Fumaca', 'Areal', 'A', 'C', 'Fumaca', 'B', 'Areal2'],
      grooves: { A: 'lento', B: 'arpejo' },
    },
    // Troll do Vau: pisada pesada e meio boba; depois duas ocarinas se revezam, como a dupla.
    coop_boss: {
      transpose: -3, tempo: 0.94, intro: [],
      sections: {
        Troll: {
          chords: '1 1 b2M 1 4m 1 5M 1',
          lead: "1:2 1 b2:2 1 | 3:3 1:3 | 4:2 3 b2:3 | 1:4 -:2 | 4:2 4 b6:2 4 | 5:3 3:3 | 5:2 4 2:2 #7, | 1:4 -:2",
          leadAlt: '1:2 1 b2:2 1 | 3:3 1:3 | b2:2 4 b6:3 | 5:4 -:2 | b6:2 4 1:2 4 | 3:3 5:3 | 2:2 5 4:2 2 | 1:4 -:2',
          gui: '-:6 | -:6 | -:6 | -:3 5 4 3 | -:6 | -:6 | -:6 | -:6',
          groove: 'marcha', dyn: 0.8, golpe: 'X..... X..X..',
        },
        Troll2: {
          chords: '1 1 b2M 1 4m 1 b2M 1',
          lead: '1:2 1 b2:2 1 | 3:3 1:3 | 4:2 3 b2:3 | 1:4 -:2 | 4:2 4 b6:2 4 | 5:3 3:3 | 4:2 b6 4:2 b2 | 1:4 -:2',
          leadAlt: "1:2 1 b2:2 1 | 3:3 1:3 | b6:2 4 b2:3 | 1:4 -:2 | 4:2 b6 1':3 | 5:2 4 5:3 | 4:2 b2 b6:2 4 | 1:4 -:2",
          lead2: '-:6 | 1:3 -:3 | b2:3 -:3 | -:3 5 4 3 | 1:3 1:3 | 3:3 1:3 | b2:3 -:3 | -:3 3 2 1',
          groove: 'marcha', dyn: 0.9, golpe: 'X..... X..X..',
        },
        Dupla: {
          chords: '1 4 3 7 1 4 4/7 1',
          lead: "1:2 5 5:2 4 | -:6 | 3:2 7 7:2 5 | -:6 | 1:2 5 1':2 5 | 6:3 4:3 | 6:2 1' 7:3 | 1':4 -:2",
          leadAlt: "1:2 5 5:2 4 | -:6 | 7:2 3' 3':2 7 | -:6 | 1:2 5 3':2 1' | 1':3 6:3 | 4:2 6 2':3 | 1':4 -:2",
          lead2: "-:6 | 4:2 1' 1':2 6 | -:6 | 2:2 7 7:2 4 | 3:3 5:3 | 4:3 1:3 | 4:3 2:3 | 5:4 -:2",
          lead2Alt: "-:6 | 6:2 4 1':2 6 | -:6 | 7:2 4 2':2 7 | 3:3 5:3 | 4:3 1:3 | 1:2 4 4:3 | 5:4 -:2",
          groove: 'alternado', dyn: 0.55,
        },
      },
      form: ['Troll', 'Dupla', 'A2', 'Troll2', 'B', 'Dupla', 'D'],
    },
    // Masmorra: o salto ao b6 que cai no 5, o violão sozinho, e um ostinato curto e grave, empurrado por um ciclo que não descansa.
    dungeon: {
      transpose: -2, tempo: 1.1, intro: [],
      sections: {
        Porao: {
          chords: '1 1 b6M.1 7.1 1 1 b6M 5M',
          lead: "1:2 b6 5:3 | -:6 | 3 - 3 4 5:2 | 4:4 -:2 | 5 - 5 b6 5:2 | 1':3 5:3 | b6 - 1' b6 5:2 | #7:4 -:2",
          leadAlt: "1:2 b6 5:3 | -:6 | 1 - 1 3 b6:2 | 4:4 -:2 | 3 - 3 4 5:2 | 1':3 -:3 | b6 - 5 3 b6:2 | 2:2 5 #7:2 -",
          gui: '-:6 | 1 3 5 b6 5:2 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6',
          groove: 'pedal', dyn: 0.55,
        },
        Correnteza: {
          chords: '4 7 3 b6M 4 7 5M 5M',
          lead: "6:2 4 1':3 | 7:2 4 2':3 | 5:2 3 7:3 | b6:3 5 3 - | 4:2 6 1':2 6 | 2':3 7 4:2 | 5:2 #7 2':3 | #7:3 5:2 -",
          leadAlt: "6:2 4 1':3 | 7:2 4 2':3 | 3':2 7 5:3 | 1':3 b6 3 - | -:1 4 6 1':2 4 | 7:3 2' 4':2 | 2':2 #7 5:3 | 2:3 5:2 -",
          groove: 'galope', dyn: 0.8, golpe: 'X..x..',
        },
        Correnteza2: {
          chords: '4 7 3 b6M 4 7 5M 5M',
          lead: "6:2 4 1':3 | 7:2 4 2':3 | 5:2 3 7:3 | b6:3 5 3 - | 4:2 6 1':2 6 | 2':3 7 4:2 | 5:2 #7 2':3 | #7:3 5:2 -",
          leadAlt: "6:2 4 1':3 | 7:2 4 2':3 | 7:2 5 3':3 | 1':3 b6 1' - | 4:2 6 1':2 2' | 2':3 4' 2':2 | 5:2 #7 2':2 4' | #7:3 5:2 -",
          lead2: "4:2 1 6:3 | 4:2 2 7:3 | 3:2 1 5:3 | 3:3 3 1:2 | 1:2 4 6:2 4 | 7:3 4 2:2 | 2:2 5 #7:3 | 5:3 2:2 -",
          groove: 'rasgueado', dyn: 0.9, golpe: 'X..x..',
        },
      },
      form: ['Porao', 'A', 'Correnteza', 'D', 'C', 'Porao', 'B', 'Correnteza2', 'D'],
      grooves: { A: 'sincopa', B: 'arpejo' },
    },
  },
};
