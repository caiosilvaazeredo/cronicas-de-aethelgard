import { AEOLIAN, HARMONIC, PHRYGIAN, PHRYG_DOM, parseChord, parseLead, type Groove, type Section, type Theme } from '../score';

/**
 * CHEFES: a luta contra o rei de cada mundo. Lá frígio, 148 bpm (cada rei muda tom e andamento).
 * Motivo da coroa: quatro marteladas e o salto, `1 1 2 1 5:3 4`. Ele aparece em toda luta.
 * Três etapas, uma por parte da vida, e cada uma guarda um recurso só dela: 0 o rei se apresenta (uma ocarina,
 * tampo ralo), 1 ele se irrita (levada que empurra e, na segunda metade, outra ocarina), 2 fúria (rasgueado, o
 * motivo na oitava de cima e o `cerco`: pedal parado e o motivo do rei cantado, antes do último ataque).
 * Três desenhos de força: peso (volcano, coop_boss, lizardking), maré (sharkking, queen), disparada (princes,
 * gnollking); os outros três dançam, e o 4º compasso da frase fica com o tampo e a ocarina.
 */

// Golpe no tampo: um desenho por etapa, cada vez mais cheio.
const G0 = 'X.......';
const G1 = 'X.xxX.x.';
const G2 = 'X.xXx.Xx';
const GALOPE_RASG: Groove[] = ['galope', 'rasgueado'];
/** Dança: três compassos de levada e um aberto, só com a batida no tampo. */
const DANCA = 'X.....x. X.....x. X.....x. x.xx.xx.';
type Forca = Section['dyn'];

/** Apresentação (etapa 0), irritado (1) e fúria (2). */
const calmo = (chords: string, lead: string, groove: Groove | Groove[], golpe = G0, dyn: Forca = 0.5): Section => ({ chords, lead, groove, golpe, dyn });
const bravo = (chords: string, lead: string, groove: Groove | Groove[] = ['sincopa', 'galope'], golpe = G1, dyn: Forca = 0.76): Section => ({ chords, lead, groove, golpe, dyn });
const furia = (chords: string, lead: string, groove: Groove | Groove[] = 'rasgueado', golpe = G2, dyn: Forca = 1): Section => ({ chords, lead, groove, golpe, dyn, lead2: 'tercas' });
/** Um trecho que volta mais forte numa etapa de cima, com a segunda ocarina em terças. */
const volta1 = (s: Section, groove: Groove | Groove[] = 'galope'): Section => ({ ...s, groove, golpe: G1, dyn: 0.8, gui: undefined, leadAlt: undefined, lead2: s.lead2 ?? 'tercas' });
const volta2 = (s: Section, groove: Groove | Groove[] = GALOPE_RASG): Section => ({ ...s, groove, golpe: G2, dyn: 1, gui: undefined, leadAlt: undefined, lead2: s.lead2 ?? 'tercas' });

/** A mesma seção com a resposta mudada: troca só os compassos dados (1 é o primeiro). */
const troca = (s: Section, novos: Record<number, string>): Section => ({ ...s, lead: s.lead.split('|').map((b, i) => novos[i + 1] ?? b.trim()).join(' | ') });
/** Um tema que volta na mesma volta: a segunda vez responde diferente, e na volta ímpar as duas trocam de lugar. */
const par = (nome: string, s: Section, novos: Record<number, string>): Record<string, Section> => {
  const r = troca(s, novos);
  // A segunda ocarina é escrita para uma melodia só: com ela, cada uma fica no seu lugar.
  return s.lead2 ? { [nome]: s, [`${nome}R`]: r } : { [nome]: { ...s, leadAlt: r.lead }, [`${nome}R`]: { ...r, leadAlt: s.lead } };
};
/** O violão anda no fim das duas frases: desce para a segunda e sobe de volta para casa. */
const ANDA = `${'-:8 | '.repeat(3)}-:5 1 7, 6, | ${'-:8 | '.repeat(3)}-:5 5, 6, 7,`;

// ---------- Tema comum: a coroa ----------
const A = calmo('1 1 2 1 6 4 2 1',
  "1 1 2 1 5:3 4 | 3:2 2:2 1:3 - | 2 2 3 2 6:3 5 | 5:1.5 4:0.5 3:2 5:3 - | 6:2 6 7 1':3 7 | 6:2 4:2 6:2 1':2 | 2':3 1' 6:2 4:2 | 3 2 1:5 -",
  ['pedal', 'pedal', 'marcha', 'sincopa']);
A.gui = ANDA;
const B = calmo('6 6 3 3 4 2 5m 5M',
  "3:3 4 3:2 1:2 | 1:2 3:2 6:3 5 | 5:3 4 5:2 7:2 | 7:1.5 6:0.5 5:2 3:2 -:2 | 4:3 5 6:2 1':2 | 2':3 1' 6:2 4:2 | 7:2 5:2 7:2 5 4 | 5:5 -:3",
  'sincopa');
// Só violão: o rei bate no chão.
const C = calmo('1 2 1 7/2', '', 'rasgueado', 'X.x.X.xx');
const D = bravo('1 2 1 3 4 6 2 1',
  "5:3 5 6 5 3:2 | 4:3 2 4 5 6:2 | 5 5 6 5 1':2 5 1' | 5:3 3 5:2 -:2 | 6:3 5 4:2 6:2 | 1':3 7 6:2 1':2 | 2':2 2' 3' 2':2 1' 6 | 1':6 -:2");
const E = bravo('4 4 1 1 2 2 5M 5M',
  "4 4 5 4 6:3 1' | 6:2 5 4 6:4 | 3 3 4 3 5:3 4 | 3:2 2 1 5:3 - | 6:3 5 6:2 2':2 | 2':2 1' 6 4:2 6:2 | 5:3 6 #7:2 5:2 | 5:2 4 5 #7:3 -",
  ['sincopa', 'galope']);
const F = furia('1 2 1 6 4 2 7 1',
  "1' 1' 2' 1' 5:3 6 | 6 6 1' 6 2':4 | 3':2 2' 1' 5:3 5 | 6:2 5 6 1':3 - | 1':3 6 1':2 6:2 | 2':3 1' 6:2 4:2 | 2':2 1' 7 4:2 7:2 | 1' 1' 2' 1' 1':3 -");
const G = furia('1 1 4 4 6 2 5M 1',
  "5 6:0.5 5:0.5 3:2 5 6:0.5 5:0.5 1':2 | 3':1.5 2':0.5 1':2 7 6 5:2 | 6 7:0.5 6:0.5 4:2 6 7:0.5 6:0.5 1':2 | 1':1.5 7:0.5 6:2 4:3 - | 6:2 1':2 3':3 2' | 2':2 1' 6 4:2 2:2 | 5:3 4 5:2 #7:2 | 1':2 5 3 1:3 -",
  GALOPE_RASG);
/**
 * Fôlego da fúria: o baixo para na tônica (pedal de verdade), os acordes passam por cima, e a ocarina canta o motivo
 * do rei, largo. Cresce até devolver o ataque.
 */
const cerco = (lead: string, chords = '1 2.1 1 2.1', dyn: Forca = [0.5, 0.85]): Section => ({ chords, lead, groove: ['pedal', 'pedal', 'pedal', 'galope'], golpe: 'X....... X....... X...x... X.x.X.xx', dyn });
/**
 * Escreve a segunda ocarina das seções em 'tercas': terça abaixo; em nota forte ou longa, a nota do
 * acorde mais perto (até a sexta). Nunca a um semitom da melodia: o automático cai em 1 contra b2 no
 * motivo da coroa. `piso`: nota mais grave, em semitons da tônica.
 */
function duas(mode: number[], secs: Record<string, Section>, piso = 0, size = 8): Record<string, Section> {
  const semi = (d: number) => 12 * Math.floor(d / 7) + mode[((d % 7) + 7) % 7];
  const pc = (x: number) => ((x % 12) + 12) % 12;
  const nota = (d: number) => `${(((d % 7) + 7) % 7) + 1}${d < 0 ? ',' : "'".repeat(Math.floor(d / 7))}`;
  const voz = (s: Section): Section => {
    if (s.lead2 !== 'tercas') return s;
    const chords = s.chords.split(' ').map((c) => c.split('/').map((x) => parseChord(x, mode).tones.map(pc)));
    const lead2 = parseLead(s.lead, mode, size).map((bar, i) =>
      bar.map((n) => {
        const pcs = chords[i][Math.floor((n.at / size) * chords[i].length)];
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
  "1:3 1 1:2 5:2 | 3:2 4 2 1:3 - | 2:3 2 2:2 6:2 | 5:4 3:2 -:2 | 1':3 1' 1':2 7:2 | 5:2 7:2 5:2 3:2 | 4:3 5 6:2 4:2 | 3 2 1:5 -",
  ['marcha', 'respiro', 'marcha', 'respiro'], 'X...X... X.......', 0.5);
martelo.gui = ANDA;
const fole = bravo('6 7 1 1 6 4 2 5M',
  "6:3 5 3:2 6:2 | 7:3 5 4:2 7:2 | 1' 1' 2' 1' 5:3 4 | 3:2 4 3 1:3 - | 1':3 3' 1':2 6:2 | 4:2 6:2 1':2 4':2 | 2':3 1' 6:2 2':2 | 5:5 -:3",
  ['marcha', 'galope']);
const chifres = furia('1 2 1 2 4 3 2 1',
  "1 1 2 1 1' 1' 2' 1' | 6:3 4 6:2 2':2 | 1' 1' 2' 1' 5':3 4' | 2':3 1' 6:4 | 4':3 3' 1':2 6:2 | 5:2 7:2 3':3 1' | 2':2 1' 6 4:2 6:2 | 1' 5 3 2 1:3 -");

// ---------- Aranha-Rainha: oito patas (cromatismo rasteiro), o fio e o veneno ----------
const patas = calmo('1 1 2 2 1 7 2 1',
  "5 6 5 b5 5:3 3 | 1:2 3 2 1:3 - | 6 7 6 5 6:3 4 | 2:2 4 3 2:3 - | 5 6 5 b5 5:2 1':2 | 7:3 6 4:2 2:2 | 4:2 3 2 6:3 4 | 5 b5 4 3 1:3 -",
  ['campanella', 'respiro', 'campanella', 'pedal'], 'X.....xx', [0.35, 0.62]);
const fio = bravo('4 4 1 1 6 2 5M 5M',
  "1':3 7 6:2 4:2 | 6:5 5 4:2 | 5:3 4 3:2 5:2 | 1':5 -:3 | 1':2 2' 1' 6:3 5 | 4:2 6:2 2':3 1' | #7:3 5 4':2 #7:2 | 5:6 -:2",
  ['tremolo', 'galope'], G1, [0.62, 0.84]);
const veneno = furia('1 2 1 2 6 4 5M 1',
  "5:0.5 6:0.5 5 3 5 1':3 7 | 6:0.5 7:0.5 6 4 6 2':3 1' | 3' 2' 1' 7 1':2 5:2 | 6 5 4 3 4:2 2:2 | 3:2 6:2 1':2 3':2 | 1':3 6 4:2 6:2 | 5 #7 2' #7 5:2 #7:2 | 1' 1' 2' 1' 1':3 -", 'rasgueado', G2, [0.84, 1]);

// ---------- Príncipes morcego e abelha: o motivo do voo `1:3 5:3 1':2` e um duelo de ocarinas ----------
const asas = calmo('1 1 2 1 6 7 2 1',
  "1:3 5:3 1':2 | 7:2 6 7 5:3 - | 2:3 6:3 2':2 | 1':2 7 6 5:3 - | 1:3 6:3 1':2 | 2':3 7 4:2 7:2 | 6:3 5 4:2 2:2 | 1 1 2 1 5:3 -",
  ['galope', 'pedal'], 'X.....x.', 0.48);
const duelo: Section = {
  ...bravo('4 4 1 1 2 7 6 5M', "4:3 6:3 1':2 | -:4 6 7 6 5 | 3:3 5:3 1':2 | -:4 5 6 5 4 | 6:3 4:3 2':2 | -:4 7 1' 7 5 | 1':3 6:3 3':2 | 5:2 #7:2 5:3 -"),
  lead2: "-:8 | 6 7 6 5 4:4 | -:8 | 5 6 5 4 3:4 | -:8 | 7 1' 7 5 4:4 | -:8 | 2:2 4:2 2:3 -",
};
const enxame = furia('1 2 1 3 6 7 2 1',
  "1' 5 1' 5 1':2 2':2 | 2' 6 2' 6 2':2 1':2 | 3':3 1':3 5:2 | 5:2 7:2 5:2 3:2 | 1:3 6:3 1':2 | 7:3 4:3 2':2 | 2' 1' 6 4 2:2 6:2 | 1':3 5:3 1':2",
  ['galope', 'galope', 'rasgueado', 'galope']);

// ---------- Rei Tubarão (eólio, 3/4): o único rei em três, no balanço do mar. A barbatana ronda e some, a maré
// enche, o arpão sobe de uma vez, a mordida fecha em 3 + 3. Cada seção cresce como onda ----------
const barbatana: Section = {
  chords: '1 1.7 6 1 6 4 b2M 5M',
  lead: "1:3 3:2 2 | 1:3 -:3 | 1:3 3:2 4 | 5:3 -:3 | 6:3 5:2 3 | 4:2 6 1':3 | b2':3 1':2 6 | 5:4 -:2",
  groove: ['pedal', 'respiro', 'pedal', 'respiro', 'pedal', 'pedal', 'valsa', 'valsa'], golpe: 'X..... ......', dyn: [0.3, 0.62],
  gui: "-:6 | -:3 1 7, 6, | -:6 | -:3 1 2 3 | -:6 | -:6 | -:6 | -:3 5, 6, #7,",
};
const mare: Section = {
  chords: '6 7 1 1.3 4 5m 6 5M',
  lead: "3:2 4 6:3 | 7:2 6 4:3 | 5:2 6 1':3 | 5:2 3 1:2 - | 4:2 5 1':3 | 2':3 7:2 5 | 3':3 1':2 6 | #7:4 -:2",
  groove: ['valsa', 'valsa', 'valsa', 'arpejo', 'valsa', 'valsa', 'sincopa', 'sincopa'], golpe: 'X.....', dyn: [0.38, 0.66],
};
const arpao: Section = {
  chords: '1 6 3 7 1 4 b2M 5M',
  lead: "1:2 5 3':3 | 1':2 6 3:3 | 5:2 7 3':3 | 2':2 7 4:2 - | 1':2 5 3':3 | 4':3 2':2 1' | b2':2 6 4:2 6 | #7:2 2' 5:2 -",
  groove: ['galope', 'sincopa'], golpe: 'X..X.x', dyn: [0.66, 0.86],
};
const mordida: Section = {
  chords: '1 1 b2M b2M 4 6 b2M/5M 1',
  lead: "1' 5 1' 3':3 | 1' 5 1' 5':2 3' | 4' b2' 4' b2':3 | 6 4 6 4':2 b2' | 4':2 3' 1' 6 4 | 3':2 1' 6:3 | b2':2 6 #7:2 2' | 1':3 1:2 -",
  lead2: 'tercas', groove: 'rasgueado', golpe: 'X.xX.x X.xXxx', dyn: [0.86, 1],
};
const cercoMar: Section = {
  chords: '1 6.1 4.1 5M.1 1 6.1 4.1 5M',
  lead: "5:4 3:2 | 6:3 5 4 3 | 4:3 6:2 1' | #7:4 -:2 | 1':4 5:2 | 3':3 1':2 6 | 4':3 1':2 6 | #7:3 2':2 -",
  groove: ['pedal', 'pedal', 'pedal', 'pedal', 'pedal', 'pedal', 'galope', 'rasgueado'], golpe: 'X..... X..... X..x.. X..x.. X..x.. X..x.. X.xX.x X.xXxx', dyn: [0.45, 0.95],
};

// ---------- Rei Gnoll: o uivo (salto de oitava), a debandada, o osso gigante ----------
const uivo = calmo('1 1 2 1 6 4 7 1',
  "1:2 ^1':5 5 | 5 4 3:2 1:3 - | 2:2 ^2':5 1' | 5 6 5 3 1:3 - | 6:2 ^3':4 2' 1' | 1':2 6:2 4:3 5 | 7:3 4 2:2 4:2 | 5 4 2 1:4 -",
  ['galope', 'pedal'], 'X.....x.', 0.5);
const debandada = bravo('1 3 4 2 1 3 2 1',
  "5 5 3 5 1':2 5:2 | 7 7 5 7 3':2 7:2 | 6 6 4 6 1':2 6:2 | 2':3 1' 6:3 - | 1':2 5 1' 3':2 1':2 | 5:3 7 5:2 3:2 | 4:2 2 4 6:2 2':2 | 1':5 -:3");
const osso = furia('1 2 6 1 4 7 2 1',
  "1 1 2 1 1':3 5 | 2' 2' 1' 6 4:3 2 | 3:2 5 1' 3':3 2' | 1' 5 3 5 1':3 - | ^1':3 6 4:2 1':2 | 2':2 7 2' 4:2 7:2 | 6:2 4 6 2':3 2' | 1' 1' 2' 1' 1:3 -");

// ---------- Rei Gnomo (menor harmônica): pulinhos, cogumelo, raízes e feitiço ----------
const gorro = calmo('1 5 1 4 1 6 b2M 5',
  "1 1 2 1 5:2 1:2 | 2 2 4 2 5:2 7,:2 | 1 3 5 3 1':2 5:2 | 6:2 4 6 4:3 - | 5 5 6 5 1':2 3':2 | 1':2 6:2 3:2 6:2 | 4 b2 4 6 b2':3 1' | 7:2 5 4 2:3 -",
  ['alternado', 'marcha', 'alternado', 'respiro'], DANCA, 0.55);
const cogumelo = calmo('6 3M 4 5 6 b7M 5 1',
  "1':3 6 3:2 6:2 | 5:3 3 5:2 1':2 | 6 5 4:2 1':2 6:2 | 5:2 7:2 5:3 - | 3':3 1' 6:2 1':2 | 2':2 b7 2' 4':3 2' | 7:2 2' 7 5:2 4:2 | 5 3 2 7, 1:3 -",
  'sincopa', DANCA, 0.55);
const raizes = bravo('1 1 4 4 5 5 1 5',
  "5:1.5 5:0.5 6 5 1':2 5:2 | 3:1.5 3:0.5 4 3 5:3 - | 6:1.5 6:0.5 7 6 1':2 4':2 | 1':2 6:2 4:3 5 | 7:3 2' 7:2 5:2 | 2':3 4' 2':2 7:2 | 1':2 5:2 3:2 5:2 | 7 5 4 2 5:3 -",
  ['alternado', 'galope']);
const feitico = furia('1 b2M 1 b2M 4 6 5 1',
  "1' 1' 2' 1' 5':3 3' | 4':2 b2' 4' 6:2 b2':2 | 1' 3' 1' 5 3:2 5:2 | 6 4 6 b2' 4':3 - | 4':3 3' 1':2 6:2 | 3':2 1' 3' 6:2 1':2 | 2' 7 5 7 2':2 7:2 | 1' 7 1' 5 1':3 -");

// ---------- Mercador goblin (frígio maior): pechincha (oferta e recusa), moedas, fuga, leilão ----------
const pechincha = calmo('1 2 1 2 4 1 7 1',
  "1 1 2 1 5:3 4 | 4:2 3 2 6,:3 - | 3 3 4 3 1':3 7 | 6:2 5 4 2:3 - | 6:1.5 6:0.5 5 4 1':2 6:2 | 5:2 3 5 1:3 - | 4:3 3 2:2 7,:2 | 1 1 2 1 1:3 -",
  ['sincopa', 'marcha', 'sincopa', 'respiro'], DANCA, 0.55);
const moedas = calmo('4 4 1 1 2 7 2 1',
  "4:3 5 6:2 1':2 | 1':2 7 6 4:3 - | 5:3 4 3:2 5:2 | 1':3 7 5:3 - | 6:3 1' 2':2 6:2 | 7 7 1' 7 4:2 2:2 | 4:2 6:2 2':3 1' | 1' 7 5 3 1:3 -",
  ['campanella', 'alternado', 'campanella', 'respiro'], DANCA, 0.55);
const saco = bravo('1 1 2 2 4 7 2 1',
  "5 5 6 5 3':3 2' | 1':2 7 6 5:3 - | 6:2 5 6 4:3 2 | 6:2 5 4 2:3 - | 4:3 5 6:3 1' | 7:2 4:2 2':2 7:2 | 6:3 5 4:2 2:2 | 3:2 5 3 1:3 -",
  ['sincopa', 'galope']);
// Os lances sobem de tom maior em tom maior antes de o martelo cair no 1.
const leilao = furia('6M 7M 1 1 4 1 2 1',
  "1':3 6 b3':2 1':2 | 7:3 4 #2':2 7:2 | 1' 1' 2' 1' 3':3 2' | 1':2 5 3 5:3 - | 1':3 6 4:2 6:2 | 5:2 1':2 3':3 1' | 2':3 1' 6:2 4:2 | 3 5 1' 3' 1':3 -");

// ---------- Rei Goblin da Tocha (mi frígio maior, o tom do violão flamenco): coroa, pepitas, tocha, incêndio ----------
const ouro = calmo('1 1 2 1 7 2 4 1',
  '1 1 2 1 5:3 4 | 3:2 4 3 1:3 - | 2:3 6, 2:2 4:2 | 3 3 4 3 1:3 - | 4:3 2 7,:2 4:2 | 6:3 5 4:2 2:2 | 4:2 5 4 1:2 6,:2 | 1 7, 5, 7, 1:3 -',
  ['pedal', 'rasgueado', 'pedal', 'respiro'], DANCA, 0.5);
// Conta cada pepita: uma, duas, três...
const pepitas = calmo('4 1 2 1 4 7 2 2',
  "1 - 4 - 6:3 4 | 5 5 3 - 1:3 - | 2 - 4 - 6:3 5 | 5:2 4 3 1:3 - | 6 6 4 6 1':3 6 | 7:2 4:2 2:3 4 | 6:3 5 4 3 2:2 | 6,:2 2:2 4:3 -",
  ['marcha', 'marcha', 'marcha', 'respiro'], DANCA, 0.52);
const tocha = bravo('2 1 2 1 7 4 2 1',
  "6 6 7 6 4:2 2:2 | 3 5 3 1 5:3 - | 4 4 5 4 6:3 7 | 1':3 7 5:2 3:2 | 7:3 5 4:2 2:2 | 1 4 6 4 1':3 7 | 6:3 5 4:2 6:2 | 5 4 3 2 1:3 -",
  ['rasgueado', 'galope']);
// Pega fogo de fora para dentro: dois acordes maiores emprestados antes de chegar ao 1.
const incendio = furia('6M 7M 1 1 4 7 2 1',
  "1':3 6 b3:2 6:2 | 7:3 4 #2:2 4:2 | 5 5 6 5 3:3 5 | 1':2 7 5 3:3 - | 1':2 6 1' 4:2 6:2 | 7 7 5 4 2:2 4:2 | 6:2 4 6 2':3 2' | 1' 5 3 2 1:3 -");

// ---------- Rei Lagarto: língua (apojatura que estala no contratempo), poças, bote ----------
// O trítono do pântano (b5M) no 2º compasso.
const lingua = calmo('1 b5M 1 2 7 1 2 1',
  "1:3 2 1:2 7,:2 | 2 ^b5 - 4 2:3 - | 3 ^1' - 7 5:3 4 | 4:2 6 4 2:3 - | 7:3 6 4:2 2:2 | 3:2 4 5 1':3 5 | 6:2 4 5 4:2 2:2 | 1 1 2 1 1:3 -",
  ['respiro', 'pedal'], 'X....... X..xx...', 0.5);
const pocas = calmo('4 6 1 1 4 6 2 5M',
  "6:3 5 4:2 1:2 | 3:3 4 6:2 1':2 | 5:2 b5 4 3:2 5:2 | 1':3 5 3:3 - | 4:2 6:2 1':3 3' | 3':2 1':2 6:3 5 | 4:2 6:2 2':3 1' | 5:2 #7:2 5:3 -",
  ['tremolo', 'respiro', 'tremolo', 'sincopa'], G0, 0.5);
const bote = bravo('1 2 1 2 3 4 2 1',
  "1 1 2 1 1':3 5 | 2:2 3 2 2':3 6 | 5 ^1' 5 3 5:2 1':2 | 6:2 4 3 2:3 - | 5:3 7 3':2 7:2 | 1':3 6 4':2 1':2 | 2':2 1' 6 4:2 6:2 | 5 4 3 2 1:3 -");
const chicote = furia('1 1 2 2 6 4 7 1',
  "1' 5' - 4' 3':2 1':2 | 5 5 6 5 1':3 5 | 2' ^4' - 3' 2':2 6:2 | 4 4 5 4 2':3 1' | 3':3 1' 6:2 3':2 | 4':2 3' 1' 6:2 4:2 | 7:2 2':2 4':3 2' | 1' 1' 2' 1' 1':3 -");

// ---------- Troll do Vau (coop): passos pesados, e duas ocarinas como a dupla (frente e costas) ----------
const pedagio = calmo('1 1 2 1 4 1 2 1',
  "1:2 1:2 2:2 1:2 | 5:3 4 3:2 1:2 | 2:2 2:2 4:2 2:2 | 5:2 4 3 1:3 - | 6:3 4 1':2 6:2 | 5:2 3 5 1':3 - | 6:2 4:2 2:2 4:2 | 1:2 4 2 1:3 -",
  ['marcha', 'respiro', 'marcha', 'respiro'], 'X...X... X.......', 0.5);
const dupla: Section = {
  ...bravo('1 1 2 2 6 4 2 5M', "1 1 2 1 5:3 - | 1':3 7 5:3 - | 2:2 4 6 4:3 - | 2':3 1' 6:3 - | 1':3 3' 1':2 6:2 | 4':3 3' 1':2 6:2 | 2':2 1' 6 4:2 6:2 | #7:5 -:3", ['marcha', 'galope']),
  lead2: "-:4 3 3 4 3 | 5:2 -:2 3 3 4 3 | -:4 4 4 6 4 | 6:2 -:2 4 4 2 4 | 6:3 1' 6:2 3:2 | 1':3 1' 6:2 4:2 | 6:2 6 4 2:2 4:2 | 5:5 -:3",
};
const investida = furia('1 3 2 1 6 7 2 1',
  "1 3 5 1' 3':3 1' | 7:2 5:2 3':3 2' | 2:2 2:2 4:2 2':2 | 5:2 5:2 1':3 - | 3':2 3':2 4':2 3':2 | 4' 4' 5' 4' 2':2 7:2 | 6:2 2':2 4':3 2' | 1' 5 3 2 1':3 -");

export const BOSS: Theme = {
  meter: 4,
  bpm: 148,
  root: 45,
  mode: PHRYGIAN,
  sections: duas(PHRYGIAN, {
    I: entrada(), cerco: cerco("1:3 3 5:4 | 4:2 2:2 6:3 5 | 1 1 2 1 1':4 | 2 4 6 1' 2':3 -"), A, B, C, E, G, A1: volta1(A), D2: volta2(D),
    ...par('D', D, { 4: "3':3 1' 5:2 -:2", 7: "6:3 4 2':2 3' 2'", 8: "1':2 5 3 1:3 -" }),
    ...par('F', F, { 3: "5:2 1':2 3':3 1'", 4: "2':2 1' 6 1':3 -", 7: "4':3 2' 7:2 2':2", 8: "1':3 5 1':3 -" }),
  }),
  intro: ['I'],
  form: ['A', 'B', 'A', 'C'],
  stages: [['A', 'B', 'A', 'C'], ['D', 'E', 'A1', 'DR'], ['F', 'G', 'cerco', 'D2', 'FR']],
  levels: {
    // Sol, pesado: o martelo cai e o compasso seguinte fica ressoando.
    volcano: {
      transpose: -2, tempo: 0.95,
      sections: duas(PHRYGIAN, {
        ...par('martelo', martelo, { 3: '2:3 4 6:2 4:2', 4: '5:3 3 1:3 -', 7: "6:3 4 2':2 6:2", 8: '5:2 3:2 1:3 -' }),
        ...par('fole', fole, { 4: "3 5 1' 5 1:3 -", 7: "4:3 6 2':2 4':2", 8: '#7:5 -:3' }),
        ...par('chifres', chifres, { 1: "5:2 3:2 1':3 5", 4: "2':2 6 1' 2':3 -", 7: "6:2 2':2 4':3 2'", 8: "3' 1' 5 3 1:3 -" }),
        cerco: cerco("5:3 3 1:2 3:2 | 4:3 2 6:3 - | 5:3 7 1':4 | 6:2 4:2 2':2 6 -"),
        martelo1: volta1(martelo, ['marcha', 'galope']), martelo2: volta2(martelo, ['marcha', 'rasgueado']),
      }),
      stages: [['martelo', 'A', 'marteloR', 'B'], ['fole', 'martelo1', 'D', 'foleR'], ['chifres', 'G', 'cerco', 'martelo2', 'chifresR']],
    },
    // Si: teia em campanella e tremolo; cada seção sobe como a aranha pelo fio.
    queen: {
      transpose: 2, tempo: 1,
      sections: duas(PHRYGIAN, {
        ...par('patas', patas, { 3: '6 7 6 5 4:3 2', 4: '4:2 6 4 2:3 -', 7: '6:2 5 4 2:3 4', 8: '3 4 3 2 1:3 -' }),
        ...par('fio', fio, { 3: "3':3 2' 1':2 5:2", 4: '3:5 -:3', 7: "4':3 #7 5:2 #7:2", 8: '#7:6 -:2' }),
        ...par('veneno', veneno, { 3: "5:0.5 6:0.5 5 3 1' 3':3 2'", 4: "2':2 1' 6 4:3 -", 7: "4':2 #7 5 4:2 #7:2", 8: "1' 5 b5 5 1':3 -" }),
        cerco: cerco("5:2 6 5 b5 5:2 - | 6:3 4 2:3 - | 5:2 6 5 7 1':2 - | 4:2 6 1' 2':3 -"),
        patas1: volta1(patas, ['campanella', 'galope']), fio2: volta2(fio, ['tremolo', 'rasgueado']),
      }),
      stages: [['patas', 'B', 'patasR', 'A'], ['fio', 'patas1', 'E', 'fioR'], ['veneno', 'fio2', 'cerco', 'G', 'venenoR']],
    },
    // Ré, o mais rápido: motivo do voo e disparada, sem parar para apresentação.
    princes: {
      transpose: 5, tempo: 1.06,
      sections: duas(PHRYGIAN, {
        ...par('asas', asas, { 3: "4:3 6:3 2':2", 4: "1':1.5 7:1.5 5:4 -", 7: "2':3 1' 6:2 4:2", 8: "5 5 6 5 1':3 -" }),
        ...par('duelo', duelo, { 3: "1':3 5:3 3:2", 7: "3':3 1':3 6:2", 8: "#7:2 2':2 5:3 -" }),
        ...par('enxame', enxame, { 3: "3' 1' 3' 1' 5:2 1':2", 4: "7:3 5:3 7:2", 7: "2':3 1' 6:2 4:2", 8: "5:3 1':3 5 -" }),
        cerco: cerco("1:2 5:2 1':4 | 2':2 1' 6 4:3 - | 3:2 5:2 3':4 | 2':1.5 1':1.5 6:2 2':2 -"),
        asas1: volta1(asas), asas2: volta2(asas, 'galope'),
      }),
      stages: [['asas', 'asasR', 'A'], ['duelo', 'asas1', 'D', 'dueloR'], ['enxame', 'asas2', 'cerco', 'F', 'enxameR']],
    },
    // Lá eólio, 3/4: o mar.
    sharkking: {
      mode: AEOLIAN, meter: 3, tempo: 1.01,
      sections: duas(AEOLIAN, {
        I: { ...entrada('1 b2M 5M'), golpe: 'X.xX.x' }, quebra: { ...C, chords: '1 b2M 1 5M', golpe: 'X.xX.x X.xXxx', dyn: [0.5, 0.72] },
        ...par('barbatana', barbatana, { 3: "3:3 1':2 7", 4: '5:3 -:3', 6: "1':3 6:2 4", 7: "b2':2 6 4:2 b2" }),
        ...par('arpao', arpao, { 3: "7:2 5 3':3", 4: "4':2 2' 7:2 -", 6: "1':2 6 4':3", 7: "b2':3 4':2 b2'", 8: "2':2 #7 5:2 -" }),
        ...par('mordida', mordida, { 3: "b2' 6 b2' 4':3", 4: "4' b2' 6 4:2 -", 6: "1':2 3' 6:3", 8: "3' 1' 5 1:2 -" }),
        mare, cerco: cercoMar,
        barbatana1: { ...volta1(barbatana, ['galope', 'pedal']), golpe: 'X..X.x' }, mare1: { ...volta1(mare, ['galope', 'sincopa']), golpe: 'X..X.x', dyn: [0.7, 0.88] },
        arpao2: { ...volta2(arpao, GALOPE_RASG), golpe: 'X.xX.x X.xXxx' }, mare2: { ...volta2(mare, 'rasgueado'), golpe: 'X.xX.x' },
      }, 0, 6),
      stages: [['barbatana', 'mare', 'barbatanaR', 'quebra'], ['arpao', 'mare1', 'arpaoR', 'barbatana1'], ['mordida', 'arpao2', 'cerco', 'mare2', 'mordidaR']],
    },
    // Dó: uivo e cavalgada na pradaria, desde o primeiro compasso.
    gnollking: {
      transpose: 3, tempo: 1.04,
      sections: duas(PHRYGIAN, {
        ...par('uivo', uivo, { 3: "2:2 ^2':4 1' 6", 4: '5:2 3 2 1:3 -', 7: "7:2 ^2':4 1' 7", 8: '5 4 2 5 1:3 -' }),
        ...par('debandada', debandada, { 3: "1' 1' 6 1' 4':2 1':2", 4: '6:3 5 4:3 -', 7: "6 6 4 6 2':2 4':2", 8: "3':2 1':3 -:3" }),
        ...par('osso', osso, { 3: "6 6 1' 6 3':3 1'", 4: "5 3 5 1' 3':3 -", 7: "4':3 2' 6:2 2':2", 8: "1':2 5 3 1:3 -" }),
        cerco: cerco("1:2 ^1':6 | 6 5 4:3 -:3 | 3:2 ^3':6 | 2':2 1' 6 4':3 -"),
        uivo1: volta1(uivo), uivo2: volta2(uivo),
      }),
      stages: [['uivo', 'uivoR', 'B'], ['debandada', 'E', 'uivo1', 'debandadaR'], ['osso', 'uivo2', 'cerco', 'F', 'ossoR']],
    },
    // Si bemol, menor harmônica: dança matreira.
    gnomeking: {
      transpose: 1, tempo: 1.02, mode: HARMONIC,
      sections: duas(HARMONIC, {
        I: entrada('1 5'), quebra: { ...C, chords: '1 b2M 5 1' }, cogumelo,
        ...par('gorro', gorro, { 3: "5 3 5 1' 3':2 1':2", 4: "4 6 4 6 1':3 -", 7: "6 4 6 b2' 4':3 b2'", 8: '7 5 4 2 5:3 -' }),
        ...par('raizes', raizes, { 3: "4:1.5 4:0.5 6 4 1':2 6:2", 4: "4':2 1':2 6:3 -", 7: "3':2 1':2 5:2 3:2", 8: '2:2 4 5 7:3 -' }),
        ...par('feitico', feitico, { 3: "5 3 5 1' 3':2 1':2", 4: "b2' 6 4 6 b2':3 -", 7: "7 5 7 2' 4':2 2':2", 8: "3' 1' 5 3 1:3 -" }),
        cerco: cerco("1 3 5 3 1':3 - | 7 5 2 5 2':3 - | 6 4 1 4 1':2 6:2 | 7:2 2' 7 5:3 -", '1 5.1 4.1 5'),
        gorro1: volta1(gorro, ['alternado', 'galope']), cogumelo1: volta1(cogumelo), raizes2: volta2(raizes), gorro2: volta2(gorro, ['alternado', 'rasgueado']),
      }),
      stages: [['gorro', 'cogumelo', 'gorroR', 'quebra'], ['raizes', 'gorro1', 'cogumelo1', 'raizesR'], ['feitico', 'raizes2', 'cerco', 'gorro2', 'feiticoR']],
    },
    // Dó sustenido, frígio maior: bazar.
    treasury: {
      transpose: 4, tempo: 0.97, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, {
        quebra: { ...C, chords: '1 2 1 7/2' }, moedas,
        ...par('pechincha', pechincha, { 3: '5 5 6 5 3:3 1', 4: '2:2 3 4 6:3 -', 7: "4:3 6 2':2 4:2", 8: '3 5 3 2 1:3 -' }),
        ...par('saco', saco, { 3: "4:3 6 2':3 1'", 4: '4 5 4 3 2:3 -', 7: "2':2 1' 6 4:2 2:2", 8: '5 4 3 2 1:3 -' }),
        ...par('leilao', leilao, { 3: "3' 2' 1' 5 1':2 3':2", 4: "1' 3 5 1' 5:3 -", 7: "6 4 6 2' 4:2 6:2", 8: "5 3 5 1' 1:3 -" }),
        cerco: cerco("3:3 4 5:2 3:2 | 4:3 6 2':3 - | 5:3 4 3:2 1':2 | 7:1.5 6:1.5 4:2 2:2 -", '1 2.1 1 7.1'),
        pechincha1: volta1(pechincha, ['sincopa', 'galope']), moedas1: volta1(moedas), saco2: volta2(saco), pechincha2: volta2(pechincha, ['sincopa', 'rasgueado']),
      }),
      stages: [['pechincha', 'moedas', 'pechinchaR', 'quebra'], ['saco', 'pechincha1', 'moedas1', 'sacoR'], ['leilao', 'saco2', 'cerco', 'pechincha2', 'leilaoR']],
    },
    // Mi, frígio maior: o flamenco do rei da tocha.
    goblinking: {
      transpose: -5, tempo: 1.03, mode: PHRYG_DOM,
      sections: duas(PHRYG_DOM, {
        quebra: { ...C, chords: '1 2 1 7/2' }, pepitas,
        ...par('ouro', ouro, { 3: '4:3 2 6,:2 2:2', 4: '5 4 3 2 1:3 -', 7: "1':2 6 4 6:2 4:2", 8: '3 2 1 5, 1:3 -' }),
        ...par('tocha', tocha, { 3: "6 4 6 7 2':3 1'", 4: "1' 7 5 4 3:3 -", 7: "4:3 6 2':2 6:2", 8: "5 3 5 7 1':3 -" }),
        ...par('incendio', incendio, { 3: "5 3 5 7 1':2 5:2", 4: "3:2 4 5 1':3 -", 7: "2':2 1' 6 4:2 6:2", 8: '5 3 2 7, 1:3 -' }),
        cerco: cerco("1:3 7, 1:2 3:2 | 4:3 2 6,:3 - | 5:3 4 5:2 1':2 | 7:2 4:2 2:3 -", '1 2.1 1 7'),
        ouro1: volta1(ouro, GALOPE_RASG), pepitas1: volta1(pepitas), tocha2: volta2(tocha), ouro2: volta2(ouro, 'rasgueado'),
      }, -9),
      stages: [['ouro', 'pepitas', 'ouroR', 'quebra'], ['tocha', 'ouro1', 'pepitas1', 'tochaR'], ['incendio', 'tocha2', 'cerco', 'ouro2', 'incendioR']],
    },
    // Si bemol, meio tom acima da fase: sinuoso, com estalos de língua no silêncio.
    lizardking: {
      transpose: 1, tempo: 0.98,
      sections: duas(PHRYGIAN, {
        pocas,
        ...par('lingua', lingua, { 3: "5 ^1' - 7 3:3 4", 4: "6:2 4 6 2':3 -", 7: '4:2 6 4 2:2 4:2', 8: '3 ^5 - 2 1:3 -' }),
        ...par('bote', bote, { 3: "3 ^1' 3 5 1':2 3':2", 4: "4 ^2' - 1' 6:3 -", 7: "4 ^2' 4 6 2':2 4':2", 8: "3':2 1' 5 1:3 -" }),
        ...par('chicote', chicote, { 3: "4 ^2' - 1' 6:2 2':2", 4: "4':2 2' 6 4:3 -", 7: "4':3 2' 7:2 2':2", 8: "1' 5' - 4' 1':3 -" }),
        cerco: cerco("1 ^5 - 4 3:4 | 4 ^6 - 5 4:3 - | 3 ^1' - 7 5:4 | 6 ^2' - 1' 6:2 4:2"),
        lingua1: volta1(lingua, ['alternado', 'galope']), pocas2: volta2(pocas, ['tremolo', 'rasgueado']), bote2: volta2(bote),
      }),
      stages: [['lingua', 'pocas', 'linguaR', 'A'], ['bote', 'lingua1', 'E', 'boteR'], ['chicote', 'bote2', 'cerco', 'pocas2', 'chicoteR']],
    },
    // Fá sustenido grave: passos do troll, um compasso de chão entre eles, e a dupla respondendo.
    coop_boss: {
      transpose: -3, tempo: 0.96,
      sections: duas(PHRYGIAN, {
        ...par('pedagio', pedagio, { 3: '4:2 4:2 6:2 4:2', 4: '3:2 2 3 5:3 -', 7: "2':2 6:2 4:2 2:2", 8: '3:2 4 2 1:3 -' }),
        ...par('dupla', dupla, { 7: "4':2 2' 6 2':2 4:2" }),
        ...par('investida', investida, { 3: "6:2 6:2 2':2 6:2", 4: "5 5 6 5 1':3 -", 7: "4':3 2' 6:2 4:2", 8: "3':2 1' 5 1:3 -" }),
        cerco: cerco("1:2 1:2 5:4 | 6:2 6:2 4:3 - | 3:2 3:2 1':4 | 2':2 1':2 6:2 4:2"),
        pedagio1: volta1(pedagio, ['marcha', 'galope']), dupla2: volta2(dupla, ['marcha', 'rasgueado']),
      }),
      stages: [['pedagio', 'A', 'pedagioR', 'B'], ['dupla', 'pedagio1', 'D', 'duplaR'], ['investida', 'dupla2', 'cerco', 'G', 'investidaR']],
    },
  },
};
