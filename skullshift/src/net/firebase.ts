import type { SignalStore } from './store';
import { safeTransaction } from './txn';
import { FIREBASE_CONFIG, type FirebaseConfig } from './firebase-config';
import { emulator } from './ready';

/** Já há um projeto Firebase configurado? (ou o emulador, em desenvolvimento) */
export const onlineConfigured = (): boolean => !!FIREBASE_CONFIG || emulator();

/** Emuladores do Firebase nesta máquina (portas de firebase/firebase.json). */
export const EMULATOR = {
  cfg: {
    apiKey: 'demo',
    authDomain: 'localhost',
    databaseURL: 'http://127.0.0.1:9000?ns=demo-skullshift-default-rtdb',
    projectId: 'demo-skullshift',
    appId: 'demo',
  } satisfies FirebaseConfig,
  auth: 'http://127.0.0.1:9099',
};

/** Quanto tempo esperar o servidor das salas responder (ms). O SDK, sozinho, espera para sempre. */
export const SERVER_MS = 15000;

/**
 * O motivo de um erro do Firebase, nas palavras que a tela online conhece: 'offline' (sem internet), 'server' (o banco
 * não respondeu), 'quota' (pedidos demais), 'setup' (login ou chave mal configurados) ou 'refused' (as regras negaram).
 */
export function storeErrorKind(e: unknown): 'offline' | 'server' | 'quota' | 'setup' | 'refused' {
  const s = `${(e as { code?: string } | null)?.code ?? ''} ${e instanceof Error ? e.message : String(e)}`.toLowerCase();
  if (s.includes('server-timeout')) return 'server';
  if (/permission.denied/.test(s)) return 'refused';
  if (/too-many-requests|quota/.test(s)) return 'quota';
  if (/network-request-failed|offline|network error|disconnect/.test(s)) return 'offline';
  if (s.includes('auth/')) return 'setup';
  return 'server';
}
const friendly = (e: unknown): Error => {
  const k = storeErrorKind(e);
  // O motivo exato fica no console, para quem publica o jogo.
  if (k === 'setup' || k === 'refused') console.warn('[online]', e);
  return new Error(k);
};

function within<T>(p: Promise<T>, ms = SERVER_MS): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_, no) => (t = setTimeout(() => no(new Error('server-timeout')), ms)))])
    .finally(() => clearTimeout(t))
    .catch((e) => {
      throw friendly(e);
    });
}

let cached: Promise<SignalStore> | null = null;

/**
 * Conecta ao Firebase (login anônimo) e devolve o banco. O SDK só é baixado aqui, quando o jogador
 * abre o online: quem nunca joga online não paga esse peso.
 */
export function firebaseStore(): Promise<SignalStore> {
  const emu = import.meta.env.DEV && emulator();
  const cfg = emu ? EMULATOR.cfg : FIREBASE_CONFIG;
  if (!cfg) return Promise.reject(new Error('not-configured'));
  return (cached ??= openFirebase(cfg, emu).catch((e) => {
    cached = null;
    throw e;
  }));
}

/** `name`: outra identidade no mesmo processo (testes com o emulador). */
export async function openFirebase(cfg: FirebaseConfig, emu = false, name?: string): Promise<SignalStore> {
  const [{ initializeApp, getApps }, auth, db] = await within(Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/database')]), 60000).catch(() => {
    throw new Error('offline'); // o SDK não baixou
  });
  const old = getApps().find((x) => x.name === (name ?? '[DEFAULT]'));
  const app = old ?? initializeApp(cfg, name);
  const a = auth.getAuth(app);
  const d = db.getDatabase(app);
  if (import.meta.env.DEV && emu && !old) auth.connectAuthEmulator(a, EMULATOR.auth, { disableWarnings: true });
  const cred = await within(auth.signInAnonymously(a));
  const r = (p: string) => db.ref(d, p);
  return {
    uid: cred.user.uid,
    transact: <T>(path: string, fn: (cur: T | null) => T | undefined) =>
      within(
        safeTransaction<T>(async (h) => {
          const res = await db.runTransaction(r(path), (cur: T | null) => h(cur ?? null), { applyLocally: false });
          return { committed: res.committed, value: (res.snapshot.val() as T | null) ?? null };
        }, fn),
      ),
    get: async <T>(path: string) => ((await within(db.get(r(path)))).val() as T | null) ?? null,
    set: (path, value) => within(db.set(r(path), value)),
    update: (values) => within(db.update(r('/'), values)),
    push: async (path, value) => {
      await within(Promise.resolve(db.push(r(path), value)));
    },
    onAdded: (path, cb) => {
      // Se a sala sumir por instantes (a internet de quem criou oscilou), as regras cancelam a escuta: escuta de
      // novo até pararem, sem repetir o que já chegou.
      const seen = new Set<string>();
      let stopped = false;
      let off = () => {};
      let timer: ReturnType<typeof setTimeout> | undefined;
      const listen = () => {
        if (stopped) return;
        off = db.onChildAdded(
          r(path),
          (s) => {
            if (!s.key || seen.has(s.key)) return;
            seen.add(s.key);
            cb(s.val());
          },
          () => (timer = setTimeout(listen, 500)),
        );
      };
      listen();
      return () => {
        stopped = true;
        clearTimeout(timer);
        off();
      };
    },
    onValue: <T>(path: string, cb: (v: T | null) => void) => db.onValue(r(path), (s) => cb((s.val() as T | null) ?? null), () => {}),
    remove: (path) => within(db.remove(r(path))),
    removeOnDisconnect: async (path) => {
      const od = db.onDisconnect(r(path));
      await within(od.remove());
      return () => void od.cancel().catch(() => {});
    },
    stamp: () => db.serverTimestamp(),
  };
}
