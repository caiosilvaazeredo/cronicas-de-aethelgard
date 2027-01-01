/**
 * Economia da história (PR5-01/04/08): quanto ouro cada mundo rende contra o preço do que chega à loja.
 * Conta simples: cada inimigo das fases cai uma vez, cada fase é vencida uma vez, todos os presentes, a
 * dungeon da área vencida na 1ª. Sem Dente de Ouro, segredos, jogos da Vila nem repetição.
 * `ECONOMIA=1 npx vitest run src/test/economia.test.ts` mostra a tabela.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS, TRIAL_LEVELS } = await import('../game/level');
const { AREAS, PROLOGUE } = await import('../game/areas');
const { UPGRADES, PAY, clearGold } = await import('../game/upgrades');
const { SMITH, startRun } = await import('../game/dungeon');
const P = await import('../game/progress');

const by = (id: string) => LEVELS.find((l) => l.id === id)!;
const foes = (l: (typeof LEVELS)[number]) => l.screens.reduce((s, x) => s + (x.enemies?.length ?? 0), 0);
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/** Ouro de uma dungeon do tier t: média de 300 mapas, um caminho ao acaso, dados a 62%. */
function dungeonGold(t: number): number {
  P.newSlot(1, 'normal');
  const each = (base: number) => base + base * 0.5 * t;
  const per = Math.min(5, 2 + Math.floor(t / 3));
  const pay: Record<string, number> = { fight: per * 2, elite: per * 3, boss: per * 3, chest: 3 * 0.62 * each(8), event: (0.62 * each(25) - 10 + 0.47 * each(15) + 0.38 * each(30)) / 6 };
  let all = 0;
  for (let i = 0; i < 300; i++) {
    const rn = startRun(AREAS[t].id, 'map', false, undefined);
    // O tier de uma área livre depende do save: aqui interessa o da lista.
    for (let n = rn.nodes[0]; ; n = rn.nodes[n.next[i % n.next.length]]) {
      all += pay[n.kind] ?? 0;
      if (!n.next.length) break;
    }
  }
  return Math.round(all / 300) + 30 + 15 * t;
}

interface Rules { trial: number; medal: number; gift: number; trio: number; clear: (l: (typeof LEVELS)[number]) => number; price: (id: string) => number }
const NOW: Rules = { ...PAY, clear: (l) => clearGold(l, true), price: (id) => UPGRADES.find((u) => u.id === id)!.price };
const OLD_PRICE: Record<string, number> = { candle: 40, cloak: 30, magnet: 25, stubborn: 60, goldtooth: 45, deflect: 70, reflex: 55 };
const R5: Rules = { trial: 60, medal: 40, gift: 3, trio: 0, clear: (l) => (l.boss ? 15 : 5), price: (id) => OLD_PRICE[id] ?? 0 };

/** `share`: parte do ouro que vai para o Empório (o resto fica no Ferreiro). */
function table(r: Rules, dungeons: number[], share = 1) {
  const level = (l: (typeof LEVELS)[number]) => foes(l) + r.clear(l) + (l.puzzle ? 3 * r.gift + r.trio : 0);
  const pro = sum(PROLOGUE.levels.map((id) => level(by(id))));
  const trials = sum(TRIAL_LEVELS.map((l) => level(l) + r.trial + r.medal));
  const rows = [{ world: 'Prólogo', gold: pro, shop: 0, hand: 0 }, { world: 'Provas (10, com medalha)', gold: trials, shop: 0, hand: 0 }];
  AREAS.forEach((a, i) => rows.push({ world: a.name, gold: sum([...a.levels.map(by), ...LEVELS.filter((l) => l.bonus?.area === a.id)].map(level)) + dungeons[i], shop: 0, hand: 0 }));
  // Chegada a cada onda: o que tem na mão, comprando a prateleira inteira sempre que dá.
  const wave = (n: number) => sum(UPGRADES.filter((u) => (u.after ?? 0) === n).map((u) => r.price(u.id)));
  let hand = 0;
  rows.forEach((row, i) => {
    hand += row.gold * share;
    row.hand = Math.round(hand);
    row.shop = i === 0 ? 0 : wave(i - 1);
    hand = Math.max(0, hand - row.shop);
  });
  return rows;
}

const dungeons = AREAS.map((_, t) => dungeonGold(t));
const before = table(R5, dungeons);
const now = table(NOW, dungeons);
const half = table(NOW, dungeons, 0.5);
if (process.env.ECONOMIA) {
  console.log(before.map((b, i) => `| ${b.world} | ${b.gold} | ${b.shop || '—'} | ${b.hand} | ${now[i].gold} | ${now[i].shop || '—'} | ${now[i].hand} | ${half[i].hand} |`).join('\n'));
  console.log('loja', sum(Object.values(OLD_PRICE)), sum(UPGRADES.map((u) => u.price)), 'total', sum(before.map((b) => b.gold)), sum(now.map((b) => b.gold)), 'ferreiro', sum(SMITH.map((s) => (s.base * s.max * (s.max + 1)) / 2)), 'dungeons', dungeons.join());
}

describe('economia da história', () => {
  it('quem vai direto do prólogo para a Maré não compra a 1ª prateleira inteira, mas compra a Vela', () => {
    expect(now[0].gold).toBeLessThan(now[1].shop);
    expect(now[0].gold).toBeGreaterThan(NOW.price('candle'));
  });
  it('as provas não pagam mais que dois mundos', () => {
    expect(now[1].gold).toBeLessThan(2 * now[2].gold);
  });
  it('com metade do ouro indo para o Ferreiro, a onda de 5 reis (dois itens) pede escolha', () => {
    // Índices: 0 prólogo, 1 provas (loja de 0 reis), 2 = 1 rei... 6 = 5 reis. A de 7 reis é um item só.
    expect(half[6].hand).toBeLessThan(half[6].shop);
    expect(half[6].hand).toBeGreaterThan(NOW.price('shell'));
  });
  it('loja e Ferreiro juntos custam mais do que a 1ª volta rende; a loja sozinha cabe nela', () => {
    const total = sum(now.map((r) => r.gold));
    const shop = sum(UPGRADES.map((u) => u.price));
    expect(shop).toBeLessThan(total);
    expect(shop + sum(SMITH.map((s) => (s.base * s.max * (s.max + 1)) / 2))).toBeGreaterThan(total);
  });
});
