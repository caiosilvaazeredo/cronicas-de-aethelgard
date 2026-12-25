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

describe('ordem das áreas livres (R2-11)', () => {
  type A = typeof import('./areas');
  const area = (A: A, id: string) => A.areaById(id)!;
  /** Entra nas áreas na ordem dada (1ª fase vencida ou 1ª dungeon grava o tier). */
  const enter = (A: A, ids: string[]) => ids.forEach((id) => A.claimTier(area(A, id)));

  it('Céu como 3ª área → nível 5; Lagoa como 8ª → 15; Reino 17', async () => {
    const A = await import('./areas');
    P.newSlot(1, 'normal');
    // Ainda sem entrar em nenhuma: todas mostram o próximo tier livre (2 → nível 5).
    expect(A.recommendedLevel(area(A, 'lagoa'))).toBe(5);
    expect(A.recommendedLevel(area(A, 'ceu'))).toBe(5);
    enter(A, ['ceu', 'minas', 'bosque', 'forja', 'teias', 'lagoa']);
    expect(A.recommendedLevel(area(A, 'ceu'))).toBe(5);
    expect(A.recommendedLevel(area(A, 'minas'))).toBe(7);
    expect(A.recommendedLevel(area(A, 'lagoa'))).toBe(15);
    expect(A.recommendedLevel(area(A, 'reino'))).toBe(17);
    expect(A.recommendedLevel(area(A, 'mare'))).toBe(1);
    expect(A.recommendedLevel(area(A, 'pradaria'))).toBe(3);
  });

  it('o tier gravado não muda depois, e fica no save', async () => {
    const A = await import('./areas');
    P.newSlot(1, 'normal');
    enter(A, ['forja', 'forja', 'teias']);
    expect(A.areaTier(area(A, 'forja'))).toBe(2);
    expect(A.areaTier(area(A, 'teias'))).toBe(3);
    expect(P.loadSlot(1)!.tiers).toEqual({ forja: 2, teias: 3 });
  });

  it('save antigo com fase da área vencida e sem tiers recebe o índice da lista', async () => {
    const A = await import('./areas');
    store.setItem('skullshift.save.1', JSON.stringify({ completed: 1, done: ['forgegate'], dungeons: ['minas'], difficulty: 'normal', seen: [], updated: 1 }));
    P.useSlot(1);
    expect(A.areaTier(area(A, 'forja'))).toBe(4);
    expect(A.areaTier(area(A, 'minas'))).toBe(6);
    // Área nova pega o menor tier livre.
    expect(A.areaTier(area(A, 'ceu'))).toBe(2);
    enter(A, ['ceu', 'lagoa']);
    expect(A.areaTier(area(A, 'lagoa'))).toBe(3);
  });

  it('tiers com lixo são saneados; modo livre usa a ordem da lista', async () => {
    const A = await import('./areas');
    store.setItem('skullshift.save.1', JSON.stringify({ completed: 0, tiers: { ceu: 'x', lagoa: -1, teias: 2.5, forja: 3 }, difficulty: 'normal', seen: [], updated: 1 }));
    expect(P.loadSlot(1)!.tiers).toEqual({ forja: 3 });
    store.setItem('skullshift.save.2', JSON.stringify({ completed: 0, tiers: [1, 2], difficulty: 'normal', seen: [], updated: 1 }));
    expect(P.loadSlot(2)!.tiers).toBeUndefined();
    P.setFreePlay(true);
    expect(A.areaTier(area(A, 'ceu'))).toBe(7);
    P.setFreePlay(false);
  });
});
