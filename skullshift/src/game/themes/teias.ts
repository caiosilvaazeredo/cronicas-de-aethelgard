import { DORIAN, HARMONIC, PHRYGIAN, type Theme } from '../score';

/**
 * Caverna das Teias. Motivo da aranha: ela gira em volta da tônica (1 7 1 b2) e salta num trítono
 * até o 5, como quem cai pelo fio; depois desce devagar. O acorde napolitano (b2M) é a sombra do mundo
 * e a campanella do violão são os fios.
 */
export const TEIAS: Theme = {
  meter: 4,
  bpm: 96,
  root: 50,
  mode: HARMONIC,
  sections: {
    Entrada: { chords: '1 b2M 1 5M', lead: '', groove: ['respiro', 'campanella'], dyn: 0.25 },
    // Pergunta para no 5 grave; resposta sobe ao b2 agudo e se enrola de volta.
    A: {
      chords: '1 6 4 5M 1 b2M 1/5M 1',
      lead: `1:1.5 7,:0.5 1 b2 5:3 4 | 3:1.5 2:0.5 3 4 6:3 5 | 4:1.5 5:0.5 4 3 2:2 1:2 | 7,:2 2 5,:3 -:2
        | 1:1.5 7,:0.5 1 b2 5:2 1':2 | b2':1.5 1':0.5 6 5 4:4 | 3:1.5 4:0.5 3 2 7,:2 2:2 | 1:5 -:3`,
      leadAlt: `1:1.5 7,:0.5 1 b2 5:3 4 | 3:1.5 2:0.5 3 4 6:3 5 | 6:2 1':3 6 4 5 | 5:1.5 4:0.5 2:4 -:2
        | -:1 1 7, 1 5:3 3 | 4:1.5 5:0.5 6 b2' 6:3 4 | 5 3:2 1 2:2 7,:2 | 1:5 -:3`,
      gui: `-:8 | -:8 | -:8 | -:6 5, 7, | -:8 | -:8 | -:8 | -:5 5 4 2`,
      groove: ['arpejo', 'campanella'],
      dyn: 0.45,
    },
    // O fio visto de cima: notas longas, região alta, partindo do 6.
    B: {
      chords: '6 3M.5 b7M.4 1.3 6 4 b2M 5M',
      lead: `1':3 b7 6:3 5 | 5:3 4 3:4 | b7:3 6 5:2 4:2 | 3:2 4 5:3 -:2
        | -:1 5 6 1' 3':3 2' | 1':1.5 7:0.5 1' 6 4:4 | b2':3 1' 6:2 4:2 | 5:2 4 2 7,:2 -:2`,
      leadAlt: `1':3 b7 6:3 5 | 5:3 4 3:4 | b7 2':3 b7:2 4:2 | 5:1.5 4:0.5 3:4 -:2
        | -:2 3':3 2' 1' 6 | 1' 6:3 4:4 | 6:1.5 5:0.5 6 b2' 6:3 4 | 7,:2 2 4 5:3 -`,
      gui: `-:8 | -:8 | -:8 | -:6 1 7, | -:8 | -:8 | -:8 | -:8`,
      groove: 'campanella',
      dyn: [0.5, 0.65],
    },
    // Volta do tema com segunda aranha em terças.
    A2: {
      chords: '1 6 4 5M 6/1.5 b2M.4 1.3/5M 1',
      lead: `1:1.5 7,:0.5 1 b2 ^5:3 4 | 3:1.5 2:0.5 3 4 ^6:3 5 | 4 5 6 5 4:2 2:2 | 7,:1 2 4 2 5:3 -
        | 1:1.5 7,:0.5 1 b2 5 7 1' - | b2':2 6 1' b2' 6 4:2 | 5 3 1 3 2:2 7,:2 | 1:5 -:3`,
      leadAlt: `1:1.5 7,:0.5 1 b2 ^5:3 4 | 3:1.5 2:0.5 3 4 ^6:3 5 | 6 5 4 6 1':3 6 | 7:2 5 4 2:3 -
        | 1:1.5 7,:0.5 1 3 5 1':2 - | b2':2 1' b2' 6:1.5 5:0.5 4:2 | 3:1.5 4:0.5 5 1 2 4 7,:2 | 1:4 -:4`,
      lead2: 'tercas',
      groove: 'tremolo',
      dyn: [0.64, 0.8],
      golpe: 'X.....x.',
    },
    // O violão canta a aranha sozinho; a ocarina só responde, de longe.
    C: {
      chords: '1 b2M 4 1 6 b2M 5M 5M',
      lead: `-:8 | -:4 6:1.5 5:0.5 4:2 | -:8 | -:4 5 4 3:2 | -:8 | -:4 4:1.5 3:0.5 b2:2 | -:8 | -:4 4 2:3`,
      leadAlt: `-:8 | -:4 6:1.5 5:0.5 4:2 | -:8 | -:5 3 4 5 | -:8 | -:4 6:2 4:2 | -:8 | -:4 5 4 2:2`,
      gui: `1':1.5 7:0.5 1' b2' 5':4 | 4':3 b2' 6:4 | 4':1.5 3':0.5 2' 1' 6:4 | 3':3 2' 1':4
        | 6:1.5 5:0.5 6 1' 3':4 | 4':3 3' b2':4 | 7:2 1' 2' 4':3 3' | 2':5 -:3`,
      groove: ['campanella', 'lento'],
      dyn: 0.3,
    },
  },
  intro: ['Entrada'],
  form: ['A', 'B', 'A2', 'C'],
  levels: {
    // Caverna Úmida: a gota cai (meio compasso), o resto é escuro; o eco, mais grave, só volta uma vez sim, outra não.
    cave: {
      sections: {
        Gota: {
          chords: '1 b2M 1 5M 6 4 5M 1',
          lead: `1' 5 3:2 -:4 | b2' 6 4:2 -:4 | 3' 1' 5:2 -:4 | 2' 7 2:2 -:4
            | 3:2 4 5 6:4 | 1' 6 4:3 5 4:2 | 5:1.5 4:0.5 2:2 7,:2 2 - | 1:5 -:3`,
          leadAlt: `1' 5 3:2 -:4 | b2' 6 4:2 -:4 | 1' 3' 1':2 -:4 | 7 5 2:2 -:4
            | 6:2 5 3 1:4 | 4 6 1':2 6 5 4:2 | 7:1.5 6:0.5 5 4 2:3 - | 1:5 -:3`,
          gui: `-:4 1' 5 3:2 | -:8 | -:4 3' 1' 5:2 | -:8 | -:8 | -:8 | -:8 | -:6 5, 7,`,
          groove: ['respiro', 'lento'],
          dyn: 0.35,
        },
      },
      // O refrão (A2) chega antes dos 45 s: a caverna se atravessa em uns 40.
      intro: [],
      form: ['A', 'Gota', 'A2', 'B', 'C'],
    },
    // Ninho: patinhas no teto, paradas bruscas, e não se pode parar de andar.
    nest: {
      transpose: 2,
      tempo: 1.08,
      sections: {
        Patas: {
          chords: '1 1 b2M 1 4 1 b2M/5M 1',
          lead: `1:0.5 b2:0.5 1 - 1:0.5 b2:0.5 1 - 5:2 | 5:0.5 4:0.5 3 - 4:0.5 3:0.5 1 -:3 | 4:0.5 5:0.5 6 - 4:0.5 5:0.5 6 - b2':2 | 1':0.5 7:0.5 5 - 3:0.5 2:0.5 1 -:3
            | -:1 4 1':3 6 5 4 | 5:1.5 4:0.5 3:2 2 3 1:2 | b2:1.5 4:0.5 6 4 7,:2 2:2 | 1:4 -:4`,
          leadAlt: `1:0.5 b2:0.5 1 - 1:0.5 b2:0.5 1 - 5:2 | 5:0.5 4:0.5 3 - 4:0.5 3:0.5 1 -:3 | 6:0.5 5:0.5 4 - 6:0.5 5:0.5 4 - b2:2 | 3:0.5 4:0.5 5 - 1':0.5 7:0.5 5 -:3
            | 6:2 4:2 5 6 1':2 | 5:1.5 4:0.5 3 4 2 1 3:2 | b2':1.5 1':0.5 6 4 5:2 7,:2 | 1:4 -:4`,
          gui: `-:8 | -:5 1:0.5 b2:0.5 1 - | -:8 | -:5 5:0.5 4:0.5 3 - | -:8 | -:8 | -:8 | -:5 1:0.5 7,:0.5 5,:2`,
          groove: ['alternado', 'marcha'],
          dyn: 0.55,
          golpe: 'X..x..x.',
        },
        Teto: {
          chords: '6.1 b7M.1 1 1 6 b7M 5M b2M/5M',
          lead: `3 5 4 6 1':3 - | 4 6 5 b7 1':2 b7:2 | 5:3 4 3 2 1:2 | -:2 1:0.5 b2:0.5 1 -:2 3:2
            | 6 5 6 1' 6:3 - | 4 3 4 b7 4:3 - | 7, 2 4 5 7:3 5 | b2':3 7 5 4 2:2`,
          leadAlt: `3 5 4 6 1':3 - | 4 6 5 b7 1':2 b7:2 | 1' 7 5 4 3 2 1:2 | -:2 5:0.5 4:0.5 3 -:2 1:2
            | 6 5 6 1' 6:3 - | b7 6 b7 4 2:3 - | 2 4 5 7 5:3 4 | b2':2 6:2 5 4 7,:2`,
          groove: 'pedal',
          dyn: [0.6, 0.78],
        },
      },
      intro: [],
      form: ['Patas', 'A', 'Teto', 'Patas', 'C', 'A2'],
      grooves: { A: 'alternado', C: ['alternado', 'respiro'] },
    },
    // Pontes de Teia: três passos, um salto e o vazio; depois o fio esticado, em sextas.
    webbridge: {
      transpose: -3,
      tempo: 1.12,
      sections: {
        Fio: {
          chords: '1 1 6 b7M 4 1 b2M 5M',
          lead: `1 2 3 5:3 - 3 | 3 4 5 1':3 - 5 | 6 5 6 3':3 - 1' | b7:2 6 5 4:3 -
            | 4 5 6 1':3 - 6 | 5 4 3 5:3 - 3 | 4 3 b2 6:3 - 4 | 2 4 7,:2 5,:2 -:2`,
          leadAlt: `1 2 3 5:3 - 3 | 3 4 5 1':3 - 5 | 1' 7 1' 3':3 - 2' | b7:1.5 6:0.5 4 2 4:3 -
            | 6 5 4 1':3 - 6 | 5 4 3 1:3 -:2 | b2 3 4 b2':3 - 6 | 5 4 2 7,:3 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5, 7,`,
          groove: 'galope',
          dyn: 0.65,
        },
        Rompe: {
          chords: '6 3M 4 1 6 b2M 5M 5M',
          lead: `1':2 2' 1' 3':4 | b7:4 5:2 3:2 | 1':3 6 4:4 | 5:3 4 3:2 -:2
            | -:1 2 3 4 6:3 5 | b2' 1' b2' 4':2 b2' 6:2 | 5 4 5 7 2':3 1' | 7:2 5 4 2:2 -:2`,
          leadAlt: `1':2 2' 1' 3':4 | b7:4 5:2 3:2 | 1':2 3':3 2' 1':2 | 5 1':3 5 3 -:2
            | -:2 6 5 6 1' 3':2 | b2':2 4':3 b2' 6:2 | 7 2':3 7:2 5:2 | 5:1.5 4:0.5 2 4 2:2 -:2`,
          lead2: 'sextas',
          groove: 'tremolo',
          dyn: [0.7, 0.9],
        },
      },
      intro: [],
      form: ['Fio', 'A', 'Rompe', 'C', 'Fio', 'A2'],
      grooves: { A: 'galope', C: ['tremolo', 'campanella'] },
    },
    // Blocos Trocados: a mesma frase muda de cor (menor, maior) como a alavanca. Leve.
    key2: {
      transpose: -1,
      tempo: 0.94,
      sections: {
        Troca: {
          chords: '1 1 4M 4M 1 1 1M 5M',
          lead: `1 3 5:2 - 5 4 3 | 5:1.5 4:0.5 3:2 -:4 | 1 4 #6:2 - #6 5 4 | #6:1.5 5:0.5 4:2 -:4
            | 1 3 5:2 1':2 b7 5 | 5 4 3 4 1:2 -:2 | 1 #3 5:2 1':2 7 5 | 7 5 4 2 5:2 -:2`,
          leadAlt: `1 3 5:2 - 5 4 3 | 5:1.5 4:0.5 3:2 -:4 | #6 5 4:2 - 1' #6 4 | 4:1.5 5:0.5 #6:2 -:4
            | 3 5 1':2 b7:2 5 3 | 5 4 3 1 5,:2 -:2 | #3 5 1':2 2':2 1' 7 | 7 2' 7 5 2:2 -:2`,
          gui: `-:8 | -:4 5 4 3:2 | -:8 | -:4 #6 5 4:2 | -:8 | -:8 | -:8 | -:8`,
          groove: ['alternado', 'arpejo'],
          dyn: 0.4,
        },
        Pensar: {
          chords: '6 3M.5 4 1.3 b2M 1 5M.7 1',
          lead: `6:2 5 3 1:4 | -:4 3 4 5:2 | 4:3 5 4:2 1:2 | 3:5 -:3
            | 4:2 b2:2 6,:4 | -:3 5, 1 2 3:2 | -:4 2:2 7,:2 | 1:5 -:3`,
          leadAlt: `6:2 5 3 1:4 | -:4 3 4 5:2 | 6:2 5 4:3 1:2 | 3:2 5:4 -:2
            | 6:2 4:2 b2:4 | -:3 5, 1 2 3:2 | -:3 4 2:2 7,:2 | 1:5 -:3`,
          gui: `-:8 | 3:2 5:2 -:4 | -:8 | -:5 1 2 3 | -:8 | -:8 | -:8 | -:8`,
          groove: 'lento',
          dyn: 0.25,
        },
      },
      form: ['Troca', 'Pensar', 'A', 'Troca', 'C'],
      grooves: { A: 'arpejo', C: ['arpejo', 'lento'] },
    },
    // Caverna Escura: três tochas. O motivo nasce aos pedaços e só na terceira aparece inteiro.
    darkcave: {
      transpose: -5,
      tempo: 0.85,
      mode: PHRYGIAN,
      sections: {
        Breu: {
          chords: '1 1/2 2 1 1 7 2 6',
          lead: `-:8 | 1:1.5 #7,:0.5 1 2:5 | -:8 | 1:6 -:2 | -:8 | 4:1.5 3:0.5 4 2:5 | -:8 | 6,:6 -:2`,
          groove: 'respiro',
          dyn: 0.05,
        },
        Tocha: {
          chords: '1 6 7 1 4 1 2 5M',
          lead: `1:1.5 #7,:0.5 1 2 5:4 | -:4 3:4 | 4:1.5 3:0.5 4 2:5 | 1:5 -:3 | 4:2 6:2 5:3 4 | 5:4 -:4 | 6 5:2 4 2:3 - | #7,:5 -:3`,
          leadAlt: `1:1.5 #7,:0.5 1 2 5:4 | -:4 3:4 | -:8 | 1:1.5 #7,:0.5 1 2 3:2 -:2
            | 6 5:3 4:4 | -:4 3:2 1:2 | 4 6:3 4:2 2:2 | #7,:5 -:3`,
          groove: ['lento', 'respiro'],
          dyn: 0.25,
        },
        Eco: { chords: '1 2 1 2', lead: '', groove: ['respiro', 'campanella'], dyn: 0.1 },
        Luz: {
          chords: '1 6 3 7 4 6 2 1',
          lead: `1:1.5 #7,:0.5 1 2 5:3 4 | 3:1.5 2:0.5 3 4 6:3 5 | 7:4 6 5 3:2 | 4:5 -:3 | 4 5 6:2 1':4 | 3':3 1' 6:4 | 4:2 6:2 4:2 2:2 | 1:5 -:3`,
          leadAlt: `1:1.5 #7,:0.5 1 2 5:3 4 | 3:1.5 2:0.5 3 4 6:3 5 | 5:2 7:4 5:2 | 4:1.5 3:0.5 2:4 -:2
            | -:1 4 6 1' 3':2 1':2 | 1' 6:3 3:4 | 4:1.5 3:0.5 2:4 -:2 | 1:5 -:3`,
          gui: `-:8 | -:8 | -:8 | -:5 1 2 3 | -:8 | -:8 | -:8 | -:8`,
          groove: ['arpejo', 'lento'],
          dyn: [0.42, 0.56],
        },
      },
      intro: [],
      // A terceira tocha antes dos 50 s; o Eco vem depois dela, como escuro que fecha de novo.
      form: ['Breu', 'Tocha', 'Luz', 'Eco'],
    },
    // Salão dos Casulos: valsa de pêndulo; a melodia sobe e desce no fio como eles.
    cocoons: {
      transpose: -2,
      tempo: 1.12,
      meter: 3,
      sections: {
        Embalo: {
          chords: '1 1 4 4 5M 5M 1 5M 6 3M b2M 4 1 5M 1 1',
          lead: `1:0.5 7,:0.5 1 b2 5:2 4 | 3:4 -:2 | 4:0.5 3:0.5 4 5 1':2 6 | 4:4 -:2 | -:1 5 4 2:2 7, | 2:2 4 5:3 | 5 3 1 3:3 | 2:4 -:2
            | 1':3 b7 6:2 | 5:3 b7 5:2 | 6:3 5 4:2 | 4:2 6 1':2 - | 3':3 2' 1':2 | 7:2 5 4 2:2 | 1:0.5 7,:0.5 1 2 3:2 2 | 1:4 -:2`,
          leadAlt: `1:0.5 7,:0.5 1 b2 5:2 4 | 3:4 -:2 | 6:0.5 5:0.5 4 5 1':3 | 6:4 -:2
            | 7:2 5 4 2:2 | -:1 5 4 2 7,:2 | 1 3 5 1':3 | 7:2 5:2 -:2
            | 3':2 1':2 6:2 | b7:3 5 3:2 | 4 6 b2' 6:3 | 4:0.5 5:0.5 6 4 1':2 -
            | 5:3 4 3:2 | 2:2 4 5 7,:2 | 1:0.5 7,:0.5 1 2 3:2 2 | 1:4 -:2`,
          groove: 'valsa',
          dyn: 0.5,
        },
        Pendulo: {
          chords: '1 b2M 1 b2M 6 b7M 5M 5M',
          lead: `1 3 5 1':3 | b2' 6 4 b2:3 | 1 3 5 3':3 | 4' b2' 6 4:2 - | 3':2 1' 6:3 | 2':2 b7 4:3 | 7 5 4 2:3 | 5,:4 -:2`,
          groove: ['lento', 'campanella'],
          dyn: [0.62, 0.84],
        },
        // O violão vira a valsa do avesso, com o baixo descendo; a ocarina só suspira.
        Fios: {
          chords: '6 3M.5 4 1.3 6 b2M 5M 5M.7',
          lead: `-:6 | -:6 | -:6 | -:2 5 4 3:2 | -:6 | -:6 | -:6 | -:4 2 7,`,
          gui: `3':4 1':2 | b7:3 5:3 | 6:2 1':2 4':2 | 3':4 -:2 | 6:2 1':2 3':2 | 4':3 b2':3 | 2':3 1' 7:2 | 5:4 -:2`,
          groove: 'campanella',
          dyn: 0.3,
        },
        Embalo2: {
          chords: '1 1 4 4 5M 5M 1 5M 6 3M b2M 4 1 5M 1 1',
          lead: `1:0.5 7,:0.5 1 b2 5:2 4 | ^3:4 -:2 | 4:0.5 3:0.5 4 6 1':2 6 | 4:3 5 4 3 | 5:2 4 2:2 7, | 2 4 5 7:3 | 5 3 1 3:3 | 2:4 -:2
            | 1':3 b7 6:2 | 5:3 b7 5:2 | 6:3 5 4:2 | 4:2 6 1':2 - | ^3':3 2' 1':2 | 7:2 5 4 2:2 | 1:0.5 7,:0.5 1 2 3:2 2 | 1:4 -:2`,
          leadAlt: `1:0.5 7,:0.5 1 b2 5:2 4 | ^3:4 -:2 | 6:0.5 5:0.5 6 1' 6:2 4 | ^4:2 5 6:2 -
            | 5:2 4 2:2 7, | 2 4 5 7:3 | 3 5 1' 5:3 | 7:2 2':2 -:2
            | 1':3 b7 6:2 | 5:3 b7 5:2 | 6 4 b2 b2':3 | 4 5 6 1':2 -
            | ^3':3 2' 1':2 | 7:2 5 4 2:2 | 1:0.5 7,:0.5 1 2 3:2 2 | 1:4 -:2`,
          lead2: 'sextas',
          groove: ['valsa', 'tremolo'],
          dyn: 0.75,
        },
      },
      intro: [],
      form: ['Embalo', 'Pendulo', 'Fios', 'Embalo2'],
    },
    // Tiro na Teia: nota repetida feito gatilho, galope, e o refrão aberto em sextas.
    webgun: {
      transpose: 2,
      tempo: 1.2,
      sections: {
        Tiro: {
          chords: '1 1 b2M 1 1 6 b2M 5M',
          lead: `1 1 1 5:2 4 3 2 | 1:3 1:3 5,:2 | b2 b2 b2 6:2 5 4 b2 | 1:3 5:3 -:2
            | 1 1 1 1':2 b7 6 5 | 6:3 3:3 1':2 | b2':2 1' b2' 6:2 5 4 | 5:3 7:3 -:2`,
          leadAlt: `1 1 1 5:2 4 3 2 | 1:3 1:3 5,:2 | 4 4 4 b2':2 1' 6 4 | 5:1.5 4:0.5 3:4 -:2
            | 1 1 1 5:2 1':2 5 | 6 6 6 3:2 1':2 6 | b2' b2' b2' 6:2 5 4 b2 | 2 4:2 5:3 -:2`,
          gui: `-:8 | -:8 | -:8 | -:6 1:0.5 1:0.5 1 | -:8 | -:8 | -:8 | -:6 5,:0.5 5,:0.5 7,`,
          groove: ['galope', 'pedal'],
          dyn: 0.8,
          golpe: 'X..x..x.',
        },
        Onda: {
          chords: '1 b7M 6 5M 4 1 b2M 5M',
          lead: `5:1.5 1':1.5 7 1':2 5:2 | 4:1.5 b7:1.5 6 b7:2 2:2 | 3:1.5 6:1.5 5 6:2 3:2 | 7:3 5 4:2 2 -
            | 6:1.5 5:0.5 4 6 1':3 6 | 5:1.5 4:0.5 5 7 1':4 | 4:2 6 b2':3 1' 6 | 7:3 5 4 2 -:2`,
          leadAlt: `5:1.5 1':1.5 7 1':2 5:2 | 4:1.5 b7:1.5 6 b7:2 2:2 | 1':2 6:1.5 5:1.5 3:3 | 2 4 5 7:3 -:2
            | 1':1.5 7:0.5 1' 6 4:2 1':2 | -:1 5 4 5 1':2 3:2 | 6:1.5 1':0.5 b2':3 6 4:2 | 7:3 5 4 2 -:2`,
          lead2: 'sextas',
          groove: 'rasgueado',
          dyn: 0.95,
          golpe: 'X..X..x.',
        },
        Recarga: { chords: '1 b2M.1 1 5M.1', lead: '', groove: 'pedal', dyn: [0.25, 0.6], golpe: 'x...x.xx' },
      },
      intro: [],
      form: ['Tiro', 'A', 'Onda', 'Recarga', 'Tiro', 'A2', 'Onda'],
      grooves: { A: 'galope', A2: 'galope' },
    },
    // Ninho dos Príncipes: o voo (1 5 1') é do Morcego, o zumbido cromático é da Abelha; na Coroa, juntos.
    princes: {
      tempo: 1.14,
      sections: {
        Morcego: {
          chords: '1 6 b7M 1 4 1 b2M 5M',
          lead: `1:3 5:3 1':2 | 1':1.5 7:0.5 1' b7 6:4 | b7:3 4:3 b7:2 | 5 4 3:4 -:2
            | 4:3 1':3 3':2 | 1' 7 1' 5 3:4 | b2':3 6:3 4:2 | 5 4 2 7, 5:2 -:2`,
          leadAlt: `1:3 5:3 1':2 | 1':1.5 7:0.5 1' b7 6:4 | 2':3 b7:3 4:2 | 5:1.5 4:0.5 3:4 -:2
            | 4:3 1':3 6:2 | 5 4 5 1' 3':4 | b2':1.5 1':0.5 6:4 4:2 | 7,:2 2 4 5:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5, 7,`,
          groove: 'galope',
          dyn: 0.7,
        },
        Abelha: {
          chords: '1 1 4 4 6 b7M b2M 5M',
          lead: `5:0.5 #4:0.5 5:0.5 6:0.5 5:2 3 5 1':2 | 5:0.5 #4:0.5 5:0.5 6:0.5 5 4 3:2 1:2 | 1':0.5 7:0.5 1':0.5 b2':0.5 1':2 6 4 1':2 | 1':0.5 7:0.5 1':0.5 b2':0.5 1' 6 4:2 -:2
            | -:2 1' 6:3 3:2 | b7:3 4:3 2:2 | b2':1.5 1':0.5 6 5 4:2 b2:2 | 7, 2 4 5 7:4`,
          leadAlt: `5:0.5 #4:0.5 5:0.5 6:0.5 5:2 3 5 1':2 | 5:0.5 #4:0.5 5:0.5 6:0.5 5 4 3:2 1:2 | 6:0.5 5:0.5 6:0.5 b7:0.5 6:2 4 6 1':2 | 4:0.5 3:0.5 4:0.5 5:0.5 4 6 1':2 -:2
            | 3':3 1':3 6:2 | b7:2 2':2 b7:2 4:2 | 6:1.5 5:0.5 4 6 b2':2 1' 6 | 7, 2 4 5 7:4`,
          groove: ['tremolo', 'campanella'],
          dyn: [0.66, 0.84],
        },
        Coroa: {
          chords: '1 b7M 6 5M 1 4 b2M/5M 1',
          lead: `1:3 5:3 1':2 | b7:3 4:3 2':2 | 1':3 6 3':4 | 2':2 1' 7 5:4
            | 1':3 5:3 3':2 | 1':2 6 4 1':4 | b2':3 6 7:2 2':2 | 1':6 -:2`,
          leadAlt: `1:3 5:3 1':2 | b7:3 4:3 2':2 | 1':2 3':3 1' 6:2 | 2':1.5 1':0.5 7 5 7:4
            | 1':3 5:3 3':2 | 4 6 1' b2' 1':4 | 4 6 b2':2 7:2 2':2 | 1':6 -:2`,
          lead2Alt: `-:2 1:1.5 7,:0.5 1 b2 5:2 | -:2 2:1.5 1:0.5 2 1 b7,:2 | 3:3 1 3:4 | 5:2 5 2 5:4
            | -:2 1:1.5 7,:0.5 1 b2 5:2 | 1:2 4 4 6:4 | b2:2 6:2 5:2 7:2 | 5:6 -:2`,
          // Por baixo do voo, o motivo da aranha entra dois tempos depois.
          lead2: `-:2 1:1.5 7,:0.5 1 b2 5:2 | -:2 2:1.5 1:0.5 2 1 b7,:2 | 3:3 1 6:4 | 7:2 5 4 2:4
            | -:2 1:1.5 7,:0.5 1 b2 5:2 | 4:2 4 1 6:4 | 4:3 4 5:2 7:2 | 5:6 -:2`,
          groove: 'rasgueado',
          dyn: 1,
          golpe: 'X..x..x.',
        },
        // Virada: as asas batem e a volta decola.
        Asas: { chords: '1 b2M.1 1 5M.1', lead: '', groove: ['pedal', 'rasgueado'], dyn: [0.4, 0.7], golpe: 'X.....xx' },
      },
      // Cada irmão se apresenta e a Coroa junta os dois aos 35 s; depois dela o salão esvazia.
      intro: [],
      form: ['Morcego', 'Abelha', 'Coroa', 'C', 'A', 'Asas'],
      grooves: { A: 'galope', C: ['respiro', 'lento'] },
    },
    // Câmara dos Ovos: acalanto grave e morno; cascas que estalam; a aranha embala os filhotes.
    eggs: {
      transpose: 5,
      tempo: 0.9,
      mode: DORIAN,
      sections: {
        Ninho: {
          chords: '1 4.1 1 7.4 3 4 5M.#7 1',
          lead: `5:3 3 5:3 - | 6:3 4 6:3 - | 5:1.5 4:0.5 5 7 1':3 5 | 4:5 -:3 | -:1 5:2 7 3':4 | 1':3 6 4:4 | 2':2 #7 5 4:2 2:2 | 1:5 -:3`,
          leadAlt: `5:3 3 5:3 - | 6:3 4 6:3 - | 5:1.5 4:0.5 5 7 3':3 1' | 7:2 5 4:3 -:2
            | 3:3 5 7:4 | 6 1':3 6:2 4:2 | 5:1.5 4:0.5 3 4 2:2 #7,:2 | 1:5 -:3`,
          gui: `-:8 | -:8 | -:8 | -:6 5, 4, | -:8 | -:8 | -:8 | -:8`,
          groove: 'arpejo',
          dyn: [0.28, 0.4],
        },
        Casca: {
          chords: '1 b6M 1 b6M 4 1 5M 5M',
          lead: `1':0.5 1':0.5 5 -:2 1':0.5 1':0.5 3' -:2 | 3':0.5 3':0.5 1' -:2 b6:2 -:2 | 5:0.5 5:0.5 3 -:2 5:0.5 5:0.5 1' -:2 | 1':2 b6:2 3:2 -:2
            | 4:3 6 1':4 | 5:3 4 3:4 | 2 4 5 #7 2':3 - | 5:4 -:4`,
          groove: ['respiro', 'alternado'],
          dyn: 0.2,
          golpe: '...x.... .......x',
        },
        Mae: {
          chords: '1 b6M 4m 5M 1 b2M 1/5M 1',
          lead: `1:1.5 #7,:0.5 1 b2 5:3 4 | 3:1.5 2:0.5 3 4 b6:3 5 | 4:1.5 5:0.5 4 3 2:2 1:2 | #7,:2 2 5:3 -:2
            | 1:1.5 #7,:0.5 1 b2 5:2 1':2 | b2':1.5 1':0.5 b6 5 4:4 | 3:1.5 4:0.5 3 2 #7,:2 2:2 | 1:5 -:3`,
          leadAlt: `1:1.5 #7,:0.5 1 b2 5:3 4 | 3:1.5 2:0.5 3 4 b6:3 5 | b6:3 5 4:2 1:2 | #7,:1.5 2:0.5 4 2 5:2 -:2
            | -:1 1 #7, 1 5:3 3 | 4:1.5 5:0.5 b6 b2' b6:4 | 5 3:2 1 2:2 #7,:2 | 1:5 -:3`,
          gui: `-:8 | -:8 | -:8 | -:6 5, #7, | -:8 | -:8 | -:8 | -:8`,
          groove: 'campanella',
          dyn: [0.34, 0.5],
        },
        Ninho2: {
          chords: '1 4.1 1 7.4 b6M 7M 5M 1M',
          lead: `5:3 3 5:3 - | 6:3 4 6:3 - | 5:1.5 4:0.5 5 7 1':3 5 | 4:2 5 4 2:3 - | b6:2 1':2 3':4 | 4':2 3' 2' 7:2 4:2 | 2':2 #7 5 4:2 2:2 | 1:5 -:3`,
          leadAlt: `5:3 3 5:3 - | 6:3 4 6:3 - | 5:1.5 7:0.5 1' 7 5:2 3:2 | 7:2 5 4 2:3 -
            | -:1 b6 1' 3' 1':4 | 2':1.5 3':0.5 4':3 2' 7:2 | 5:1.5 4:0.5 5 #7 2':3 4 | 1:5 -:3`,
          lead2: 'tercas',
          groove: ['arpejo', 'lento'],
          dyn: [0.42, 0.6],
        },
      },
      intro: [],
      form: ['Ninho', 'Casca', 'Mae', 'Ninho2'],
    },
    // Covil da Rainha: o motivo aumentado, em passo de cortejo; o veneno rasteja e a coroa explode.
    queen: {
      transpose: -4,
      tempo: 0.97,
      sections: {
        Passos: { chords: '1 b2M.1 1 5M.1', lead: '', groove: ['marcha', 'pedal'], dyn: 0.4, golpe: 'X...X.xx' },
        Trono: {
          chords: '1 1 6 6 4 1 b2M 5M',
          lead: `1:3 7, 1:2 b2:2 | ^5:5 4 3:2 | 3:3 2 3:2 4:2 | ^1':5 b7 6 - | -:1 4:2 5 6:2 1':2 | ^3':5 2' 1':2 | b2':3 1' 6 5 4:2 | 7,:2 2 4 5:2 -:2`,
          leadAlt: `1:3 7, 1:2 b2:2 | ^5:5 4 3:2 | 3:1.5 4:0.5 5:2 6:4 | 1' b7 1' 3':3 1' -
            | 6:3 5 4 6:3 | ^5:4 3':2 1':2 | b2' 4':3 b2':2 6:2 | 5:1.5 4:0.5 2:2 7,:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5,:0.5 5,:0.5 7,`,
          groove: ['marcha', 'rasgueado'],
          dyn: 0.8,
          golpe: 'X...x...',
        },
        // O veneno é o baixo: o motivo da aranha em quatro notas que apertam, e a melodia se alonga por cima. Para no ar
        // (sensível e silêncio), e o tema cai em cima.
        Veneno: {
          chords: '1 b2M.1 1 b2M.1 4 b2M 5M 5M',
          lead: `-:8 | b2:5 3 4:2 | 5:5 4 3:2 | 4:3 b2:3 -:2 | 6:5 5 4:2 | b2':4 6:4 | 7:4 5:2 2:2 | 7,:2 -:6`,
          leadAlt: `-:8 | b2:5 3 4:2 | 3:5 2 1:2 | 6:3 4:3 -:2
            | 1':5 6 4:2 | 6:4 b2':4 | 2':4 7:2 5:2 | 7,:2 -:6`,
          gui: `1:2 7,:2 1:2 b2:2 | 1:2 7,:2 1:2 b2:2 | 1:2 7,:2 1:2 b2:2 | 1:2 7,:2 1:2 b2:2
            | 4 3 4 5 4 3 4 5 | b2 1 b2 3 b2 1 b2 3 | 5, #4, 5, 6, 5, #4, 5, 6, | 5,:0.5 #4,:0.5 5,:0.5 6,:0.5 5,:2 -:4`,
          groove: ['lento', 'respiro'],
          dyn: [0.3, 0.56],
        },
        Coroada: {
          chords: '1 b7M 6 5M 4 1 b2M/5M 1',
          lead: `1' 2' 3':2 1':2 5:2 | 2':3 1' b7:2 4:2 | 1':3 b7 6:2 3:2 | 7:1.5 6:0.5 5 4 5:4
            | 4:1.5 3:0.5 4 5 1':3 6 | 1':1.5 7:0.5 1' b2' 5':3 4' | 4':2 b2' 6 7:2 2':2 | 1':6 -:2`,
          lead2: 'sextas',
          groove: 'rasgueado',
          dyn: 1,
          golpe: 'X..X..x.',
        },
      },
      intro: ['Passos'],
      form: ['Trono', 'Veneno', 'A2', 'Coroada', 'C'],
      grooves: { C: ['lento', 'marcha'] },
    },
    // Sonho das Teias: o aceno torto do Xamã Hex (5 4 3 7) passa no meio do TetoVivo. Cânone, a segunda ocarina repete o que a primeira esqueceu.
    p_teias: {
      transpose: 3,
      tempo: 0.88,
      sections: {
        Sonho: {
          chords: '1 1 b2M b2M 6 4 5M 1',
          lead: `5:1.5 #4:0.5 5 6 1':4 | -:4 3':2 1':2 | b2':3 1' 6:4 | -:8 | 3':1.5 2':0.5 3' 1' 6:4 | 4:5 -:3 | 2':3 1' 7:2 5:2 | 1':5 -:3`,
          leadAlt: `5:1.5 #4:0.5 5 6 1':4 | -:4 3':2 1':2 | b2':2 3' b2' 6:4 | -:8
            | 3':1.5 2':0.5 3' 1' 6:4 | 4:5 -:3 | 2':2 4' 2' 7:2 5:2 | 1':5 -:3`,
          lead2: `-:8 | 5:1.5 #4:0.5 5 6 3:4 | -:4 4:2 b2:2 | 6:3 5 4:4 | -:4 3:4 | -:2 6:2 1':4 | -:4 5:2 2:2 | -:2 5:1.5 #4:0.5 5:4`,
          groove: ['lento', 'respiro'],
          dyn: 0.25,
        },
        TetoVivo: {
          chords: '6 3M.5 b7M.4 1/5M 67M 3M b2M 5M',
          lead: `3:2 1':3 b7 6:2 | 5:5 -:3 | 4:2 2':3 1' b7:2 | 5':3 4' 3' 7:2 - | -:2 1':2 3':2 1':2 | b7:3 5 3':4 | 4':2 b2' 6 4:4 | 2:2 4 5 7:3 -`,
          leadAlt: `3:2 1':3 b7 6:2 | 5:5 -:3 | 4:2 b7:2 2':4 | 5':3 4' 3' 7:2 -
            | -:1 6 1' 3' 1':2 3:2 | 5:1.5 b7:0.5 3':4 b7:2 | b2':1.5 1':0.5 6 b2' 4':4 | 2':2 7 5 4:3 -`,
          groove: 'campanella',
          dyn: [0.32, 0.45],
        },
        // Aqui as duas vozes moram na mesma oitava: o violão canta meio compasso e cala para a ocarina.
        C: {
          chords: '1 b2M 4 1 6 b2M 5M 5M',
          lead: `-:8 | -:4 6:1.5 5:0.5 4:2 | -:8 | -:4 5 4 3:2 | -:8 | -:4 4:1.5 3:0.5 b2:2 | -:8 | -:4 4 2:3`,
          leadAlt: `-:8 | -:4 6:1.5 5:0.5 4:2 | -:8 | -:5 3 4 5 | -:8 | -:4 6:2 4:2 | -:8 | -:4 5 4 2:2`,
          gui: `1':1.5 7:0.5 1' b2' 5':4 | 4':3 b2' -:4 | 4':1.5 3':0.5 2' 1' 6:4 | 3':3 2' -:4
            | 6:1.5 5:0.5 6 1' 3':4 | 4':3 3' -:4 | 7:2 1' 2' 4':3 3' | 2':4 -:4`,
          groove: 'respiro',
          dyn: 0.25,
        },
      },
      intro: [],
      form: ['Sonho', 'TetoVivo', 'C'],
    },
    // Masmorra: o labirinto gira no ciclo das quintas e sempre volta ao mesmo salão.
    dungeon: {
      transpose: 1,
      tempo: 1.04,
      sections: {
        Labirinto: {
          chords: '1 4 b7M 3M 6 b2M 5M 1',
          lead: `5:3 1 3 4 5:2 | 4:3 1 2 3 4:2 | 4:3 b7, 2 3 4:2 | 3:3 b7, 1 2 3 -
            | -:1 2 3 4 6:3 5 | 4:1.5 3:0.5 4 6 b2':3 1' | 7:2 5 4 2:2 4:2 | 3 2 1:4 -:2`,
          leadAlt: `5:3 1 3 4 5:2 | 4:3 1 2 3 4:2 | b7 4:3 2 4 b7:2 | 5:1.5 b7:0.5 5 3 b7,:3 -
            | 6:1.5 5:0.5 6 1' 6:2 3:2 | 4 6:2 4 b2':2 6:2 | 5 7:2 5 4:2 2:2 | 1:6 -:2`,
          groove: ['alternado', 'sincopa'],
          dyn: 0.6,
          golpe: 'X.....x.',
        },
        // Porta: o gesto das masmorras (salto ao b6, cai no 5) e um compasso calado, que o violão responde.
        Porta: {
          chords: '6.1/1 1 b2M.1 5M 6.1/1 1.3 b2M 5M',
          lead: `1 6:3 5:2 -:2 | -:8 | 4:1.5 5:0.5 6 b2' 6:2 4:2 | 5:4 -:4
            | 1 6:3 5:2 -:2 | -:8 | 4 6:2 b2':3 1' 6 | 7 5:2 4 2:2 -:2`,
          leadAlt: `1 6:3 5:2 -:2 | -:8 | b2':1.5 1':0.5 6 4 6:2 4:2 | 7:2 5:2 -:4
            | 1 6:3 5:2 -:2 | -:8 | 6 4:2 6:3 5 4 | 5:1.5 4:0.5 2 4 7,:2 -:2`,
          gui: `-:8 | -:1 5 4 3 1:4 | -:8 | -:5 2 4 7, | -:8 | -:1 5 4 3 b2:2 3:2 | -:8 | -:6 5, 7,`,
          groove: ['respiro', 'respiro', 'pedal', 'respiro'],
          dyn: [0.35, 0.6],
          golpe: 'X....... ......xx',
        },
      },
      intro: [],
      form: ['Porta', 'A', 'A2', 'Labirinto', 'C'],
      grooves: { C: 'respiro' },
    },
  },
};
