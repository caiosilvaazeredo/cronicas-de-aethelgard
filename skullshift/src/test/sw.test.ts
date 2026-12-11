/**
 * Service worker (jogo sem internet), rodado no Node com caches e rede de mentira: versão nova
 * aproveita o que não mudou, versão que não baixou inteira não toma o lugar da anterior, e só
 * página boa vira a cópia sem internet.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const TPL = readFileSync(new URL('../sw-template.js', import.meta.url), 'utf8');

class Req {
  constructor(
    public url: string,
    public init: { cache?: string } = {},
  ) {}
  method = 'GET';
  mode = 'no-cors';
}
class Res {
  constructor(
    public body: string,
    public status = 200,
    public type = 'basic',
  ) {}
  get ok() {
    return this.status >= 200 && this.status < 300;
  }
  clone() {
    return new Res(this.body, this.status, this.type);
  }
  async json() {
    return JSON.parse(this.body);
  }
}

type Store = Map<string, Res>;
function world(server: Record<string, string | number>) {
  const stores = new Map<string, Store>();
  const key = (r: string | Req) => (typeof r === 'string' ? r : r.url).replace(/^https:\/\/x/, '.').split('?')[0];
  const net = { down: new Set<string>(), offline: false, fetched: [] as string[] };
  const fetchFn = async (r: string | Req) => {
    const k = key(r);
    net.fetched.push(k);
    if (net.offline || net.down.has(k)) throw new TypeError('Failed to fetch');
    const v = server[k];
    if (typeof v === 'number') return new Res('erro', v);
    if (v === undefined) return new Res('não achei', 404);
    return new Res(v);
  };
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const st = stores.get(name)!;
    return {
      put: async (r: string | Req, res: Res) => void st.set(key(r), res),
      match: async (r: string | Req) => st.get(key(r)),
      add: async (r: Req) => {
        const res = await fetchFn(r);
        if (!res.ok) throw new TypeError('bad status');
        st.set(key(r), res);
      },
    };
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (n: string) => stores.delete(n),
    match: async (r: string | Req) => {
      for (const st of stores.values()) if (st.has(key(r))) return st.get(key(r));
      return undefined;
    },
  };
  return { stores, net, fetchFn, caches };
}

function sw(w: ReturnType<typeof world>, version: string, files: string[], marks: Record<string, string>) {
  const code = TPL.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)).replace('__MARKS__', JSON.stringify(marks));
  const handlers: Record<string, (e: unknown) => void> = {};
  const posted: unknown[] = [];
  const self = {
    addEventListener: (t: string, f: (e: unknown) => void) => void (handlers[t] = f),
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined, matchAll: async () => [{ postMessage: (m: unknown) => posted.push(m) }] },
    location: { origin: 'https://x' },
  };
  new Function('self', 'caches', 'fetch', 'Request', 'Response', code)(self, w.caches, w.fetchFn, Req, class extends Res {});
  const run = async (t: string, extra: object = {}) => {
    let p: Promise<unknown> = Promise.resolve();
    let resp: Promise<unknown> | undefined;
    handlers[t]({ ...extra, waitUntil: (x: Promise<unknown>) => (p = x), respondWith: (x: Promise<unknown>) => (resp = x) });
    if (resp) return resp;
    return p;
  };
  return { run, posted };
}

const nav = (url: string) => ({ request: Object.assign(new Req(url), { mode: 'navigate' }) });

describe('service worker', () => {
  const FILES = ['./', './index.html', './assets/index-AAAAAAAA.js', './assets/logo.png'];

  it('primeira visita guarda o jogo e abre sem internet', async () => {
    const w = world({ './': '<html>v1', './index.html': '<html>v1', './assets/index-AAAAAAAA.js': 'js1', './assets/logo.png': 'png1' });
    const s = sw(w, 'v1', FILES, { './assets/logo.png': 'L1' });
    await s.run('install');
    await s.run('activate');
    w.net.offline = true;
    expect(((await s.run('fetch', nav('https://x/'))) as Res).body).toBe('<html>v1');
    expect(((await s.run('fetch', { request: new Req('https://x/assets/logo.png') })) as Res).body).toBe('png1');
  });

  it('versão nova copia do cache antigo o que não mudou e só baixa o resto', async () => {
    const server: Record<string, string> = { './': '<html>v1', './index.html': '<html>v1', './assets/index-AAAAAAAA.js': 'js1', './assets/logo.png': 'png1' };
    const w = world(server);
    await sw(w, 'v1', FILES, { './assets/logo.png': 'L1' }).run('install');
    Object.assign(server, { './': '<html>v2', './index.html': '<html>v2', './assets/index-BBBBBBBB.js': 'js2' });
    w.net.fetched.length = 0;
    const s2 = sw(w, 'v2', ['./', './index.html', './assets/index-BBBBBBBB.js', './assets/logo.png'], { './assets/logo.png': 'L1' });
    await s2.run('install');
    expect(w.net.fetched.sort()).toEqual(['./', './assets/index-BBBBBBBB.js', './index.html']);
  });

  it('arquivo que não baixou: a versão anterior, completa, continua valendo', async () => {
    const server: Record<string, string> = { './': '<html>v1', './index.html': '<html>v1', './assets/index-AAAAAAAA.js': 'js1', './assets/logo.png': 'png1' };
    const w = world(server);
    const s1 = sw(w, 'v1', FILES, { './assets/logo.png': 'L1' });
    await s1.run('install');
    await s1.run('activate');
    Object.assign(server, { './': '<html>v2', './index.html': '<html>v2', './assets/index-BBBBBBBB.js': 'js2', './assets/logo.png': 'png2' });
    w.net.down.add('./assets/index-BBBBBBBB.js');
    const s2 = sw(w, 'v2', ['./', './index.html', './assets/index-BBBBBBBB.js', './assets/logo.png'], { './assets/logo.png': 'L2' });
    await expect(s2.run('install')).rejects.toThrow(/sem baixar/);
    expect([...w.stores.keys()]).toEqual(['skullshift-v1']);
    // Na próxima visita a internet volta e a v2 entra, aproveitando o que der.
    w.net.down.clear();
    await s2.run('install');
    await s2.run('activate');
    expect([...w.stores.keys()]).toEqual(['skullshift-v2']);
    w.net.offline = true;
    expect(((await s2.run('fetch', { request: new Req('https://x/assets/index-BBBBBBBB.js') })) as Res).body).toBe('js2');
  });

  it('sem espaço: avisa as abas e não trata como falta de internet', async () => {
    const w = world({});
    const open = w.caches.open;
    w.caches.open = async (n: string) => ({
      ...(await open(n)),
      add: async () => {
        throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
      },
    });
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    expect(s.posted).toEqual([{ type: 'sw-quota' }]);
    expect([...w.stores.keys()]).toEqual(['skullshift-v1']);
  });

  it('página de erro do servidor não vira a cópia sem internet', async () => {
    const server: Record<string, string | number> = { './': '<html>bom', './index.html': '<html>bom', './assets/index-AAAAAAAA.js': 'js', './assets/logo.png': 'png' };
    const w = world(server);
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    await s.run('activate');
    server['./'] = 500;
    expect(((await s.run('fetch', nav('https://x/'))) as Res).status).toBe(500);
    await new Promise((r) => setTimeout(r, 0));
    expect(((await s.run('fetch', nav('https://x/fase-que-nao-existe'))) as Res).status).toBe(404);
    await new Promise((r) => setTimeout(r, 0));
    w.net.offline = true;
    expect(((await s.run('fetch', nav('https://x/'))) as Res).body).toBe('<html>bom');
  });

  it('ao ativar, apaga só as versões antigas do jogo (caches de outros apps no mesmo site ficam)', async () => {
    const w = world({ './': '<html>v2', './index.html': '<html>v2', './assets/index-AAAAAAAA.js': 'js', './assets/logo.png': 'png' });
    await w.caches.open('skullshift-v1');
    await w.caches.open('outro-app');
    const s = sw(w, 'v2', FILES, {});
    await s.run('install');
    await s.run('activate');
    expect([...w.stores.keys()].sort()).toEqual(['outro-app', 'skullshift-v2']);
  });

  it('sem espaço reconhecido também pela mensagem do erro (navegadores que não usam o nome padrão)', async () => {
    const w = world({});
    const open = w.caches.open;
    w.caches.open = async (n: string) => ({
      ...(await open(n)),
      add: async () => {
        throw new Error('Storage quota has been exceeded');
      },
    });
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    expect(s.posted).toEqual([{ type: 'sw-quota' }]);
  });

  it('não mexe em pedido que não é GET nem em endereço de outro site', async () => {
    const w = world({ './': '<html>', './index.html': '<html>', './assets/index-AAAAAAAA.js': 'js', './assets/logo.png': 'png' });
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    w.net.fetched.length = 0;
    const post = Object.assign(new Req('https://x/api'), { method: 'POST' });
    expect(await s.run('fetch', { request: post })).toBeUndefined();
    expect(await s.run('fetch', { request: new Req('https://firebase.example/sala') })).toBeUndefined();
    expect(w.net.fetched).toEqual([]);
  });

  it('página nova vista com internet passa a ser a cópia sem internet', async () => {
    const server: Record<string, string> = { './': '<html>v1', './index.html': '<html>v1', './assets/index-AAAAAAAA.js': 'js', './assets/logo.png': 'png' };
    const w = world(server);
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    await s.run('activate');
    server['./'] = '<html>v1b';
    expect(((await s.run('fetch', nav('https://x/'))) as Res).body).toBe('<html>v1b');
    await new Promise((r) => setTimeout(r, 0));
    w.net.offline = true;
    expect(((await s.run('fetch', nav('https://x/'))) as Res).body).toBe('<html>v1b');
  });

  it('sem a cópia da página, cai no index.html guardado', async () => {
    const w = world({ './index.html': '<html>idx' });
    const st = await w.caches.open('skullshift-v1');
    await st.put('./index.html', new Res('<html>idx'));
    const s = sw(w, 'v1', FILES, {});
    w.net.offline = true;
    expect(((await s.run('fetch', nav('https://x/'))) as Res).body).toBe('<html>idx');
  });

  it('não copia arquivo de cache de outro app do mesmo site, mesmo com o mesmo nome', async () => {
    const w = world({ './': '<html>', './index.html': '<html>', './assets/index-AAAAAAAA.js': 'js do jogo', './assets/logo.png': 'png' });
    const other = await w.caches.open('outro-app');
    await other.put('./assets/index-AAAAAAAA.js', new Res('js de outro app'));
    const s = sw(w, 'v1', FILES, {});
    await s.run('install');
    const mine = await w.caches.open('skullshift-v1');
    expect((await mine.match('./assets/index-AAAAAAAA.js'))?.body).toBe('js do jogo');
  });
});
