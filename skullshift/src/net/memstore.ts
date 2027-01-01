import type { SignalStore } from './store';

/** Banco em memória com o mesmo comportamento do Firebase que o online usa (testes e desenvolvimento). */
export class MemoryStore {
  private root: Record<string, unknown> = {};
  private added = new Map<string, Set<(v: unknown) => void>>();
  private watchers = new Map<string, Set<(v: unknown) => void>>();
  private owned = new Map<string, Array<() => void>>();
  private onDisc = new Map<string, string[]>();
  private seq = 0;

  as(uid: string): SignalStore {
    return {
      uid,
      transact: async <T>(path: string, fn: (cur: T | null) => T | undefined) => {
        const cur = this.read(path) as T | null;
        const next = fn(cur === undefined ? null : cur);
        if (next === undefined) return { committed: false, value: cur };
        this.write(path, next);
        return { committed: true, value: next };
      },
      get: async <T>(path: string) => this.read(path) as T | null,
      set: async (path, value) => this.write(path, value),
      update: async (values) => Object.entries(values).forEach(([p, v]) => this.write(p, v)),
      push: async (path, value) => {
        const key = String(++this.seq).padStart(10, '0');
        this.write(`${path}/${key}`, value);
        this.added.get(path)?.forEach((cb) => queueMicrotask(() => cb(clone(value))));
      },
      onAdded: (path, cb) => {
        const list = (this.read(path) as Record<string, unknown> | null) ?? {};
        for (const k of Object.keys(list).sort()) queueMicrotask(() => cb(clone(list[k])));
        const set = this.added.get(path) ?? new Set();
        set.add(cb);
        this.added.set(path, set);
        return () => set.delete(cb);
      },
      onValue: <T>(path: string, cb: (v: T | null) => void) => {
        const w = (v: unknown) => cb(v as T | null);
        queueMicrotask(() => w(clone(this.read(path))));
        const set = this.watchers.get(path) ?? new Set();
        set.add(w);
        this.watchers.set(path, set);
        this.owned.set(uid, [...(this.owned.get(uid) ?? []), () => set.delete(w)]);
        return () => set.delete(w);
      },
      remove: async (path) => this.write(path, null),
      removeOnDisconnect: async (path) => {
        this.onDisc.set(uid, [...(this.onDisc.get(uid) ?? []), path]);
        return () => void this.onDisc.set(uid, (this.onDisc.get(uid) ?? []).filter((p) => p !== path));
      },
      stamp: () => Date.now(),
    };
  }

  /** Simula a queda de um jogador: o servidor apaga o que ele armou. Sem 'back', ele não volta (para de ouvir). */
  disconnect(uid: string, back = false): void {
    if (!back) for (const off of this.owned.get(uid)?.splice(0) ?? []) off();
    for (const p of this.onDisc.get(uid) ?? []) this.write(p, null);
    this.onDisc.delete(uid);
  }

  private read(path: string): unknown {
    let n: unknown = this.root;
    for (const k of parts(path)) {
      if (n === null || typeof n !== 'object') return null;
      n = (n as Record<string, unknown>)[k];
    }
    return n === undefined ? null : clone(n);
  }

  private write(path: string, value: unknown): void {
    const ks = parts(path);
    let n = this.root as Record<string, unknown>;
    for (const k of ks.slice(0, -1)) {
      if (typeof n[k] !== 'object' || n[k] === null) n[k] = {};
      n = n[k] as Record<string, unknown>;
    }
    const last = ks[ks.length - 1];
    if (value === null) delete n[last];
    else n[last] = clone(value);
    // Avisa quem observa este caminho ou algum acima/abaixo dele.
    for (const [p, set] of this.watchers) {
      if (p === path || path.startsWith(p + '/') || p.startsWith(path + '/')) {
        const v = this.read(p);
        set.forEach((cb) => queueMicrotask(() => cb(v)));
      }
    }
  }
}

const parts = (p: string) => p.split('/').filter(Boolean);
const clone = <T>(v: T): T => (v === null || v === undefined ? (null as T) : JSON.parse(JSON.stringify(v)));
