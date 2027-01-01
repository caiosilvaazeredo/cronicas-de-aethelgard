import type { Ensemble } from './ensemble';
import type { Track } from './music';

/**
 * Quem toca cada música. Cada mundo tem uma família de sons e cada fase, o seu conjunto: duo, solo de piano, grupo
 * regional, orquestra, trio de jazz, banda e metal melódico. `null` é o duo da partitura (ocarina e violão).
 *
 * Pedido do dono: pluralidade. Duas fases vizinhas não usam o mesmo cantor, e a ocarina é exceção fora do menu.
 */

// --- Conjuntos de partida -------------------------------------------------------------------------------------
/** Banda de rock com baixo e guitarra; a limpa dedilha nas partes calmas. */
const banda = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'guitarra_solo', comp: 'guitarra_limpa', solo: 'orgao_rock', compUntil: 0.6, bass: 'baixo_palheta', heavy: { from: 0.62, gallop: 2 }, beat: { style: 'rock', kit: 'bateria', lift: 0.1 }, lp: 5600, ...e });
/** Metal melódico: duas guitarras em terças, cavalgada, dois bumbos e cordas por trás. */
const metal = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'guitarra_solo', comp: 'guitarra_limpa', solo: 'violoncelo', compUntil: 0.5, bass: 'baixo_palheta', heavy: { from: 0.45, gallop: 0.66 }, pad: { by: 'cordas', from: 0.6, vel: 58 }, beat: { style: 'metal', kit: 'bateria', lift: 0.12 }, lp: 6000, ...e });
const orquestra = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'trompa', comp: 'pizzicato', bass: 'pizzicato', pad: { by: 'cordas', vel: 52 }, double: { by: 'violino', from: 0.7, octave: 1 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 5200, ...e });
/** Forró e sertão. */
const regional = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'sanfona', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'baiao', kit: 'percussao', lift: 0.1 }, lp: 5000, ...e });
const jazz = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'vibrafone', comp: 'guitarra_jazz', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.1 }, lp: 4600, ...e });
const camara = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'violino', comp: 'harpa', pad: { by: 'cordas', from: 0.35, vel: 50 }, lp: 4600, ...e });
/** Grupo de violão, piano e baixo. */
const grupo = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'clarinete', comp: 'piano', bass: 'baixo_acustico', solo: 'guitar', beat: { style: 'balada', kit: 'bateria_leve' }, lp: 4600, ...e });
const celta = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'rabeca', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'marujo', kit: 'percussao', lift: 0.1 }, lp: 4800, ...e });
const oriente = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'shakuhachi', comp: 'koto', pad: { by: 'teclado_cama', from: 0.4, vel: 44 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 4600, ...e });

export const ENSEMBLES: Record<string, Ensemble | null> = {
  // Mapa, história e memórias
  world: grupo({ lead: 'violoncelo', leadAlt: 'flauta', pad: { by: 'cordas', from: 0.45, vel: 48 }, beat: undefined }),
  story: { lead: 'clarinete', leadAlt: 'violoncelo', comp: 'harpa', pad: { by: 'cordas', from: 0.3, vel: 44 }, lp: 4200 },
  // A lembrança é dela: piano sozinho, e a ocarina do menu responde na volta.
  memory: { lead: 'piano', leadAlt: 'ocarina', octave: 0, comp: 'piano', solo: 'violoncelo', lp: 4200 },

  // Ilhas da Maré: cais, marujos, Caribe e mar aberto
  mare: celta({ lead: 'sanfona' }),
  // Primeira fase: a ocarina sai do menu e encontra a banda do cais.
  'mare:shore': celta({ lead: 'ocarina', leadAlt: 'sanfona', comp: 'guitar' }),
  'mare:crabs': { lead: 'tambor_aco', comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'caribe', kit: 'percussao', lift: 0.15 }, lp: 4800 },
  'mare:hightide': camara({ lead: 'oboe', leadAlt: 'violino', beat: { style: 'tambores', kit: 'orquestra' } }),
  'mare:wreck': { lead: 'violoncelo', comp: 'piano', pad: { by: 'coral', from: 0.55, vel: 40 }, lp: 4200 },
  'mare:deck': celta({ lead: 'rabeca', comp: 'banjo', pad: { by: 'sanfona', from: 0.5, vel: 40 }, second: 'sanfona', beat: { style: 'marujo', kit: 'percussao', lift: 0.25 } }),
  'mare:undersea': { lead: 'flauta_pa', comp: 'vibrafone', pad: { by: 'teclado_cama', vel: 52 }, lp: 3800 },
  'mare:floodgates': { lead: 'clarinete', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', beat: { style: 'marcha', kit: 'orquestra', lift: -0.1 }, lp: 4600 },
  'mare:masts': orquestra({ lead: 'trompa', leadAlt: 'trompete' }),
  'mare:reef': { solo: 'piano_eletrico', lead: 'kalimba', leadAlt: 'flauta', comp: 'marimba', bass: 'baixo', beat: { style: 'caribe', kit: 'percussao' }, lp: 4800 },
  'mare:sharkking': orquestra({ lead: 'metais', second: 'trompa', solo: 'fagote', comp: null, bass: 'pizzicato', beat: { style: 'tambores', kit: 'orquestra', lift: 0.2 } }),
  'mare:p_mare': oriente({ beat: undefined }),
  'mare:coop_boss': orquestra({ lead: 'trompete', leadAlt: 'trompa' }),
  'mare:dungeon': { lead: 'fagote', comp: 'harpa', bass: 'pizzicato', pad: { by: 'cordas', from: 0.5, vel: 46 }, beat: { style: 'pulso', kit: 'percussao' }, lp: 4200 },

  // Pradaria: sertão, viola e faroeste
  pradaria: regional(),
  'pradaria:road': regional({ lead: 'pifano', leadAlt: 'sanfona', second: 'pifano' }),
  'pradaria:key1': { lead: 'clarinete', comp: 'viola_caipira', bass: 'pizzicato', beat: { style: 'xote', kit: 'percussao' }, lp: 4600 },
  'pradaria:stampede': { lead: 'gaita', comp: 'banjo', bass: 'baixo_acustico', beat: { style: 'trem', kit: 'bateria_leve', lift: 0.15 }, lp: 5000 },
  'pradaria:gun1': banda({ lead: 'guitarra_limpa', comp: 'viola_caipira', compUntil: 1, heavy: undefined, solo: 'gaita', beat: { style: 'trem', kit: 'bateria', lift: 0.1 } }),
  'pradaria:boneyard': { lead: 'gaita', comp: 'guitar', lp: 4000 },
  'pradaria:farm': regional({ lead: 'rabeca', beat: { style: 'xote', kit: 'percussao', lift: 0.1 } }),
  // Viola sozinha, canto e acompanhamento na mesma mão.
  'pradaria:tallgrass': { lead: 'viola_caipira', comp: 'viola_caipira', second: 'flauta', lp: 4200 },
  'pradaria:caravan': { lead: 'salterio', leadAlt: 'rabeca', comp: 'sitar', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao', lift: 0.1 }, lp: 4800 },
  'pradaria:windmill': { lead: 'flauta', comp: 'viola_caipira', bass: 'baixo_acustico', pad: { by: 'sanfona', from: 0.5, vel: 36 }, beat: { style: 'xote', kit: 'percussao' }, lp: 4600 },
  'pradaria:gnollking': banda({ lead: 'gaita', comp: 'viola_caipira' }),
  'pradaria:p_vila': { lead: 'sanfona', comp: 'guitar', lp: 4000 },
  'pradaria:p_pradaria': { lead: 'flauta', comp: 'guitar', pad: { by: 'teclado_cama', vel: 44 }, lp: 4000 },
  'pradaria:vila': regional({ lead: 'rabeca', leadAlt: 'pifano', comp: 'guitar', beat: { style: 'xote', kit: 'percussao' } }),
  'pradaria:emporio': jazz({ lead: 'clarinete', comp: 'piano' }),
  'pradaria:dungeon': { lead: 'guitarra_jazz', solo: 'sitar', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },

  // Lagoa: pântano, mata e blues
  lagoa: { lead: 'flauta_pa', comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },
  'lagoa:swampedge': jazz({ lead: 'clarinete', comp: 'guitarra_jazz' }),
  'lagoa:lilypads': { lead: 'flauta', comp: 'pizzicato', bass: 'pizzicato', second: 'clarinete', lp: 4600 },
  'lagoa:swamptide': { lead: 'kalimba', comp: 'kalimba', second: 'flauta_pa', bass: 'baixo', beat: { style: 'pulso', kit: 'percussao' }, lp: 4400 },
  'lagoa:poisonmarsh': { lead: 'fagote', comp: 'vibrafone', pad: { by: 'teclado_cama', vel: 42 }, lp: 3800 },
  'lagoa:fisherman': { lead: 'gaita', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve' }, lp: 4200 },
  'lagoa:deeplagoon': { lead: 'violoncelo', comp: 'harpa', pad: { by: 'coral', vel: 40 }, lp: 3800 },
  'lagoa:swampgun': banda({ lead: 'guitarra_solo', comp: 'piano_eletrico', compUntil: 1, bass: 'baixo', heavy: undefined, pad: { by: 'orgao_rock', from: 0.55, vel: 46 } }),
  'lagoa:mangrove': { lead: 'rabeca', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'baiao', kit: 'percussao' }, lp: 4600 },
  'lagoa:lizardvillage': { lead: 'flauta_pa', comp: 'kalimba', bass: 'marimba', beat: { style: 'caribe', kit: 'percussao', lift: 0.1 }, lp: 4600 },
  'lagoa:lizardking': { lead: 'trompa', comp: 'marimba', pad: { by: 'cordas', vel: 50 }, beat: { style: 'deserto', kit: 'percussao', lift: 0.2 }, lp: 4800 },
  'lagoa:p_lagoa': { lead: 'piano', comp: 'piano', second: 'violoncelo', lp: 4000 },
  'lagoa:coop_2': grupo({ solo: 'marimba', lead: 'guitarra_jazz', second: 'clarinete' }),
  'lagoa:dungeon': { lead: 'oboe', comp: 'marimba', bass: 'baixo_acustico', beat: { style: 'deserto', kit: 'percussao' }, lp: 4400 },

  // Teias: câmara assombrada
  teias: camara({ comp: 'pizzicato', bass: 'pizzicato' }),
  'teias:cave': { lead: 'clarinete', comp: 'harpa', bass: 'pizzicato', pad: { by: 'coral', from: 0.5, vel: 38 }, lp: 4200 },
  'teias:nest': camara({ lead: 'oboe', comp: 'piano', second: 'violoncelo' }),
  'teias:webbridge': orquestra({ lead: 'violino', double: { by: 'violoncelo', from: 0.6, octave: -1 } }),
  'teias:key2': { lead: 'fagote', comp: 'pizzicato', second: 'clarinete', lp: 4400 },
  'teias:darkcave': { lead: 'coral', comp: 'harpa', octave: 0, lp: 3600 },
  // Valsa de caixa de música.
  'teias:cocoons': { lead: 'vibrafone', comp: 'vibrafone', second: 'violino', pad: { by: 'cordas', from: 0.55, vel: 40 }, lp: 4200 },
  'teias:webgun': banda({ lead: 'violino', comp: 'orgao_rock', compUntil: 0.5 }),
  'teias:princes': orquestra({ lead: 'trompete', leadAlt: 'violino' }),
  'teias:eggs': { lead: 'violoncelo', comp: 'piano', lp: 3800 },
  'teias:queen': { lead: 'violino', comp: 'piano', pad: { by: 'orgao', from: 0.5, vel: 46 }, bass: 'pizzicato', lp: 4600 },
  'teias:p_teias': { lead: 'flauta_pa', comp: 'harpa', pad: { by: 'teclado_cama', vel: 44 }, lp: 3800 },
  'teias:dungeon': { lead: 'orgao', comp: 'pizzicato', second: 'fagote', bass: 'pizzicato', octave: 0, lp: 4200 },

  // Forja: rock e metal melódico
  forja: banda(),
  'forja:forgegate': orquestra({ lead: 'trompete', comp: 'piano', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  'forja:chase': metal({ beat: { style: 'metal', kit: 'bateria', lift: 0.2 } }),
  'forja:key3': grupo({ solo: 'vibrafone', lead: 'guitarra_jazz', comp: 'piano_eletrico', bass: 'baixo' }),
  'forja:lavatide': banda({ lead: 'trompa', pad: { by: 'cordas', from: 0.5, vel: 50 } }),
  'forja:geysers': banda({ lead: 'orgao_rock', octave: 0, solo: 'guitarra_solo', second: 'guitarra_solo', double: { by: 'guitarra_solo', from: 0.5 }, comp: 'guitarra_limpa', compUntil: 0.7 }),
  'forja:forgegun': metal({ lead: 'guitarra_solo', leadAlt: 'violino' }),
  'forja:obsidian': { lead: 'violoncelo', comp: 'guitarra_limpa', bass: 'baixo', pad: { by: 'coral', from: 0.5, vel: 42 }, beat: { style: 'balada', kit: 'bateria' }, lp: 4800 },
  // Bigorna: percussão de oficina e metais.
  'forja:anvil': { lead: 'metais', comp: 'guitarra_limpa', bass: 'baixo_palheta', beat: { style: 'marcha', kit: 'bateria', lift: 0.15 }, lp: 5200 },
  'forja:magma': banda({ lead: 'trompete', second: 'trompa', comp: 'piano', compUntil: 1, pad: { by: 'cordas', from: 0.55, vel: 46 } }),
  'forja:volcano': metal({ lead: 'metais', second: 'metais' }),
  'forja:p_forja': { lead: 'piano_eletrico', comp: 'piano_eletrico', second: 'flauta', pad: { by: 'teclado_cama', vel: 44 }, lp: 4000 },
  'forja:dungeon': banda({ lead: 'sitar', comp: 'guitarra_limpa', compUntil: 1, heavy: undefined, beat: { style: 'deserto', kit: 'percussao', lift: 0.1 } }),

  // Bosque: folk celta
  bosque: celta({ lead: 'flauta', second: 'rabeca' }),
  'bosque:woods': celta({ lead: 'flauta', comp: 'harpa', beat: undefined, pad: { by: 'cordas', from: 0.5, vel: 40 } }),
  'bosque:key4': { lead: 'oboe', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', lp: 4600 },
  'bosque:mushrooms': { lead: 'clarinete', comp: 'marimba', bass: 'pizzicato', second: 'flauta', beat: { style: 'marujo', kit: 'percussao' }, lp: 4800 },
  'bosque:treetops': celta({ lead: 'rabeca', comp: 'salterio' }),
  'bosque:key5': { lead: 'harpa', comp: 'harpa', second: 'oboe', lp: 4200 },
  'bosque:logriver': celta({ lead: 'rabeca', comp: 'banjo', beat: { style: 'trem', kit: 'bateria_leve', lift: 0.1 } }),
  // Folk metal: gaita de fole sobre guitarras.
  'bosque:acorngun': metal({ lead: 'gaita_fole', second: 'rabeca', pad: undefined }),
  'bosque:moss': { lead: 'ocarina', comp: 'harpa', pad: { by: 'teclado_cama', vel: 40 }, lp: 3800 },
  'bosque:gnomevillage': celta({ lead: 'sanfona', leadAlt: 'flauta', second: 'flauta', beat: { style: 'marujo', kit: 'percussao', lift: 0.2 } }),
  'bosque:gnomeking': orquestra({ lead: 'fagote', second: 'clarinete', double: { by: 'flauta', from: 0.6, octave: 1 }, beat: { style: 'marcha', kit: 'orquestra' } }),
  'bosque:p_bosque': { lead: 'flauta', comp: 'harpa', lp: 3800 },
  'bosque:dungeon': { lead: 'flauta_pa', comp: 'salterio', bass: 'baixo_acustico', beat: { style: 'tambores', kit: 'orquestra', lift: -0.1 }, lp: 4600 },

  // Minas: trio de jazz, blues e teclados no escuro
  minas: jazz(),
  'minas:mineentry': jazz({ lead: 'guitarra_jazz', comp: 'piano_eletrico', bass: 'baixo' }),
  'minas:gun2': banda({ lead: 'gaita', solo: 'guitarra_solo', comp: 'orgao_rock', compUntil: 1, bass: 'baixo', heavy: undefined }),
  'minas:cavein': banda({ lead: 'guitarra_solo', comp: 'piano', compUntil: 1 }),
  'minas:darkmine': { lead: 'vibrafone', comp: 'piano_eletrico', pad: { by: 'teclado_cama', vel: 40 }, lp: 3600 },
  'minas:goldvein': jazz({ lead: 'piano', comp: 'piano', second: 'vibrafone' }),
  'minas:dynamite': { lead: 'trompete', comp: 'piano', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.25 }, lp: 4400 },
  'minas:flooded': { lead: 'piano', comp: 'harpa', pad: { by: 'cordas', from: 0.4, vel: 42 }, lp: 4000 },
  'minas:bluefire': { lead: 'shakuhachi', comp: 'vibrafone', bass: 'baixo', pad: { by: 'teclado_cama', vel: 44 }, beat: { style: 'pulso', kit: 'bateria' }, lp: 4200 },
  'minas:treasury': jazz({ lead: 'trompete', comp: 'piano', second: 'clarinete' }),
  'minas:goblinking': { lead: 'fagote', comp: 'piano', bass: 'baixo_acustico', second: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.1 }, lp: 4600 },
  'minas:p_minas': { lead: 'kalimba', comp: 'piano_eletrico', lp: 3800 },
  'minas:coop_1': grupo({ solo: 'vibrafone', lead: 'guitarra_limpa', second: 'clarinete' }),
  'minas:coop_3': grupo({ lead: 'violino', second: 'violoncelo', beat: { style: 'rock', kit: 'bateria_leve' } }),
  'minas:dungeon': { lead: 'clarinete', comp: 'vibrafone', bass: 'baixo', beat: { style: 'pulso', kit: 'bateria' }, lp: 4200 },

  // Céu em Brasa: cordas do oriente e tambores
  ceu: oriente({ bass: 'koto' }),
  'ceu:sky': oriente({ lead: 'flauta', comp: 'koto', beat: undefined }),
  'ceu:emberclouds': oriente({ lead: 'shakuhachi', comp: 'shamisen', beat: { style: 'tambores', kit: 'orquestra', lift: 0.15 } }),
  'ceu:winds': orquestra({ lead: 'flauta', leadAlt: 'oboe', comp: 'harpa' }),
  'ceu:meteor': orquestra({ lead: 'trompete', second: 'trompa', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  // Rock com shamisen.
  'ceu:embergun': banda({ lead: 'shamisen', second: 'shakuhachi', leadAlt: 'guitarra_solo' }),
  'ceu:firewinds': { lead: 'flauta_pa', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'caribe', kit: 'percussao' }, lp: 4800 },
  'ceu:cloudcastle': orquestra({ lead: 'trompa', comp: 'harpa', pad: { by: 'cordas', vel: 52 }, double: { by: 'coral', from: 0.7, octave: 0 } }),
  'ceu:skykey': { lead: 'koto', comp: 'koto', second: 'flauta', lp: 4200 },
  'ceu:emberbees': { lead: 'violino', comp: 'pizzicato', bass: 'pizzicato', double: { by: 'violoncelo', from: 0.6, octave: -1 }, pad: { by: 'cordas', from: 0.5, vel: 50 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 5000 },
  'ceu:p_fogo': { lead: 'violoncelo', comp: 'koto', pad: { by: 'teclado_cama', vel: 42 }, lp: 3800 },
  'ceu:dungeon': oriente({ solo: 'shakuhachi', lead: 'shamisen', comp: 'koto', second: 'flauta' }),

  // Reino das Asas: metal sinfônico do norte e corte barroca
  reino: metal({ lead: 'violino', second: 'guitarra_solo' }),
  'reino:wingsgate': orquestra({ lead: 'trompete', leadAlt: 'trompa', beat: { style: 'marcha', kit: 'orquestra', lift: 0.1 } }),
  'reino:wingcastle': metal({ lead: 'guitarra_solo', comp: 'orgao', pad: { by: 'coral', from: 0.6, vel: 50 } }),
  'reino:wingkey': { lead: 'violino', comp: 'pizzicato', second: 'violoncelo', bass: 'pizzicato', lp: 4600 },
  'reino:wingwinds': { lead: 'flauta', comp: 'harpa', bass: 'pizzicato', pad: { by: 'cordas', vel: 52 }, double: { by: 'violino', from: 0.65, octave: 0 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 4800 },
  'reino:winggun': metal({ beat: { style: 'metal', kit: 'bateria', lift: 0.2 } }),
  'reino:wingguard': orquestra({ lead: 'metais', comp: 'pizzicato', beat: { style: 'marcha', kit: 'orquestra', lift: 0.2 } }),
  'reino:p_asas': { lead: 'harpa', comp: 'harpa', second: 'flauta', lp: 4000 },
  'reino:dungeon': { lead: 'orgao', comp: 'pizzicato', second: 'violoncelo', bass: 'pizzicato', octave: 0, lp: 4400 },

  // Centro: templo, coro e órgão
  centro: { lead: 'violoncelo', comp: 'harpa', pad: { by: 'coral', vel: 44 }, lp: 4000 },
  'centro:stairs': orquestra({ lead: 'oboe', comp: 'harpa' }),
  'centro:mausoleum': { lead: 'coral', comp: 'orgao', octave: 0, bass: 'pizzicato', lp: 3800 },
  'centro:doors': { lead: 'flauta', comp: 'piano', second: 'violoncelo', pad: { by: 'cordas', from: 0.5, vel: 42 }, lp: 4200 },
  'centro:library': { lead: 'piano', comp: 'piano', second: 'violino', lp: 4000 },
  'centro:dark': { lead: 'shakuhachi', comp: 'harpa', pad: { by: 'teclado_cama', vel: 38 }, lp: 3400 },
  // Última fase da história: a ocarina do menu volta, agora com coro e cordas.
  'centro:finale': { lead: 'ocarina', comp: 'harpa', pad: { by: 'coral', vel: 46 }, double: { by: 'violoncelo', from: 0.6, octave: -1 }, lp: 4200 },

  // Chefes
  boss: metal(),
  'boss:volcano': metal({ lead: 'metais', second: 'guitarra_solo' }),
  'boss:queen': { lead: 'violino', comp: 'piano', bass: 'baixo', pad: { by: 'orgao', from: 0.4, vel: 50 }, double: { by: 'violoncelo', from: 0.6, octave: -1 }, beat: { style: 'rock', kit: 'bateria', lift: 0.1 }, lp: 5400 },
  'boss:princes': metal({ lead: 'guitarra_solo', leadAlt: 'violino', second: 'guitarra_solo' }),
  'boss:sharkking': orquestra({ lead: 'trompa', second: 'metais', comp: 'pizzicato', beat: { style: 'tambores', kit: 'orquestra', lift: 0.25 } }),
  'boss:gnollking': banda({ lead: 'gaita', second: 'guitarra_solo', comp: 'banjo', compUntil: 1, leadAlt: 'guitarra_solo', beat: { style: 'trem', kit: 'bateria', lift: 0.2 } }),
  'boss:gnomeking': { lead: 'clarinete', comp: 'pizzicato', bass: 'pizzicato', second: 'fagote', leadAlt: 'rabeca', double: { by: 'flauta', from: 0.7, octave: 1 }, beat: { style: 'marujo', kit: 'percussao', lift: 0.25 }, lp: 5000 },
  'boss:treasury': jazz({ lead: 'trompete', comp: 'piano', second: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.3 }, lp: 4400 }),
  'boss:goblinking': banda({ lead: 'guitarra_solo', comp: 'orgao_rock', compUntil: 1, bass: 'baixo' }),
  'boss:lizardking': { lead: 'rabeca', comp: 'sitar', bass: 'baixo_acustico', pad: { by: 'cordas', from: 0.55, vel: 48 }, second: 'flauta_pa', beat: { style: 'deserto', kit: 'percussao', lift: 0.25 }, lp: 5000 },
  'boss:coop_boss': { lead: 'metais', comp: 'piano', bass: 'baixo', second: 'trompa', beat: { style: 'tambores', kit: 'orquestra', lift: 0.25 }, lp: 5000 },
  final: metal({ lead: 'violino', leadAlt: 'guitarra_solo', second: 'guitarra_solo', pad: { by: 'coral', from: 0.5, vel: 56 } }),

  versus: banda({ lead: 'guitarra_solo', comp: 'guitarra_limpa', bass: 'baixo', beat: { style: 'rock', kit: 'bateria', lift: 0.2 } }),

  // Voos
  flight: metal(),
  'flight:skyroute': regional({ lead: 'sanfona', second: 'pifano', double: { by: 'rabeca', from: 0.7, octave: 0 }, beat: { style: 'baiao', kit: 'percussao', lift: 0.25 } }),
  'flight:stormflight': metal({ lead: 'violino', second: 'guitarra_solo' }),
  'flight:duskflight': orquestra({ lead: 'violoncelo', leadAlt: 'trompa', comp: 'harpa' }),
  'flight:plane': jazz({ lead: 'trompete', second: 'clarinete', comp: 'piano', leadAlt: 'clarinete', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.3 }, lp: 4400 }),
  'flight:flight': metal({ lead: 'guitarra_solo', pad: { by: 'coral', from: 0.5, vel: 52 }, beat: { style: 'metal', kit: 'bateria', lift: 0.18 } }),
};

/** O conjunto de uma música (fase sem conjunto próprio usa o do mundo; o menu é sempre o duo). */
export function ensembleOf(track: Track, variant?: string): Ensemble | null {
  if (track === 'menu') return null;
  const own = variant ? ENSEMBLES[`${track}:${variant}`] : undefined;
  return own !== undefined ? own : (ENSEMBLES[track] ?? null);
}
