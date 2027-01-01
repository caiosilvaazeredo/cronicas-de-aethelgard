import type { Ensemble } from '../ensemble';
import { banda, metal, orquestra, grupo } from './base';

/** Forja, Versus e os chefes de força. */
export const ACAO: Record<string, Ensemble | null> = {
  // Forja: rock e metal melódico
  // No mundo, a cavalgada e as cordas só entram no refrão: o resto é banda.
  forja: banda({ heavy: { from: 0.62, gallop: 0.97 }, pad: { by: 'cordas', from: 0.97, vel: 54 } }),
  'forja:forgegate': orquestra({ lead: 'trompete', comp: 'piano', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  'forja:chase': metal({ beat: { style: 'metal', kit: 'bateria', lift: 0.2 } }),
  'forja:key3': grupo({ solo: 'vibrafone', lead: 'guitarra_jazz', comp: 'piano_eletrico', bass: 'baixo' }),
  'forja:lavatide': banda({ lead: 'trompa', pad: { by: 'cordas', from: 0.5, vel: 50 } }),
  // Gêiseres: o órgão borbulha, a guitarra é o jato.
  'forja:geysers': banda({ lead: 'orgao_rock', octave: 0, leadIn: { E3: 'guitarra_solo', A: 'guitarra_solo' }, solo: 'guitarra_solo', second: 'guitarra_solo', comp: 'guitarra_limpa', compUntil: 0.7 }),
  'forja:forgegun': metal({ lead: 'guitarra_solo', leadAlt: 'violino' }),
  'forja:obsidian': { lead: 'violoncelo', comp: 'guitarra_limpa', bass: 'baixo', pad: { by: 'coral', from: 0.5, vel: 42 }, beat: { style: 'balada', kit: 'bateria' }, lp: 4800 },
  // Bigorna: percussão de oficina e metais.
  'forja:anvil': { lead: 'metais', comp: 'guitarra_limpa', bass: 'baixo_palheta', beat: { style: 'marcha', kit: 'bateria', lift: 0.15 }, lp: 5200 },
  'forja:magma': banda({ lead: 'trompete', second: 'trompa', comp: 'piano', compUntil: 1, pad: { by: 'cordas', from: 0.55, vel: 46 } }),
  'forja:volcano': metal({ lead: 'metais', second: 'metais' }),
  'forja:p_forja': { lead: 'piano_eletrico', comp: 'piano_eletrico', second: 'flauta', pad: { by: 'teclado_cama', vel: 44 }, lp: 4000 },
  'forja:dungeon': banda({ lead: 'sitar', comp: 'guitarra_limpa', compUntil: 1, heavy: undefined, beat: { style: 'deserto', kit: 'percussao', lift: 0.1 } }),
  'boss:volcano': metal({ lead: 'metais', second: 'guitarra_solo', solo: 'guitarra_base' }),
  'boss:sharkking': orquestra({ lead: 'trompa', second: 'metais', comp: 'pizzicato', beat: { style: 'tambores', kit: 'orquestra', lift: 0.25 } }),
  'boss:gnollking': banda({ lead: 'gaita', second: 'guitarra_solo', comp: 'banjo', compUntil: 1, solo: 'baixo_palheta', leadAlt: 'guitarra_solo', beat: { style: 'trem', kit: 'bateria', lift: 0.2 } }),
  'boss:lizardking': { lead: 'rabeca', comp: 'sitar', bass: 'baixo_acustico', pad: { by: 'cordas', from: 0.55, vel: 48 }, second: 'flauta_pa', beat: { style: 'deserto', kit: 'percussao', lift: 0.25 }, lp: 5000 },
  'boss:coop_boss': { lead: 'metais', comp: 'piano', bass: 'baixo', solo: 'baixo', second: 'trompa', beat: { style: 'tambores', kit: 'orquestra', lift: 0.25 }, lp: 5000 },

  // Duas guitarras duelam, e o baixo anda na B.
  versus: banda({ lead: 'guitarra_solo', solo: 'baixo', comp: 'guitarra_limpa', bass: 'baixo', beat: { style: 'rock', kit: 'bateria', lift: 0.2 } }),
};
