/* Service worker do Skullshift (gerado no build a partir de src/sw-template.js). */
const CACHE = 'skullshift-__VERSION__';
const FILES = __FILES__;
// Marca de conteúdo de cada arquivo do build (inclusive os guardados só quando usados).
const MARKS = __MARKS__;
const MARKS_KEY = './__marks.json';
// Nome com hash do Vite (assets/nome-AbCd1234.js): mesmo nome = mesmo conteúdo.
const hashedName = (f) => /^\.\/assets\/[^/]+-[\w-]{8}\.(js|css)$/.test(f);

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      // Versões anteriores: o que não mudou é copiado de lá em vez de baixado de novo.
      const prev = [];
      for (const k of await caches.keys()) {
        if (!k.startsWith('skullshift-') || k === CACHE) continue;
        const oc = await caches.open(k);
        const m = await oc.match(MARKS_KEY);
        prev.push({ c: oc, marks: m ? await m.json().catch(() => ({})) : {} });
      }
      const reuse = async (f) => {
        for (const p of prev) {
          if (!(hashedName(f) || (p.marks[f] && p.marks[f] === MARKS[f]))) continue;
          const r = await p.c.match(f, { ignoreSearch: true });
          if (r) {
            await c.put(f, r);
            return true;
          }
        }
        return false;
      };
      // Idiomas e instrumentos já usados antes: copia se não mudaram (não baixa os que faltam).
      for (const f of Object.keys(MARKS)) if (!FILES.includes(f)) await reuse(f).catch(() => false);
      let full = false;
      let missing = 0;
      await Promise.all(
        FILES.map(async (f) => {
          if (f !== './' && (await reuse(f).catch(() => false))) return;
          // Com hash no nome, o cache do navegador já serve (o jogo acabou de baixar). Sem hash,
          // 'no-cache' só confere com o servidor (304) e baixa de novo apenas se mudou.
          await c.add(new Request(f, { cache: hashedName(f) ? 'default' : 'no-cache' })).catch((err) => {
            // Sem espaço para guardar o jogo offline: avisa as abas abertas (uma vez).
            if (!full && err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message)))) {
              full = true;
              self.clients.matchAll({ includeUncontrolled: true }).then((cs) => cs.forEach((cl) => cl.postMessage({ type: 'sw-quota' })));
            } else missing++;
          });
        }),
      );
      // Arquivo que não baixou (internet caiu no meio): esta versão não fica no lugar da anterior,
      // que está completa e abre sem internet. O navegador tenta de novo na próxima visita.
      if (missing && !full) {
        await caches.delete(CACHE);
        throw new Error(`skullshift sw: ${missing} arquivo(s) sem baixar`);
      }
      await c.put(MARKS_KEY, new Response(JSON.stringify(MARKS), { headers: { 'content-type': 'application/json' } }));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('skullshift-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Página: tenta a rede (versão nova) e cai no cache sem internet.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          // Só uma página boa vira a cópia sem internet (não um erro 404/500 do servidor).
          if (r.ok && r.type === 'basic') {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put('./', copy));
          }
          return r;
        })
        .catch(() => caches.match('./').then((r) => r || caches.match('./index.html'))),
    );
    return;
  }
  // Arquivos do jogo (com hash no nome ou fixos): cache primeiro, rede se faltar.
  e.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((r) => {
          if (r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return r;
        }),
    ),
  );
});
