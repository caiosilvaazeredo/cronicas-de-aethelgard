/**
 * Avisos de problemas do aparelho/navegador (sem espaço, save bloqueado, arquivo que não baixou,
 * tela que travou por falta de memória). Os avisos em si ficam num script do index.html
 * (`window.__ssHealth`), que funciona até quando o jogo não consegue nem carregar; aqui o jogo
 * só detecta e chama.
 */
type Kind = 'storage' | 'blocked' | 'lowspace' | 'offlinecache' | 'download' | 'memory' | 'crash' | 'slow' | 'offline';
interface Health {
  ready: boolean;
  panel(kind: Kind, detail?: { extra?: string; info?: string }): void;
  toast(kind: Kind, extra?: string): void;
}

const h = (): Health | undefined => (window as unknown as { __ssHealth?: Health }).__ssHealth;

export function healthPanel(kind: Kind, info?: string): void {
  h()?.panel(kind, { info });
}
export function healthToast(kind: Kind, extra?: string): void {
  h()?.toast(kind, extra);
}

/** O jogo abriu: erros a partir daqui não travam a tela inteira (só avisos). */
export function markReady(): void {
  const x = h();
  if (x) x.ready = true;
}

const isQuota = (e: unknown): boolean => {
  const err = e as { name?: string; code?: number; message?: string } | null;
  if (!err) return false;
  return err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22 || err.code === 1014 || QUOTA.test(err.message ?? '');
};

// "quota" aparece nas mensagens de falta de espaço de todos os navegadores; "exceeded" sozinho não
// (é também o "Maximum call stack size exceeded").
const QUOTA = /quota|storage full/i;
// Site sem permissão de guardar dados (Chrome com dados de sites bloqueados, Safari antigo em
// janela anônima): "Failed to read the 'localStorage' property... Access is denied" e parecidos.
const BLOCKED = /SecurityError|access is denied|operation is insecure|localStorage|indexedDB/i;
const DOWNLOAD = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

/**
 * Que aviso dar para um erro solto (já com o jogo aberto). A mesma regra está no script do
 * index.html, para antes de o jogo abrir. Mensagem que só cita "storage" (um erro qualquer do
 * código) não vira "sem espaço": o aviso de espaço diz que o progresso não está sendo salvo.
 */
export function errorKind(msg: string): 'storage' | 'blocked' | 'download' | null {
  if (QUOTA.test(msg)) return 'storage';
  if (BLOCKED.test(msg)) return 'blocked';
  if (DOWNLOAD.test(msg)) return 'download';
  return null;
}

/** Uma gravação (save, ajustes, idioma) falhou: avisa uma vez, dizendo se é falta de espaço. */
export function storageFailed(e: unknown): void {
  healthToast(isQuota(e) ? 'storage' : 'blocked');
}

const mb = (n: number): string => (n >= 1024 * 1024 * 1024 ? `${(n / 1024 / 1024 / 1024).toFixed(1)} GB` : `${Math.max(0, Math.round(n / 1024 / 1024))} MB`);

/** Ao abrir: dá para salvar? Sobra espaço? */
export async function checkStorage(): Promise<void> {
  try {
    const k = 'skullshift.probe';
    window.localStorage.setItem(k, 'x'.repeat(256));
    window.localStorage.removeItem(k);
  } catch (e) {
    storageFailed(e);
    return;
  }
  try {
    const est = await navigator.storage?.estimate?.();
    if (est?.quota) {
      const free = est.quota - (est.usage ?? 0);
      // O jogo inteiro offline ocupa uns 15 MB; abaixo de 25 MB livres, avisa.
      if (free < 25 * 1024 * 1024) healthToast('lowspace', mb(free));
    }
  } catch {
    /* sem estimativa */
  }
}

/** Liga o carregador de uma cena: arquivos que falharem viram um aviso no fim. */
export function watchLoader(scene: Phaser.Scene): void {
  // Uma vez por cena (cenas reiniciadas reaproveitam o mesmo carregador).
  const ld = scene.load as Phaser.Loader.LoaderPlugin & { __watched?: boolean };
  if (ld.__watched) return;
  ld.__watched = true;
  const failed: string[] = [];
  scene.load.on('loaderror', (f: Phaser.Loader.File) => failed.push(String(f.key)));
  scene.load.on('complete', () => {
    if (!failed.length) return;
    if (navigator.onLine === false) healthToast('offline');
    else healthToast('download');
    console.warn('[skullshift] arquivos que não carregaram:', failed);
    failed.length = 0;
  });
}

/** A tela (WebGL) caiu, quase sempre por falta de memória no celular. */
export function watchCanvas(canvas: HTMLCanvasElement): void {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    healthPanel('memory');
  });
}

/** Últimos erros desta sessão, para o relato de falha (src/game/bugreport.ts). Ficam só na memória. */
const errors: Array<{ at: number; msg: string; n: number }> = [];
const ERRORS_MAX = 8;
/** Guarda um erro; o mesmo de antes só conta mais uma vez. Endereços perdem o que vem depois de `?` e `#`. */
export function noteError(msg: string, where = ''): void {
  const text = `${msg}${where ? ` (${where})` : ''}`.replace(/(https?:\/\/[^\s?#)]+)[?#][^\s):]*/g, '$1').slice(0, 300);
  const same = errors.find((e) => e.msg === text);
  if (same) return void (same.n++, (same.at = Date.now()));
  errors.push({ at: Date.now(), msg: text, n: 1 });
  if (errors.length > ERRORS_MAX) errors.shift();
}
/** Do mais novo ao mais velho: "há 12 s: mensagem (arquivo:linha) ×3". */
export function recentErrors(now = Date.now()): string[] {
  return [...errors].sort((a, b) => b.at - a.at).map((e) => `há ${Math.max(0, Math.round((now - e.at) / 1000))} s: ${e.msg}${e.n > 1 ? ` ×${e.n}` : ''}`);
}

/** Erros depois de aberto: só registra; falta de espaço, save bloqueado e arquivo que não baixou viram aviso. */
export function watchErrors(): void {
  const onErr = (msg: string, where = '') => {
    if (msg) noteError(msg, where);
    const k = errorKind(msg);
    if (k) healthToast(k);
  };
  window.addEventListener('error', (e) => onErr(String(e.message ?? ''), e.filename ? `${e.filename.replace(/^.*\//, '')}:${e.lineno}` : ''));
  window.addEventListener('unhandledrejection', (e) => onErr(String((e.reason as Error)?.message ?? e.reason ?? '')));
  // O service worker avisa quando não coube o jogo offline.
  navigator.serviceWorker?.addEventListener?.('message', (e: MessageEvent) => {
    if ((e.data as { type?: string })?.type === 'sw-quota') healthToast('offlinecache');
  });
}
