import { describe, expect, it } from 'vitest';
import { safeTransaction } from './txn';

/**
 * Imita a transação do Firebase: a 1ª chamada usa o cache local (que pode estar vazio mesmo com o
 * valor existindo no servidor); se o resultado não bate com o servidor, chama de novo com o valor real;
 * devolver undefined desiste na hora.
 */
function firebaseLike<T>(cache: T | null, server: { v: T | null }) {
  return async (h: (cur: T | null) => T | null | undefined) => {
    let cur = cache;
    for (let i = 0; i < 10; i++) {
      const r = h(cur);
      if (r === undefined) return { committed: false, value: cur };
      if (JSON.stringify(cur) === JSON.stringify(server.v)) {
        server.v = r;
        return { committed: true, value: r };
      }
      cur = server.v;
    }
    throw new Error('loop');
  };
}

describe('transação segura (cache vazio do Firebase)', () => {
  it('entra na sala mesmo quando o cache local ainda não tem a sala', async () => {
    const server = { v: { host: 'a' } as { host: string; guest?: string } | null };
    const res = await safeTransaction(firebaseLike(null, server), (cur) => (cur ? { ...cur, guest: 'b' } : undefined));
    expect(res.committed).toBe(true);
    expect(server.v).toEqual({ host: 'a', guest: 'b' });
  });

  it('sala que não existe mesmo: não grava nada e diz que não deu', async () => {
    const server = { v: null as { host: string } | null };
    const res = await safeTransaction(firebaseLike(null, server), (cur) => (cur ? cur : undefined));
    expect(res.committed).toBe(false);
    expect(server.v).toBeNull();
  });

  it('criar sala quando o código está livre', async () => {
    const server = { v: null as { host: string } | null };
    const res = await safeTransaction(firebaseLike(null, server), (cur) => (cur ? undefined : { host: 'a' }));
    expect(res).toEqual({ committed: true, value: { host: 'a' } });
  });

  it('não criar por cima de uma sala que existe (mesmo com o cache vazio)', async () => {
    const server = { v: { host: 'x' } as { host: string } | null };
    const res = await safeTransaction(firebaseLike(null, server), (cur) => (cur ? undefined : { host: 'a' }));
    expect(res.committed).toBe(false);
    expect(server.v).toEqual({ host: 'x' });
  });
});
