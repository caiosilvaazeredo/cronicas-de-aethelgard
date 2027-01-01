import type { Ensemble } from '../ensemble';
import { banda, orquestra, regional, jazz, camara, grupo, celta, oriente } from './base';

/** Mapa, Ilhas da Maré e Pradaria. */
export const PRAIAS: Record<string, Ensemble | null> = {
  // Mapa, história e memórias
  world: grupo({ lead: 'violoncelo', leadAlt: 'flauta', leadIn: { G: 'oboe', D: 'trompa' }, second: 'clarinete', pad: { by: 'cordas', from: 0.45, vel: 48 }, beat: undefined }),

  // Ilhas da Maré: cais, marujos, Caribe e mar aberto
  mare: celta({ lead: 'sanfona' }),
  // Primeira fase: a ocarina sai do menu, o cais responde na sanfona, que puxa o refrão.
  'mare:shore': celta({ lead: 'ocarina', leadAlt: 'rabeca', leadIn: { D: 'sanfona' }, second: 'sanfona', solo: 'sanfona' }),
  'mare:crabs': { lead: 'tambor_aco', leadIn: { DeLado: 'fagote' }, comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'caribe', kit: 'percussao', lift: 0.15 }, lp: 4800 },
  'mare:hightide': camara({ lead: 'oboe', leadAlt: 'violino', beat: { style: 'tambores', kit: 'orquestra' } }),
  'mare:wreck': { lead: 'violoncelo', comp: 'piano', pad: { by: 'coral', from: 0.55, vel: 40 }, lp: 4200 },
  'mare:deck': celta({ lead: 'rabeca', comp: 'banjo', pad: { by: 'sanfona', from: 0.5, vel: 40 }, second: 'sanfona', beat: { style: 'marujo', kit: 'percussao', lift: 0.25 } }),
  'mare:undersea': { lead: 'flauta_pa', comp: 'vibrafone', pad: { by: 'teclado_cama', vel: 52 }, lp: 3800 },
  'mare:floodgates': { lead: 'clarinete', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', beat: { style: 'marcha', kit: 'orquestra', lift: -0.1 }, lp: 4600 },
  'mare:masts': orquestra({ lead: 'trompa', leadAlt: 'trompete' }),
  'mare:reef': { solo: 'piano_eletrico', lead: 'kalimba', leadAlt: 'flauta', leadIn: { D: 'flauta', Brasa2: 'flauta' }, comp: 'marimba', bass: 'baixo', beat: { style: 'caribe', kit: 'percussao' }, lp: 4800 },
  'mare:sharkking': orquestra({ lead: 'metais', second: 'trompa', solo: 'fagote', comp: null, bass: 'pizzicato', beat: { style: 'tambores', kit: 'orquestra', lift: 0.2 } }),
  'mare:p_mare': oriente({ beat: undefined }),
  'mare:coop_boss': orquestra({ lead: 'trompete', leadAlt: 'trompa' }),
  'mare:dungeon': { lead: 'fagote', leadIn: { D: 'trompa', Correnteza2: 'trompa' }, comp: 'harpa', bass: 'pizzicato', pad: { by: 'cordas', from: 0.5, vel: 46 }, beat: { style: 'pulso', kit: 'percussao' }, lp: 4200 },

  // Pradaria: sertão, viola e faroeste
  pradaria: regional(),
  'pradaria:road': regional({ lead: 'pifano', leadAlt: 'sanfona', second: 'pifano' }),
  'pradaria:key1': { lead: 'clarinete', comp: 'viola_caipira', bass: 'pizzicato', beat: { style: 'xote', kit: 'percussao' }, lp: 4600 },
  'pradaria:stampede': { lead: 'gaita', leadIn: { E0: 'trompa' }, comp: 'banjo', bass: 'baixo_acustico', beat: { style: 'trem', kit: 'bateria_leve', lift: 0.15 }, lp: 5000 },
  'pradaria:gun1': banda({ lead: 'trompete', comp: 'viola_caipira', compUntil: 1, heavy: undefined, solo: 'gaita', beat: { style: 'trem', kit: 'bateria', lift: 0.1 } }),
  'pradaria:boneyard': { lead: 'gaita', comp: 'guitar', lp: 4000 },
  'pradaria:farm': regional({ lead: 'rabeca', leadAlt: 'sanfona', beat: { style: 'xote', kit: 'percussao', lift: 0.1 } }),
  // Viola sozinha, canto e acompanhamento na mesma mão.
  'pradaria:tallgrass': { lead: 'viola_caipira', comp: 'viola_caipira', second: 'flauta', lp: 4200 },
  'pradaria:caravan': { lead: 'oboe', leadAlt: 'rabeca', leadIn: { Q3: 'salterio' }, comp: 'sitar', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao', lift: 0.1 }, lp: 4800 },
  'pradaria:windmill': { lead: 'flauta', comp: 'viola_caipira', bass: 'baixo_acustico', pad: { by: 'sanfona', from: 0.5, vel: 36 }, beat: { style: 'xote', kit: 'percussao' }, lp: 4600 },
  'pradaria:gnollking': banda({ lead: 'gaita', comp: 'viola_caipira' }),
  'pradaria:p_vila': { lead: 'sanfona', comp: 'guitar', lp: 4000 },
  'pradaria:p_pradaria': { lead: 'flauta', comp: 'guitar', pad: { by: 'teclado_cama', vel: 44 }, lp: 4000 },
  'pradaria:vila': regional({ lead: 'rabeca', leadAlt: 'pifano', second: 'sanfona', comp: 'guitar', beat: { style: 'xote', kit: 'percussao' } }),
  'pradaria:emporio': jazz({ lead: 'clarinete', comp: 'piano' }),
  'pradaria:dungeon': { lead: 'violoncelo', leadIn: { J2: 'guitarra_jazz' }, solo: 'sitar', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },
};
