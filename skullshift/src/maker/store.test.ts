import { beforeEach, describe, expect, it } from 'vitest';
import { blankLevel, clearMaker, editMaker, getMaker, importMaker, makerLevels, MAKER_KEY, putMaker, removeMaker, saneMaker } from './store';
import { saneEditable } from '../editor/sane';

const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
};

describe('oficina de fases', () => {
  beforeEach(() => mem.clear());

  it('fase nova passa pela checagem do editor e começa sem prova', () => {
    const lv = blankLevel('vulcao', 'Teste');
    expect(saneEditable(lv.ed)).not.toBeNull();
    expect(lv.cleared).toBe(false);
    expect(lv.ed.props?.tiles).toBe('tiles_volcano');
    expect(lv.ed.screens?.length).toBe(3);
  });

  it('vencer libera, editar pede a prova de novo', () => {
    const lv = blankLevel('campo', 'A');
    putMaker(lv);
    expect(clearMaker(lv.uid, 5000)).toEqual({ first: true, record: true });
    expect(clearMaker(lv.uid, 7000)).toEqual({ first: false, record: false });
    expect(getMaker(lv.uid)?.bestMs).toBe(5000);
    editMaker(lv.uid, getMaker(lv.uid)!.ed);
    expect(getMaker(lv.uid)?.cleared).toBe(true);
    const ed = { ...lv.ed, storyStart: [1, 2] as [number, number] };
    editMaker(lv.uid, ed);
    expect(getMaker(lv.uid)?.cleared).toBe(false);
  });

  it('importar guarda como baixada e apagar remove', () => {
    const lv = importMaker(blankLevel('ceu', 'B').ed);
    expect(lv?.from).toBe('code');
    expect(lv?.style).toBe('ceu');
    expect(makerLevels().length).toBe(1);
    removeMaker(lv!.uid);
    expect(makerLevels().length).toBe(0);
  });

  it('ignora lixo guardado', () => {
    mem.set(MAKER_KEY, JSON.stringify([{ uid: 1 }, null, 'x']));
    expect(makerLevels()).toEqual([]);
    expect(saneMaker({})).toBeNull();
  });
});
