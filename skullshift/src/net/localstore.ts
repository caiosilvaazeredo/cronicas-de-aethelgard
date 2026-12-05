import type { SignalStore } from './store';

/**
 * Banco "de mentira" entre abas do mesmo navegador (localStorage + evento 'storage'), para testar
 * o online sem Firebase: abra o jogo com ?online=local em duas abas. Não é atômico nem seguro —
 * só desenvolvimento.
 */
const KEY = 'skullshift.netdev';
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
function write(path: string, value: unknown): void {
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
}

export function localTabStore(): SignalStore {
  const uid = 'u' + Math.floor(Math.random() * 1e9).toString(36);
  const listeners = new Set<() => void>();
  const fire = () => listeners.forEach((l) => l());
  window.addEventListener('storage', (e) => e.key === KEY && fire());
  window.addEventListener('netdev', fire);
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
    removeOnDisconnect: (path) => window.addEventListener('pagehide', () => write(path, null)),
  };
}
