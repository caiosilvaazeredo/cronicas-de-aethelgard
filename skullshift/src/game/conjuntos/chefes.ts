import type { Ensemble } from '../ensemble';
import { banda, metal, jazz } from './base';

/** Chefes de drama e dança. */
export const CHEFES: Record<string, Ensemble | null> = {
  // Chefes
  boss: metal(),
  // Gótico: violino solista, piano correndo e órgão; o violoncelo responde na segunda vez e dobra por baixo na fúria.
  'boss:queen': { lead: 'violino', leadIn: { patasR: 'violoncelo' }, comp: 'piano', bass: 'baixo', pad: { by: 'orgao', from: 0.4, vel: 50 }, double: { by: 'violoncelo', from: 0.6, octave: -1 }, beat: { style: 'rock', kit: 'bateria', lift: 0.1 }, lp: 5400 },
  // Metal melódico em dupla: guitarra é um irmão, violino é o outro. Nas etapas ímpares eles trocam de papel.
  'boss:princes': metal({ lead: 'guitarra_solo', leadAlt: 'violino', second: 'guitarra_solo', leadIn: { asasR: 'violino', revoada2: 'violino' } }),
  // Dança de roda de feira: clarinete e rabeca se revezam, e o fagote faz a graça no grave.
  'boss:gnomeking': { lead: 'clarinete', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', solo: 'fagote', leadAlt: 'rabeca', double: { by: 'flauta', from: 0.7, octave: 1 }, beat: { style: 'marujo', kit: 'percussao', lift: 0.25 }, lp: 5000 },
  // Tango e jazz latino de bazar: trompete, piano, congas e a habanera no contrabaixo.
  'boss:treasury': jazz({ lead: 'trompete', comp: 'piano', second: 'clarinete', solo: 'baixo_acustico', beat: { style: 'caribe', kit: 'percussao', lift: 0.25 }, lp: 5000 }),
  // Flamenco rock: violoncelo no lugar do cantor, violão rasgueado, órgão de fundo, a coroa no baixo e peso só no fogo alto.
  'boss:goblinking': banda({ lead: 'violoncelo', leadAlt: 'guitarra_solo', leadIn: { cante: 'violoncelo' }, comp: 'guitar', compUntil: 1, solo: 'baixo', bass: 'baixo', pad: { by: 'orgao_rock', from: 0.6, vel: 44 }, heavy: { from: 0.72, gallop: 2 } }),
};
