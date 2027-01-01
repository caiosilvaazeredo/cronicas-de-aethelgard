import { IONIAN, type Theme } from '../score';

/**
 * Lembranças de Ossian, epílogo e créditos, em Dó maior. Tudo nasce do tema da memória
 * (5, 1 2 3 5 | 6 5 3), o mesmo da vinheta memoryTheme. Na seção C ele sobe três degraus (no 4, no 5,
 * no 6) até o ponto mais alto, e o Fá menor emprestado dói antes de voltar para casa.
 */
export const MEMORY: Theme = {
  meter: 4,
  bpm: 76,
  root: 48,
  mode: IONIAN,
  lp: 3000,
  sections: {
    I: { chords: '1 4', lead: '', groove: 'lento', dyn: 0.25 },
    A: {
      chords: '1 6 4 5 3 6 4/5 1',
      lead: "5, 1 2 3:3 5:2 | 6 5 3:6 | 6, 1 2 4:3 6:2 | 5:3 4 2:3 - | 5, 1 2 3:3 7:2 | 1':3 7 6:2 5:2 | 4:2 6, 1 3:2 2:2 | 1:6 -:2",
      // Na outra volta ele lembra um pouco mais: o mesmo começo, e a frase sobe antes de cair.
      leadAlt: "5, 1 2 3:3 5:2 | 6 5 3:6 | 4 5 6 1':3 6:2 | 7:3 5 2:3 - | -:1 1 2 3:3 7:2 | 6:3 5 3:2 1:2 | 4:2 6 5 3:2 2:2 | 1:6 -:2",
      groove: ['arpejo', 'lento'], dyn: [0.28, 0.4],
    },
    A2: {
      chords: '1 3.7 4.6 5 1.3 6 4m/5 1',
      lead: "5, 1 2 3:3 5:2 | 7 5 3:5 - | 6, 1 2 4:3 6:2 | 5:3 4 2:3 - | 5, 1 2 3 4 5:3 | 1':3 7 6:2 3:2 | 4:2 b6:2 5:2 2:2 | 1:6 -:2",
      lead2: "-:3 1:3 3:2 | -:4 5:2 7:2 | -:3 1:3 4:2 | 2:3 2 7,:3 - | -:3 1:2 3:3 | 6:3 5 4:2 1:2 | 1:2 4:2 2:2 7,:2 | 3:4 -:4",
      groove: 'arpejo', dyn: 0.45,
    },
    // O que se perdeu: tom menor, frases que descem.
    B: {
      chords: '6 3 4 1 2 3M 6/2M 5',
      lead: "1':3 7 6:2 3:2 | 5:4 3:2 -:2 | 6:3 5 4:2 1:2 | 3:5 -:3 | 4:2 6:2 1':2 2':2 | 7:4 3:2 #5:2 | 6:2 1' 7 6:2 #4:2 | 5:6 -:2",
      leadAlt: "1':3 7 6:2 3:2 | 5:4 3:2 -:2 | 4:3 6 1':2 6:2 | 5:5 -:3 | -:1 6 4 2 4:2 6:2 | #5:4 7:2 3:2 | 1':2 7 6 #4:2 6:2 | 5:6 -:2",
      groove: ['lento', 'arpejo'], dyn: [0.42, 0.34],
    },
    // Tudo volta de uma vez.
    C: {
      chords: '4 2 5 3 6 4m 1/5 1',
      lead: "1 4 5 6:3 1':2 | 4 5 2:4 -:2 | 2 5 6 7:3 2':2 | 5 6 3:4 -:2 | 3 6 7 1':3 3':2 | 1':3 2' 1':2 b6:2 | 5:3 3 4:2 2:2 | 1:6 -:2",
      lead2: "-:3 4:3 6:2 | 2 3 6,:4 -:2 | -:3 5:3 7:2 | 3 4 7,:4 -:2 | -:3 6:3 1':2 | b6:3 b6 b6:2 4:2 | 3:3 1 2:2 7,:2 | 3:6 -:2",
      groove: ['tremolo', 'tremolo', 'tremolo', 'arpejo'], dyn: [0.55, 0.82],
    },
    // O violão, que só acompanhava, canta a lembrança; a ocarina deixa.
    G: {
      chords: '4 1.3 2 5', lead: "-:8 | -:8 | -:8 | -:5 2:1 4:1 2:1",
      gui: "-:8 | 5,:1 1:1 2:1 3:5 | 4:1 3:1 6,:6 | 7,:2 2:6",
      groove: ['campanella', 'arpejo', 'arpejo', 'lento'], dyn: [0.45, 0.3],
    },
    // Despedida: o motivo sozinho, quase sem violão.
    Z: { chords: '1 6 4m 1', lead: '5, 1 2 3:3 5:2 | 6 5 3:5 - | b6, 1 2 4:3 2:2 | 1:6 -:2', groove: 'respiro', dyn: 0.25 },
  },
  intro: ['I'],
  form: ['A', 'A2', 'B', 'C', 'G', 'Z'],
};
