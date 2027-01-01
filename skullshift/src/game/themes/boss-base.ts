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
export const G0 = 'X.......';
export const G1 = 'X.xxX.x.';
export const G2 = 'X.xXx.Xx';
export const GALOPE_RASG: Groove[] = ['galope', 'rasgueado'];
/** Dança: três compassos de levada e um aberto, só com a batida no tampo. */
export const DANCA = 'X.....x. X.....x. X.....x. x.xx.xx.';
export type Forca = Section['dyn'];

/** Apresentação (etapa 0), irritado (1) e fúria (2). */
export const calmo = (chords: string, lead: string, groove: Groove | Groove[], golpe = G0, dyn: Forca = 0.5): Section => ({ chords, lead, groove, golpe, dyn });
export const bravo = (chords: string, lead: string, groove: Groove | Groove[] = ['sincopa', 'galope'], golpe = G1, dyn: Forca = 0.76): Section => ({ chords, lead, groove, golpe, dyn });
export const furia = (chords: string, lead: string, groove: Groove | Groove[] = 'rasgueado', golpe = G2, dyn: Forca = 1): Section => ({ chords, lead, groove, golpe, dyn, lead2: 'tercas' });
/** Um trecho que volta mais forte numa etapa de cima, com a segunda ocarina em terças. */
export const volta1 = (s: Section, groove: Groove | Groove[] = 'galope'): Section => ({ ...s, groove, golpe: G1, dyn: 0.8, gui: undefined, leadAlt: undefined, lead2: s.lead2 ?? 'tercas' });
export const volta2 = (s: Section, groove: Groove | Groove[] = GALOPE_RASG): Section => ({ ...s, groove, golpe: G2, dyn: 1, gui: undefined, leadAlt: undefined, lead2: s.lead2 ?? 'tercas' });

/** A mesma seção com a resposta mudada: troca só os compassos dados (1 é o primeiro). */
export const troca = (s: Section, novos: Record<number, string>): Section => ({ ...s, lead: s.lead.split('|').map((b, i) => novos[i + 1] ?? b.trim()).join(' | ') });
/** Um tema que volta na mesma volta: a segunda vez responde diferente, e na volta ímpar as duas trocam de lugar. */
export const par = (nome: string, s: Section, novos: Record<number, string>): Record<string, Section> => {
  const r = troca(s, novos);
  // A segunda ocarina é escrita para uma melodia só: com ela, cada uma fica no seu lugar.
  return s.lead2 ? { [nome]: s, [`${nome}R`]: r } : { [nome]: { ...s, leadAlt: r.lead }, [`${nome}R`]: { ...r, leadAlt: s.lead } };
};
/** O violão anda no fim das duas frases: desce para a segunda e sobe de volta para casa. */
export const ANDA = `${'-:8 | '.repeat(3)}-:5 1 7, 6, | ${'-:8 | '.repeat(3)}-:5 5, 6, 7,`;

// ---------- Tema comum: a coroa ----------
export const A = calmo('1 1 2 1 6 4 2 1',
  "1 1 2 1 5:3 4 | 3:2 2:2 1:3 - | 2 2 3 2 6:3 5 | 5:1.5 4:0.5 3:2 5:3 - | 6:2 6 7 1':3 7 | 6:2 4:2 6:2 1':2 | 2':3 1' 6:2 4:2 | 3 2 1:5 -",
  ['pedal', 'pedal', 'marcha', 'sincopa']);
A.gui = ANDA;
export const B = calmo('6 6 3 3 4 2 5m 5M',
  "3:3 4 3:2 1:2 | 1:2 3:2 6:3 5 | 5:3 4 5:2 7:2 | 7:1.5 6:0.5 5:2 3:2 -:2 | 4:3 5 6:2 1':2 | 2':3 1' 6:2 4:2 | 7:2 5:2 7:2 5 4 | 5:5 -:3",
  'sincopa');
// Só violão: o rei bate no chão.
export const C = calmo('1 2 1 7/2', '', 'rasgueado', 'X.x.X.xx');
export const D = bravo('1 2 1 3 4 6 2 1',
  "5:3 5 6 5 3:2 | 4:3 2 4 5 6:2 | 5 5 6 5 1':2 5 1' | 5:3 3 5:2 -:2 | 6:3 5 4:2 6:2 | 1':3 7 6:2 1':2 | 2':2 2' 3' 2':2 1' 6 | 1':6 -:2");
export const E = bravo('4 4 1 1 2 2 5M 5M',
  "4 4 5 4 6:3 1' | 6:2 5 4 6:4 | 3 3 4 3 5:3 4 | 3:2 2 1 5:3 - | 6:3 5 6:2 2':2 | 2':2 1' 6 4:2 6:2 | 5:3 6 #7:2 5:2 | 5:2 4 5 #7:3 -",
  ['sincopa', 'galope']);
export const F = furia('1 2 1 6 4 2 7 1',
  "1' 1' 2' 1' 5:3 6 | 6 6 1' 6 2':4 | 3':2 2' 1' 5:3 5 | 6:2 5 6 1':3 - | 1':3 6 1':2 6:2 | 2':3 1' 6:2 4:2 | 2':2 1' 7 4:2 7:2 | 1' 1' 2' 1' 1':3 -");
export const G = furia('1 1 4 4 6 2 5M 1',
  "5 6:0.5 5:0.5 3:2 5 6:0.5 5:0.5 1':2 | 3':1.5 2':0.5 1':2 7 6 5:2 | 6 7:0.5 6:0.5 4:2 6 7:0.5 6:0.5 1':2 | 1':1.5 7:0.5 6:2 4:3 - | 6:2 1':2 3':3 2' | 2':2 1' 6 4:2 2:2 | 5:3 4 5:2 #7:2 | 1':2 5 3 1:3 -",
  GALOPE_RASG);
/**
 * Fôlego da fúria: o baixo para na tônica (pedal de verdade), os acordes passam por cima, e a ocarina canta o motivo
 * do rei, largo. Cresce até devolver o ataque.
 */
export const cerco = (lead: string, chords = '1 2.1 1 2.1', dyn: Forca = [0.5, 0.85]): Section => ({ chords, lead, groove: ['pedal', 'pedal', 'pedal', 'galope'], golpe: 'X....... X....... X...x... X.x.X.xx', dyn });
/**
 * Escreve a segunda ocarina das seções em 'tercas': terça abaixo; em nota forte ou longa, a nota do
 * acorde mais perto (até a sexta). Nunca a um semitom da melodia: o automático cai em 1 contra b2 no
 * motivo da coroa. `piso`: nota mais grave, em semitons da tônica.
 */
export function duas(mode: number[], secs: Record<string, Section>, piso = 0, size = 8): Record<string, Section> {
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
export const entrada = (chords = '1 2/1'): Section => ({ chords, lead: '', groove: 'rasgueado', golpe: 'X.x.X.xx', dyn: 0.75 });
