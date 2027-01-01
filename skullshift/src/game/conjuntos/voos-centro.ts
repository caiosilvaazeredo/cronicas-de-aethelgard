import type { Ensemble } from '../ensemble';
import { metal, orquestra, regional, jazz } from './base';

/** Voos, Centro e a luta final. */
export const VOOS: Record<string, Ensemble | null> = {
  // Centro: templo, coro e órgão
  centro: { lead: 'violoncelo', comp: 'harpa', pad: { by: 'coral', vel: 44 }, lp: 4000 },
  'centro:stairs': orquestra({ lead: 'oboe', comp: 'harpa' }),
  'centro:mausoleum': { lead: 'coral', comp: 'orgao', octave: 0, bass: 'pizzicato', lp: 3800 },
  'centro:doors': { lead: 'flauta', comp: 'piano', second: 'violoncelo', pad: { by: 'cordas', from: 0.5, vel: 42 }, lp: 4200 },
  'centro:library': { lead: 'piano', comp: 'piano', second: 'violino', lp: 4000 },
  'centro:dark': { lead: 'shakuhachi', comp: 'harpa', pad: { by: 'teclado_cama', vel: 38 }, lp: 3400 },
  // Última fase da história: a ocarina do menu volta, agora com coro e cordas.
  // Quem é Hex (A e T) canta no violoncelo; quem é Ossian (H e H2, a memória) canta na ocarina.
  'centro:finale': { lead: 'ocarina', leadIn: { A: 'violoncelo', T: 'violoncelo' }, comp: 'harpa', pad: { by: 'coral', vel: 46 }, lp: 4200 },
  // CO é o único respiro da luta: Ossian pega a ocarina. O baixo assina o tema de Hex.
  final: metal({ lead: 'violino', leadIn: { CO: 'ocarina' }, solo: 'baixo_palheta', leadAlt: 'guitarra_solo', second: 'guitarra_solo', pad: { by: 'coral', from: 0.5, vel: 56 } }),

  // Voos: o baixo (`solo`) abre as ondas de todos com a mesma célula 3+3+2; cada banda com o seu.
  flight: metal(),
  'flight:skyroute': regional({ lead: 'sanfona', solo: 'baixo_acustico', second: 'pifano', double: { by: 'rabeca', from: 0.7, octave: 0 }, beat: { style: 'baiao', kit: 'percussao', lift: 0.25 } }),
  'flight:stormflight': metal({ lead: 'violino', second: 'guitarra_solo', comp: 'pizzicato', heavy: { from: 0.6, gallop: 0.66 }, beat: { style: 'metal', kit: 'bateria', lift: 0 } }),
  'flight:duskflight': orquestra({ lead: 'violoncelo', leadAlt: 'trompa', comp: 'harpa', solo: 'fagote', pad: { by: 'cordas', vel: 44 } }),
  'flight:plane': jazz({ lead: 'trompete', second: 'clarinete', comp: 'piano', solo: 'baixo_acustico', leadIn: { duelo: 'clarinete', canto: 'clarinete', diabrete: 'clarinete' }, pad: { by: 'metais', from: 0.97, vel: 52 }, double: { by: 'violino', from: 0.98, octave: 0 }, beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.3 }, lp: 4400 }),
  'flight:flight': metal({ lead: 'guitarra_solo', leadIn: { rei: 'trompete', rei2: 'trompete' }, solo: 'baixo_palheta', heavy: { from: 0.45, gallop: 0.7 }, double: { by: 'violino', from: 0.98, octave: 0 }, pad: { by: 'coral', from: 0.5, vel: 52 }, beat: { style: 'metal', kit: 'bateria', lift: 0.18 } }),
};
