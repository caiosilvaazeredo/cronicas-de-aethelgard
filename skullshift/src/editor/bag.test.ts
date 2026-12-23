import { describe, expect, it } from 'vitest';
import { BAG_ITEMS_MAX, BAG_MAX, bagAdd, bagName, bagRemove, bagRename, clipWidth, saneBag, saneClip } from './bag';
import { triggerInside, triggerSpots, newTrigger } from './triggers';
import { levelMood } from './mood';
import type { Clip } from './tools';

const clip = (n = 2): Clip => ({ items: Array.from({ length: n }, (_, i) => ({ kind: 'float' as const, dg: i * 3, h: 2, len: 3, data: [0, 3, 2] })) });

describe('bolsa de trechos', () => {
  it('guarda no topo, com nome limpo, e respeita o máximo', () => {
    let bag: ReturnType<typeof saneBag> = [];
    for (let i = 0; i < BAG_MAX; i++) {
      const r = bagAdd(bag, `  Trecho\n${i}  `, clip(), 1000 + i);
      expect(r.ok).toBe(true);
      if (r.ok) bag = r.bag;
    }
    expect(bag[0].name).toBe('Trecho 11');
    expect(bagAdd(bag, 'x', clip(), 5000)).toEqual({ ok: false, reason: 'full' });
    expect(bagAdd([], 'x', { items: [] })).toEqual({ ok: false, reason: 'empty' });
    expect(bagAdd([], 'x', clip(BAG_ITEMS_MAX + 1))).toEqual({ ok: false, reason: 'big' });
    expect(bagName('')).toBe('Trecho');
    expect(bagName('a'.repeat(50)).length).toBe(24);
  });

  it('ids sem repetir no mesmo milissegundo; apagar e renomear', () => {
    const a = bagAdd([], 'a', clip(), 7);
    if (!a.ok) throw new Error();
    const b = bagAdd(a.bag, 'b', clip(), 7);
    if (!b.ok) throw new Error();
    expect(new Set(b.bag.map((x) => x.id)).size).toBe(2);
    expect(bagRemove(b.bag, a.item.id).map((x) => x.name)).toEqual(['b']);
    expect(bagRename(b.bag, a.item.id, '  Ponte ')[1].name).toBe('Ponte');
  });

  it('lixo guardado vira vazio; peças estranhas e inícios da fase saem', () => {
    for (const v of [null, 1, 'x', {}, [null, 'a', { id: 'A!', clip: clip() }]]) expect(saneBag(v)).toEqual([]);
    const c = saneClip({ items: [{ kind: 'start', dg: 0, h: 0, data: null }, { kind: 'boom', dg: 0, h: 0, data: [1] }, { kind: 'enemy', dg: -5.4, h: 99, data: [0, 'goblin'] }, { kind: 'seg', dg: 2, h: 0, len: 99, data: [0, 20] }, { kind: 'deco', dg: 1, h: 0, data: { a: { b: 1 } } }] });
    expect(c).toEqual({ items: [{ kind: 'enemy', dg: 0, h: 9, data: [0, 'goblin'] }, { kind: 'seg', dg: 2, h: 0, len: 20, data: [0, 20] }] });
    expect(clipWidth(c!)).toBe(22);
    const ok = bagAdd([], 'gatilho', { items: [{ kind: 'trigger', dg: 0, h: 0, len: 2, data: newTrigger('foes') }] });
    expect(ok.ok && saneBag(JSON.parse(JSON.stringify(ok.bag)))).toEqual(ok.ok && ok.bag);
  });
});

describe('gatilho de área (ajudantes do jogo)', () => {
  it('zona e alvo relativos ao gatilho', () => {
    const t = { screen: 1, tile: 4, h: 1, n: 3, a: 'gate' as const, dx: -2, th: 3, w: 3 };
    expect(triggerSpots(t)).toEqual({ g0: 24, g1: 27, target: { g: 22, h: 3 } });
    expect(triggerInside(t, 24, 1)).toBe(true);
    expect(triggerInside(t, 26.9, 5)).toBe(true);
    expect(triggerInside(t, 27, 1)).toBe(false);
    expect(triggerInside(t, 25, -1)).toBe(false);
    expect(triggerInside(t, 25, 6)).toBe(false);
    expect(triggerSpots(newTrigger('sign')).target).toBeNull();
  });

  it('luz e trilha da fase aplicada (lixo vira o padrão)', () => {
    expect(levelMood({})).toEqual({ light: 'day' });
    expect(levelMood({ music: 'lagoa', light: 'night' })).toEqual({ music: 'lagoa', light: 'night' });
    expect(levelMood({ music: 'boss', light: 'roxo' })).toEqual({ light: 'day' });
  });
});
