import type { Ensemble } from '../ensemble';
import { banda, metal, orquestra, jazz, grupo } from './base';

/** Lagoa e Reino das Asas. */
export const CORTES: Record<string, Ensemble | null> = {
  // Lagoa: pântano, mata e blues
  lagoa: { lead: 'flauta_pa', comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },
  'lagoa:swampedge': jazz({ lead: 'clarinete', comp: 'guitarra_jazz', solo: 'baixo_acustico', second: 'vibrafone', leadIn: { B: 'vibrafone' } }),
  'lagoa:lilypads': { lead: 'flauta', comp: 'pizzicato', bass: 'pizzicato', second: 'clarinete', lp: 4600 },
  'lagoa:swamptide': { lead: 'kalimba', comp: 'kalimba', second: 'flauta_pa', bass: 'baixo', beat: { style: 'pulso', kit: 'percussao' }, lp: 4400 },
  'lagoa:poisonmarsh': { lead: 'fagote', comp: 'vibrafone', pad: { by: 'teclado_cama', vel: 42 }, lp: 3800 },
  'lagoa:fisherman': { lead: 'gaita', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve' }, lp: 4200 },
  'lagoa:deeplagoon': { lead: 'violoncelo', comp: 'harpa', pad: { by: 'coral', vel: 40 }, lp: 3800 },
  'lagoa:swampgun': banda({ lead: 'guitarra_solo', comp: 'piano_eletrico', compUntil: 1, bass: 'baixo', solo: 'baixo', heavy: undefined, pad: { by: 'orgao_rock', from: 0.55, vel: 46 } }),
  'lagoa:mangrove': { lead: 'rabeca', leadIn: { K: 'pifano' }, second: 'rabeca', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'baiao', kit: 'percussao' }, lp: 4600 },
  'lagoa:lizardvillage': { lead: 'flauta_pa', comp: 'kalimba', bass: 'marimba', beat: { style: 'caribe', kit: 'percussao', lift: 0.1 }, lp: 4600 },
  'lagoa:lizardking': { lead: 'trompa', comp: 'marimba', pad: { by: 'cordas', vel: 50 }, beat: { style: 'deserto', kit: 'percussao', lift: 0.2 }, lp: 4800 },
  'lagoa:p_lagoa': { lead: 'piano', comp: 'piano', second: 'violoncelo', lp: 4000 },
  'lagoa:coop_2': grupo({ solo: 'marimba', lead: 'guitarra_jazz', second: 'clarinete' }),
  'lagoa:dungeon': { lead: 'oboe', comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },

  // Reino das Asas: metal sinfônico do norte e corte barroca
  reino: metal({ lead: 'violino', second: 'guitarra_solo' }),
  'reino:wingsgate': orquestra({ lead: 'trompete', leadAlt: 'trompa', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  'reino:wingcastle': metal({ lead: 'guitarra_solo', comp: 'orgao', pad: { by: 'coral', from: 0.6, vel: 50 } }),
  'reino:wingkey': { lead: 'violino', comp: 'pizzicato', second: 'violoncelo', bass: 'pizzicato', lp: 4600 },
  'reino:wingwinds': { lead: 'flauta', comp: 'harpa', bass: 'pizzicato', pad: { by: 'cordas', vel: 52 }, double: { by: 'violino', from: 0.65, octave: 0 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 4800 },
  'reino:winggun': metal({ second: 'violino', beat: { style: 'metal', kit: 'bateria', lift: 0.2 } }),
  'reino:wingguard': orquestra({ lead: 'metais', comp: 'pizzicato', beat: { style: 'marcha', kit: 'orquestra', lift: 0.2 } }),
  'reino:p_asas': { lead: 'harpa', comp: 'harpa', second: 'flauta', lp: 4000 },
  'reino:dungeon': { lead: 'orgao', comp: 'pizzicato', second: 'violoncelo', bass: 'baixo_acustico', octave: 0, lp: 4400 },
};
