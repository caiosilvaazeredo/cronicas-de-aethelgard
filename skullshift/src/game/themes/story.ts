import { AEOLIAN, type Theme } from '../score';

/**
 * Hex e Ossian conversando, em Si menor. H é o Xamã: grave, sinuoso, escorrega por meio tom (o 2
 * abaixado) e nunca diz tudo. O é a caveira: o tema da memória em Ré maior, que ele ainda não lembra
 * inteiro. P é o diálogo, frase de um, frase do outro: Hex está no grave (`gui`) e Ossian no canto;
 * em H2 os dois cantam juntos. Quem é quem no som: ver conjuntos/teias-minas.ts.
 */
export const STORY: Theme = {
  meter: 4,
  bpm: 80,
  root: 47,
  mode: AEOLIAN,
  lp: 3000,
  sections: {
    I: { chords: '1 b2M', lead: '', groove: 'respiro', dyn: 0.25 },
    H: {
      chords: '1 5M/1 4 5M 6 b2M 5M 1',
      lead: '1:3 #7, 1:2 3:2 | 2:3 b2 1:2 -:2 | 4:3 3 4:2 6:2 | 5:3 #4 5:2 -:2 | 6:3 5 4:2 3:2 | b2:3 3 b2:2 1:2 | 2:3 1 #7,:2 5,:2 | 1:5 -:3',
      // Na outra volta, ele muda de assunto: mesma entrada, e a frase afunda em vez de subir.
      leadAlt: '1:3 #7, 1:2 3:2 | 2:3 b2 1:2 -:2 | 6:3 5 4:2 1:2 | 2:3 #7, 5,:2 -:2 | 1:3 2 3:2 1:2 | 4:3 3 b2:2 6,:2 | 5:3 4 2:2 #7,:2 | 1:5 -:3',
      groove: 'lento', dyn: 0.35,
    },
    // Termina num acorde enganado (Sol): a lembrança escapa.
    O: {
      chords: '3 1 6 7 4 3/7 4/5M 6',
      lead: "7, 3 4 5:3 7:2 | 1' 7 5:4 -:2 | 1 3 4 5:3 1':2 | 7:4 5:2 -:2 | 6:2 5 4:3 6:2 | 5:2 3:2 2:2 4:2 | 4 3 1:2 2:2 #7,:2 | 1:5 -:3",
      leadAlt: "7, 3 4 5:3 7:2 | 1' 7 5:4 -:2 | 3 4 6 1':3 6:2 | 2':3 7 4:2 -:2 | -:1 6 5 4:3 1:2 | 3:2 5:2 4:2 2:2 | 4 3 1:2 2:2 #7,:2 | 1:5 -:3",
      groove: 'arpejo', dyn: 0.45,
    },
    // A última pergunta do Hex para na sensível, e Ossian não responde.
    P: {
      chords: '1 6 4 3 b2M 5M b2M 5M',
      lead: '-:8 | -:2 3 4 6:4 | -:8 | -:2 5 6 7:4 | -:8 | -:2 #7, 2 5:4 | -:8 | -:8',
      gui: '1 #7, 1:4 -:2 | -:8 | 4 3 4:4 -:2 | -:8 | b2 1 b2:4 -:2 | -:8 | 4:3 3 b2:4 | 2:2 #7,:2 -:4',
      groove: 'respiro', dyn: 0.3,
    },
    // O silêncio dele: quatro compassos de quase nada.
    G: { chords: '1 4 b2M 5M', lead: '', groove: 'respiro', dyn: 0.14 },
    // As duas vozes juntas: Hex canta embaixo e Ossian responde nos respiros dele.
    H2: {
      chords: '1 5M/1 4 5M 6 b2M 5M 1',
      lead: '1:3 #7, 1:2 3:2 | 2:3 b2 1:2 -:2 | 4:3 3 4:2 6:2 | 5:3 #4 5:2 -:2 | 6:3 5 4:2 3:2 | b2:3 3 b2:2 1:2 | 2:3 1 #7,:2 5,:2 | 1:5 -:3',
      lead2: "-:2 5:6 | -:4 5:2 3:2 | 1':8 | -:4 #7:2 5:2 | 1':8 | 6:4 4:4 | 5:8 | 3:4 -:4",
      groove: ['lento', 'arpejo'], dyn: 0.45,
    },
    // Quase lembra: fecha em Ré maior, e o Lá sustenido do Hex estraga a certeza.
    O2: {
      chords: '3 1 6 7 6 4 3/7 3/5M',
      lead: "7, 3 4 5:3 7:2 | 1' 7 5:4 -:2 | 1 3 4 6:3 1':2 | 7:6 -:2 | 1':3 7 6:2 5:2 | 6:3 5 4:2 1:2 | 5:2 3:2 4:2 2:2 | 3:4 #7,:2 -:2",
      groove: ['arpejo', 'lento'], dyn: 0.5,
    },
  },
  intro: ['I'],
  form: ['H', 'O', 'P', 'G', 'H2', 'O2'],
};
