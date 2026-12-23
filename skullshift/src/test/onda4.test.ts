/**
 * Onda 4 da Oficina (itens 12 e 13): o que faltava nos unitários — combinações no código SKS1, na
 * cópia/bolsa e em fase antiga; fantasma fora das baixadas e de fase antiga.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const model = await import('../editor/model');
const { copyEls, pasteEls, encodeLevel, decodeLevel } = await import('../editor/tools');
const { saneClip } = await import('../editor/bag');
const { saneEditable } = await import('../editor/sane');
const { foeCombo, levelChests } = await import('../editor/combos');
const st = await import('../maker/store');
const { GhostRec, decodeGhost } = await import('../maker/ghost');

const flat = () => ({ segments: [[0, 20, 0]] });
const comboDef = () => ({
  id: 'maker',
  storyStart: [0, 1] as [number, number],
  screens: [{ ...flat(), enemies: [[4, 'goblin', 1, 'spear'], [9, 'imp', 0, 'ember'], [14, 'goblin']] }, flat()],
  chests: [{ screen: 1, tile: 6, h: 0, e: 'imp', w: 1 as const }],
});

describe('onda 4: combinações viajam', () => {
  it('código SKS1 leva asas, item carregado e baú (ida e volta)', async () => {
    const d = comboDef();
    const code = await encodeLevel('maker', model.editableOf(d));
    const back = await decodeLevel(code);
    const ed = saneEditable(back!.ed)!;
    expect(ed.screens[0].enemies).toEqual([[4, 'goblin', 1, 'spear'], [9, 'imp', 0, 'ember'], [14, 'goblin']]);
    expect(ed.chests).toEqual([{ screen: 1, tile: 6, h: 0, e: 'imp', w: 1 }]);
  });

  it('copiar/colar e a bolsa levam a tupla inteira e o baú', () => {
    const d = comboDef();
    const els = model.listElements(d);
    const ids = els.filter((e) => e.kind === 'enemy' || e.kind === 'chest').map((e) => e.id);
    const clip = copyEls(els, ids);
    const bag = saneClip(JSON.parse(JSON.stringify(clip)))!;
    expect(bag.items.filter((i) => i.kind === 'enemy').map((i) => i.data)).toContainEqual([4, 'goblin', 1, 'spear']);
    expect(bag.items.some((i) => i.kind === 'chest' && (i.data as { w?: number }).w === 1)).toBe(true);
    const d2 = { ...comboDef(), screens: [flat(), flat(), flat()], chests: [] };
    const { els: out } = pasteEls(d2, model.listElements(d2), bag, 20);
    const w = model.writeElements(d2, out);
    expect(w.screens[1].enemies).toEqual([[0, 'goblin', 1, 'spear'], [5, 'imp', 0, 'ember'], [10, 'goblin']]);
    expect(w.chests).toHaveLength(1);
  });

  it('fase antiga (sem os campos) continua igual e o jogo não acha combinação', () => {
    const old = { screens: [{ ...flat(), enemies: [[3, 'goblin'], [7, 'bat']] }] };
    const s = saneEditable(old)!;
    expect(s.screens[0].enemies).toEqual([[3, 'goblin'], [7, 'bat']]);
    expect(s.chests).toBeUndefined();
    expect(foeCombo([3, 'goblin'])).toEqual({ wings: false });
    expect(levelChests(old)).toEqual([]);
    expect(levelChests({ screens: [flat()], chests: 'lixo' })).toEqual([]);
  });
});

describe('onda 4: fantasma do recorde', () => {
  beforeEach(() => localStorage.clear());
  const ghostOf = () => {
    const r = new GhostRec();
    for (let t = 0; t <= 3000; t += 16) r.tick(100 + t / 10, 400, t);
    return r.encode()!;
  };

  it('gravador real vira um fantasma que decodifica', () => {
    const g = ghostOf();
    expect(decodeGhost(g)?.pts.length).toBeGreaterThan(10);
  });

  it('baixada (importMaker) e atualização (replaceMaker) nunca trazem fantasma', () => {
    const lv = st.blankLevel('campo', 'Com fantasma');
    st.putMaker(lv);
    st.clearMaker(lv.uid, 3000, true, ghostOf());
    expect(st.makerGhost(st.getMaker(lv.uid)!)).toBeTruthy();
    const shared = st.shareEd(lv.uid)!;
    expect(JSON.stringify(shared)).not.toMatch(/ghost/);
    const dl = st.importMaker({ ...shared, ghost: ghostOf() } as never)!;
    expect(dl.ghost).toBeUndefined();
    expect(JSON.stringify(st.getMaker(dl.uid)!.ed)).not.toMatch(/"ghost"/);
    st.clearMaker(dl.uid, 2000, true, ghostOf());
    expect(st.getMaker(dl.uid)!.ghost).toBeTruthy();
    const up = st.replaceMaker(dl.uid, shared)!;
    expect(up.ghost).toBeUndefined();
    expect(st.makerGhost(up)).toBeUndefined();
  });

  it('fase antiga sem o campo carrega sem fantasma; "Testar daqui" (goalOk falso) não grava', () => {
    const lv = st.blankLevel('campo', 'Antiga');
    const raw = { ...lv, cleared: true, bestMs: 4000 } as Record<string, unknown>;
    delete raw.ghost;
    expect(st.saneMaker(raw)?.ghost).toBeUndefined();
    st.putMaker(st.saneMaker(raw)!);
    st.clearMaker(lv.uid, 1000, false, ghostOf());
    const now = st.getMaker(lv.uid)!;
    expect(now.bestMs).toBe(4000);
    expect(now.ghost).toBeUndefined();
  });
});
