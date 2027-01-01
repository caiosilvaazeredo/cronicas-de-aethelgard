import type { Ensemble } from '../ensemble';
import { banda, metal, orquestra, celta, oriente } from './base';

/** Céu em Brasa e Bosque. */
export const ALTURAS: Record<string, Ensemble | null> = {
  // Bosque: folk celta
  bosque: celta({ lead: 'flauta', second: 'rabeca' }),
  'bosque:woods': celta({ lead: 'flauta', second: 'rabeca', leadIn: { A2: 'rabeca' }, comp: 'harpa', beat: { style: 'marujo', kit: 'percussao' }, pad: { by: 'cordas', from: 0.5, vel: 40 } }),
  'bosque:key4': { lead: 'oboe', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', lp: 4600 },
  'bosque:mushrooms': { lead: 'clarinete', comp: 'marimba', bass: 'pizzicato', second: 'flauta', beat: { style: 'marujo', kit: 'percussao' }, lp: 4800 },
  'bosque:treetops': celta({ lead: 'rabeca', second: 'flauta', leadIn: { B: 'flauta' }, comp: 'salterio' }),
  'bosque:key5': { lead: 'harpa', comp: 'harpa', second: 'oboe', lp: 4200 },
  'bosque:logriver': celta({ lead: 'gaita', second: 'rabeca', leadAlt: 'rabeca', comp: 'banjo', beat: { style: 'trem', kit: 'bateria_leve', lift: 0.05 } }),
  // Folk metal: gaita de fole sobre guitarras.
  'bosque:acorngun': metal({ lead: 'gaita_fole', second: 'rabeca', solo: 'guitarra_limpa', pad: undefined }),
  'bosque:moss': { lead: 'ocarina', comp: 'harpa', pad: { by: 'teclado_cama', vel: 40 }, lp: 3800 },
  'bosque:gnomevillage': celta({ lead: 'sanfona', leadAlt: 'flauta', second: 'flauta', beat: { style: 'marujo', kit: 'percussao', lift: 0.05 } }),
  'bosque:gnomeking': orquestra({ lead: 'fagote', second: 'clarinete', double: { by: 'flauta', from: 0.6, octave: 1 }, beat: { style: 'marcha', kit: 'orquestra' } }),
  'bosque:p_bosque': { lead: 'flauta', comp: 'harpa', lp: 3800 },
  'bosque:dungeon': { lead: 'flauta_pa', comp: 'salterio', bass: 'baixo_acustico', beat: { style: 'tambores', kit: 'orquestra', lift: -0.1 }, lp: 4600 },

  // Céu em Brasa: cordas do oriente e tambores
  ceu: oriente({ bass: 'koto' }),
  'ceu:sky': oriente({ lead: 'flauta', comp: 'koto', beat: { style: 'tambores', kit: 'orquestra', lift: -0.15 } }),
  'ceu:emberclouds': oriente({ lead: 'shakuhachi', comp: 'shamisen', beat: { style: 'tambores', kit: 'orquestra', lift: 0.15 } }),
  'ceu:winds': orquestra({ lead: 'oboe', leadAlt: 'flauta', leadIn: { V3: 'violino' }, comp: 'harpa' }),
  'ceu:meteor': orquestra({ lead: 'trompete', second: 'trompa', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  // Rock com shamisen.
  'ceu:embergun': banda({ lead: 'shamisen', leadIn: { C: 'guitarra_solo' }, second: 'shakuhachi', leadAlt: 'guitarra_solo' }),
  'ceu:firewinds': { lead: 'flauta_pa', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'caribe', kit: 'percussao' }, lp: 4800 },
  'ceu:cloudcastle': orquestra({ lead: 'trompa', comp: 'harpa', pad: { by: 'cordas', vel: 52 }, double: { by: 'coral', from: 0.7, octave: 0 } }),
  'ceu:skykey': { lead: 'koto', comp: 'koto', second: 'flauta', lp: 4200 },
  'ceu:emberbees': { lead: 'violino', comp: 'pizzicato', bass: 'pizzicato', double: { by: 'violoncelo', from: 0.6, octave: -1 }, pad: { by: 'cordas', from: 0.5, vel: 50 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 5000 },
  'ceu:p_fogo': { lead: 'violoncelo', comp: 'koto', pad: { by: 'teclado_cama', vel: 42 }, lp: 3800 },
  'ceu:dungeon': oriente({ solo: 'shakuhachi', lead: 'clarinete', comp: 'koto', second: 'flauta' }),
};
