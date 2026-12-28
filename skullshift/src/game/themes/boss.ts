import { AEOLIAN, HARMONIC, PHRYGIAN, PHRYG_DOM, parseChord, parseLead, type Groove, type Section, type Theme } from '../score';

/**
 * CHEFES: a luta contra o rei de cada mundo. Lá frígio, 148 bpm (cada rei muda tom e andamento).
 * Motivo da coroa: quatro marteladas e o salto, `1 1 2 1 5:3 4`. Ele aparece em toda luta.
 * Três etapas, uma por parte da vida: 0 o rei se apresenta (pedal, marcha), 1 ele se irrita (galope),
 * 2 fúria (rasgueado, motivo na oitava de cima, duas ocarinas). A primeira já entra quente.
 */

// Golpe no tampo: um desenho por etapa, cada vez mais cheio.
const G0 = 'X..x..x.';
const G1 = 'X.xxX.x.';
const G2 = 'X.xXx.Xx';
const GALOPE_RASG: Groove[] = ['galope', 'rasgueado'];

/** Apresentação (etapa 0), irritado (1) e fúria (2). */
const calmo = (chords: string, lead: string, groove: Groove | Groove[], golpe = G0, dyn = 0.68): Section => ({ chords, lead, groove, golpe, dyn });
const bravo = (chords: string, lead: string, groove: Groove | Groove[] = 'galope', golpe = G1, dyn = 0.84): Section => ({ chords, lead, groove, golpe, dyn });
const furia = (chords: string, lead: string, groove: Groove | Groove[] = 'rasgueado', golpe = G2): Section => ({ chords, lead, groove, golpe, dyn: 1, lead2: 'tercas' });
/** Um trecho que volta mais forte numa etapa de cima, com a segunda ocarina em terças. */
const volta1 = (s: Section, groove: Groove | Groove[] = 'galope'): Section => ({ ...s, groove, golpe: G1, dyn: 0.84, lead2: s.lead2 ?? 'tercas' });
const volta2 = (s: Section, groove: Groove | Groove[] = GALOPE_RASG): Section => ({ ...s, groove, golpe: G2, dyn: 1, lead2: s.lead2 ?? 'tercas' });

// ---------- Tema comum: a coroa ----------
const A = calmo('1 1 2 1 6 4 2 1',
  "1 1 2 1 5:3 4 | 3:2 2:2 1:3 - | 2 2 3 2 6:3 5 | 5:1.5 4:0.5 3:2 5:3 - | 6:2 6 7 1':3 7 | 6:2 4:2 6:2 1':2 | 2':3 1' 6:2 4:2 | 3 2 1:5 -",
  ['pedal', 'pedal', 'marcha', 'pedal']);
const B = calmo('6 6 3 3 4 2 5m 5M',
  "3:3 4 3:2 1:2 | 1:2 3:2 6:3 5 | 5:3 4 5:2 7:2 | 7:1.5 6:0.5 5:2 3:2 -:2 | 4:3 5 6:2 1':2 | 2':3 1' 6:2 4:2 | 7:2 5:2 7:2 5 4 | 5:5 -:3",
  'sincopa');
// Só violão: o rei bate no chão.
const C = calmo('1 2 1 7/2', '', 'rasgueado', 'X.x.X.xx');
const D = bravo('1 2 1 3 4 6 2 1',
  "5:3 5 6 5 3:2 | 4:3 2 4 5 6:2 | 5 5 6 5 1':3 7 | 5:3 3 5:2 -:2 | 6:3 5 4:2 6:2 | 1':3 7 6:2 1':2 | 2':2 2' 3' 2':2 1' 6 | 1':6 -:2");
const E = bravo('4 4 1 1 2 2 5M 5M',
  "4 4 5 4 1':3 7 | 6:2 5 4 6:4 | 3 3 4 3 5:3 4 | 3:2 2 1 5:3 - | 6:3 5 6:2 2':2 | 2':2 1' 6 4:2 6:2 | 5:3 6 #7:2 5:2 | 5:2 4 5 #7:3 -",
  ['sincopa', 'galope']);
const F = furia('1 2 1 6 4 2 7 1',
  "1' 1' 2' 1' 5:3 6 | 6 6 1' 6 2':4 | 3':2 2' 1' 5:3 5 | 6:2 5 6 1':3 - | 1':3 6 1':2 6:2 | 2':3 1' 6:2 4:2 | 2':2 1' 7 4:2 7:2 | 1' 1' 2' 1' 1':3 -");
const G = furia('1 1 4 4 6 2 5M 1',
  "5 6:0.5 5:0.5 3:2 5 6:0.5 5:0.5 1':2 | 3':1.5 2':0.5 1':2 7 6 5:2 | 6 7:0.5 6:0.5 4:2 6 7:0.5 6:0.5 1':2 | 1':1.5 7:0.5 6:2 4:3 - | 6:2 1':2 3':3 2' | 2':2 1' 6 4:2 2:2 | 5:3 4 5:2 #7:2 | 1':2 5 3 1:3 -",
  GALOPE_RASG);
// Fôlego de quatro compassos na fúria: motivo baixo sobre o pedal, para o último ataque explodir.
const cerco: Section = { chords: '1 2 1 2', lead: "1 1 2 1 5:4 | 4:2 2:2 6:3 5 | 1 1 2 1 1':4 | 2 4 6 1' 2':3 -", groove: ['pedal', 'pedal', 'pedal', 'galope'], golpe: 'X.x.X.xx', dyn: 0.78 };
/**
 * Escreve a segunda ocarina das seções em 'tercas': terça abaixo; em nota forte ou longa, a nota do
 * acorde mais perto (até a sexta). Nunca a um semitom da melodia: o automático cai em 1 contra b2 no
 * motivo da coroa. `piso`: nota mais grave, em semitons da tônica.
 */
function duas(mode: number[], secs: Record<string, Section>, piso = 0): Record<string, Section> {
  const semi = (d: number) => 12 * Math.floor(d / 7) + mode[((d % 7) + 7) % 7];
  const pc = (x: number) => ((x % 12) + 12) % 12;
  const nota = (d: number) => `${(((d % 7) + 7) % 7) + 1}${d < 0 ? ',' : "'".repeat(Math.floor(d / 7))}`;
  const voz = (s: Section): Section => {
    if (s.lead2 !== 'tercas') return s;
    const chords = s.chords.split(' ').map((c) => c.split('/').map((x) => parseChord(x, mode).tones.map(pc)));
    const lead2 = parseLead(s.lead, mode, 8).map((bar, i) =>
      bar.map((n) => {
        const pcs = chords[i][Math.floor((n.at / 8) * chords[i].length)];
        const apoio = n.at % 2 === 0 || n.len >= 2;
        const d = n.deg + ((apoio && [-2, -3, -4, -5].find((k) => pcs.includes(pc(semi(n.deg + k))))) || -2);
        const choca = n.len >= 2 && pcs.some((t) => [1, 11].includes(pc(semi(d) - t)));
        return `${n.semi === null || choca || semi(d) < piso ? '-' : nota(d)}:${n.len}`;
      }).join(' '),
    );
    return { ...s, lead2: lead2.join(' | ') };
  };
  return Object.fromEntries(Object.entries(secs).map(([k, s]) => [k, voz(s)]));
}

/** Entrada: dois compassos de rasgueado com o tampo batendo. */
const entrada = (chords = '1 2/1'): Section => ({ chords, lead: '', groove: 'rasgueado', golpe: 'X.x.X.xx', dyn: 0.75 });

// ---------- Minotauro ferreiro: bigorna, fole e chifres ----------
const martelo = calmo('1 1 2 1 1 3 2 1',
  "1:3 1 1:2 5:2 | 3:2 2:2 1:3 - | 2:3 2 2:2 6:2 | 5:4 3:2 -:2 | 1':3 1' 1':2 7:2 | 5:2 7:2 5:2 3:2 | 4:3 5 6:2 4:2 | 3 2 1:5 -",
  'marcha', 'X.x.X.xx', 0.72);
const fole = bravo('6 7 1 1 6 4 2 5M',
  "6:3 5 3:2 6:2 | 7:3 5 4:2 7:2 | 1' 1' 2' 1' 5:3 4 | 3:2 4 3 1:3 - | 1':3 3' 1':2 6:2 | 4:2 6:2 1':2 4':2 | 2':3 1' 6:2 2':2 | 5:5 -:3",
  ['marcha', 'galope']);
const chifres = furia('1 2 1 2 4 3 2 1',
  "1 1 2 1 1' 1' 2' 1' | 6:3 4 6:2 2':2 | 1' 1' 2' 1' 5':3 4' | 2':3 1' 6:4 | 4':3 3' 1':2 6:2 | 5:2 7:2 3':3 1' | 2':2 1' 6 4:2 6:2 | 1' 5 3 2 1:3 -");

// ---------- Aranha-Rainha: oito patas (cromatismo rasteiro), o fio e o veneno ----------
const patas = calmo('1 1 2 2 1 7 2 1',
  "5 6 5 b5 5:3 3 | 1:2 3 2 1:3 - | 6 7 6 5 6:3 4 | 2:2 4 3 2:3 - | 5 6 5 b5 5:2 1':2 | 7:3 6 4:2 2:2 | 4:2 3 2 6:3 4 | 5 b5 4 3 1:3 -",
  ['campanella', 'pedal'], 'X.....xx', 0.72);
const fio = bravo('4 4 1 1 6 2 5M 5M',
  "1':3 7 6:2 4:2 | 6:5 5 4:2 | 5:3 4 3:2 5:2 | 1':5 -:3 | 1':2 2' 1' 6:3 5 | 4:2 6:2 2':3 1' | #7:3 5 2':2 #7:2 | 5:6 -:2",
  ['tremolo', 'galope'], G1, 0.9);
const veneno = furia('1 2 1 2 6 4 5M 1',
  "5:0.5 6:0.5 5 3 5 1':3 7 | 6:0.5 7:0.5 6 4 6 2':3 1' | 3' 2' 1' 7 1':2 5:2 | 6 5 4 3 4:2 2:2 | 3:2 6:2 1':2 3':2 | 1':3 6 4:2 6:2 | 5 #7 2' #7 5:2 #7:2 | 1' 1' 2' 1' 1':3 -");

// ---------- Príncipes morcego e abelha: o motivo do voo `1:3 5:3 1':2` e um duelo de ocarinas ----------
const asas = calmo('1 1 2 1 6 7 2 1',
  "1:3 5:3 1':2 | 7:2 6 7 5:3 - | 2:3 6:3 2':2 | 1':2 7 6 5:3 - | 1:3 6:3 1':2 | 2':3 7 4:2 7:2 | 6:3 5 4:2 2:2 | 1 1 2 1 5:3 -",
  ['galope', 'pedal'], G0, 0.7);
const duelo: Section = {
  ...bravo('4 4 1 1 2 7 6 5M', "4:3 6:3 1':2 | -:4 6 7 6 5 | 3:3 5:3 1':2 | -:4 5 6 5 4 | 6:3 4:3 2':2 | -:4 7 1' 7 5 | 1':3 6:3 3':2 | 5:2 #7:2 5:3 -"),
  lead2: "-:8 | 6 7 6 5 4:4 | -:8 | 5 6 5 4 3:4 | -:8 | 7 1' 7 5 4:4 | -:8 | 2:2 4:2 2:3 -",
};
const enxame = furia('1 2 1 3 6 7 2 1',
  "1' 5 1' 5 1':2 2':2 | 2' 6 2' 6 2':2 1':2 | 3':3 1':3 5:2 | 5:2 7:2 5:2 3:2 | 1:3 6:3 1':2 | 7:3 4:3 2':2 | 2' 1' 6 4 2:2 6:2 | 1':3 5:3 1':2",
  ['galope', 'galope', 'rasgueado', 'galope']);

// ---------- Rei Tubarão (eólio): a barbatana ronda, a maré sobe, o arpão, a mordida ----------
const barbatana = calmo('1 1 6 1 1 4 b2M 5M',
  "1 1 2 1 1:3 - | 1 1 2 1 5:3 - | 3:3 4 3:2 1:2 | 5:2 4 3 1:3 - | 1 1 2 1 1':3 7 | 6:2 4:2 1':3 6 | b2':3 1' 6:2 4:2 | 5:5 -:3",
  'pedal', 'X..X..x.', 0.7);
const mare = calmo('6 7 1 1 6 7 4 5M',
  "1':3 7 6:2 3:2 | 4:2 5 4 7:3 5 | 5:3 4 3:2 5:2 | 1':5 -:3 | 3':3 2' 1':2 6:2 | 2':2 1' 7 4:3 5 | 6:3 5 4:2 1':2 | #7:5 -:3",
  'sincopa');
const arpao = bravo('1 6 3 7 1 6 4 5M',
  "1 1 2 1 5:3 4 | 3 3 4 3 6:3 5 | 5 5 6 5 3':3 2' | 2':3 1' 7:2 4:2 | 5:2 1':2 3':3 2' | 1':2 6:2 3:3 4 | 4:2 6:2 1':2 4':2 | 2':3 #7 5:3 -");
const mordida = furia('1 1 b2M b2M 4 6 b2M/5M 1',
  "1' 1' 2' 1' 5':3 4' | 3':2 2' 1' 5:3 - | 4':3 b2' 4':2 b2':2 | 6:2 1' b2' 4':3 3' | 4':2 1':2 6:2 4:2 | 3:2 6:2 1':2 3':2 | b2':3 1' #7:2 5:2 | 1':2 5 3' 1':3 -");

// ---------- Rei Gnoll: o uivo (salto de oitava), a debandada, o osso gigante ----------
const uivo = calmo('1 1 2 1 6 4 7 1',
  "1:2 ^1':5 5 | 5 4 3:2 1:3 - | 2:2 ^2':5 1' | 5 6 5 3 1:3 - | 6:2 ^3':4 2' 1' | 1':2 6:2 4:3 5 | 7:3 4 2:2 4:2 | 5 4 2 1:4 -",
  ['galope', 'pedal']);
const debandada = bravo('1 3 4 2 1 3 2 1',
  "5 5 3 5 1':2 5:2 | 7 7 5 7 3':2 7:2 | 6 6 4 6 1':2 6:2 | 2':3 1' 6:3 - | 1':2 5 1' 3':2 1':2 | 5:3 7 5:2 3:2 | 4:2 2 4 6:2 2':2 | 1':5 -:3");
const osso = furia('1 2 6 1 4 7 2 1',
  "1 1 2 1 1':3 5 | 2' 2' 1' 6 4:3 2 | 3 3 4 3 3':3 2' | 1' 5 3 5 1':3 - | ^1':3 6 4:2 1':2 | 2':2 7 2' 4:2 7:2 | 6 6 7 6 2':3 2' | 1' 1' 2' 1' 1:3 -");

// ---------- Rei Gnomo (menor harmônica): pulinhos, cogumelo, raízes e feitiço ----------
const gorro = calmo('1 5 1 4 1 6 b2M 5',
  "1 1 2 1 5:2 1:2 | 2 2 4 2 5:2 7,:2 | 1 3 5 3 1':2 5:2 | 6:2 4 6 4:3 - | 5 5 6 5 1':2 3':2 | 1':2 6:2 3:2 6:2 | 4 b2 4 6 b2':3 1' | 7:2 5 4 2:3 -",
  ['alternado', 'marcha'], 'X.x.x.xx', 0.74);
const cogumelo = calmo('6 3M 4 5 6 b7M 5 1',
  "1':3 6 3:2 6:2 | 5:3 3 5:2 1':2 | 6 5 4:2 1':2 6:2 | 5:2 7:2 5:3 - | 3':3 1' 6:2 1':2 | 2':2 b7 2' 4':3 2' | 7:2 2' 7 5:2 4:2 | 5 3 2 7, 1:3 -",
  'sincopa');
const raizes = bravo('1 1 4 4 5 5 1 5',
  "5:1.5 5:0.5 6 5 1':2 5:2 | 3:1.5 3:0.5 4 3 5:3 - | 6:1.5 6:0.5 7 6 1':2 4':2 | 1':2 6:2 4:3 5 | 7:3 2' 7:2 5:2 | 2':3 4' 2':2 7:2 | 1':2 5:2 3:2 5:2 | 7 5 4 2 5:3 -",
  ['alternado', 'galope']);
const feitico = furia('1 b2M 1 b2M 4 6 5 1',
  "1' 1' 2' 1' 5':3 3' | 4':2 b2' 4' 6:2 b2':2 | 1' 3' 1' 5 3:2 5:2 | 6 4 6 b2' 4':3 - | 4':3 3' 1':2 6:2 | 3':2 1' 3' 6:2 1':2 | 2' 7 5 7 2':2 7:2 | 1' 7 1' 5 1':3 -");

// ---------- Mercador goblin (frígio maior): pechincha (oferta e recusa), moedas, fuga, leilão ----------
const pechincha = calmo('1 2 1 2 4 1 7 1',
  "1 1 2 1 5:3 4 | 4:2 3 2 6,:3 - | 3 3 4 3 1':3 7 | 6:2 5 4 2:3 - | 6:1.5 6:0.5 5 4 1':2 6:2 | 5:2 3 5 1:3 - | 4:3 3 2:2 7,:2 | 1 1 2 1 1:3 -",
  ['sincopa', 'marcha']);
const moedas = calmo('4 4 1 1 2 7 2 1',
  "4:3 5 6:2 1':2 | 1':2 7 6 4:3 - | 5:3 4 3:2 5:2 | 1':3 7 5:3 - | 6:3 1' 2':2 6:2 | 7 7 1' 7 4:2 2:2 | 4:2 6:2 2':3 1' | 1' 7 5 3 1:3 -",
  ['campanella', 'alternado'], 'X.x.X.xx', 0.76);
const saco = bravo('1 1 2 2 4 7 2 1',
  "5 5 6 5 3':3 2' | 1':2 7 6 5:3 - | 6 6 7 6 2':3 1' | 6:2 5 4 2:3 - | 4 4 5 4 1':3 7 | 7:2 4:2 2':2 7:2 | 6:3 5 4:2 2:2 | 3:2 5 3 1:3 -",
  ['sincopa', 'galope']);
const leilao = furia('1 2 1 2 4 1 2 1',
  "1' 1' 2' 1' 3':3 2' | 2' 2' 1' 6 4:2 6:2 | 5 5 6 5 1':2 3':2 | 2':2 1' 6 4:3 - | 1':3 6 4:2 6:2 | 5:2 1':2 3':3 1' | 2':3 1' 6:2 4:2 | 3 5 1' 3' 1':3 -");

// ---------- Rei Goblin da Tocha (mi frígio maior, o tom do violão flamenco): coroa, pepitas, tocha, incêndio ----------
const ouro = calmo('1 1 2 1 7 2 4 1',
  '1 1 2 1 5:3 4 | 3:2 4 3 1:3 - | 2:3 6, 2:2 4:2 | 3 3 4 3 1:3 - | 4:3 2 7,:2 4:2 | 6:3 5 4:2 2:2 | 4:2 5 4 1:2 6,:2 | 1 7, 5, 7, 1:3 -',
  ['pedal', 'rasgueado', 'pedal', 'pedal']);
// Conta cada pepita: uma, duas, três...
const pepitas = calmo('4 1 2 1 4 7 2 2',
  "1 - 4 - 6:3 4 | 5 5 3 - 1:3 - | 2 - 4 - 6:3 5 | 5:2 4 3 1:3 - | 6 6 4 6 1':3 6 | 7:2 4:2 2:3 4 | 6:3 5 4 3 2:2 | 6,:2 2:2 4:3 -",
  'marcha', 'X.X.x..x', 0.72);
const tocha = bravo('2 1 2 1 7 4 2 1',
  "6 6 7 6 4:2 2:2 | 3 5 3 1 5:3 - | 4 4 5 4 6:3 7 | 1':3 7 5:2 3:2 | 7:3 5 4:2 2:2 | 1 4 6 4 1':3 7 | 6:3 5 4:2 6:2 | 5 4 3 2 1:3 -",
  ['rasgueado', 'galope']);
const incendio = furia('1 2 1 2 4 7 2 1',
  "5 5 6 5 1':3 7 | 6:2 1' 6 4:2 6:2 | 1' 7 5 7 1':2 5:2 | 2':3 1' 6:3 - | 1':2 6 1' 4:2 6:2 | 7 7 5 4 2:2 4:2 | 6:2 4 6 2':3 2' | 1' 5 3 2 1:3 -");

// ---------- Rei Lagarto: língua (apojatura que estala no contratempo), poças, bote ----------
const lingua = calmo('1 1 2 1 7 1 2 1',
  "1:3 2 1:2 7,:2 | 1 ^5 - 4 3:2 1:2 | 2:3 3 2:2 4:2 | 3 ^1' - 7 5:3 - | 7:3 6 4:2 2:2 | 3:2 4 5 1':3 5 | 6:2 4 5 4:2 2:2 | 1 1 2 1 1:3 -",
  ['pedal', 'alternado'], 'X..xx.x.', 0.72);
const pocas = calmo('4 6 1 1 4 6 2 5M',
  "6:3 5 4:2 1:2 | 3:3 4 6:2 1':2 | 5:2 b5 4 3:2 5:2 | 1':3 5 3:3 - | 4:2 6:2 1':3 3' | 3':2 1':2 6:3 5 | 4:2 6:2 2':3 1' | 5:2 #7:2 5:3 -",
  ['tremolo', 'sincopa'], G0, 0.74);
const bote = bravo('1 2 1 2 3 4 2 1',
  "1 1 2 1 1':3 5 | 2 2 3 2 2':3 6 | 5 ^1' 5 3 5:2 1':2 | 6:2 4 3 2:3 - | 5:3 7 3':2 7:2 | 1':3 6 4':2 1':2 | 2':2 1' 6 4:2 6:2 | 5 4 3 2 1:3 -");
const chicote = furia('1 1 2 2 6 4 7 1',
  "1' ^5' - 4' 3':2 1':2 | 5 5 6 5 1':3 5 | 2' ^4' - 3' 2':2 6:2 | 4 4 5 4 2':3 1' | 3':3 1' 6:2 3':2 | 4':2 3' 1' 6:2 4:2 | 7:2 2':2 4':3 2' | 1' 1' 2' 1' 1':3 -");

// ---------- Troll do Vau (coop): passos pesados, e duas ocarinas como a dupla (frente e costas) ----------
const pedagio = calmo('1 1 2 1 4 1 2 1',
  "1:2 1:2 2:2 1:2 | 5:3 4 3:2 1:2 | 2:2 2:2 4:2 2:2 | 5:2 4 3 1:3 - | 6:3 4 1':2 6:2 | 5:2 3 5 1':3 - | 6:2 4:2 2:2 4:2 | 1:2 2:2 1:3 -",
  'marcha', 'X...X.x.', 0.74);
const dupla: Section = {
  ...bravo('1 1 2 2 6 4 2 5M', "1 1 2 1 5:3 - | 1':3 7 5:3 - | 2 2 3 2 6:3 - | 2':3 1' 6:3 - | 1':3 3' 1':2 6:2 | 4':3 3' 1':2 6:2 | 2':2 1' 6 4:2 6:2 | #7:5 -:3", ['marcha', 'galope']),
  lead2: "-:4 3 3 4 3 | 5:2 -:2 3 3 4 3 | -:4 4 4 6 4 | 6:2 -:2 4 4 2 4 | 6:3 1' 6:2 3:2 | 1':3 1' 6:2 4:2 | 6:2 6 4 2:2 4:2 | 5:5 -:3",
};
const investida = furia('1 3 2 1 6 7 2 1',
  "1 3 5 1' 3':3 1' | 7:2 5:2 3':3 2' | 2' 2' 3' 2' 6:2 4:2 | 5 5 6 5 1':3 - | 3' 3' 4' 3' 1':2 6:2 | 4' 4' 5' 4' 2':2 7:2 | 6:2 2':2 4':3 2' | 1' 5 3 2 1':3 -");

export const BOSS: Theme = {
  meter: 4,
  bpm: 148,
  root: 45,
  mode: PHRYGIAN,
  sections: duas(PHRYGIAN, { I: entrada(), cerco, A, B, C, D, E, F, G, A1: volta1(A), D2: volta2(D) }),
  intro: ['I'],
  form: ['A', 'B', 'A', 'C'],
  stages: [['A', 'B', 'A', 'C'], ['D', 'E', 'A1', 'D'], ['F', 'G', 'cerco', 'D2', 'F']],
  levels: {
    // Sol, pesado: marcha de martelo na bigorna.
    volcano: {
      transpose: -2, tempo: 0.95,
      sections: duas(PHRYGIAN, { martelo, fole, chifres, martelo1: volta1(martelo, ['marcha', 'galope']), martelo2: volta2(martelo, ['marcha', 'rasgueado']) }),
      stages: [['martelo', 'A', 'martelo', 'B'], ['fole', 'martelo1', 'D', 'fole'], ['chifres', 'G', 'cerco', 'martelo2', 'chifres']],
    },
    // Si: teia em campanella e tremolo.
    queen: {
      transpose: 2, tempo: 1,
      sections: duas(PHRYGIAN, { patas, fio, veneno, patas1: volta1(patas, ['campanella', 'galope']), fio2: volta2(fio, ['tremolo', 'rasgueado']) }),
      stages: [['patas', 'B', 'patas', 'A'], ['fio', 'patas1', 'E', 'fio'], ['veneno', 'fio2', 'cerco', 'G', 'veneno']],
    },
    // Ré, o mais rápido: motivo do voo e galope desde o começo.
    princes: {
      transpose: 5, tempo: 1.06,
      sections: duas(PHRYGIAN, { asas, duelo, enxame, asas1: volta1(asas), asas2: volta2(asas, 'galope') }),
      stages: [['asas', 'A', 'asas', 'C'], ['duelo', 'asas1', 'D', 'duelo'], ['enxame', 'asas2', 'cerco', 'F', 'enxame']],
    },
    // Lá eólio: pulso que ronda embaixo d'água e a maré que enche.
    sharkking: {
      mode: AEOLIAN, tempo: 1.01,
      sections: duas(AEOLIAN, { I: entrada('1 b2M/5M'), quebra: { ...C, chords: '1 b2M 1 5M' }, barbatana, mare, arpao, mordida, barbatana1: volta1(barbatana, ['galope', 'pedal']), mare1: volta1(mare), arpao2: volta2(arpao), mare2: volta2(mare, 'rasgueado') }),
      stages: [['barbatana', 'mare', 'barbatana', 'quebra'], ['arpao', 'mare1', 'barbatana1', 'arpao'], ['mordida', 'arpao2', 'cerco', 'mare2', 'mordida']],
    },
    // Dó: uivo e cavalgada na pradaria.
    gnollking: {
      transpose: 3, tempo: 1.04,
      sections: duas(PHRYGIAN, { uivo, debandada, osso, uivo1: volta1(uivo), uivo2: volta2(uivo) }),
      stages: [['uivo', 'B', 'uivo', 'A'], ['debandada', 'E', 'uivo1', 'debandada'], ['osso', 'uivo2', 'cerco', 'F', 'osso']],
    },
    // Si bemol, menor harmônica: dança matreira.
    gnomeking: {
      transpose: 1, tempo: 1.02, mode: HARMONIC,
      sections: duas(HARMONIC, { I: entrada('1 5'), quebra: { ...C, chords: '1 b2M 5 1' }, gorro, cogumelo, raizes, feitico, gorro1: volta1(gorro, ['alternado', 'galope']), cogumelo1: volta1(cogumelo), raizes2: volta2(raizes), gorro2: volta2(gorro, ['alternado', 'rasgueado']) }),
      stages: [['gorro', 'cogumelo', 'gorro', 'quebra'], ['raizes', 'gorro1', 'cogumelo1', 'raizes'], ['feitico', 'raizes2', 'cerco', 'gorro2', 'feitico']],
    },
    // Dó sustenido, frígio maior: bazar.
    treasury: {
      transpose: 4, tempo: 0.97, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, { quebra: { ...C, chords: '1 2 1 7/2' }, pechincha, moedas, saco, leilao, pechincha1: volta1(pechincha, ['sincopa', 'galope']), moedas1: volta1(moedas), saco2: volta2(saco), pechincha2: volta2(pechincha, ['sincopa', 'rasgueado']) }),
      stages: [['pechincha', 'moedas', 'pechincha', 'quebra'], ['saco', 'pechincha1', 'moedas1', 'saco'], ['leilao', 'saco2', 'cerco', 'pechincha2', 'leilao']],
    },
    // Mi, frígio maior: o flamenco do rei da tocha.
    goblinking: {
      transpose: -5, tempo: 1.03, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, { quebra: { ...C, chords: '1 2 1 7/2' }, ouro, pepitas, tocha, incendio, ouro1: volta1(ouro, GALOPE_RASG), pepitas1: volta1(pepitas), tocha2: volta2(tocha), ouro2: volta2(ouro, 'rasgueado') }, -9),
      stages: [['ouro', 'pepitas', 'ouro', 'quebra'], ['tocha', 'ouro1', 'pepitas1', 'tocha'], ['incendio', 'tocha2', 'cerco', 'ouro2', 'incendio']],
    },
    // Lá bemol: sinuoso, com estalos de língua.
    lizardking: {
      transpose: -1, tempo: 0.98,
      sections: duas(PHRYGIAN, { lingua, pocas, bote, chicote, lingua1: volta1(lingua, ['alternado', 'galope']), pocas2: volta2(pocas, ['tremolo', 'rasgueado']), bote2: volta2(bote) }),
      stages: [['lingua', 'pocas', 'lingua', 'A'], ['bote', 'lingua1', 'E', 'bote'], ['chicote', 'bote2', 'cerco', 'pocas2', 'chicote']],
    },
    // Fá sustenido grave: passos do troll e a dupla respondendo.
    coop_boss: {
      transpose: -3, tempo: 0.96,
      sections: duas(PHRYGIAN, { pedagio, dupla, investida, pedagio1: volta1(pedagio, ['marcha', 'galope']), dupla2: volta2(dupla, ['marcha', 'rasgueado']) }),
      stages: [['pedagio', 'A', 'pedagio', 'B'], ['dupla', 'pedagio1', 'D', 'dupla'], ['investida', 'dupla2', 'cerco', 'F', 'investida']],
    },
  },
};
