import { beforeEach, describe, expect, it, vi } from 'vitest';

// progress.ts só precisa da lista de fases (ids e quais são secretas) e do aviso de save.
vi.mock('./level', () => ({
  LEVELS: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'retro', secret: true }],
}));
const warned: unknown[] = [];
vi.mock('./health', () => ({ storageFailed: (e: unknown) => warned.push(e) }));

/** localStorage de mentira que pode passar a recusar gravações (sem espaço). */
class FakeStorage {
  data = new Map<string, string>();
  full = false;
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (this.full) {
      const e = new Error('quota exceeded');
      e.name = 'QuotaExceededError';
      throw e;
    }
    this.data.set(k, String(v));
  }
  removeItem(k: string): void {
    if (this.full) throw new Error('blocked');
    this.data.delete(k);
  }
}

let store: FakeStorage;
type P = typeof import('./progress');
let P: P;

beforeEach(async () => {
  store = new FakeStorage();
  (globalThis as unknown as { window: unknown }).window = { localStorage: store };
  warned.length = 0;
  vi.resetModules();
  P = await import('./progress');
});

describe('saves', () => {
  it('jogo novo, fase concluída e leitura de volta', () => {
    P.newSlot(2, 'hard');
    P.completeLevel(1);
    expect(P.currentSlot()).toBe(2);
    expect(P.isDone('b')).toBe(true);
    expect(P.completedCount()).toBe(1);
    expect(P.getDifficulty()).toBe('hard');
    expect(P.loadSlot(2)?.done).toEqual(['b']);
  });

  it('fase secreta vai para secretDone e não conta como fase principal', () => {
    P.newSlot(1, 'normal');
    P.completeLevel(3);
    expect(P.isSecretDone('retro')).toBe(true);
    expect(P.completedCount()).toBe(0);
  });

  it('progresso da sessão não volta atrás quando o navegador fica sem espaço', () => {
    P.newSlot(1, 'normal');
    P.completeLevel(0);
    P.addCoins(10);
    store.full = true;
    P.completeLevel(1);
    P.addCoins(5);
    // O localStorage ainda tem o save velho; o jogo tem de continuar vendo o novo.
    expect(P.isDone('a')).toBe(true);
    expect(P.isDone('b')).toBe(true);
    expect(P.getCoins()).toBe(15);
    expect(warned.length).toBeGreaterThan(0);
    // Quando volta a ter espaço, a próxima gravação vai para o disco com tudo.
    store.full = false;
    P.completeLevel(2);
    const disk = JSON.parse(store.getItem('skullshift.save.1') ?? '{}');
    expect(disk.done).toEqual(['a', 'b', 'c']);
    expect(disk.coins).toBe(15);
  });

  it('apagar um save que o navegador não deixa remover some mesmo assim nesta sessão', () => {
    P.newSlot(3, 'easy');
    store.full = true;
    P.deleteSlot(3);
    expect(P.loadSlot(3)).toBeNull();
  });

  it('save estragado não derruba: volta a um save vazio', () => {
    store.data.set('skullshift.save.1', '{nao e json');
    expect(P.loadSlot(1)).toBeNull();
    store.data.set('skullshift.save.1', 'null');
    expect(P.loadSlot(1)).toBeNull();
    expect(P.completedCount()).toBe(0);
  });

  it('save com campos de tipo errado é limpo ao ler', () => {
    store.data.set(
      'skullshift.save.1',
      JSON.stringify({ done: ['a', 7, null, 'a', 'zzz'], seen: 'x', gifts: { a: 3, b: [1, 'x', 2] }, stats: [1, 2], coins: 'muito', smith: null, difficulty: 'impossivel' }),
    );
    const d = P.loadSlot(1);
    expect(d).not.toBeNull();
    expect(d!.done).toEqual(['a', 'zzz']);
    expect(d!.completed).toBe(2);
    expect(d!.seen).toEqual([]);
    expect(d!.gifts).toEqual({ b: [1, 2] });
    expect(d!.stats).toEqual({});
    expect(d!.coins).toBe(0);
    expect(d!.difficulty).toBe('normal');
    // Pegar presente numa fase com dado estragado não quebra.
    P.useSlot(1);
    expect(() => P.markGift('a', 0)).not.toThrow();
    expect(P.giftsOf('a')).toEqual([0]);
  });

  it('save antigo (antes dos slots) vira o save 1', () => {
    store.data.set('skullshift.progress.v1', '2');
    store.data.set('skullshift.difficulty.v1', 'hard');
    const d = P.loadSlot(1);
    expect(d?.done).toEqual(['a', 'b']);
    expect(d?.difficulty).toBe('hard');
  });

  it('save 1 apagado não volta do save antigo (antes dos slots)', () => {
    store.data.set('skullshift.progress.v1', '2');
    expect(P.loadSlot(1)?.done).toEqual(['a', 'b']);
    P.deleteSlot(1);
    expect(P.loadSlot(1)).toBeNull();
    // Nem depois de abrir o jogo de novo.
    vi.resetModules();
    return import('./progress').then((Q) => expect(Q.loadSlot(1)).toBeNull());
  });

  it('Novo Jogo+ guarda as fases vencidas e recomeça a história', () => {
    P.newSlot(1, 'normal');
    P.completeLevel(0);
    P.completeLevel(1);
    P.setPact('bee');
    P.addCoins(40);
    P.startNewGamePlus();
    expect(P.completedCount()).toBe(0);
    expect(P.ngPlus()).toBe(1);
    expect(P.wasDone('a')).toBe(true);
    expect(P.hasPact()).toBe(false);
    expect(P.getCoins()).toBe(40);
  });

  it('modo livre não grava nada', () => {
    P.newSlot(1, 'normal');
    P.setFreePlay(true);
    P.completeLevel(0);
    P.addStat('kills', 3);
    P.setFreePlay(false);
    expect(P.isDone('a')).toBe(false);
    expect(P.getStat('kills')).toBe(0);
  });

  it('nível sai da experiência e trava no máximo', () => {
    expect(P.levelOf(0)).toBe(1);
    expect(P.levelOf(P.xpForLevel(5))).toBe(5);
    expect(P.levelOf(P.xpForLevel(5) - 1)).toBe(4);
    expect(P.levelOf(1e9)).toBe(P.MAX_LEVEL);
    expect(P.levelProgress(1e9).frac).toBe(1);
  });
});

describe('compras', () => {
  it('ferreiro: com ouro exato compra, com um a menos não compra', () => {
    P.newSlot(1, 'normal');
    P.addCoins(40);
    expect(P.buySmith('heart', 41)).toBe(false);
    expect(P.getCoins()).toBe(40);
    expect(P.smithLevel('heart')).toBe(0);
    expect(P.buySmith('heart', 40)).toBe(true);
    expect(P.getCoins()).toBe(0);
    expect(P.smithLevel('heart')).toBe(1);
  });

  it('loja da ovelha: o mesmo aprimoramento não se compra duas vezes', async () => {
    const U = await import('./upgrades');
    P.newSlot(1, 'normal');
    P.addCoins(500);
    expect(U.buyUpgrade('magnet')).toBe(true);
    const after = P.getCoins();
    expect(U.buyUpgrade('magnet')).toBe(false);
    expect(P.getCoins()).toBe(after);
    expect(P.ownedUpgrades().filter((x) => x === 'magnet')).toHaveLength(1);
    // Sem ouro bastante, não compra nem desconta.
    P.addCoins(-P.getCoins());
    P.addCoins(24);
    expect(U.buyUpgrade('goldtooth')).toBe(false);
    expect(P.getCoins()).toBe(24);
  });
});
