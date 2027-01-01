import type { SignalStore } from './store';

/**
 * Banco "de mentira" entre abas do mesmo navegador (localStorage + evento 'storage'), para testar
 * o online sem Firebase: abra o jogo com ?online=local em duas abas. Não é atômico nem seguro —
 * só desenvolvimento.
 */
const KEY = 'skullshift.netdev';
/**
 * Ponte entre dois contextos do navegador (e2e, B11): com `window.__netdevBridge` definido (pelo teste, antes do
 * jogo), cada escrita daqui vai também para lá (caminho e valor, não a árvore inteira: duas escritas quase juntas
 * nos dois lados não se apagam), e o teste aplica a do outro lado com `window.__netdevApply` (o banco abre só na
 * tela online: `window.__netdevReady` avisa o teste para entregar, antes da 1ª leitura, o que chegou antes). Assim cada aba tem o
 * PRÓPRIO localStorage (save, desync) e o banco de mentira continua um só. Sem a ponte, nada muda.
 */
type BridgeWin = { __netdevBridge?: (path: string, value: unknown) => void; __netdevApply?: (path: string, value: unknown) => void; __netdevReady?: () => void };
type Tree = Record<string, unknown>;
const parts = (p: string) => p.split('/').filter(Boolean);

function load(): Tree {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Tree;
  } catch {
    return {};
  }
}
function read(t: Tree, path: string): unknown {
  let n: unknown = t;
  for (const k of parts(path)) {
    if (n === null || typeof n !== 'object') return null;
    n = (n as Tree)[k];
  }
  return n === undefined ? null : n;
}
function write(path: string, value: unknown, fromBridge = false): void {
  // Registros que o jogo só escreve (report.ts) e que só as regras e o dono leem: aqui não há nenhum dos dois, e cada
  // escrita na árvore inteira pode apagar a da outra aba feita no mesmo instante (a sinalização sumia).
  if (/^(met|keys)\//.test(path)) return;
  const t = load();
  const ks = parts(path);
  let n = t;
  for (const k of ks.slice(0, -1)) {
    if (typeof n[k] !== 'object' || n[k] === null) n[k] = {};
    n = n[k] as Tree;
  }
  if (value === null) delete n[ks[ks.length - 1]];
  else n[ks[ks.length - 1]] = value;
  localStorage.setItem(KEY, JSON.stringify(t));
  window.dispatchEvent(new Event('netdev'));
  if (!fromBridge) (window as unknown as BridgeWin).__netdevBridge?.(path, value);
}

export function localTabStore(): SignalStore {
  const uid = 'u' + Math.floor(Math.random() * 1e9).toString(36);
  const listeners = new Set<() => void>();
  const fire = () => listeners.forEach((l) => l());
  window.addEventListener('storage', (e) => e.key === KEY && fire());
  window.addEventListener('netdev', fire);
  const bw = window as unknown as BridgeWin;
  bw.__netdevApply = (path, value) => write(path, value, true);
  bw.__netdevReady?.();
  let seq = 0;
  return {
    uid,
    transact: async <T>(path: string, fn: (cur: T | null) => T | undefined) => {
      const cur = read(load(), path) as T | null;
      const next = fn(cur);
      if (next === undefined) return { committed: false, value: cur };
      write(path, next);
      return { committed: true, value: next };
    },
    get: async <T>(path: string) => read(load(), path) as T | null,
    set: async (path, value) => write(path, value),
    update: async (values) => Object.entries(values).forEach(([p, v]) => write(p, v)),
    push: async (path, value) => write(`${path}/${Date.now().toString(36).padStart(9, '0')}${uid}${(++seq).toString().padStart(5, '0')}`, value),
    onAdded: (path, cb) => {
      const seen = new Set<string>();
      const check = () => {
        const list = (read(load(), path) as Tree | null) ?? {};
        for (const k of Object.keys(list).sort()) if (!seen.has(k)) (seen.add(k), cb(list[k]));
      };
      listeners.add(check);
      setTimeout(check, 0);
      return () => listeners.delete(check);
    },
    onValue: <T>(path: string, cb: (v: T | null) => void) => {
      let last = '\u0000';
      const check = () => {
        const v = read(load(), path) as T | null;
        const s = JSON.stringify(v);
        if (s !== last) (last = s, cb(v));
      };
      listeners.add(check);
      setTimeout(check, 0);
      return () => listeners.delete(check);
    },
    remove: async (path) => write(path, null),
    removeOnDisconnect: async (path) => {
      // A página está saindo: para de ouvir antes (senão a própria sala se refaria ao ver que sumiu).
      const bye = () => (listeners.clear(), write(path, null));
      window.addEventListener('pagehide', bye);
      return () => window.removeEventListener('pagehide', bye);
    },
    stamp: () => Date.now(),
  };
}
