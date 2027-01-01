import { DORIAN, type Theme } from '../score';

/**
 * Mapa do mundo: cantiga de estrada em 3/4, Lá dórico. O motivo é um passo e uma janela que se abre
 * (3-1 em passo miúdo, salto ao 5, desce ao 4: o 3 na frente é o que separa o mapa da Maré, que abre 1-5-5); a seção B olha o horizonte em Dó maior e a D sobe o morro.
 */
export const WORLD: Theme = {
  meter: 3,
  bpm: 100,
  root: 45,
  mode: DORIAN,
  sections: {
    I: { chords: '1 7 4 1', lead: '', groove: 'arpejo', dyn: 0.3 },
    // Tema: pergunta que fica no ar (acorde de Ré maior) e resposta com o ponto alto no 7.
    A: {
      chords: '1 3 7 4 1 3 4/5m 1',
      lead: '3 1 5:3 4 | 3:3 4 3 2 | 2:2 6:3 5 | 4:5 - | 3 1 5:3 6 | 7:3 6 5:2 | 6:2 4 5 2:2 | 1:4 -:2',
      leadAlt: "3 1 5:3 4 | 3:3 4 3 2 | 4:2 7:3 6 | 6:3 4:2 - | - 1 5:3 6 | 5:2 7 5 3:2 | 4:2 6 5:2 2 | 1:4 -:2",
      groove: 'arpejo', dyn: 0.45,
    },
    // Segunda estrofe: o mesmo passo, outra estrada (Fá maior emprestado) até o Lá de cima.
    A2: {
      chords: '1 b6M 7 5m 4 1 4/5M 1',
      lead: "3 1 5:3 4 | 3:3 4 3 2 | 2:2 7:3 6 | 5:5 - | 1':2 6:3 7 | 1':2 7 5 3:2 | 4:2 6 5:2 2 | 1:4 -:2",
      groove: ['arpejo', 'arpejo', 'valsa', 'arpejo'], dyn: 0.55,
    },
    // Horizonte: notas longas em Dó maior, valsa leve.
    B: {
      chords: '3 7 1 4 3 7 b6M 5M',
      lead: "5:3 3':2 2' | 2':3 7:3 | 1':3 5:2 4 | 6:4 -:2 | 5:3 3':2 1' | 2':2 1' 7:3 | 1':2 7 b6:2 5 | 5:4 -:2",
      leadAlt: "5:3 3':2 2' | 2':3 7:3 | 5:3 1':2 3' | 4':3 1':2 - | 3':3 5:2 7 | 2':2 1' 7:3 | b6:2 1' 3':2 1' | 5:2 #7:2 -:2",
      groove: 'valsa', dyn: [0.42, 0.56],
    },
    // Parada para olhar: o violão canta, com o baixo descendo por grau, e a ocarina só chama de longe.
    G: {
      chords: '1 5m.7 b6M 3.5 4 1.3 2m 5M',
      lead: "-:6 | -:6 | -:6 | -:2 5:2 3:2 | 4:5 - | -:6 | -:2 6:2 4:2 | 5:4 -:2",
      gui: "1':1 3':1 5':3 4':1 | 2':2 5':3 4':1 | 3':2 1':1 b6:3 | 5:4 -:2 | -:6 | 1':1 2':1 3':4 | -:6 | -:4 5,:1 #7,:1",
      groove: ['arpejo', 'arpejo', 'arpejo', 'lento'], dyn: 0.32,
    },
    // Subida: a figura anda de degrau em degrau até o ponto mais alto da música.
    D: {
      chords: '4 7 3 1 4 7 b6M/7 5M',
      lead: "4 5 6:2 1':2 | 7:2 4:3 5 | 3 4 5:2 7:2 | 5:5 - | 6 7 1':2 6:2 | 2':3 1' 7:2 | 1':2 3' 4':2 2' | #7:4 -:2",
      groove: ['alternado', 'alternado', 'alternado', 'arpejo'], dyn: 0.65,
    },
    // Volta do tema com duas ocarinas e o ritmo mais solto.
    A3: {
      chords: '1 3 7 4 1 3 4/5m 1',
      lead: '3 1 5:3 4 | 3 4 5:2 4 3 | 2:2 6:3 5 | 4:5 - | 1 3 5:3 6 | 7:3 6 5:2 | 6 5 4 5:2 2 | 1:4 -:2',
      lead2: "-:2 3:3 2 | 1 2 3:2 2 1 | -:2 4:3 3 | 1:5 - | -:2 3:3 4 | 5:3 4 3:2 | 4 3 1 2:2 7, | 3:4 -:2", groove: 'arpejo', dyn: 0.6,
    },
    // Despedida: o motivo de cabeça para baixo, descendo até a sensível e a casa.
    F: {
      chords: 'b6M 7 1 5m 4 3 4/5M 1',
      lead: "1':2 5:3 6 | 7:3 6 5 4 | 3:2 1':3 7 | 5:5 - | 6:2 4:3 5 | 3 5 7:2 5:2 | 6 5 4 5:2 #7, | 1:4 -:2",
      groove: ['arpejo', 'arpejo', 'arpejo', 'valsa'], dyn: 0.5,
    },
    Z: { chords: '4 1 7 5m', lead: '-:2 4:3 6 | 5:5 - | -:2 2:3 4 | 5:4 -:2', groove: 'lento', dyn: 0.3 },
  },
  intro: ['I'],
  form: ['A', 'A2', 'B', 'G', 'D', 'A3', 'F', 'Z'],
};
