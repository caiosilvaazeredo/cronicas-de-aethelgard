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
  'centro:finale': { lead: 'ocarina', comp: 'harpa', pad: { by: 'coral', vel: 46 }, double: { by: 'violoncelo', from: 0.6, octave: -1 }, lp: 4200 },
  final: metal({ lead: 'violino', leadAlt: 'guitarra_solo', second: 'guitarra_solo', pad: { by: 'coral', from: 0.5, vel: 56 } }),

  // Voos
  flight: metal(),
  'flight:skyroute': regional({ lead: 'sanfona', second: 'pifano', double: { by: 'rabeca', from: 0.7, octave: 0 }, beat: { style: 'baiao', kit: 'percussao', lift: 0.25 } }),
  'flight:stormflight': metal({ lead: 'violino', second: 'guitarra_solo' }),
  'flight:duskflight': orquestra({ lead: 'violoncelo', leadAlt: 'trompa', comp: 'harpa' }),
  'flight:plane': jazz({ lead: 'trompete', second: 'clarinete', comp: 'piano', leadAlt: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.3 }, lp: 4400 }),
  'flight:flight': metal({ lead: 'guitarra_solo', pad: { by: 'coral', from: 0.5, vel: 52 }, beat: { style: 'metal', kit: 'bateria', lift: 0.18 } }),
};
