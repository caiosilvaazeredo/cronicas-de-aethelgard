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
    // O5: código sem a prova da Oficina (id do código não é 'maker') entra sem prova.
    expect(imp.cleared).toBe(false);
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
    const nw = replaceMaker(got.uid, v2, 'maker')!;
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

describe('oficina social, rodada 1 (O1, O3, O4, O5)', () => {
  beforeEach(() => mem.clear());

  it('O1: fase que o saneamento recusa continua no texto guardado depois de gravar outra', async () => {
    const { makerHeld, makerHeldCount, makerCount } = await import('./store');
    const ok = blankLevel('campo', 'Boa');
    const bad = { ...blankLevel('campo', 'Do futuro'), ed: { screens: 'formato novo' } };
    mem.set(MAKER_KEY, JSON.stringify([ok, bad]));
    expect(makerLevels().map((l) => l.name)).toEqual(['Boa']);
    playedMaker(ok.uid);
    const raw = JSON.parse(mem.get(MAKER_KEY)!);
    expect(raw).toHaveLength(2);
    expect(raw.find((x: { uid: string }) => x.uid === bad.uid)).toEqual(bad);
    expect(getMaker(ok.uid)?.plays).toBe(1);
    expect(makerHeld(bad.uid)).toBe(true);
    expect(makerHeldCount()).toBe(1);
    expect(makerCount()).toBe(2);
    // Apagar a boa não leva a recusada junto.
    removeMaker(ok.uid);
    expect(JSON.parse(mem.get(MAKER_KEY)!)).toEqual([bad]);
  });

  it('O1: texto corrompido vai para .bak antes de qualquer gravação', async () => {
    const { MAKER_BAK } = await import('./store');
    mem.set(MAKER_KEY, '[{"uid":"mk1","ed":{"scr');
    expect(makerLevels()).toEqual([]);
    expect(putMaker(blankLevel('campo', 'Nova'))).toBe(true);
    expect(mem.get(MAKER_BAK)).toBe('[{"uid":"mk1","ed":{"scr');
    // Outro texto estragado não apaga a cópia anterior.
    mem.set(MAKER_KEY, 'lixo 2');
    makerLevels();
    expect(mem.get(MAKER_BAK)).toBe('[{"uid":"mk1","ed":{"scr');
    expect([...mem.values()]).toContain('lixo 2');
  });

  it('O1: sem conseguir copiar, não grava por cima', () => {
    mem.set(MAKER_KEY, '{quebrado');
    const w = (globalThis as unknown as { window: { localStorage: { setItem: (k: string, v: string) => void } } }).window.localStorage;
    const orig = w.setItem;
    w.setItem = (k, v) => {
      if (k.includes('.bak')) throw new Error('cheio');
      orig(k, v);
    };
    try {
      expect(putMaker(blankLevel('campo', 'X'))).toBe(false);
      expect(mem.get(MAKER_KEY)).toBe('{quebrado');
    } finally {
      w.setItem = orig;
    }
  });

  it('O3: com 60 fases a 61ª importação é recusada; o mesmo código duas vezes é uma baixada só', async () => {
    const { importMakerWhy, MAKER_MAX } = await import('./store');
    const ed = blankLevel('campo', 'Repetida').ed;
    const a = importMakerWhy(ed);
    const b = importMakerWhy(JSON.parse(JSON.stringify(ed)));
    expect('lv' in a && 'lv' in b && a.lv.uid === b.lv.uid).toBe(true);
    expect(b).toMatchObject({ existed: true });
    expect(importCheck(ed)).toMatchObject({ kind: 'same' });
    expect(makerLevels()).toHaveLength(1);
    for (let i = 1; i < MAKER_MAX; i++) expect('lv' in importMakerWhy(blankLevel('campo', `F${i}`).ed)).toBe(true);
    expect(makerLevels()).toHaveLength(MAKER_MAX);
    expect(importMakerWhy(blankLevel('campo', 'Sobra').ed)).toEqual({ err: 'full' });
    // A repetida ainda abre (não ocupa lugar novo).
    expect(importMakerWhy(ed)).toMatchObject({ existed: true });
    expect(importMakerWhy({ screens: [] } as never)).toEqual({ err: 'invalid' });
  });

  it('O3: armazenamento recusado dá "storage", não "inválido"', async () => {
    const { importMakerWhy } = await import('./store');
    const w = (globalThis as unknown as { window: { localStorage: { setItem: (k: string, v: string) => void } } }).window.localStorage;
    const orig = w.setItem;
    w.setItem = () => {
      throw new Error('cota');
    };
    try {
      expect(importMakerWhy(blankLevel('campo', 'X').ed)).toEqual({ err: 'storage' });
    } finally {
      w.setItem = orig;
    }
  });

  it('O3: cenário só dos estilos da Oficina (theme haunted vira campo)', () => {
    const ed = blankLevel('campo', 'Casarão').ed;
    const lv = importMaker({ ...ed, props: { ...ed.props, theme: 'haunted', tiles: 'tiles_mansion' } })!;
    expect(lv.ed.props).toMatchObject({ theme: 'shore', tiles: 'tilemap' });
    expect(lv.style).toBe('campo');
    // Chão conhecido com o céu de outro: o chão escolhe o céu.
    const v = blankLevel('vulcao', 'Vulcão').ed;
    expect(importMaker({ ...v, props: { ...v.props, theme: 'haunted' } })!.ed.props).toMatchObject({ theme: 'volcano', tiles: 'tiles_volcano' });
  });

  it('O5: só o código da Oficina com identidade entra provado', async () => {
    const { encodeLevel, decodeLevel } = await import('../editor/tools');
    const mine = blankLevel('campo', 'Minha');
    putMaker(mine);
    clearMaker(mine.uid, 1000);
    const shared = shareEd(mine.uid)!;
    mem.clear();
    const ok = await decodeLevel(await encodeLevel('maker', shared));
    expect(importMaker(ok!.ed, ok!.id)!.cleared).toBe(true);
    // Editor da campanha: id da fase, sem identidade.
    const camp = await decodeLevel(await encodeLevel('campo1', blankLevel('praia', 'Campanha').ed));
    const lv = importMaker(camp!.ed, camp!.id)!;
    expect(lv.cleared).toBe(false);
    const { endlessPool } = await import('./endless');
    expect(endlessPool(makerLevels())).not.toContain(lv.uid);
    // Identidade forjada num código que não é da Oficina: sem prova também.
    const forged = await decodeLevel(await encodeLevel('x', { ...shared, props: { ...shared.props, name: 'Forjada' } }));
    expect(importMaker(forged!.ed, forged!.id)!.cleared).toBe(false);
  });

  it('O4: acha o código no meio do texto, junta pedaços quebrados e diz o motivo', async () => {
    const { encodeLevel, decodeLevelWhy } = await import('../editor/tools');
    const code = await encodeLevel('maker', blankLevel('campo', 'Colada').ed);
    expect(await decodeLevelWhy(`Joga minha fase! ${code} valeu`)).toMatchObject({ ok: true, id: 'maker' });
    const mid = Math.floor(code.length / 2);
    expect(await decodeLevelWhy(`${code.slice(0, mid)}\n \u00a0${code.slice(mid, mid + 3)}\u200b${code.slice(mid + 3)}`)).toMatchObject({ ok: true });
    expect(await decodeLevelWhy('oi, tudo bem?')).toEqual({ ok: false, why: 'prefix' });
    expect(await decodeLevelWhy(code.slice(0, code.length - 12))).toEqual({ ok: false, why: 'cut' });
    expect(await decodeLevelWhy(`${code.slice(0, 30)}…`)).toEqual({ ok: false, why: 'cut' });
    expect(await decodeLevelWhy('SKS2-abcdef')).toEqual({ ok: false, why: 'newer' });
    const notLevel = await encodeLevel('maker', { foo: 1 } as never);
    expect(await decodeLevelWhy(notLevel)).toEqual({ ok: false, why: 'format' });
  });

  it('MOJ2-02: a frase que COPIAR leva abre como código (mesmo com "SKS1-" no nome)', async () => {
    const { encodeLevel, decodeLevelWhy } = await import('../editor/tools');
    const { SHARE_TEXT } = await import('./store');
    const ed = blankLevel('campo', 'Colada').ed;
    const code = await encodeLevel('maker', ed);
    const fill = (name: string) => SHARE_TEXT.replace('{0}', name).replace('{1}', code);
    expect(fill('x')).toContain('Jogar código');
    for (const name of ['Minha fase', 'SKS1-abc', 'SKS1-']) expect(await decodeLevelWhy(fill(name))).toMatchObject({ ok: true, id: 'maker', sealed: true, ed });
  });

  it('OR2-09: baixada intacta repassa com a identidade; podada ou mudada repassa sem', () => {
    const mine = blankLevel('campo', 'Do autor');
    putMaker(mine);
    clearMaker(mine.uid, 1000);
    const shared = shareEd(mine.uid)!;
    mem.clear();
    const lv = importMaker(clone(shared), 'maker')!;
    expect(lv.sealSig).toMatch(/^[0-9a-z]+$/);
    expect(shareEd(lv.uid)!.props?.share).toEqual(shared.props?.share);
    // Código com um inimigo estranho: o saneamento tira, a cópia não é mais a do autor.
    mem.clear();
    const bad = clone(shared);
    (bad.screens[0] as { enemies?: unknown[] }).enemies = [[3, 'X!']];
    const pruned = importMaker(bad, 'maker')!;
    expect(pruned.pruned).toBe(true);
    expect(shareEd(pruned.uid)!.props?.share).toBeUndefined();
    // Mudada no editor depois de baixada: também sem identidade.
    mem.clear();
    const ok = importMaker(clone(shared), 'maker')!;
    editMaker(ok.uid, { ...ok.ed, screens: [...ok.ed.screens, { segments: [[0, 20, 0]] }] });
    expect(shareEd(ok.uid)!.props?.share).toBeUndefined();
    // Baixada guardada antes do selo (sem sealSig nem pruned): repassa como antes.
    mem.clear();
    const old = importMaker(clone(shared), 'maker')!;
    const raw = JSON.parse(mem.get(MAKER_KEY)!);
    delete raw[0].sealSig;
    mem.set(MAKER_KEY, JSON.stringify(raw));
    expect(shareEd(old.uid)!.props?.share).toEqual(shared.props?.share);
  });
});

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

