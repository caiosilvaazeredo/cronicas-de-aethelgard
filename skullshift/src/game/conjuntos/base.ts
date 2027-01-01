import type { Ensemble } from '../ensemble';

// --- Conjuntos de partida -------------------------------------------------------------------------------------
/** Banda de rock com baixo e guitarra; a limpa dedilha nas partes calmas. */
export const banda = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'guitarra_solo', comp: 'guitarra_limpa', solo: 'orgao_rock', compUntil: 0.6, bass: 'baixo_palheta', heavy: { from: 0.62, gallop: 2 }, beat: { style: 'rock', kit: 'bateria', lift: 0.1 }, lp: 5600, ...e });
/** Metal melódico: duas guitarras em terças, cavalgada, dois bumbos e cordas por trás. */
export const metal = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'guitarra_solo', comp: 'guitarra_limpa', solo: 'violoncelo', compUntil: 0.5, bass: 'baixo_palheta', heavy: { from: 0.45, gallop: 0.66 }, pad: { by: 'cordas', from: 0.6, vel: 58 }, beat: { style: 'metal', kit: 'bateria', lift: 0.12 }, lp: 6000, ...e });
export const orquestra = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'trompa', comp: 'pizzicato', bass: 'pizzicato', pad: { by: 'cordas', vel: 52 }, double: { by: 'violino', from: 0.7, octave: 1 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 5200, ...e });
/** Forró e sertão. */
export const regional = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'sanfona', comp: 'viola_caipira', bass: 'baixo_acustico', beat: { style: 'baiao', kit: 'percussao', lift: 0.1 }, lp: 5000, ...e });
export const jazz = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'vibrafone', comp: 'guitarra_jazz', bass: 'baixo_acustico', beat: { style: 'vassoura', kit: 'bateria_leve', lift: 0.1 }, lp: 4600, ...e });
export const camara = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'violino', comp: 'harpa', pad: { by: 'cordas', from: 0.35, vel: 50 }, lp: 4600, ...e });
/** Grupo de violão, piano e baixo. */
export const grupo = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'clarinete', comp: 'piano', bass: 'baixo_acustico', solo: 'guitar', beat: { style: 'balada', kit: 'bateria_leve' }, lp: 4600, ...e });
export const celta = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'rabeca', comp: 'guitar', bass: 'baixo_acustico', beat: { style: 'marujo', kit: 'percussao', lift: 0.1 }, lp: 4800, ...e });
export const oriente = (e: Partial<Ensemble> = {}): Ensemble => ({ lead: 'shakuhachi', comp: 'koto', pad: { by: 'teclado_cama', from: 0.4, vel: 44 }, beat: { style: 'tambores', kit: 'orquestra' }, lp: 4600, ...e });
