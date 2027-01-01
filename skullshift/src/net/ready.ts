import { FIREBASE_CONFIG } from './firebase-config';

/**
 * O online está ligado nesta versão do jogo? (V1) Vale com `?online=local` (duas abas do mesmo navegador, para
 * desenvolver e testar), com `?online=emulador` (o Firebase de mentira desta máquina, só em desenvolvimento) ou com a configuração do Firebase preenchida. Só lê `firebase-config.ts`: o SDK do Firebase
 * não é baixado só para saber isso.
 */
export function onlineReady(search: string = typeof location !== 'undefined' ? location.search : '', cfg: unknown = FIREBASE_CONFIG): boolean {
  return new URLSearchParams(search).get('online') === 'local' || emulator(search) || !!cfg;
}

/** `?online=emulador`: o SDK de verdade contra os emuladores do Firebase (docs/online/LIGAR.md). Nunca no jogo publicado. */
export const emulator = (search: string = typeof location !== 'undefined' ? location.search : ''): boolean =>
  import.meta.env.DEV && new URLSearchParams(search).get('online') === 'emulador';
