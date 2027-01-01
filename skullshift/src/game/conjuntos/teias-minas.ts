import type { Ensemble } from '../ensemble';
import { banda, orquestra, jazz, camara, grupo } from './base';

/** Teias, Minas, história e memórias. */
export const SOMBRAS: Record<string, Ensemble | null> = {
  // Dois personagens, dois timbres: o violoncelo é o Xamã Hex, o clarinete é Ossian.
  story: { lead: 'violoncelo', leadIn: { O: 'clarinete', O2: 'clarinete', P: 'clarinete' }, second: 'clarinete', solo: 'violoncelo', comp: 'harpa', pad: { by: 'cordas', from: 0.3, vel: 44 }, lp: 4200 },
  // A lembrança é dela: piano sozinho, e a ocarina do menu responde na volta.
  memory: { lead: 'piano', leadAlt: 'ocarina', octave: 0, comp: 'piano', solo: 'violoncelo', lp: 4200 },

  // Teias: câmara assombrada
  teias: camara({ leadAlt: 'oboe', comp: 'pizzicato', bass: 'pizzicato' }),
  'teias:cave': { lead: 'clarinete', comp: 'harpa', bass: 'pizzicato', pad: { by: 'coral', from: 0.5, vel: 38 }, lp: 4200 },
  'teias:nest': camara({ lead: 'oboe', comp: 'piano', second: 'violoncelo' }),
  'teias:webbridge': orquestra({ lead: 'shamisen', leadIn: { Rompe: 'trompa' }, double: { by: 'violoncelo', from: 0.68, octave: -1 } }),
  'teias:key2': { lead: 'fagote', comp: 'pizzicato', second: 'clarinete', lp: 4400 },
  'teias:darkcave': { lead: 'coral', comp: 'harpa', octave: 0, lp: 3600 },
  // Valsa de caixa de música.
  'teias:cocoons': { lead: 'vibrafone', comp: 'vibrafone', second: 'violino', pad: { by: 'cordas', from: 0.55, vel: 40 }, lp: 4200 },
  'teias:webgun': banda({ lead: 'violino', comp: 'orgao_rock', compUntil: 0.5 }),
  'teias:princes': orquestra({ lead: 'trompete', leadAlt: 'violino' }),
  'teias:eggs': { lead: 'violoncelo', comp: 'piano', lp: 3800 },
  'teias:queen': { lead: 'violino', comp: 'piano', pad: { by: 'orgao', from: 0.5, vel: 46 }, bass: 'pizzicato', lp: 4600 },
  'teias:p_teias': { lead: 'flauta_pa', second: 'violoncelo', comp: 'harpa', solo: 'vibrafone', pad: { by: 'teclado_cama', vel: 44 }, lp: 3800 },
  'teias:dungeon': { lead: 'orgao', comp: 'pizzicato', second: 'fagote', bass: 'pizzicato', octave: 0, lp: 4200 },

  // Minas: trio de jazz, blues e teclados no escuro
  minas: jazz({ leadAlt: 'clarinete' }),
  'minas:mineentry': jazz({ lead: 'guitarra_jazz', comp: 'piano_eletrico', bass: 'baixo' }),
  'minas:gun2': banda({ lead: 'gaita', solo: 'guitarra_solo', comp: 'orgao_rock', compUntil: 1, bass: 'baixo', heavy: undefined }),
  'minas:cavein': banda({ lead: 'guitarra_solo', comp: 'piano', compUntil: 1 }),
  'minas:darkmine': { lead: 'vibrafone', comp: 'piano_eletrico', pad: { by: 'teclado_cama', vel: 40 }, lp: 3600 },
  'minas:goldvein': jazz({ lead: 'piano', comp: 'piano', second: 'vibrafone' }),
  'minas:dynamite': { lead: 'trompete', comp: 'piano', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.25 }, lp: 4400 },
  'minas:flooded': { lead: 'flauta', leadIn: { Fundo: 'piano' }, comp: 'harpa', pad: { by: 'cordas', from: 0.4, vel: 42 }, lp: 4000 },
  'minas:bluefire': { lead: 'shakuhachi', comp: 'vibrafone', bass: 'baixo', pad: { by: 'teclado_cama', vel: 44 }, beat: { style: 'pulso', kit: 'bateria' }, lp: 4200 },
  'minas:treasury': jazz({ lead: 'salterio', leadIn: { A2: 'trompete', Sombra: 'clarinete' }, comp: 'piano', second: 'clarinete' }),
  'minas:goblinking': { lead: 'fagote', comp: 'piano', bass: 'baixo_acustico', second: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.1 }, lp: 4600 },
  'minas:p_minas': { lead: 'kalimba', comp: 'piano_eletrico', lp: 3800 },
  'minas:coop_1': grupo({ solo: 'vibrafone', lead: 'guitarra_limpa', second: 'clarinete' }),
  'minas:coop_3': grupo({ lead: 'violino', second: 'violoncelo', beat: { style: 'rock', kit: 'bateria_leve' } }),
  'minas:dungeon': { lead: 'clarinete', comp: 'vibrafone', bass: 'baixo', beat: { style: 'pulso', kit: 'bateria' }, lp: 4200 },
};
