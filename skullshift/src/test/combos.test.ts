/** Item 12 da Oficina: combinações (asas, item carregado, baú com inimigo) e o saneamento delas. */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { VARIANTS } = await import('../game/variants');
const { CHARS } = await import('../game/characters');
const { CHEST_MAX, foeCombo, levelChests, newChest, saneChest, saneFoe, wingsOk, wingsWhy } = await import('../editor/combos');
const { saneEditable } = await import('../editor/sane');
const model = await import('../editor/model');

const flat = () => ({ segments: [[0, 20, 0]] });

describe('combinações (item 12)', () => {
  it('asas: recusadas em quem voa, nada, cava ou é grande; o resto pode', () => {
    const water = ['shark', 'pshark', 'bombfish'];
    for (const v of VARIANTS) {
      const no = v.base === 'bat' || v.base === 'bee' || water.includes(v.base) || v.ability === 'burrow' || (v.hp ?? 1) >= 3 || v.base === 'troll';
      expect([v.id, wingsOk(v.id)]).toEqual([v.id, !no]);
    }
    for (const id of Object.keys(CHARS)) {
      if (id === 'skull' || id === 'villager') continue;
      const no = ['bat', 'bee', 'troll', 'pigrider', ...water].includes(id);
      expect([id, wingsOk(id)]).toEqual([id, !no]);
    }
    for (const id of ['wing', 'wing_fast', 'wing_elite']) expect(wingsOk(id)).toBe(false);
    expect(wingsWhy('bat')).toBe('Já voa');
    expect(wingsWhy('troll')).toBe('Grande demais');
    expect(wingsWhy('goblin')).toBe('');
    expect(wingsOk('Goblin!')).toBe(false);
  });

  it('tupla de inimigo: forma canônica; lixo e combinação sem sentido saem', () => {
    expect(saneFoe([3, 'goblin'])).toEqual([3, 'goblin']);
    expect(saneFoe([3, 'goblin', 1])).toEqual([3, 'goblin', 1]);
    expect(saneFoe([3, 'goblin', 0])).toEqual([3, 'goblin']);
    expect(saneFoe([3, 'goblin', 0, 'web'])).toEqual([3, 'goblin', 0, 'web']);
    expect(saneFoe([3, 'goblin', 1, 'web', 'x'])).toEqual([3, 'goblin', 1, 'web']);
    expect(saneFoe([3, 'bat', 1, 'nada'])).toEqual([3, 'bat']);
    expect(saneFoe([3, 'troll', 1, 'horn'])).toEqual([3, 'troll', 0, 'horn']);
    expect(saneFoe([3, 'goblin', 2])).toEqual([3, 'goblin']);
    expect(foeCombo([3, 'imp', 1, 'ember'])).toEqual({ wings: true, carry: 'ember' });
  });

  it('baú: limpo, nos limites, asas só quando pode', () => {
    expect(newChest()).toEqual({ screen: 0, tile: 0, h: 0, e: 'goblin' });
    expect(saneChest({ screen: 1, tile: 30, h: 99, e: 'imp', w: 1, x: 5 }, 3)).toEqual({ screen: 1, tile: 19, h: 9, e: 'imp', w: 1 });
    expect(saneChest({ screen: 1, tile: 2, e: 'bat', w: 1 }, 3)).toEqual({ screen: 1, tile: 2, h: 0, e: 'bat' });
    expect(saneChest({ screen: 3, tile: 2, e: 'imp' }, 3)).toBeNull();
    expect(saneChest({ screen: 0, tile: 'a', e: 'imp' })).toBeNull();
    expect(saneChest({ screen: 0, tile: 1, e: '' })).toBeNull();
    expect(levelChests({ screens: [{}], chests: Array.from({ length: 20 }, (_, i) => ({ screen: 0, tile: i % 20, e: 'goblin' })) })).toHaveLength(CHEST_MAX);
  });

  it('saneEditable: inimigos e baús limpos; fase sem combinação não muda', () => {
    const ed = {
      screens: [{ ...flat(), enemies: [[4, 'goblin', 1, 'spear'], [8, 'bee', 1], [10, 'imp']] }, flat()],
      chests: [{ screen: 1, tile: 5, h: 0, e: 'imp', w: 1 }, { screen: 9, tile: 1, e: 'imp' }, 'lixo'],
    };
    const s = saneEditable(ed)!;
    expect(s.screens[0].enemies).toEqual([[4, 'goblin', 1, 'spear'], [8, 'bee'], [10, 'imp']]);
    expect(s.chests).toEqual([{ screen: 1, tile: 5, h: 0, e: 'imp', w: 1 }]);
    expect(saneEditable({ screens: [flat()] })!.chests).toBeUndefined();
  });

  it('baú é peça da Oficina: cria, move, volta para o Editable', () => {
    const def: Record<string, any> = { id: 'maker', screens: [flat(), flat()], storyStart: [0, 1] }; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(model.creatable(def)).toContain('chest');
    expect(model.creatable({ ...def, id: 'p_vila' })).not.toContain('chest');
    const { els, id } = model.addElement(def, model.listElements(def), 'chest', 25, 2, 'imp');
    const out = model.writeElements(def, model.moveElement(def, els, id, 27, 1));
    expect(out.chests).toEqual([{ screen: 1, tile: 7, h: 1, e: 'imp' }]);
    expect(model.editableOf(out).chests).toEqual(out.chests);
    // Asas e item ficam na tupla quando o inimigo é movido.
    const d2 = { ...def, screens: [{ ...flat(), enemies: [[3, 'goblin', 1, 'web']] }, flat()] };
    const e2 = model.listElements(d2).find((e) => e.kind === 'enemy')!;
    const o2 = model.writeElements(d2, model.moveElement(d2, model.listElements(d2), e2.id, 30, 0));
    expect(o2.screens[1].enemies).toEqual([[10, 'goblin', 1, 'web']]);
  });
});
