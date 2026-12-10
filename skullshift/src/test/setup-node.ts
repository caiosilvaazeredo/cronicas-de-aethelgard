// Ambiente mínimo de navegador para importar os dados do jogo no Node.
const g = globalThis as unknown as Record<string, unknown>;
const store = new Map<string, string>();
const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k), clear: () => store.clear() };
g.window ??= g;
g.localStorage ??= ls;
(g.window as Record<string, unknown>).localStorage ??= ls;
g.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' };
g.navigator ??= { language: 'pt-BR', userAgent: 'node', maxTouchPoints: 0 };
g.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
g.document ??= { createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {}, body: {}, documentElement: { style: {} } };
g.addEventListener ??= () => {};
g.innerWidth ??= 1280;
g.innerHeight ??= 720;
