import { FIREBASE_CONFIG } from './firebase-config';

/**
 * O online está ligado nesta versão do jogo? (V1) Vale com `?online=local` (duas abas do mesmo navegador, para
 * desenvolver e testar) ou com a configuração do Firebase preenchida. Só lê `firebase-config.ts`: o SDK do Firebase
 * não é baixado só para saber isso.
 */
export function onlineReady(search: string = typeof location !== 'undefined' ? location.search : '', cfg: unknown = FIREBASE_CONFIG): boolean {
  return new URLSearchParams(search).get('online') === 'local' || !!cfg;
}
