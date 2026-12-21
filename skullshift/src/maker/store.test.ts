import { beforeEach, describe, expect, it } from 'vitest';
import { blankLevel, clearMaker, diedMaker, editMaker, filterByTag, getMaker, importMaker, makerDesc, makerGoal, makerLevels, makerStats, makerTags, MAKER_KEY, playedMaker, putMaker, removeMaker, saneMaker, setMakerInfo } from './store';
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

  it('condição não cumprida não conta vitória, recorde nem prova', () => {
    const lv = blankLevel('campo', 'C');
    putMaker(lv);
    expect(clearMaker(lv.uid, 3000, false)).toEqual({ first: false, record: false });
    expect(getMaker(lv.uid)).toMatchObject({ cleared: false, clears: 0 });
    expect(getMaker(lv.uid)?.bestMs).toBeUndefined();
    expect(clearMaker(lv.uid, 4000, true)).toEqual({ first: true, record: true });
  });

  it('estatísticas: taxa de vitória, recorde e cenário mais mortal', () => {
    const lv = blankLevel('campo', 'D');
    putMaker(lv);
    expect(makerStats(getMaker(lv.uid)!)).toEqual({ plays: 0, clears: 0, rate: null, deadliest: null });
    for (let i = 0; i < 4; i++) playedMaker(lv.uid);
    clearMaker(lv.uid, 9000);
    diedMaker(lv.uid, 2);
    diedMaker(lv.uid, 2);
    diedMaker(lv.uid, 0);
    diedMaker(lv.uid, 7); // cenário que não existe: ignorado
    diedMaker(lv.uid, -1);
    expect(makerStats(getMaker(lv.uid)!)).toEqual({ plays: 4, clears: 1, rate: 0.25, bestMs: 9000, deadliest: { screen: 2, deaths: 2 } });
    // Apagar o cenário 2 leva as mortes dele.
    const ed = { ...lv.ed, screens: lv.ed.screens.slice(0, 2) };
    editMaker(lv.uid, ed);
    expect(getMaker(lv.uid)?.deathsBy).toEqual([1, 0]);
  });

  it('mortes por cenário guardadas com lixo são limpas', () => {
    const lv = blankLevel('campo', 'E');
    mem.set(MAKER_KEY, JSON.stringify([{ ...lv, deathsBy: [3, 'x', -2, 1e12, 5, 9] }]));
    expect(makerLevels()[0].deathsBy).toEqual([3, 0, 0]);
    mem.set(MAKER_KEY, JSON.stringify([{ ...lv, deathsBy: 'muitas' }]));
    expect(makerLevels()[0].deathsBy).toBeUndefined();
  });

  it('descrição, etiquetas e condição vêm das props; filtro por etiqueta', () => {
    const a = blankLevel('campo', 'A');
    a.ed.props = { ...a.ed.props, desc: 'Pule muito', tags: ['voo', 'curta'], goal: { k: 'nojump' } };
    const b = blankLevel('campo', 'B');
    expect(makerDesc(a)).toBe('Pule muito');
    expect(makerTags(a)).toEqual(['voo', 'curta']);
    expect(makerGoal(a)).toEqual({ k: 'nojump' });
    expect(makerDesc(b)).toBe('');
    expect(makerTags(b)).toEqual([]);
    expect(makerGoal(b)).toBeUndefined();
    expect(filterByTag([a, b], 'voo')).toEqual([a]);
    expect(filterByTag([a, b], null)).toEqual([a, b]);
    const imp = importMaker(a.ed)!;
    expect(makerTags(imp)).toEqual(['voo', 'curta']);
  });

  it('código SKS1 leva condição, descrição e etiquetas; lixo no código vira ausente; fase antiga fica igual', async () => {
    const { encodeLevel, decodeLevel } = await import('../editor/tools');
    const a = blankLevel('campo', 'A');
    a.ed.props = { ...a.ed.props, goal: { k: 'kills', n: 3 }, desc: 'Derrote todos', tags: ['combate', 'curta'] };
    const back = await decodeLevel(await encodeLevel(a.uid, a.ed));
    const imp = importMaker(back!.ed)!;
    expect(makerGoal(imp)).toEqual({ k: 'kills', n: 3 });
    expect(makerDesc(imp)).toBe('Derrote todos');
    expect(makerTags(imp)).toEqual(['combate', 'curta']);
    expect(imp.cleared).toBe(true);
    const bad = { ...a.ed, props: { ...a.ed.props, goal: { k: 'voar', n: 'x' }, desc: 42, tags: 'voo' } } as never;
    const imp2 = importMaker((await decodeLevel(await encodeLevel('x', bad)))!.ed)!;
    expect(makerGoal(imp2)).toBeUndefined();
    expect(makerDesc(imp2)).toBe('');
    expect(makerTags(imp2)).toEqual([]);
    const old = blankLevel('campo', 'Velha');
    const imp3 = importMaker((await decodeLevel(await encodeLevel('v', old.ed)))!.ed)!;
    expect(imp3.ed.props).toEqual(saneEditable(old.ed)!.props);
    expect(makerStats(imp3)).toMatchObject({ plays: 0, rate: null, deadliest: null });
  });

  it('descrição e etiquetas mudam sem pedir nova prova; a condição de vitória pede', () => {
    const lv = blankLevel('campo', 'F');
    putMaker(lv);
    clearMaker(lv.uid, 1000);
    expect(setMakerInfo(lv.uid, { desc: '  Fase   curta ', tags: ['curta', 'lixo'] })).toBe(true);
    expect(getMaker(lv.uid)).toMatchObject({ cleared: true, ed: { props: { desc: 'Fase curta', tags: ['curta'] } } });
    const ed = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed, props: { ...ed.props, name: 'Outro nome', desc: 'Nova' } });
    expect(getMaker(lv.uid)).toMatchObject({ cleared: true, name: 'Outro nome' });
    setMakerInfo(lv.uid, { desc: '', tags: [] });
    expect(getMaker(lv.uid)?.ed.props?.desc).toBeUndefined();
    expect(getMaker(lv.uid)?.ed.props?.tags).toBeUndefined();
    const ed2 = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed2, props: { ...ed2.props, goal: { k: 'nodeath' } } });
    expect(getMaker(lv.uid)?.cleared).toBe(false);
    expect(setMakerInfo('nada', { desc: 'x' })).toBe(false);
  });
});
