import { AEOLIAN, DORIAN, PHRYGIAN, type Theme } from '../score';

/**
 * Minas dos Goblins: marcha manca e malandra em dó dórico. O motivo é um passo pontuado que tropeça
 * (1 . 2 3 5), um buraco no 3º tempo, onde a picareta (golpe) bate, e uma queda matreira.
 * A sensível #4 é a piscadela do goblin. Nas fases, o motivo aparece escurecido, em maior, em cânone...
 */
export const MINAS: Theme = {
  meter: 4,
  bpm: 104,
  root: 48,
  mode: DORIAN,
  sections: {
    // Só picaretas e violão: a turma chegando para o turno.
    P: { chords: '1 1 4 5M', lead: '', groove: 'marcha', dyn: 0.4, golpe: 'X...x..x X...x.xx' },
    // Tema: a marcha manca.
    A: {
      chords: '1 1 4 5M 1 7 4/5M 1',
      lead: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 1:1.5 2:0.5 3 5 -:1 6 5:2 | 4:1.5 5:0.5 6:3 5:1 4:2 | 5:3 #4:1 5:2 -:2
        | 5:1.5 6:0.5 7 1' -:1 7 5:2 | 7:3 6:1 4:2 2:2 | 4:1.5 3:0.5 1:2 2 1 #7,:2 | 1:3 5,:1 1:2 -:2`,
      leadAlt: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 1:1.5 2:0.5 3 5 -:1 6 5:2 | 1':1.5 6:0.5 4 6 -:1 5 4:2 | #7,:1.5 2:0.5 4:2 5:2 -:2
        | -:1 5 6 7 1':2 5:2 | 4:1.5 5:0.5 7:2 6 4 2:2 | 6 5 4 1 2:2 #7,:2 | 1:3 5,:1 1:2 -:2`,
      gui: `-:8 | -:8 | -:8 | -:6 5, #7, | -:8 | -:8 | -:8 | -:6 5 #4`,
      groove: 'marcha', dyn: 0.6, golpe: 'X...x... X...x..x',
    },
    // A volta do tema, com o bando todo (2ª voz) e subindo mais alto.
    A2: {
      chords: '1 1 4 5m 3 7 b2M/5M 1',
      lead: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 3:1.5 4:0.5 5 1' -:1 7 5:2 | 6 1':2 6 4:1.5 5:0.5 6:2 | 5:2 2':3 7:1 -:2
        | 3':3 2':1 7:2 5:2 | 4:1.5 5:0.5 7 6 4:2 2:2 | 4:1.5 5:0.5 b6:2 5 4 2:2 | 1:3 -:1 5, 1:2 -:1`,
      leadAlt: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 3:1.5 4:0.5 5 1' -:1 7 5:2 | 4 6:2 4 1':1.5 6:0.5 4:2 | 7:2 5:2 2:2 -:2
        | 5:1.5 7:0.5 3':3 2' 7:2 | 2' 7 5 7 4:2 2:2 | b2:1.5 4:0.5 b6:2 5 4 #7,:2 | 1:4 -:4`,
      lead2: 'tercas', groove: 'sincopa', dyn: [0.7, 0.86], golpe: 'X...x... X...x.x.',
    },
    // Cobiça: nas pontas dos pés, 3+3+2, a escada de quem espia o ouro.
    B: {
      chords: 'b6M 3.5 4 1.3 b6M 7 4 5M',
      lead: `3:3 2:3 1:2 | 5:3 4:3 3:2 | 6:3 5:3 4:2 | 5:6 -:2
        | -:1 1':2 b6:3 5:2 | 4:1.5 5:0.5 7:4 5 4 | 6:3 4:3 1:2 | 2:4 #7,:2 -:2`,
      leadAlt: `3:3 2:3 1:2 | 5:3 4:3 3:2 | 4:3 5:3 6:2 | 1':3 5:3 -:2
        | -:2 3:3 b6:3 | 7:3 5:3 4:2 | 6:3 1':3 6:2 | 5:2 4 2 #7,:2 -:2`,
      gui: `-:8 | -:8 | -:8 | -:6 4 5 | -:8 | -:8 | -:8 | -:8`,
      groove: 'alternado', dyn: 0.35,
    },
    // Fundo da mina: martelada na mesma nota e o acorde torto (b2). Duas marteladas e dois buracos: no buraco quem
    // responde é o acompanhamento, sempre no mesmo lugar.
    C: {
      chords: '1 b2M.1 1 7.1 4 b6M 5M 5M',
      lead: `1 1 -:1 1 3 1 -:2 | -:8 | 1 1 -:1 1 5 3 -:2 | -:8
        | 4 4 -:1 4 6 4 -:2 | 1':3 7:1 b6:2 5:2 | 5:2 #4 5 2:4 | 5, #7, 2 4 5:3 -`,
      leadAlt: `1 1 -:1 1 3 1 -:2 | -:8 | 5 5 -:1 5 4 3 -:2 | -:8
        | 6 6 -:1 6 1' 6 -:2 | b6:1.5 5:0.5 3:4 1:2 | 2 4 5 4 #7,:4 | 2 4 5 #7 5:3 -`,
      gui: `-:8 | -:2 4':2 3' b2' 1':2 | -:8 | -:2 4':2 2' 1' 7:2 | -:8 | -:8 | -:8 | -:8`,
      groove: 'pedal', dyn: 0.7, golpe: 'X.x...xx X.....x.',
    },
  },
  intro: ['P'],
  form: ['A', 'A2', 'B', 'A', 'C', 'A2'],
  levels: {
    // Boca da Mina: a ocarina chama no escuro e o eco responde; poeira cai em escadinha e a pedra bate.
    mineentry: {
      sections: {
        Boca: {
          chords: '1 1 4 1 b6M 3 5M 5M',
          lead: `1:1.5 2:0.5 3 5 -:4 | 5:3 4:1 3:4 | 4:1.5 5:0.5 6 1' -:4 | 5:6 -:2
            | 1':3 7:1 b6:4 | 5:3 4:1 3:4 | 2:3 3:1 4:2 2:2 | 5:4 -:4`,
          lead2: `-:4 1:1.5 2:0.5 3 5 | -:5 5 1:2 | -:4 4:1.5 5:0.5 6 1' | -:4 3:4
            | -:4 3:4 | -:4 7,:4 | -:8 | -:4 5:1.5 #4:0.5 5:2`,
          groove: ['respiro', 'lento'], dyn: 0.25,
        },
        Poeira: {
          chords: '1 7 b6M 5m 1 7 4/5M 1',
          lead: `1' 7 5 4 3:2 -:2 | 7 6 4 3 2:2 -:2 | b6 5 3 2 1:2 -:2 | 2:1.5 3:0.5 5:4 -:2
            | -:1 7 5 7 1':2 5:2 | 4:1.5 5:0.5 7:3 6:1 4:2 | 6 5 4 1 2:2 #7,:2 | 1:3 5,:1 1:2 -:2`,
          leadAlt: `1' 7 5 4 3:2 -:2 | 7 6 4 3 2:2 -:2 | 3 5 b6 5 3:2 -:2 | 5:1.5 4:0.5 2:4 -:2
            | -:1 1' 7 5 1':2 5:2 | 7:1.5 5:0.5 4:2 2 4 2:2 | 1 4 6 4 5:2 2:2 | 1:3 5,:1 1:2 -:2`,
          gui: `-:6 3 1 | -:6 4 2 | -:6 3 1 | -:8 | -:8 | -:8 | -:8 | -:8`,
          groove: 'alternado', dyn: 0.55, golpe: 'x.....X.',
        },
      },
      intro: ['Boca'],
      form: ['A', 'A2', 'Poeira', 'B', 'A', 'Boca', 'C', 'A2'],
    },
    // Mina de Ouro (tiro): galope, notas em rajada e um canto largo por cima do rasgueado.
    gun2: {
      transpose: 2, tempo: 1.18,
      sections: {
        Tiro: {
          chords: '1 1 7 1 1 3 4 5M',
          lead: `1 1 3 1 5:2 -:1 5 | 5 5 6 5 3:2 -:1 3 | 4 4 5 4 2:3 7,:1 | 1:1.5 2:0.5 3:2 5:2 -:2
            | 1 1 3 1 5:2 -:1 5 | 7 7 1' 7 5:2 -:1 5 | 6 6 1' 6 4:3 6:1 | 5:2 4 2 5:3 -`,
          leadAlt: `1 1 3 1 5:2 -:1 5 | 5 5 6 5 3:2 -:1 3 | 7 7 1' 7 4:2 -:1 2 | 3:1.5 4:0.5 5:2 1:2 -:2
            | 1 1 3 1 5 7 1':2 | 5 5 6 5 3:2 -:1 5 | 4 4 5 4 6:3 1' | #7:2 5 4 5:2 -:2`,
          groove: 'galope', dyn: 0.8, golpe: 'X..x..x.',
        },
        Rajada: {
          chords: 'b6M 7 1 1 b6M 7 4 5M',
          lead: `3:3 5:3 1':2 | 7:2 2':3 1':1 4:2 | 5:6 4 3 | 5:3 3:3 1 -
            | -:1 3 b6 1' 3':2 1':2 | 2':2 1' 7 4:4 | 1':3 6:3 4:2 | 5:3 #7:3 5 -`,
          leadAlt: `3:3 5:3 1':2 | 7:2 2':3 1':1 4:2 | 1':4 5:3 - | 3 4 5:3 3 -:2
            | -:2 3':2 1':2 b6:2 | 7:3 2':3 4:2 | 6:2 5 4 1':4 | 2':2 #7:2 5:3 -`,
          groove: 'rasgueado', dyn: [0.88, 1], golpe: 'X..X..X. X..X.xxx',
        },
      },
      intro: [],
      form: ['Tiro', 'A2', 'Rajada', 'C', 'Tiro', 'B', 'A', 'Rajada'],
      grooves: { A: 'galope', A2: 'galope', B: 'tremolo' },
    },
    // Desabamento: tudo despenca (melodia e baixo descem juntos), corrida, e um silêncio de poeira no meio.
    cavein: {
      transpose: -1, tempo: 1.12,
      sections: {
        // Primeiro despenca por degraus; na segunda vez, o baixo escorre de meio em meio tom (1 #7 b7 6 b6 5).
        Queda: {
          chords: '1 7 b6M 5M 1 5M.#7 7/4.6 b6M/5M',
          lead: `1':2 7 5 4 3 1:2 | 7:2 6 4 3 2 7,:2 | b6:2 5 3 2 1 3:2 | 2:3 #7,:1 2:2 5 -:1
            | 1' -:1 1' 7 5:2 3:2 | #7 -:1 #7 5 2:2 4:2 | 7 -:1 7 4 6:2 4:2 | b6 5 3 1 #7,:3 -:1`,
          leadAlt: `1':2 7 5 4 3 1:2 | 7:2 6 4 3 2 7,:2 | 3:1.5 5:0.5 b6:2 5 3 1:2 | #7,:2 2 4 5:3 -
            | 1' -:1 1' 7 5:2 3:2 | 5 -:1 5 4 2:2 4:2 | 2' -:1 2' 7 1':2 6:2 | b6 5 b6 1' 5:3 -`,
          groove: 'pedal', dyn: 0.8, golpe: 'X......X X..x..X.',
        },
        Corre: {
          chords: '1 4 1 4 3 7 4/5M 1',
          lead: `1' 5 1':1.5 7:0.5 5:2 3:2 | 4 1 4:1.5 5:0.5 6:4 | 1 5, 1:1.5 2:0.5 3:2 5:2 | 6 4 6:1.5 5:0.5 4:3 -:1
            | -:1 5:2 7:3 3':2 | 2':3 7:3 4:2 | 6:1.5 5:0.5 4:2 2 4 2:2 | 1:2 -:1 5, 1:2 -:2`,
          leadAlt: `1' 5 1':1.5 7:0.5 5:2 3:2 | 4 1 4:1.5 5:0.5 6:4 | 3 1 3:1.5 4:0.5 5:2 1':2 | 6 4 1':1.5 6:0.5 4:3 -
            | 7:3 5:3 3':2 | 2':2 4':3 2' 7:2 | 6:1.5 5:0.5 4:2 5 4 2:2 | 1:4 -:4`,
          groove: 'galope', dyn: [0.82, 1], golpe: 'X..x..x.',
        },
        Escombro: {
          chords: '1 b2M 1 5M',
          lead: '1:4 -:4 | b2:3 1:1 b2:2 -:2 | 1:2 -:1 1 3:2 -:2 | 2:2 4:2 5:2 -:2',
          groove: 'tremolo', dyn: 0.15, golpe: '......x. ....x..x',
        },
      },
      intro: [],
      form: ['Queda', 'A', 'Corre', 'Escombro', 'Queda', 'B', 'Corre', 'A2'],
      grooves: { A: 'galope', B: 'tremolo', A2: 'rasgueado' },
    },
    // Galeria Escura: quase silêncio e picareta longe; cada tocha acende um pedaço do motivo, até a chama.
    darkmine: {
      transpose: -3, tempo: 0.85, mode: AEOLIAN,
      sections: {
        Breu: {
          chords: '1 1 4 1 6 b2M 5M 1',
          lead: '1:3 2:1 3:4 | 5:6 -:2 | 4:3 3:1 1:4 | -:8 | 1:3 2:1 3:4 | 4:4 b2:4 | 2:6 -:2 | 1:6 -:2',
          leadAlt: `1:3 2:1 3:4 | 5:6 -:2 | -:8 | -:4 1:2 3:2
            | 1:3 2:1 3:4 | -:8 | 2:6 -:2 | 1:6 -:2`,
          groove: 'respiro', dyn: 0.12, golpe: '........ ........ ........ x..x....',
        },
        Faisca: {
          chords: '3 7 4 1 6 3 4 5M',
          lead: `3:1.5 4:0.5 5:4 -:2 | 2:1.5 3:0.5 4:4 -:2 | 4:1.5 5:0.5 6:3 5:1 4:2 | 5:6 -:2
            | 6:1.5 7:0.5 1':4 -:2 | 5:3 7:1 5:4 | 4:3 3:1 1:2 4:2 | 2:3 1:1 #7,:3 -:1`,
          leadAlt: `3:1.5 4:0.5 5:4 -:2 | 2:1.5 3:0.5 4:4 -:2 | 1' 6:3 4:3 - | 5:6 -:2
            | 3:1.5 4:0.5 6:4 -:2 | -:8 | 4:3 6 1':2 6:2 | 2:3 1:1 #7,:3 -:1`,
          gui: `-:8 | -:8 | -:8 | -:6 1 5, | -:8 | -:8 | -:8 | -:8`,
          groove: 'lento', dyn: 0.3,
        },
        Vulto: {
          chords: '1/b2M b2M 1 5M',
          lead: '1 -:2 1 b2:2 1:2 | b2 -:2 b2 4:2 b2:2 | 1 -:2 1 3:2 5:2 | 2:4 -:4',
          groove: 'pedal', dyn: 0.2, golpe: 'X....... ...X....',
        },
        Chama: {
          chords: '1 1 6 7 3 4 5M 1',
          lead: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 1:1.5 2:0.5 3 5 -:1 7 5:2 | 1':3 7:1 6:4 | 7:3 5:1 4:2 2 -:1
            | 5:1.5 7:0.5 3':4 2' 1' | 1':3 6:1 4:4 | 2:2 3 4 2:2 #7,:2 | 1:5 -:3`,
          leadAlt: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 1:1.5 2:0.5 3 5 -:1 7 5:2 | 1':2 6:3 5 3:2 | 4:1.5 5:0.5 7:2 4:3 -
            | -:1 3' 2' 7 5:2 3:2 | 6 1':3 4:4 | 2:1.5 3:0.5 4 5 2:2 #7,:2 | 1:5 -:3`,
          lead2: 'tercas', groove: 'arpejo', dyn: [0.5, 0.66],
        },
      },
      // A chama (o tema inteiro) chega em uns 45 s; depois o escuro fecha de novo, e fica pior.
      intro: [],
      form: ['Breu', 'Faisca', 'Chama', 'Breu', 'Vulto', 'Faisca'],
    },
    // Veio de Ouro (quebra-cabeça): o motivo sonha em mi bemol maior; martelo bate nas pausas. Leve.
    goldvein: {
      transpose: 3, tempo: 0.92,
      sections: {
        Veio: {
          chords: '3 7 1 4 3 7 4/7 3',
          lead: `5 7:3 -:1 5 3:2 | 4 7:3 -:1 4 2:2 | 3 5:3 -:1 1' 7 5 | 6:4 4:2 -:2
            | -:1 7:3 -:1 5 3:2 | 4 7:3 2':2 1' 7 | 6:2 1' 6 4:2 2:2 | 3:5 -:3`,
          leadAlt: `5 7:3 -:1 5 3:2 | 4 7:3 -:1 4 2:2 | 1' 5:3 -:1 3 1:2 | 4:2 6:2 4:2 -:2
            | 3 5:3 -:1 7 5:2 | 2' 7:3 4:2 2:2 | 1':2 6 4 2:2 4:2 | 3:5 -:3`,
          groove: 'arpejo', dyn: 0.4,
        },
        Martelo: {
          chords: '1 4 1 5m b6M 3 4 5M',
          lead: `1 -:1 1 -:1 3:2 1:2 | 4 -:1 4 -:1 6:2 4:2 | 5 -:1 5 -:1 1':2 5:2 | 5:3 4:1 2:4
            | 1:3 3:3 b6:2 | 5:4 3:2 -:2 | 4:1.5 3:0.5 1:2 4:2 6:2 | 5:3 #4:1 5:2 -:2`,
          leadAlt: `1 -:1 1 -:1 3:2 1:2 | 4 -:1 4 -:1 6:2 4:2 | 3 -:1 3 -:1 5:2 3:2 | 7:3 5:1 2:4
            | 3:1.5 5:0.5 b6:4 1':2 | 7:2 5:2 3:2 -:2 | 6:1.5 5:0.5 4:2 1:2 4:2 | #7,:1.5 2:0.5 4:2 5:2 -:2`,
          groove: 'alternado', dyn: 0.4, golpe: '.x.x....',
        },
        // A chave na mão, procurando a porta: no segundo compasso passa a lembrança (5 1 2 3), sem resposta.
        Chave: {
          chords: '4 1.3 b6M 3.5 4 5m 7 3',
          lead: `6:3 5 4:2 1:2 | -:2 5, 1 2 3:3 | -:4 b6:2 1':2 | 5:2 7:4 -:2
            | 1':3 6 4:4 | 2:3 3 5:4 | 4 5 7:2 4:2 2:2 | 3:5 -:3`,
          groove: 'lento', dyn: 0.25,
        },
        Fio: { chords: '1 4 7 3', lead: '', groove: 'campanella', dyn: 0.3 },
      },
      intro: ['Fio'],
      form: ['Veio', 'A', 'Martelo', 'Fio', 'Veio', 'Chave', 'A'],
      grooves: { A: 'alternado' },
    },
    // Dinamite: melodia em arco como a bomba, estouro no tampo; o pavio queima cada vez mais curto.
    dynamite: {
      transpose: 1, tempo: 1.06,
      sections: {
        Bomba: {
          chords: '1 4 1 5M 1 3 4/5M 1',
          lead: `1 3 5 1' 5 3 -:2 | 1 4 6 1' 6 4 -:2 | 3 5 1' 2' 1' 5 -:2 | 2:1.5 4:0.5 5:4 -:2
            | -:1 3 5 1':3 7 5 | 7:3 5:1 3:2 -:2 | 4:1.5 5:0.5 6:2 5 4 2:2 | 1:3 -:1 5, 1:2 -:1`,
          leadAlt: `1 3 5 1' 5 3 -:2 | 1 4 6 1' 6 4 -:2 | 5 3 5 1' 5 3 -:2 | 5:1.5 4:0.5 2:4 -:2
            | -:1 1 3 5 1':2 5:2 | 3':2 2' 7 5:2 -:2 | 6:1.5 4:0.5 1:2 5 4 2:2 | 1:4 -:4`,
          gui: `-:8 | -:8 | -:8 | -:6 5, #7, | -:8 | -:8 | -:8 | -:8`,
          groove: 'sincopa', dyn: 0.8, golpe: 'x.....X.',
        },
        Pavio: {
          chords: '1 1/b6M 4 4/7 b6M b6M 5M 5M',
          lead: `5:3 #4:1 5:4 | 5:2 #4 5 b6:2 5:2 | 6:3 5:1 6:4 | 6:2 5 6 7:2 6:2
            | 1':3 7:1 1':4 | 1' 7 1' 7 b6 7 1' -:1 | #7 -:1 #7 -:1 #7 -:1 #7 -:1 | 2':2 -:6`,
          groove: ['tremolo', 'tremolo', 'tremolo', 'tremolo', 'tremolo', 'tremolo', 'pedal', 'respiro'], dyn: [0.34, 0.6],
          golpe: '........ ........ ........ ........ ....x... ..x...x. x.x.x.x. ..X..XX.',
        },
      },
      intro: [],
      form: ['A', 'Bomba', 'C', 'Pavio', 'A2', 'B', 'Bomba'],
      grooves: { A2: 'rasgueado', C: 'galope', B: 'pedal' },
    },
    // Mina Alagada: a marcha manca perde o pé e vira onda em três tempos. A água enche, treme, e lá embaixo
    // (Fundo) quase não há som: compassos mudos em que só o violão solta bolhas.
    flooded: {
      transpose: -2, tempo: 0.9, meter: 3,
      sections: {
        Onda: {
          chords: '1 7 4.6 1.5 b6M 3.5 4 5M',
          lead: `1:2 3 5:3 | 4:2 3 2:3 | 4:2 5 6:3 | 5:4 -:2 | - 3 5 b6:3 | 7:2 5 3:3 | 1':2 6 4:3 | 5:4 -:2`,
          leadAlt: `1:2 3 5:3 | 4:2 3 2:3 | 6:2 5 4:3 | 3:4 -:2 | -:2 b6:2 1':2 | 7:3 5 3:2 | 4:2 5 6:3 | 5:2 4 2:2 -`,
          gui: `-:6 | -:6 | -:6 | -:4 3 2 | -:6 | -:6 | -:6 | -:4 5, #7,`,
          groove: 'arpejo', dyn: [0.26, 0.42], golpe: '....x. ...... ...... ..x...',
        },
        Cheia: {
          chords: 'b6M 7 1 1 b6M 7 4/5M 1',
          lead: `3:2 b6 1':3 | 2':3 7 4:2 | 1' 2' 3':4 | 1':2 5:3 - | b6:3 5 3:2 | 4:2 5 7:3 | 6:2 4 5 2 #7, | 1:4 -:2`,
          leadAlt: `3:2 b6 1':3 | 2':3 7 4:2 | 3':3 2' 1':2 | 5:4 -:2 | b6:2 1' b6 3:2 | 7:3 5 4:2 | 1 4 6 5:2 2 | 1:4 -:2`,
          groove: 'tremolo', dyn: [0.66, 0.84], golpe: 'X.....',
        },
        // O tema do mundo com água pelo joelho: o mesmo passo e o mesmo buraco, um tempo a menos.
        Remo: {
          chords: '1 1 4 5M 1 7 4/5M 1',
          lead: `1:1.5 2:0.5 3 5 - 3 | 1:1.5 2:0.5 3 5 - 6 | 4:1.5 5:0.5 6 1':2 6 | 5:3 #4 5 - | 5:1.5 6:0.5 7 1' - 5 | 7:2 4 2:3 | 1 4 6 5 2 #7, | 1:4 -:2`,
          leadAlt: `1:1.5 2:0.5 3 5 - 3 | 1:1.5 2:0.5 3 5 - 6 | 1':2 6 4:2 6 | 5:2 4 2:2 - | - 5 6 7 1':2 | 4:1.5 5:0.5 7 6 4:2 | 6 4 1 2:2 #7, | 1:4 -:2`,
          gui: `-:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:4 5 #4`,
          groove: 'valsa', dyn: 0.5, golpe: 'X..... ....x.',
        },
        Fundo: {
          chords: '1 4 1.3 5m b6M 3.5 4 5M',
          lead: `5:3 4 3:2 | -:6 | 5:3 7 5:2 | 2:4 -:2 | -:6 | 7:2 5 3:3 | -:6 | 2:2 #7,:3 -`,
          leadAlt: `5:3 4 3:2 | -:6 | 3:3 4 5:2 | 7:4 -:2 | -:6 | 5:2 7 3:3 | -:6 | 2:3 4:2 -`,
          gui: `-:6 | -:2 4 3 1:2 | -:6 | -:6 | b6,:2 3:2 5:2 | -:6 | 4:2 6 1':3 | -:6`,
          groove: 'respiro', dyn: 0.15,
        },
        // A volta do tema, de peito na correnteza, com o acorde torto (b2) no fim.
        Remo2: {
          chords: '1 1 4 5m 3 7 b2M/5M 1',
          lead: `1:1.5 2:0.5 3 5 - 3 | 3:1.5 4:0.5 5 1' - 5 | 6 1' 6 4:1.5 5:0.5 6 | 5 2':3 7 - | 3':3 2' 7:2 | 4:1.5 5:0.5 7 6 4:2 | 4 5 b6 5 4 2 | 1:4 -:2`,
          lead2: 'tercas', groove: 'campanella', dyn: [0.56, 0.74], golpe: 'X...x.',
        },
      },
      intro: [],
      form: ['Onda', 'Cheia', 'Remo', 'Fundo', 'Onda', 'Remo2', 'Cheia'],
    },
    // Fogo Azul: o motivo congela em frígio; na perseguição, a 2ª ocarina corre meio compasso atrás.
    bluefire: {
      transpose: -3, tempo: 1.04, mode: PHRYGIAN,
      sections: {
        Azul: {
          chords: '1 2 1 7 1 2 7 1',
          lead: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 4:1.5 3:0.5 2:4 -:2 | 1:1.5 2:0.5 3 5 -:1 6 5:2 | 7:3 6:1 4:2 -:2
            | 1':3 7:1 5 6 5:2 | 6:3 4:1 2:4 | 4:1.5 3:0.5 2:2 4 2 7,:2 | 1:4 -:4`,
          leadAlt: `1:1.5 2:0.5 3 5 -:1 4 3:2 | 4:1.5 3:0.5 2:4 -:2 | 1:1.5 2:0.5 3 5 -:1 1' 5:2 | 4:1.5 5:0.5 7:4 -:2
            | -:1 1' 7 5 3:2 5:2 | 4 6:3 2':4 | 7:1.5 6:0.5 4:2 2 4 7,:2 | 1:4 -:4`,
          groove: 'tremolo', dyn: 0.35, golpe: '....x... ........',
        },
        Persegue: {
          chords: '1 1 2 1 6 7 2 1',
          lead: `5 6 5:2 3 4 3:2 | 1 2 1:2 5 6 5:2 | 6 7 6:2 4 5 4:2 | 5:3 4:1 3:2 -:2
            | 1' 2' 1':2 6 7 6:2 | 7 1' 7:2 4 5 4:2 | 6:3 4:1 2:2 4:2 | 1:5 -:3`,
          lead2: `-:4 5 6 5:2 | 3 4 3:2 1 2 1:2 | -:4 6 7 6:2 | 3:3 2:1 1:4
            | -:4 3 4 3:2 | 4 5 4:2 2 3 2:2 | 4:3 2:1 -:4 | -:8`,
          groove: 'galope', dyn: [0.78, 0.92], golpe: 'X..x..x.',
        },
        Geiser: {
          chords: '1 1 2 2 4 1 7 5M',
          lead: `1 -:1 1 1':3 7 5 | 5:4 3:2 -:2 | 2 -:1 2 2':3 1' 6 | 6:4 4:2 -:2
            | 4 -:1 4 1':3 7 6 | 5:3 4:1 3:4 | 2:1.5 3:0.5 4:2 7:2 4:2 | 5:4 #7,:2 -:2`,
          leadAlt: `1 -:1 1 1':3 7 5 | 5:4 3:2 -:2 | 6 -:1 6 6:3 4 2 | 4:4 2:2 -:2
            | 1' -:1 1' 6:3 5 4 | 3:3 4 5:4 | 7:1.5 6:0.5 4:2 2:2 4:2 | #7,:4 2:2 -:2`,
          groove: 'sincopa', dyn: 0.65, golpe: 'x.xX.... ......x.',
        },
        Frio: { chords: '1 2 7 1', lead: '', groove: 'lento', dyn: 0.1 },
      },
      // O Frio, quase mudo, só funciona no meio: ali ele é o susto antes da última perseguição.
      intro: [],
      form: ['Azul', 'Persegue', 'Azul', 'Geiser', 'Frio', 'Persegue'],
    },
    // Tesouro: o motivo em maior, cascatas de ouro; moedas contadas uma a uma; guardas no fundo.
    // (Em Dó: o chefe entra meio tom acima, e não abaixo.)
    treasury: {
      transpose: 0,
      sections: {
        Ouro: {
          chords: '3 4 3 7 b6M 3 4 5M',
          lead: `3:1.5 4:0.5 5 7 -:1 1' 7:2 | 6:1.5 5:0.5 4 6 -:1 1' 6:2 | 3:1.5 4:0.5 5 7 -:1 2' 7:2 | 7:3 6:1 4:2 -:2
            | -:1 1':2 3':3 1':2 | 7:3 5:3 3:2 | 4 6 1':2 6:2 4:2 | 5:3 #4:1 5:2 -:2`,
          leadAlt: `3:1.5 4:0.5 5 7 -:1 1' 7:2 | 6:1.5 5:0.5 4 6 -:1 1' 6:2 | 5:1.5 7:0.5 3':3 2' 7:2 | 4:1.5 6:0.5 7:4 -:2
            | -:1 1' b6 1' 3':2 1':2 | 7:2 5:3 3 7:2 | 6 4 1:2 4:2 6:2 | 5:3 #4:1 5:2 -:2`,
          groove: 'campanella', dyn: 0.65, golpe: '....x...',
        },
        Moedas: {
          chords: '1 4 7 3 b6M 4 5M 5M',
          lead: `1' -:1 1' -:1 1' 7 5:2 | 6 -:1 6 -:1 6 5 4:2 | 4 -:1 4 -:1 4 5 7:2 | 5:3 4:1 3:2 -:2
            | 3 -:1 3 -:1 5 3 1:2 | 1 -:1 1 -:1 4 6 1':2 | #7:3 1':1 2':2 #7:2 | 5:6 -:2`,
          leadAlt: `1' -:1 1' -:1 1' 7 5:2 | 6 -:1 6 -:1 6 5 4:2 | 7 -:1 7 -:1 7 5 4:2 | 3:1.5 4:0.5 5:4 -:2
            | 1' -:1 1' -:1 b6 5 3:2 | 4 -:1 4 -:1 6 4 1:2 | #7,:3 1:1 2:2 4:2 | 5:6 -:2`,
          groove: 'alternado', dyn: 0.45, golpe: '.x.x....',
        },
        // Alguém anda roubando o ouro: passos curtos, sempre fora do tempo. Ele para, a gente escuta, e dois passos a mais.
        Sombra: {
          chords: '1 1 b2M b2M 4m 1 b2M 5M',
          lead: `-:1 5 #4 5 3:2 -:2 | -:8 | -:1 4 3 4 b2:2 -:2 | -:8
            | 4:3 b6 4:4 | 3:3 2 1:4 | b2:1.5 3:0.5 4:2 b6:2 4:2 | 5:2 #4 5 #7,:2 -:2`,
          gui: `-:8 | -:5 1:0.5 -:1.5 5,:0.5 -:0.5 | -:8 | -:5 b2:0.5 -:1.5 b6,:0.5 -:0.5 | -:8 | -:8 | -:8 | -:8`,
          groove: ['respiro', 'respiro', 'respiro', 'respiro', 'alternado'], dyn: 0.15, golpe: 'x....... x.....x.',
        },
      },
      // O refrão aos 18 s, e a sombra logo depois do brilho das moedas.
      intro: [],
      form: ['Ouro', 'A2', 'Moedas', 'Sombra', 'Ouro', 'A', 'C'],
    },
    // Rei Goblin: marcha de coroação torta; ele conta as pepitas (1, 2, 3, 4) e se perde na conta.
    goblinking: {
      transpose: -1, tempo: 0.9,
      sections: {
        Trono: {
          chords: '1 b2M 1 5M 1 b6M 4m/5M 1',
          lead: `1:3 1:1 5:3 #4:1 | 4:3 3:1 b2:4 | 1:3 1:1 5:2 1':2 | #7:3 b6:1 5:2 -:2
            | 1':3 1':1 3':3 2':1 | 1':3 b6:1 3:4 | 4:2 b6 4 2:2 #7,:2 | 1:3 5,:1 1:2 -:2`,
          leadAlt: `1:3 1:1 5:3 #4:1 | 4:3 3:1 b2:4 | 1:3 1:1 3:2 5:2 | 2:1.5 4:0.5 5:4 -:2
            | 1':3 1':1 5:3 3 | b6:1.5 5:0.5 3:4 1:2 | 1 4 b6 4 5:2 2:2 | 1:3 5,:1 1:2 -:2`,
          gui: `-:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:6 5 #4`,
          groove: 'rasgueado', dyn: 0.95, golpe: 'X..XX... X..XX.xx',
        },
        Conta: {
          chords: '1 1 4 4 b6M b6M 5M 5M',
          lead: `1 -:7 | 1 -:1 1 -:5 | 4 -:1 4 -:1 4 -:3 | 4 -:1 6 -:1 5 -:1 4 -:1
            | b6 b6 5 5 3 3 1:2 | 1:1.5 2:0.5 3 5 b6:4 | 5 #4 5 #4 5:2 #7:2 | 5:6 -:2`,
          groove: 'marcha', dyn: 0.4, golpe: '....x... ....x.x. ......xx .x.x.x.x X....... X....... X..x..x. X...X...',
        },
      },
      form: ['Trono', 'A', 'Conta', 'Trono', 'C', 'B', 'A2'],
      grooves: { A2: 'rasgueado' },
    },
    // Sonho das Minas: o motivo vira valsa de ninar; a vela da irmã é a parte em maior, a duas vozes.
    p_minas: {
      transpose: -2, tempo: 0.88, meter: 3, mode: DORIAN,
      sections: {
        Sonho: {
          chords: '1 1 4 1 b6M 3 7 1',
          lead: `1:1.5 2:0.5 3 5:3 | 5:2 4 3:3 | 4:1.5 5:0.5 4 6:3 | 5:4 -:2
            | 3:1.5 5:0.5 1' b6:3 | 7:2 5 3:3 | 4:2 3 2:3 | 1:4 -:2`,
          leadAlt: `1:1.5 2:0.5 3 5:3 | 5:2 4 3:3 | 6:1.5 5:0.5 4 1':3 | 3:4 -:2
            | - 3 5 b6 1':2 | 7:3 5 3:2 | 2:2 3 4:3 | 1:4 -:2`,
          groove: 'arpejo', dyn: 0.25,
        },
        Vela: {
          chords: '3 7 1 5m 4 3 4/5M 1',
          lead: `5:3 7:2 5 | 4:3 2:3 | 5:2 4 3:3 | 7:4 -:2 | 6:2 1' 6:2 4 | 7:3 5:1 3:2 | 4:2 6 5:2 4 | 3:4 -:2`,
          leadAlt: `5:3 7:2 5 | 4:3 2:3 | 3:2 4 5:3 | 2:4 -:2
            | 6:2 4 1':3 | 7:2 5 3:2 - | 4:2 1 5 4 2 | 3:4 -:2`,
          lead2: 'tercas', groove: 'valsa', dyn: 0.4,
        },
        // O Xamã Hex acena torto no sexto compasso (5 4 3 7), e some.
        Eco: {
          chords: '4 1 7 1 b6M 1/5M 5M 5M',
          lead: `6:3 5:1 4:2 | 5:4 -:2 | 4 7:3 6 4 | 5:4 -:2 | 1':3 7:1 b6:2 | 5:2 4 3 #7,:2 | 2:3 4 3 2 | 2:2 #7,:2 -:2`,
          groove: 'lento', dyn: 0.12, golpe: '...... ....x. ...... x...x.',
        },
        // A irmã canta de longe: aqui quem canta é o violão, e a ocarina só responde.
        Irma: {
          chords: '3 7 4 1.3 b6M 3.5 4 5M',
          lead: `-:6 | -:6 | -:6 | -:2 5 4 5:2 | -:6 | -:6 | -:6 | -:3 2 4 5`,
          leadAlt: `-:6 | -:6 | -:6 | -:2 3 4 5:2 | -:6 | -:6 | -:6 | -:4 4 2`,
          gui: `5:1.5 7:0.5 3':4 | 2' 1' 7:4 | 6:1.5 1':0.5 4':4 | 3':2 -:4 | 1':1.5 3':0.5 b6':4 | 5' 4' 3' 7:3 | 1':2 6 4:3 | #7:2 -:4`,
          groove: 'respiro', dyn: 0.3,
        },
      },
      intro: [],
      form: ['Sonho', 'Vela', 'Eco', 'Irma', 'Sonho', 'Vela'],
    },
    // Coop, A Toca da Fronteira: duas ocarinas se apresentam, e uma segura a nota para a outra subir.
    coop_1: {
      transpose: 1, tempo: 0.96,
      sections: {
        Dupla: {
          chords: '1 1 4 5m 3 7 4/5M 1',
          lead: `1:1.5 2:0.5 3 5 -:4 | 5:3 4:1 3:2 -:2 | 4:1.5 5:0.5 6 1' -:4 | 7:3 6:1 5:4
            | 7:3 1':1 7:2 5:2 | 4:3 5:1 7:4 | 6:1.5 5:0.5 4:2 2:2 4:2 | 3:2 2 1:3 -:2`,
          leadAlt: `1:1.5 2:0.5 3 5 -:4 | 5:3 4:1 3:2 -:2 | 6:1.5 5:0.5 4 6 -:4 | 7:2 5 4 5:3 -
            | -:4 5:1.5 7:0.5 3' 2' | 7:3 5:1 4:4 | 6 5 4 1 2:2 4:2 | 3:2 2 1:3 -:2`,
          lead2Alt: `-:4 3:1.5 4:0.5 5 3 | 3:3 2:1 1:4 | -:4 4:1.5 5:0.5 6 4 | 5:2 2 2 7,:3 -
            | 3:1.5 5:0.5 7 5 3:2 5:2 | 4:3 3:1 2:4 | 4 3 1 6, #7,:2 2:2 | 1:2 7, 5,:3 -:2`,
          lead2: `-:4 3:1.5 4:0.5 5 3 | 3:3 2:1 1:4 | -:4 6:1.5 5:0.5 4 6 | 5:3 4:1 2:4
            | 5:3 6:1 5:2 3:2 | 2:3 3:1 4:4 | 4:1.5 3:0.5 1:2 #7,:2 2:2 | 1:2 7, 1:3 -:2`,
          groove: 'alternado', dyn: 0.5, golpe: 'X...x...',
        },
        Degrau: {
          chords: '1 4 b6M 7 1 4 5M 5M',
          lead: `-:2 1 2 3:4 | -:2 4 5 6:4 | -:2 5 b6 1':4 | 2':3 7:1 4:4
            | 1':3 5:1 3:4 | 4:1.5 5:0.5 6 4 1:4 | 2:2 4:2 5:4 | 5:3 4:1 2:2 -:2`,
          lead2: `1:8 | 1:8 | 3:8 | 4:4 2:4 | 3:3 3:1 1:4 | 1:4 6,:4 | #7,:4 2:4 | 2:4 -:4`,
          groove: 'arpejo', dyn: 0.6,
        },
        // As duas ocarinas descansam: o violão canta a Cobiça e elas só respondem.
        B: {
          chords: 'b6M 3.5 4 1.3 b6M 7 4 5M',
          lead: `-:8 | -:4 7:2 5:2 | -:8 | -:4 5 4 3:2 | -:8 | -:4 4:2 2:2 | -:8 | -:4 2 4 5 -`,
          leadAlt: `-:8 | -:4 5 7 5:2 | -:8 | -:4 3 4 5:2 | -:8 | -:5 2 4 5 | -:8 | -:4 5 4 2 -`,
          gui: `3':3 2':3 1':2 | 5':3 4' 3':4 | 6:3 1':3 4':2 | 3':6 -:2
            | 1':3 b6:3 5:2 | 4':1.5 5':0.5 4' 2' 7:4 | 6:3 1':3 2':2 | #7:5 -:3`,
          groove: ['respiro', 'lento'], dyn: 0.35,
        },
      },
      form: ['Dupla', 'A2', 'Degrau', 'B', 'Dupla', 'A'],
    },
    // Coop, A Mata das Teias: a melodia passa de mão em mão; na "Volta", vai e retorna de trás para a frente.
    coop_3: {
      transpose: 2, tempo: 1.08,
      sections: {
        Teia: {
          chords: '1 b6M 4 1 1 b6M 7 5M',
          lead: `1 3 -:2 5 3 -:2 | 1 3 -:2 b6 3 -:2 | 4 6 -:2 1' 6 -:2 | 5:3 4:1 3:4
            | 1' 5 -:2 3 5 -:2 | 1' b6 -:2 3 5 -:2 | 7 4 -:2 2 4 -:2 | 5:3 #4:1 5:2 -:2`,
          leadAlt: `1 3 -:2 5 3 -:2 | 1 3 -:2 b6 3 -:2 | 6 4 -:2 6 1' -:2 | 5:2 3:2 5:3 -
            | 5 3 -:2 1' 5 -:2 | b6 1' -:2 b6 3 -:2 | 4 7 -:2 2' 7 -:2 | 5:3 #4:1 5:2 -:2`,
          lead2Alt: `-:2 5 3 -:2 1' 5 | -:2 b6 5 -:2 1' b6 | -:2 1 4 -:2 6 4 | -:4 3:2 1:2
            | -:2 1 3 -:2 3 1 | -:2 3 5 -:2 3 1 | -:2 4 2 -:2 4 2 | 2:4 -:4`,
          lead2: `-:2 5 3 -:2 1' 5 | -:2 b6 5 -:2 1' b6 | -:2 1' 6 -:2 4 1 | -:4 5:2 1:2
            | -:2 5 3 -:2 1 3 | -:2 b6 3 -:2 1 3 | -:2 4 2 -:2 7, 2 | 2:4 -:4`,
          groove: 'campanella', dyn: 0.55,
        },
        Volta: {
          chords: '1 7 b6M 3 3 b6M 7 1',
          lead: `1:2 2 3 5:4 | 4:3 5:1 7:4 | 1':3 7:1 b6:4 | 5:3 7:1 5:3 -:1
            | -:1 5:3 7:1 5:3 | b6:4 7:1 1':3 | 7:4 5:1 4:3 | 5:4 3 2 1 -:1`,
          lead2: 'tercas', groove: 'galope', dyn: 0.8, golpe: 'X..x..x.',
        },
        // Preso no casulo: a voz sozinha quase não se mexe, até a outra chegar e o fio abrir.
        Casulo: {
          chords: '1 4m 1 5m b6M 3 4 5M',
          lead: `3:3 2 3:4 | 4:3 3 4:4 | 5:3 #4 5:4 | 5:4 2:2 -:2 | b6:3 5 3:4 | 5:3 7:5 | 1':3 6:3 4:2 | 2:2 4:2 5:2 -:2`,
          lead2: '-:8 | -:8 | -:8 | -:8 | 3:3 3 1:4 | 3:3 5:5 | 6:3 4:3 1:2 | #7,:2 2:2 2:2 -:2',
          groove: 'lento', dyn: 0.2,
        },
      },
      form: ['Teia', 'A', 'Volta', 'Casulo', 'Teia', 'Volta', 'A2'],
    },
    // Masmorra: o motivo com o trítono atravessado, desconfiado; quando a armadilha estala, galope.
    dungeon: {
      transpose: -2,
      sections: {
        Sala: {
          chords: '1 b2M.1 1 7.1 4 1 b6M 5M',
          lead: `1:1.5 2:0.5 3 5 -:1 #4 3:2 | 4:2 3:1 b2:3 -:2 | 1:1.5 2:0.5 3 5 -:1 #4 5:2 | 7:3 5:1 4:2 -:2
            | -:1 6 5 4 1:4 | 3:1.5 4:0.5 5:4 -:2 | b6:3 5:1 3:2 1:2 | 2:4 #7,:2 -:2`,
          leadAlt: `1:1.5 2:0.5 3 5 -:1 #4 3:2 | 4:2 3:1 b2:3 -:2 | 1:1.5 2:0.5 3 5 -:1 1' 5:2 | 4:1.5 3:0.5 2:4 -:2
            | 1' 6 4:2 1:4 | 5:1.5 #4:0.5 5:2 3:2 -:2 | 3 5:3 b6:2 1':2 | 2:2 4 5 #7,:2 -:2`,
          groove: 'pedal', dyn: 0.4, golpe: '....x... ........',
        },
        Armadilha: {
          chords: '1 1 b2M.1 b2M.1 4 b6M 5M 5M',
          lead: `1' -:1 1' 7 5:2 3:2 | 5 -:1 5 4 3:2 1:2 | 4 -:1 4 3 b2:4 | b6 -:1 b6 5 4:4
            | -:1 6:2 1':3 6:2 | 1':3 3':3 1':2 | #7:2 5:2 4:2 2:2 | 5:3 4:1 2:2 -:2`,
          leadAlt: `1' -:1 1' 7 5:2 3:2 | 5 -:1 5 4 3:2 1:2 | b6 -:1 b6 5 4:4 | 4 -:1 4 3 b2:3 -
            | -:1 4 6 1' 6:2 4:2 | b6:3 1':3 3':2 | 2':1.5 #7:0.5 5:2 4:2 2:2 | 5:2 4 2 #7,:2 -:2`,
          groove: 'galope', dyn: 0.85, golpe: 'X..x..x.',
        },
        // Porta: o gesto das masmorras (salto ao b6, cai no 5) e o compasso calado que o violão responde.
        Porta: {
          chords: 'b6M.1/1 1 b2M.1 5M',
          lead: `1 b6:3 5:2 -:2 | -:8 | b2 b6:3 4:2 -:2 | -:8`,
          gui: `-:8 | -:1 5 #4 5 3 2 1:2 | -:8 | -:1 5 4 2 #7,:2 5,:2`,
          groove: 'respiro', dyn: [0.35, 0.5], golpe: 'X....... ......xx',
        },
      },
      intro: ['Porta'],
      form: ['Sala', 'A', 'Armadilha', 'B', 'Sala', 'C', 'A2'],
    },
  },
};
