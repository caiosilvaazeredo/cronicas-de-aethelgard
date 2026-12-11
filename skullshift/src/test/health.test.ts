import './setup-node';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { checkStorage, errorKind, markReady, storageFailed, watchErrors } from '../game/health';

type Call = [string, unknown];
const w = window as unknown as Record<string, unknown>;
function fakeHealth(): Call[] {
  const calls: Call[] = [];
  w.__ssHealth = { ready: false, panel: (k: string, d: unknown) => calls.push(['panel:' + k, d]), toast: (k: string, e: unknown) => calls.push([k, e]) };
  return calls;
}
afterEach(() => {
  delete w.__ssHealth;
});

describe('avisos do aparelho', () => {
  it('falta de espaço: pelo nome, pelo código ou pela mensagem com "quota"', () => {
    const calls = fakeHealth();
    storageFailed({ name: 'QuotaExceededError' });
    storageFailed({ name: 'NS_ERROR_DOM_QUOTA_REACHED' });
    storageFailed({ code: 22 });
    storageFailed({ code: 1014 });
    storageFailed(new Error('The quota has been exceeded.'));
    expect(calls.map((c) => c[0])).toEqual(['storage', 'storage', 'storage', 'storage', 'storage']);
  });

  it('outra falha ao gravar é "bloqueado", não "sem espaço"', () => {
    const calls = fakeHealth();
    storageFailed(new Error('SecurityError: The operation is insecure.'));
    storageFailed(null);
    storageFailed(new RangeError('Maximum call stack size exceeded'));
    expect(calls.map((c) => c[0])).toEqual(['blocked', 'blocked', 'blocked']);
  });

  it('erro solto: só "quota" vira falta de espaço; dados bloqueados viram "bloqueado"', () => {
    expect(errorKind("Failed to execute 'setItem' on 'Storage': Setting the value of 'x' exceeded the quota.")).toBe('storage');
    expect(errorKind("Failed to read the 'localStorage' property from 'Window': Access is denied for this document.")).toBe('blocked');
    expect(errorKind('Failed to fetch dynamically imported module: /assets/GameScene.js')).toBe('download');
    // Erros comuns do código que citam "storage" não são falta de espaço.
    expect(errorKind("Cannot read properties of undefined (reading 'storage')")).toBeNull();
    expect(errorKind('storageKey is not defined')).toBeNull();
    expect(errorKind('Maximum call stack size exceeded')).toBeNull();
  });

  it('erros depois de aberto chegam como aviso', () => {
    const calls = fakeHealth();
    const handlers: Record<string, (e: unknown) => void> = {};
    const prev = w.addEventListener;
    w.addEventListener = (t: string, fn: (e: unknown) => void) => void (handlers[t] = fn);
    try {
      watchErrors();
    } finally {
      w.addEventListener = prev;
    }
    handlers.error({ message: "Cannot read properties of null (reading 'storage')" });
    handlers.error({ message: 'QuotaExceededError: quota' });
    handlers.unhandledrejection({ reason: new Error("Failed to read the 'localStorage' property") });
    handlers.unhandledrejection({ reason: 'Importing a module script failed.' });
    expect(calls.map((c) => c[0])).toEqual(['storage', 'blocked', 'download']);
  });

  it('o script do index.html usa a mesma regra', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(html).toContain('/quota|storage full/i');
    expect(html).toContain('/SecurityError|access is denied|operation is insecure|localStorage|indexedDB/i');
    expect(html).not.toMatch(/\/quota\|storage\/i/);
  });

  it('espaço livre abaixo de 25 MB avisa, com o tamanho', async () => {
    const calls = fakeHealth();
    const nav = navigator as unknown as { storage?: unknown };
    const prev = nav.storage;
    try {
      nav.storage = { estimate: async () => ({ quota: 100 * 1024 * 1024, usage: 90 * 1024 * 1024 }) };
      await checkStorage();
      nav.storage = { estimate: async () => ({ quota: 4 * 1024 ** 3, usage: 0 }) };
      await checkStorage();
      nav.storage = { estimate: async () => ({ quota: 10 * 1024 * 1024, usage: 20 * 1024 * 1024 }) };
      await checkStorage();
    } finally {
      nav.storage = prev;
    }
    expect(calls).toEqual([
      ['lowspace', '10 MB'],
      ['lowspace', '0 MB'],
    ]);
  });

  it('jogo aberto: marca pronto; sem o script de avisos, nada quebra', () => {
    const h = { ready: false, panel() {}, toast() {} };
    w.__ssHealth = h;
    markReady();
    expect(h.ready).toBe(true);
    delete w.__ssHealth;
    expect(() => {
      markReady();
      storageFailed(new Error('quota'));
    }).not.toThrow();
  });
});
