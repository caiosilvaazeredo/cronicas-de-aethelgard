declare const __GAME_BUILD__: string;
/** Versão deste jogo (data do build): a sala só junta jogos da mesma versão. */
export const GAME_BUILD: string = typeof __GAME_BUILD__ === 'string' ? __GAME_BUILD__ : 'dev';
