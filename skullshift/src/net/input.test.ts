import { describe, expect, it } from 'vitest';
import { debounceEdges, packIntent, unpackIntent } from './input';
import { emptyIntentPure, type NetIntent } from './input';

const full: NetIntent = { move: 1, jump: true, guard: true, attack: true, pick: true, crouch: true, jumpHeld: true, sprint: true, attackHeld: true, up: true, reserve: true, climb: true };

describe('empacotar comandos', () => {
  it('comando vazio vira 0 e volta vazio', () => {
    expect(packIntent(emptyIntentPure())).toBe(0);
    expect(unpackIntent(0)).toEqual(emptyIntentPure());
  });

  it('ida e volta preserva todos os botões', () => {
    expect(unpackIntent(packIntent(full))).toEqual(full);
    for (const k of Object.keys(full) as Array<keyof NetIntent>) {
      if (k === 'move') continue;
      const one = { ...emptyIntentPure(), [k]: true };
      expect(unpackIntent(packIntent(one))).toEqual(one);
    }
  });

  it('o movimento analógico é arredondado para 7 níveis de cada lado (igual nos dois jogadores)', () => {
    expect(unpackIntent(packIntent({ ...emptyIntentPure(), move: -1 })).move).toBe(-1);
    expect(unpackIntent(packIntent({ ...emptyIntentPure(), move: 0.5 })).move).toBeCloseTo(4 / 7);
    expect(unpackIntent(packIntent({ ...emptyIntentPure(), move: 0.03 })).move).toBe(0);
    expect(unpackIntent(packIntent({ ...emptyIntentPure(), move: 3 })).move).toBe(1);
  });

  it('cabe em 16 bits (2 bytes por quadro)', () => {
    expect(packIntent(full)).toBeLessThan(1 << 16);
    expect(packIntent({ ...full, move: -1 })).toBeLessThan(1 << 16);
  });

  it('qualquer número de 16 bits vira um comando válido: andar nunca passa de -1..1', () => {
    for (let bits = 0; bits < 1 << 16; bits++) {
      const m = unpackIntent(bits).move;
      expect(m >= -1 && m <= 1, String(bits)).toBe(true);
    }
    expect(unpackIntent(8).move).toBe(-1);
  });
});

describe('borda repetida (V9)', () => {
  const e = { ...emptyIntentPure() };
  it('golpe, pulo e pegar ligados em dois quadros seguidos valem uma vez; o resto passa', () => {
    const atk = packIntent({ ...e, attack: true, jump: true, pick: true, guard: true, move: 1 });
    const out = unpackIntent(debounceEdges(atk, atk));
    expect([out.attack, out.jump, out.pick]).toEqual([false, false, false]);
    expect(out.guard).toBe(true);
    expect(out.move).toBe(1);
    expect(unpackIntent(debounceEdges(0, atk)).attack).toBe(true);
  });
});
