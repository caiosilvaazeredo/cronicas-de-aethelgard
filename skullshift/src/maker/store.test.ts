import { beforeEach, describe, expect, it } from 'vitest';
import { blankLevel, clearMaker, filterFav, importCheck, replaceMaker, setMakerFav, setMakerStars, shareEd, sortMakers, diedMaker, editMaker, filterByTag, getMaker, importMaker, makerDesc, makerGoal, makerLevels, makerStats, makerTags, MAKER_KEY, playedMaker, putMaker, removeMaker, saneMaker, setMakerInfo } from './store';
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

  it('onda 3: trilha e luz não pedem nova prova; gatilho de área pede', () => {
    const lv = blankLevel('campo', 'F');
    putMaker(lv);
    clearMaker(lv.uid, 1000);
    const ed = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed, props: { ...ed.props, music: 'forja', light: 'night' } });
    expect(getMaker(lv.uid)).toMatchObject({ cleared: true, ed: { props: { music: 'forja', light: 'night' } } });
    const ed2 = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed2, triggers: [{ screen: 0, tile: 2, h: 0, n: 2, a: 'gate', dx: 4, th: 0, w: 3 }] });
    expect(getMaker(lv.uid)?.cleared).toBe(false);
  });

  it('item 14: favoritar e dar nota às baixadas; ordenar por nota; lixo guardado sai', () => {
    const a = importMaker(blankLevel('campo', 'A').ed)!;
    const b = importMaker(blankLevel('campo', 'B').ed)!;
    const c = importMaker(blankLevel('campo', 'C').ed)!;
    expect(setMakerStars(a.uid, 2)).toBe(true);
    expect(setMakerStars(b.uid, 3)).toBe(true);
    expect(setMakerFav(c.uid, true)).toBe(true);
    expect(getMaker(c.uid)?.fav).toBe(true);
    expect(sortMakers(makerLevels(), 'stars').map((l) => l.name)).toEqual(['B', 'A', 'C']);
    expect(filterFav(makerLevels(), true).map((l) => l.name)).toEqual(['C']);
    expect(filterFav(makerLevels(), false)).toHaveLength(3);
    setMakerStars(b.uid, 0);
    expect(getMaker(b.uid)?.stars).toBeUndefined();
    setMakerStars(a.uid, 7);
    expect(getMaker(a.uid)?.stars).toBeUndefined();
    setMakerFav(c.uid, false);
    expect(getMaker(c.uid)?.fav).toBeUndefined();
    expect(setMakerFav('nada', true)).toBe(false);
    expect(saneMaker({ ...a, fav: 'sim', stars: 2.5, rev: -1, sharedSig: '<x>' })).not.toHaveProperty('fav');
    const z = saneMaker({ ...a, fav: 'sim', stars: 2.5, rev: -1, sharedSig: '<x>' })!;
    expect(z.stars).toBeUndefined();
    expect(z.rev).toBeUndefined();
    expect(z.sharedSig).toBeUndefined();
    expect(saneMaker({ ...a, fav: true, stars: 3, rev: 4, sharedSig: 'abc1' })).toMatchObject({ fav: true, stars: 3, rev: 4, sharedSig: 'abc1' });
  });

  it('item 15: compartilhar põe a identidade; a versão sobe só quando a fase muda', () => {
    const lv = blankLevel('campo', 'Minha');
    putMaker(lv);
    expect(shareEd(lv.uid)).toBeNull(); // sem prova de conclusão
    clearMaker(lv.uid, 1000);
    const e1 = shareEd(lv.uid)!;
    expect(e1.props).toMatchObject({ name: 'Minha', share: { o: lv.uid, r: 1 } });
    expect(shareEd(lv.uid)!.props?.share?.r).toBe(1);
    setMakerInfo(lv.uid, { desc: 'Nova descrição' });
    expect(shareEd(lv.uid)!.props?.share?.r).toBe(2);
    // A identidade não muda a prova de conclusão nem fica guardada na fase do autor.
    expect(getMaker(lv.uid)?.ed.props?.share).toBeUndefined();
    expect(getMaker(lv.uid)?.cleared).toBe(true);
    expect(shareEd('nada')).toBeNull();
  });

  it('item 15: baixar de novo reconhece a mesma fase; substituir mantém uid, nota e favorita', () => {
    const mine = blankLevel('campo', 'Original');
    putMaker(mine);
    clearMaker(mine.uid, 1000);
    const v1 = shareEd(mine.uid)!;
    expect(importCheck(v1)).toMatchObject({ kind: 'mine' });
    // Outro navegador: só a baixada.
    mem.clear();
    expect(importCheck(v1)).toEqual({ kind: 'new' });
    const got = importMaker(v1)!;
    setMakerStars(got.uid, 3);
    setMakerFav(got.uid, true);
    clearMaker(got.uid, 4000);
    diedMaker(got.uid, 1);
    expect(importCheck(v1)).toMatchObject({ kind: 'same', lv: { uid: got.uid } });
    const v2 = { ...v1, screens: [...v1.screens, { segments: [[0, 20, 0]] }], props: { ...v1.props, name: 'Original 2', share: { o: mine.uid, r: 2 } } };
    expect(importCheck(v2)).toMatchObject({ kind: 'update', lv: { uid: got.uid } });
    const old = { ...v1, props: { ...v1.props, share: { o: mine.uid, r: 1 } } };
    const nw = replaceMaker(got.uid, v2)!;
    expect(nw).toMatchObject({ uid: got.uid, name: 'Original 2', fav: true, stars: 3, from: 'code', cleared: true, clears: 1 });
    expect(nw.bestMs).toBeUndefined();
    expect(nw.deathsBy).toBeUndefined();
    expect(getMaker(got.uid)?.ed.screens).toHaveLength(4);
    expect(makerLevels()).toHaveLength(1);
    expect(importCheck(old)).toMatchObject({ kind: 'older' });
    // Código antigo (sem identidade) continua entrando como fase nova.
    expect(importCheck(blankLevel('campo', 'X').ed)).toEqual({ kind: 'new' });
    expect(importCheck({ screens: [] } as never)).toBeNull();
    expect(replaceMaker('nada', v2)).toBeNull();
    // Baixada passada adiante leva a mesma identidade.
    expect(shareEd(got.uid)!.props?.share).toEqual({ o: mine.uid, r: 2 });
  });

  it('item 15: a identidade não conta para a prova de conclusão', () => {
    const lv = blankLevel('campo', 'P');
    putMaker(lv);
    clearMaker(lv.uid, 1000);
    const ed = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed, props: { ...ed.props, share: { o: 'mkzzzz', r: 9 } } });
    expect(getMaker(lv.uid)?.cleared).toBe(true);
  });

  it('item 15: baixada de antes da onda 2 (sem share) não é reconhecida; nota e favorita ficam fora do código', () => {
    const mine = blankLevel('campo', 'Velha');
    putMaker(mine);
    clearMaker(mine.uid, 1000);
    const v1 = shareEd(mine.uid)!;
    mem.clear();
    // Baixada guardada por um código antigo (sem identidade): o código novo entra como fase nova.
    const { share: _drop, ...noShare } = v1.props!;
    void _drop;
    const old = importMaker({ ...v1, props: noShare })!;
    expect(old.ed.props?.share).toBeUndefined();
    expect(importCheck(v1)).toEqual({ kind: 'new' });
    // Fase guardada sem os campos novos continua válida e ordena (sem nota no fim).
    const raw = JSON.parse(mem.get(MAKER_KEY)!);
    expect(saneMaker(raw[0])).toMatchObject({ uid: old.uid });
    setMakerStars(old.uid, 2);
    setMakerFav(old.uid, true);
    expect(shareEd(old.uid)!.props).not.toHaveProperty('stars');
    expect(shareEd(old.uid)).not.toHaveProperty('fav');
  });
});

describe('item 13: fantasma do recorde', () => {
  beforeEach(() => mem.clear());
  const G = 'G11AAAA';

  it('só o recorde válido grava o fantasma; editar a fase apaga', () => {
    const lv = blankLevel('campo', 'G');
    putMaker(lv);
    clearMaker(lv.uid, 5000, false, G);
    expect(getMaker(lv.uid)?.ghost).toBeUndefined();
    clearMaker(lv.uid, 5000, true, G);
    expect(getMaker(lv.uid)?.ghost).toBe(G);
    clearMaker(lv.uid, 6000, true, 'G11CCCC');
    expect(getMaker(lv.uid)?.ghost).toBe(G);
    clearMaker(lv.uid, 4000, true, 'lixo');
    expect(getMaker(lv.uid)).toMatchObject({ bestMs: 4000 });
    expect(getMaker(lv.uid)?.ghost).toBeUndefined();
    clearMaker(lv.uid, 3000, true, G);
    const ed = getMaker(lv.uid)!.ed;
    editMaker(lv.uid, { ...ed, props: { ...ed.props, light: 'night' } });
    expect(getMaker(lv.uid)?.ghost).toBe(G);
    editMaker(lv.uid, { ...ed, screens: [...ed.screens, { segments: [[0, 20, 0]] }] });
    expect(getMaker(lv.uid)?.ghost).toBeUndefined();
  });

  it('saneamento: fantasma estragado ou sem recorde sai; não vai no código', () => {
    const lv = blankLevel('campo', 'H');
    expect(saneMaker({ ...lv, bestMs: 100, ghost: G })?.ghost).toBe(G);
    expect(saneMaker({ ...lv, bestMs: 100, ghost: 'G1?' })?.ghost).toBeUndefined();
    expect(saneMaker({ ...lv, ghost: G })?.ghost).toBeUndefined();
    putMaker({ ...lv, cleared: true, bestMs: 100, ghost: G });
    expect(JSON.stringify(shareEd(lv.uid))).not.toContain(G);
  });
});
