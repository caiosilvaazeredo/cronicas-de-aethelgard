import type { SignalStore } from './store';
import { safeTransaction } from './txn';
import { FIREBASE_CONFIG } from './firebase-config';

/** Já há um projeto Firebase configurado? */
export const onlineConfigured = (): boolean => !!FIREBASE_CONFIG;

let cached: Promise<SignalStore> | null = null;

/**
 * Conecta ao Firebase (login anônimo) e devolve o banco. O SDK só é baixado aqui, quando o jogador
 * abre o online: quem nunca joga online não paga esse peso.
 */
export function firebaseStore(): Promise<SignalStore> {
  if (!FIREBASE_CONFIG) return Promise.reject(new Error('online não configurado'));
  return (cached ??= open().catch((e) => {
    cached = null;
    throw e;
  }));
}

async function open(): Promise<SignalStore> {
  const [{ initializeApp }, auth, db] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/database')]);
  const app = initializeApp(FIREBASE_CONFIG!);
  const a = auth.getAuth(app);
  const cred = await auth.signInAnonymously(a);
  const d = db.getDatabase(app);
  const r = (p: string) => db.ref(d, p);
  return {
    uid: cred.user.uid,
    transact: <T>(path: string, fn: (cur: T | null) => T | undefined) =>
      safeTransaction<T>(
        async (h) => {
          const res = await db.runTransaction(r(path), (cur: T | null) => h(cur ?? null), { applyLocally: false });
          return { committed: res.committed, value: (res.snapshot.val() as T | null) ?? null };
        },
        fn,
      ),
    get: async <T>(path: string) => ((await db.get(r(path))).val() as T | null) ?? null,
    set: (path, value) => db.set(r(path), value),
    push: async (path, value) => {
      await db.push(r(path), value);
    },
    onAdded: (path, cb) => db.onChildAdded(r(path), (s) => cb(s.val())),
    onValue: <T>(path: string, cb: (v: T | null) => void) => db.onValue(r(path), (s) => cb((s.val() as T | null) ?? null)),
    remove: (path) => db.remove(r(path)),
    removeOnDisconnect: (path) => void db.onDisconnect(r(path)).remove(),
  };
}
