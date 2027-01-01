/** Rodada 6, combate: freio por tempo (SEN5-09), trava do contra (C17), defesa recuando, formas do jogador. */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { Fighter, drag, PARRY_LOCK_MS, HOP_MAX } = await import('../game/Fighter');
const { CHARS, ITEM_TO_CHAR, SHIFT_TIP, armorPower, playerDef } = await import('../game/characters');
const { TILE } = await import('../config');

const proto = Fighter.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;

describe('freio do golpe e da tontura (SEN5-09)', () => {
  it('no passo de 1/60 é a base exata (o online não muda de navegador para navegador)', () => {
    expect(drag(0.75, 1000 / 60 / 1000)).toBe(0.75);
    expect(drag(0.85, 1 / 60)).toBe(0.85);
  });
  it('em 0,2 s freia o mesmo a 30, 60 e 144 quadros por segundo', () => {
    for (const hz of [30, 60, 144]) expect(Math.pow(drag(0.75, 1 / hz), 0.2 * hz)).toBeCloseTo(Math.pow(0.75, 12), 9);
  });
});

/** Só a parte do contra, com relógio de mentira. */
function parrier(parryBonus = 0) {
  return {
    isPlayer: true, alive: true, isStunned: false, zipping: false, parryBonus,
    intent: { guard: false }, attackPressAt: -9999, lastPressAt: -9999, parryLockUntil: -9999,
    scene: { time: { now: 0 } },
  };
}
const press = (f: ReturnType<typeof parrier>, t: number) => ((f.scene.time.now = t), proto.pressAttack.call(f, t));
const open = (f: ReturnType<typeof parrier>) => f.scene.time.now - f.attackPressAt <= 170 + f.parryBonus;

describe('ritmo constante não apara (C17)', () => {
  it.each([310, 350, 420, 520])('um toque a cada %i ms deixa a janela aberta no máximo 35%% do tempo (45%% com o Reflexo de Osso)', (per) => {
    for (const [bonus, max] of [[0, 0.35], [110, 0.45]]) {
      const f = parrier(bonus);
      let on = 0;
      for (let t = 0; t < 30000; t += 10) {
        f.scene.time.now = t;
        if (t % per === 0) press(f, t);
        if (open(f)) on++;
      }
      expect(on / 3000).toBeLessThanOrEqual(max);
    }
  });
  it('um toque isolado 100 ms antes continua valendo, e o contra certo solta a trava', () => {
    const f = parrier();
    press(f, 1000);
    f.scene.time.now = 1100;
    expect(proto.parries.call(f, 0)).toBe(true);
    press(f, 1400);
    expect(open(f)).toBe(true);
  });
  it('sem contra, a trava acaba PARRY_LOCK_MS depois da janela', () => {
    const f = parrier();
    press(f, 1000);
    press(f, 1000 + 170 + PARRY_LOCK_MS - 1);
    expect(open(f)).toBe(false);
    press(f, 1000 + 170 + PARRY_LOCK_MS + 400);
    expect(open(f)).toBe(true);
  });
});

describe('formas do jogador', () => {
  it('a abelha do jogador voa menos que o morcego; a inimiga não muda', () => {
    expect(playerDef('bee').fly).toBeGreaterThan(0);
    expect(playerDef('bee').fly!).toBeLessThan(CHARS.bat.fly!);
    expect(CHARS.bee.fly).toBeUndefined();
    expect(CHARS.bee.melee?.reach).toBe(58);
    expect(playerDef('skull')).toBe(CHARS.skull);
  });
  it('só o golpe do minotauro vale por dois', () => {
    expect(armorPower('minotaur')).toBe(2);
    for (const id of Object.values(ITEM_TO_CHAR)) if (id !== 'minotaur') expect(armorPower(id)).toBe(1);
  });
  it('toda forma que vem de item tem dica', () => {
    for (const id of Object.values(ITEM_TO_CHAR)) expect(SHIFT_TIP[id], id).toBeTruthy();
  });
  it('o pulinho que cai mais rápido fica abaixo de um bloco', () => expect(HOP_MAX).toBeLessThan(TILE));
});

describe('queda do pulinho (SEN5-02)', () => {
  const hop = (height: number, hopCut = true) => {
    const g: number[] = [];
    const f = { body: { velocity: { y: 10 }, setGravityY: (v: number) => g.push(v) }, hopCut, hopFeet: 600, feet: 600 - height, hopFall: false, state: 'run', pounding: false, climbDir: 0 };
    proto.updateHop.call(f, false);
    return { f, g };
  };
  it('pulinho cai mais rápido; pulo mais alto que HOP_MAX, não', () => {
    expect(hop(34).g).toEqual([750]);
    expect(hop(HOP_MAX + 1).g).toEqual([]);
    expect(hop(34, false).g).toEqual([]);
  });
  it('abaixo da altura de onde saiu, volta à gravidade comum', () => {
    const { f, g } = hop(34);
    f.feet = 601;
    proto.updateHop.call(f, false);
    expect(g).toEqual([750, 0]);
  });
});
