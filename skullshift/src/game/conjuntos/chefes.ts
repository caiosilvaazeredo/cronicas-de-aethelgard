import type { Ensemble } from '../ensemble';
import { banda, metal, jazz } from './base';

/** Chefes de drama e dança. */
export const CHEFES: Record<string, Ensemble | null> = {
  // Chefes
  boss: metal(),
  'boss:queen': { lead: 'violino', comp: 'piano', bass: 'baixo', pad: { by: 'orgao', from: 0.4, vel: 50 }, double: { by: 'violoncelo', from: 0.6, octave: -1 }, beat: { style: 'rock', kit: 'bateria', lift: 0.1 }, lp: 5400 },
  'boss:princes': metal({ lead: 'guitarra_solo', leadAlt: 'violino', second: 'guitarra_solo' }),
  'boss:gnomeking': { lead: 'clarinete', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', leadAlt: 'rabeca', double: { by: 'flauta', from: 0.7, octave: 1 }, beat: { style: 'marujo', kit: 'percussao', lift: 0.25 }, lp: 5000 },
  'boss:treasury': jazz({ lead: 'trompete', comp: 'piano', second: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.3 }, lp: 4400 }),
  'boss:goblinking': banda({ lead: 'guitarra_solo', comp: 'orgao_rock', compUntil: 1, bass: 'baixo' }),
};
