/**
 * Masmorras (N2/N7): mapas e salas geradas para todas as áreas, com muitas sementes. O mapa sempre
 * leva do começo ao guardião, e toda sala de luta gerada é passável pelo conferidor do editor.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const D = await import('../game/dungeon');
const A = await import('../game/areas');
const P = await import('../game/progress');
const { LEVELS } = await import('../game/level');
const { CHARS } = await import('../game/characters');
const { variantOf } = await import('../game/variants');
const model = await import('../editor/model');
const { checkLevel } = await import('../editor/check');

const areas = A.AREAS.filter((a) => a.levels.length);
const days = Array.from({ length: 25 }, (_, i) => `2026-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + i).padStart(2, '0')}`);

describe('masmorras geradas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });

  it('o mapa sempre liga o começo ao guardião, com acampamento antes dele', () => {
    const fails: string[] = [];
    for (const a of areas)
      for (const day of days) {
        const rn = D.startRun(a.id, 'map', false, day);
        const nodes = rn.nodes;
        const tag = `${a.id} ${day}`;
        const boss = nodes.filter((n) => n.kind === 'boss');
        if (nodes[0].kind !== 'start' || boss.length !== 1) fails.push(`${tag}: começo/guardião`);
        // Toda sala alcançável do começo, e de toda sala dá para chegar ao guardião.
        const seen = new Set([0]);
        const stack = [0];
        while (stack.length) for (const m of nodes[stack.pop()!].next) if (!seen.has(m)) (seen.add(m), stack.push(m));
        if (seen.size !== nodes.length) fails.push(`${tag}: ${nodes.length - seen.size} salas sem entrada`);
        for (const n of nodes) {
          if (n.kind !== 'boss' && !n.next.length) fails.push(`${tag}: sala ${n.id} sem saída`);
          for (const m of n.next) if (nodes[m].col !== n.col + 1) fails.push(`${tag}: ${n.id} pula coluna`);
          if (n.col === 1 && n.kind === 'elite') fails.push(`${tag}: elite na primeira coluna`);
        }
        const last = Math.max(...nodes.map((n) => n.col));
        if (!nodes.some((n) => n.col === last - 1 && n.kind === 'camp')) fails.push(`${tag}: sem acampamento antes do guardião`);
        if (!nodes.some((n) => n.col === 1 && n.kind === 'fight')) fails.push(`${tag}: sem luta de aquecimento`);
        D.endRun();
      }
    expect(fails.slice(0, 8)).toEqual([]);
  });

  it('a mesma data gera a mesma masmorra (desafio do dia igual para todos)', () => {
    const a = D.startRun('forja', 'map', false, '2026-12-10');
    const b = D.startRun('forja', 'map', false, '2026-12-10');
    expect(b.nodes).toEqual(a.nodes);
    expect(LEVELS[D.prepareRoom(a, a.nodes[a.nodes.length - 1])]).toEqual(LEVELS[D.prepareRoom(b, b.nodes[b.nodes.length - 1])]);
  });

  it('toda sala de luta gerada é passável, sem aviso, e só tem inimigos que existem', () => {
    const fails: string[] = [];
    let rooms = 0;
    let warns = 0;
    for (const a of areas)
      for (const day of days) {
        const rn = D.startRun(a.id, 'map', false, day);
        for (const node of rn.nodes) {
          if (!['fight', 'elite', 'boss'].includes(node.kind)) continue;
          const def = LEVELS[D.prepareRoom(rn, node)] as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
          rooms++;
          const tag = `${a.id} ${day} sala ${node.id} (${node.kind})`;
          for (const s of def.screens) {
            for (const [t, n, h] of s.segments) if (t < 0 || t + n > 20 || n < 1 || (h ?? 0) < 0) fails.push(`${tag}: chão [${t},${n},${h}]`);
            for (const [, e] of s.enemies ?? []) if (!CHARS[e as never] && !variantOf(e) && !String(e).startsWith('wing')) fails.push(`${tag}: inimigo ${e}`);
          }
          const els = model.listElements(def);
          const probs = checkLevel(def, els).problems;
          warns += probs.filter((p) => p.level === 'aviso').length;
          const errs = probs.filter((p) => p.level === 'erro');
          if (errs.length) fails.push(`${tag}: ${errs.map((p) => p.msg).join('; ')}`);
        }
        D.endRun();
      }
    expect(rooms).toBeGreaterThan(1000);
    // Nem aviso do conferidor (pulo no limite, inimigo no ar...).
    expect(warns).toBe(0);
    expect(fails.slice(0, 8)).toEqual([]);
  });

  it('chance dos eventos fica entre 20% e 95% em qualquer nível', () => {
    const rn = D.startRun('minas', 'map', false, '2026-12-10');
    for (const xp of [0, 1e3, 1e5, 1e7]) {
      P.addXp(xp);
      for (const n of rn.nodes) {
        const c = D.successChance(rn, n);
        expect(c).toBeGreaterThanOrEqual(0.2);
        expect(c).toBeLessThanOrEqual(0.95);
        expect(D.roomXp(rn, n)).toBeGreaterThan(0);
      }
    }
  });
});

describe('run guardada no navegador', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });

  it('toda run nova passa na conferência e volta igual depois de fechar a página', () => {
    for (const a of areas) {
      const rn = D.startRun(a.id, 'map', false);
      expect(D.saneRun(rn), a.id).toBe(true);
      D.saveRun();
      expect(D.saneRun(JSON.parse(JSON.stringify(rn)))).toBe(true);
    }
  });

  it('run guardada estragada é descartada em vez de quebrar a dungeon', () => {
    const rn = D.startRun(areas[0].id, 'map', false);
    const good = JSON.parse(JSON.stringify(rn));
    const bad = [
      null,
      7,
      { ...good, nodes: [] },
      { ...good, at: 999 },
      { ...good, at: '0' },
      { ...good, visited: null },
      { ...good, visited: [999] },
      { ...good, hearts: 'x' },
      { ...good, blessings: undefined },
      { ...good, fighting: -1 },
      { ...good, from: 'lua' },
      { ...good, nodes: good.nodes.map((n: { next: number[] }, i: number) => (i === 0 ? { ...n, next: [9999] } : n)) },
    ];
    for (const b of bad) expect(D.saneRun(b), JSON.stringify(b)?.slice(0, 60)).toBe(false);
    // Pela leitura de verdade: run estragada no navegador some, sem erro.
    D.endRun();
    P.saveRunData(JSON.stringify({ ...good, visited: null }));
    expect(() => D.getRun()).not.toThrow();
    expect(D.getRun()).toBeUndefined();
  });
});

describe('balanço das salas da masmorra', () => {
  const hard = areas[areas.length - 1];
  const day = '2026-12-11';
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });
  const bossOf = (rn: ReturnType<typeof D.startRun>) => rn.nodes.find((n) => n.kind === 'boss')!;
  const room = (rn: ReturnType<typeof D.startRun>, node: ReturnType<typeof bossOf>) => LEVELS[D.prepareRoom(rn, node)] as unknown as { screens: Array<{ enemies?: Array<[number, string]> }>; dungeon: { armor: number; dmg: number; power: number; xp: number } };

  it('sala muito acima do nível: dano dobrado, XP 30% maior, golpe normal', () => {
    const rn = D.startRun(hard.id, 'map', false, day);
    const boss = bossOf(rn);
    expect(D.levelGap(rn, boss)).toBeGreaterThanOrEqual(6);
    const r = room(rn, boss);
    expect(r.dungeon.dmg).toBe(2);
    expect(r.dungeon.power).toBe(1);
    expect(r.dungeon.xp).toBe(Math.round((10 + 5 * rn.tier) * 4 * 1.3));
    D.endRun();
  });

  it('caveira muito acima da sala: golpe mais forte, dano normal, metade do XP', () => {
    P.addXp(1e7);
    const rn = D.startRun(areas[0].id, 'map', false, day);
    const boss = bossOf(rn);
    expect(D.levelGap(rn, boss)).toBeLessThanOrEqual(-6);
    const r = room(rn, boss);
    expect(r.dungeon.dmg).toBe(1);
    expect(r.dungeon.power).toBe(2);
    expect(r.dungeon.xp).toBe(Math.round((10 + 5 * rn.tier) * 4 * 0.5));
    D.endRun();
  });

  it('repetir a masmorra rende 60% do XP', () => {
    const b = D.startRun(hard.id, 'map', true, day);
    const boss = bossOf(b);
    expect(D.roomXp(b, boss)).toBe(Math.round((10 + 5 * b.tier) * 4 * 1.3 * 0.6));
    D.endRun();
  });

  it('Força do ferreiro tira uma camada de armadura; Sorte soma 4% nos dados', () => {
    const rn = D.startRun(hard.id, 'map', false, day);
    const boss = bossOf(rn);
    const armor = room(rn, boss).dungeon.armor;
    expect(armor).toBeGreaterThan(0);
    P.buySmith('might', 0);
    expect(room(rn, boss).dungeon.armor).toBe(armor - 1);
    D.endRun();
    // Na primeira área, de nível igual, a chance fica longe dos limites de 20% e 95%.
    const easy = D.startRun(areas[0].id, 'map', false, day);
    const chance = D.successChance(easy, easy.nodes[1]);
    expect(chance).toBeGreaterThan(0.3);
    expect(chance).toBeLessThan(0.85);
    P.buySmith('luck', 0);
    expect(D.successChance(easy, easy.nodes[1])).toBeCloseTo(chance + 0.04, 6);
    D.endRun();
  });

  it('no máximo 5 inimigos por tela; o covil do guardião fecha com 3 da elite', () => {
    const elite = new Set(D.enemyPools(hard).elite);
    const rn = D.startRun(hard.id, 'map', false, day);
    for (const node of rn.nodes.filter((n) => ['fight', 'elite', 'boss'].includes(n.kind))) {
      const r = room(rn, node);
      for (const s of r.screens) expect((s.enemies ?? []).length).toBeLessThanOrEqual(5);
      if (node.kind === 'boss') expect((r.screens[r.screens.length - 1].enemies ?? []).filter(([, e]) => elite.has(e as never)).length).toBeGreaterThanOrEqual(3);
    }
    D.endRun();
  });
});
