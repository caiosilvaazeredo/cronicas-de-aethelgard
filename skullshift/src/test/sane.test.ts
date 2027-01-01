/**
 * N6/N7: edições de fase vindas de fora (código colado, rascunho guardado, arquivo publicado).
 * As edições reais passam intactas; edições estragadas ao acaso nunca derrubam o editor nem
 * entram no jogo com formato errado.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
// As 4 fases do coop entram em LEVELS pelo coopslot (MPOA2-11): sem isso a varredura não as vê.
await import('../game/coopslot');
const model = await import('../editor/model');
const { saneEditable } = await import('../editor/sane');
const { cleanLine } = await import('../editor/goals');
const { saneMaker } = await import('../maker/store');
const { checkLevel } = await import('../editor/check');
const { SeededRng } = await import('../net/rng');

type AnyDef = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const defs = (LEVELS as unknown as AnyDef[]).filter((d) => !d.dungeon);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('saneEditable', () => {
  it('as edições de todas as fases do jogo (131, com as 5 do coop) passam sem mudar nada', () => {
    expect(defs.length).toBe(131);
    expect(defs.filter((d) => String(d.id).startsWith('coop_'))).toHaveLength(5);
    const changed: string[] = [];
    for (const d of defs) {
      const ed = clone(model.editableOf(d));
      const s = saneEditable(ed);
      try {
        expect(s).toStrictEqual(ed);
      } catch {
        changed.push(d.id);
      }
    }
    expect(changed).toEqual([]);
  });

  it('recusa o que não é edição', () => {
    for (const v of [null, 1, 'x', [], {}, { screens: [] }, { screens: 'abc' }, { screens: [1] }, { screens: [null] }]) expect(saneEditable(v)).toBeNull();
  });

  it('tira só o item estragado de uma lista', () => {
    const ed = { screens: [{ segments: [[0, 20], 'x', [3, 'a'], [1, 2, 3, 4]], enemies: [[4, 'goblin'], [5, 7], null] }] };
    expect(saneEditable(ed)).toEqual({ screens: [{ segments: [[0, 20]], enemies: [[4, 'goblin']] }] });
  });

  it('começo num cenário que não existe vai para o começo da fase', () => {
    expect(saneEditable({ screens: [{ segments: [] }], storyStart: [5, 3] })?.storyStart).toEqual([0, 2]);
  });

  it('quebra-cabeça sem chave ou com presentes errados recusa a edição', () => {
    const base = { screens: [{ segments: [] }] };
    const ok = { key: [0, 1, 0], door: [0, 5, 0], gifts: [[0, 1, 0], [0, 2, 0], [0, 3, 0]] };
    expect(saneEditable({ ...base, puzzle: ok })).not.toBeNull();
    expect(saneEditable({ ...base, puzzle: { ...ok, key: 'x' } })).toBeNull();
    expect(saneEditable({ ...base, puzzle: { ...ok, gifts: [[0, 1, 0]] } })).toBeNull();
  });

  it('propriedades com tipo errado saem', () => {
    expect(saneEditable({ screens: [{ segments: [] }], props: { name: 7, intro: 'oi', swamp: 'sim' } })?.props).toEqual({ intro: 'oi' });
  });

  it('Oficina: condição de vitória, descrição e etiquetas limpas; malformado vira ausente', () => {
    const p = (props: unknown) => saneEditable({ screens: [{ segments: [] }], props })?.props;
    expect(p({ goal: { k: 'nodeath', n: 9 } })).toEqual({ goal: { k: 'nodeath' } });
    expect(p({ goal: { k: 'kills', n: 5000 } })).toEqual({ goal: { k: 'kills', n: 99 } });
    expect(p({ goal: { k: 'time', n: 2.4 } })).toEqual({ goal: { k: 'time', n: 10 } });
    expect(p({ goal: { k: 'coins', n: 'x' } })).toEqual({ goal: { k: 'coins', n: 10 } });
    for (const g of [null, 'nodeath', ['kills', 5], { k: 'voar' }, { k: 7 }, {}]) expect(p({ goal: g })).toEqual({});
    expect(p({ desc: `  linha 1\n  linha 2  ` })).toEqual({ desc: 'linha 1 linha 2' });
    expect(p({ desc: 'a'.repeat(500) })?.desc?.length).toBe(140);
    expect(Array.from(p({ desc: '💀'.repeat(200) })?.desc ?? '').length).toBe(140);
    for (const d of [7, '   ', null, ['a']]) expect(p({ desc: d })).toEqual({});
    expect(p({ tags: ['voo', 'voo', 'xyz', 3, 'combate', 'dificil'] })).toEqual({ tags: ['voo', 'combate'] });
    for (const t of ['voo', [], ['nada'], { 0: 'voo' }]) expect(p({ tags: t })).toEqual({});
  });

  it('Oficina: identidade da fase compartilhada (share) limpa; malformada vira ausente', () => {
    const p = (props: unknown) => saneEditable({ screens: [{ segments: [] }], props })?.props;
    expect(p({ share: { o: 'mkabc123', r: 3 } })).toEqual({ share: { o: 'mkabc123', r: 3 } });
    expect(p({ share: { o: 'mkabc123', r: 2.6, x: 1 } })).toEqual({ share: { o: 'mkabc123', r: 3 } });
    expect(p({ share: { o: 'mkabc123', r: 1e9 } })).toEqual({ share: { o: 'mkabc123', r: 99999 } });
    for (const sh of [null, 'mk1', { o: 'MK!!', r: 1 }, { o: 'ab', r: 1 }, { o: 'x'.repeat(41), r: 1 }, { o: 'mkabc', r: 0 }, { o: 'mkabc', r: 'um' }, { o: 'mkabc' }, ['mkabc', 1]]) expect(p({ share: sh })).toEqual({});
  });

  it('Oficina: condição, descrição e etiquetas passam por aplicar/ler a fase (e fases sem elas ficam iguais)', () => {
    const def: AnyDef = { id: 't', name: 'T', theme: 'shore', tiles: 'tilemap', screens: [{ segments: [[0, 20]] }] };
    const ed = saneEditable({ screens: [{ segments: [[0, 20]] }], props: { name: 'T', goal: { k: 'kills', n: 3 }, desc: 'Oi', tags: ['curta'] } })!;
    model.applyEditable(def, ed);
    expect(model.editableOf(def).props).toMatchObject({ goal: { k: 'kills', n: 3 }, desc: 'Oi', tags: ['curta'] });
    model.applyEditable(def, saneEditable({ screens: [{ segments: [[0, 20]] }], props: { name: 'T' } })!);
    expect(def.goal).toBeUndefined();
    expect(def.desc).toBeUndefined();
    expect(def.tags).toBeUndefined();
  });

  it('Oficina: trilha e luz limpas; desconhecido e "dia" viram ausente', () => {
    const p = (props: unknown) => saneEditable({ screens: [{ segments: [] }], props })?.props;
    expect(p({ music: 'forja', light: 'night' })).toEqual({ music: 'forja', light: 'night' });
    expect(p({ light: 'dusk' })).toEqual({ light: 'dusk' });
    for (const m of ['menu', 'boss', 'xyz', 3, null, ['mare']]) expect(p({ music: m })).toEqual({});
    for (const l of ['day', 'noite', 1, {}, null]) expect(p({ light: l })).toEqual({});
  });

  it('Oficina: gatilhos de área limpos (malformado sai, limites, campos de outra ação saem)', () => {
    const t = (triggers: unknown, screens = 2) => saneEditable({ screens: Array.from({ length: screens }, () => ({ segments: [] })), triggers })?.triggers;
    expect(t([{ screen: 0, tile: 3, h: 0, n: 2, a: 'gate', dx: 5, th: 0, w: 3 }])).toEqual([{ screen: 0, tile: 3, h: 0, n: 2, a: 'gate', dx: 5, th: 0, w: 3 }]);
    // Limites: largura dentro do cenário, alvo e altura com teto, w da ação.
    expect(t([{ screen: 1, tile: 18, h: 50, n: 9, a: 'bridge', dx: 999, th: -9, w: 99, e: ['goblin'], t: 'x' }])).toEqual([{ screen: 1, tile: 18, h: 9, n: 2, a: 'bridge', dx: 40, th: -2, w: 10 }]);
    // Sem w → padrão; placa sem alvo; inimigos até 3 e ids estranhos saem.
    expect(t([{ screen: 0, tile: 0, a: 'gate' }])).toEqual([{ screen: 0, tile: 0, h: 0, n: 1, a: 'gate', dx: 4, th: 0, w: 3 }]);
    expect(t([{ screen: 0, tile: 1, n: 1, a: 'sign', dx: 3, t: '  Olá\n  mundo  ' }])).toEqual([{ screen: 0, tile: 1, h: 0, n: 1, a: 'sign', t: 'Olá mundo' }]);
    expect(t([{ screen: 0, tile: 1, a: 'foes', e: ['bat', 'X!', 7, 'goblin', 'pig', 'troll'] }])?.[0].e).toEqual(['bat', 'goblin', 'pig']);
    // Recusados: ação desconhecida, cenário fora da fase, placa sem texto, inimigos sem id válido.
    expect(t([{ screen: 0, tile: 0, a: 'boom' }, { screen: 5, tile: 0, a: 'gate' }, { screen: 0, tile: 0, a: 'sign', t: '  ' }, { screen: 0, tile: 0, a: 'foes', e: [] }, null, 'x', { screen: 'a', tile: 0, a: 'gate' }])).toEqual([]);
    expect(saneEditable({ screens: [{ segments: [] }], triggers: 'x' })?.triggers).toBeUndefined();
    // Teto de 12 por fase.
    expect(t(Array.from({ length: 30 }, () => ({ screen: 0, tile: 0, a: 'gate' })))?.length).toBe(12);
  });

  it('Oficina: gatilhos, trilha e luz passam por aplicar/ler a fase (e fases sem eles ficam iguais)', () => {
    const def: AnyDef = { id: 'maker', name: 'T', theme: 'shore', tiles: 'tilemap', screens: [{ segments: [[0, 20]] }] };
    const trig = { screen: 0, tile: 2, h: 0, n: 2, a: 'gate', dx: 4, th: 0, w: 3 };
    model.applyEditable(def, saneEditable({ screens: [{ segments: [[0, 20]] }], triggers: [trig], props: { name: 'T', music: 'minas', light: 'dusk' } })!);
    expect(def.triggers).toEqual([trig]);
    expect(model.editableOf(def)).toMatchObject({ triggers: [trig], props: { music: 'minas', light: 'dusk' } });
    const els = model.listElements(def);
    const el = els.find((e) => e.kind === 'trigger')!;
    expect(el).toMatchObject({ screen: 0, tile: 2, h: 0, len: 2 });
    const moved = model.writeElements(def, model.moveElement(def, els, el.id, 25, 1));
    // Uma fase de 1 cenário: o tile global 25 fica no cenário 0, tile 5.
    expect(moved.triggers).toEqual([{ ...trig, tile: 5, h: 1 }]);
    model.applyEditable(def, saneEditable({ screens: [{ segments: [[0, 20]] }], props: { name: 'T' } })!);
    expect(def.triggers).toBeUndefined();
    expect(def.music).toBeUndefined();
    expect(def.light).toBeUndefined();
  });

  it('Oficina: gatilho só aparece na paleta da Oficina e nasce limpo', () => {
    expect(model.creatable({ id: 'maker', screens: [{}] })).toContain('trigger');
    expect(model.creatable({ id: 'beach', screens: [{}] })).not.toContain('trigger');
    const d: AnyDef = { id: 'maker', screens: [{ segments: [[0, 20]] }, { segments: [[0, 20]] }] };
    const r = model.addElement(d, model.listElements(d), 'trigger', 23, 0, 'bridge');
    const out = model.writeElements(d, r.els);
    expect(saneEditable({ screens: out.screens, triggers: out.triggers })?.triggers).toEqual(out.triggers);
    expect(out.triggers[0]).toMatchObject({ screen: 1, tile: 3, a: 'bridge', w: 4 });
  });
});

/** Troca um valor qualquer da edição por lixo (número, texto, null, lista, objeto, NaN...). */
function mutate(ed: unknown, r: InstanceType<typeof SeededRng>): unknown {
  const junk = [null, undefined, 'x', -1, 1e9, NaN, Infinity, [], {}, [1, 'a'], { screen: 'a' }, true];
  const paths: Array<[any, string | number]> = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  const walk = (o: unknown) => {
    if (o && typeof o === 'object') for (const k of Object.keys(o)) (paths.push([o, Array.isArray(o) ? Number(k) : k]), walk((o as any)[k])); // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  walk(ed);
  if (!paths.length) return junk[Math.floor(r.next() * junk.length)];
  const [obj, key] = paths[Math.floor(r.next() * paths.length)];
  obj[key] = junk[Math.floor(r.next() * junk.length)];
  return ed;
}

describe('saneamento com limites (O2)', () => {
  const one = (sc: Record<string, unknown>) => saneEditable({ screens: [sc] })?.screens[0] as Record<string, unknown>;

  it('chão e plataformas: só inteiros dentro do cenário', () => {
    // MPOA3-01: [19, 1] está dentro de [0, 20, 0] (mesma altura) e vira um só; [0, 40, -2] é cortado no fim da fase (1 cenário).
    expect(one({ segments: [[0, 1e9, 0], [0, 20, 1e9], [-5e8, 3], [0.5, 3], [0, 20, 0], [19, 1], [0, 40, -2]] }).segments).toEqual([[0, 20, 0], [0, 20, -2]]);
    expect(one({ segments: [], floats: [[3, 2, 10], [3, 2, 9]] }).floats).toEqual([[3, 2, 9]]);
  });

  it('peças: tile e altura no cenário, ids curtos; tetos por cenário', () => {
    const sc = one({ segments: [], enemies: Array.from({ length: 75000 }, () => [3, 'goblin']), deco: [[1e9, 'bush'], [2, 'Bush!'], [2, 'bush', 50], [2, 'bush']], hangers: [1e9, 3, -1] });
    expect(sc.enemies).toHaveLength(24);
    expect(sc.deco).toEqual([[2, 'bush']]);
    expect(sc.hangers).toEqual([3]);
    expect(one({ segments: [], storyItems: Array.from({ length: 99 }, (_, i) => [i % 20, 'bone']) }).storyItems).toHaveLength(24);
  });

  it('textos cortados por letra (emoji não quebra)', () => {
    const big = '💀'.repeat(10000);
    const s = saneEditable({ screens: [{ segments: [], sign: [3, big] }], props: { name: big, intro: big, winText: big } })!;
    expect(Array.from((s.screens[0] as { sign: [number, string] }).sign[1])).toHaveLength(80);
    expect(Array.from(s.props!.name as string)).toHaveLength(40);
    expect(Array.from(s.props!.intro as string)).toHaveLength(120);
    expect(Array.from(s.props!.winText as string)).toHaveLength(80);
    expect((s.props!.intro as string).endsWith('💀')).toBe(true);
  });

  it('textos numa linha só, sem controle nem bidi (MPOA2-06)', () => {
    expect(cleanLine('\u202eabc\n\nx', 40)).toBe('abc x');
    expect(cleanLine('  a\u0007b\t\u2066c\u2069  ', 40)).toBe('a b c');
    // Emoji na letra 40: não fica partido (sem metade de par substituto nem emenda solta no fim).
    const half = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
    const n1 = cleanLine(`${'a'.repeat(39)}💀x`, 40);
    expect(n1.endsWith('💀')).toBe(true);
    expect(half.test(n1)).toBe(false);
    expect(cleanLine(`${'a'.repeat(38)}👨\u200d👩`, 40)).toBe(`${'a'.repeat(38)}👨`);
    // Placa do cenário guarda as quebras (as do jogo têm até 3 linhas), sem linhas vazias.
    const s = saneEditable({ screens: [{ segments: [], sign: [3, 'um\n\n dois \u202e\ntrês\nquatro\ncinco'] }], props: { name: 'a\n\n\nb', intro: '\u202eoi\r\nvocê', winText: '\u0000' } })!;
    expect((s.screens[0] as { sign: [number, string] }).sign[1]).toBe('um\ndois\ntrês\nquatro cinco');
    expect(s.props).toEqual({ name: 'a b', intro: 'oi você', winText: '' });
    // Gatilho de placa: mesma limpeza; vazio depois dela sai.
    const t = saneEditable({ screens: [{ segments: [] }], triggers: [{ screen: 0, tile: 1, a: 'sign', t: '\u202eolá' }, { screen: 0, tile: 1, a: 'sign', t: '\u202e\u2066' }] })!.triggers;
    expect(t?.map((x) => x.t)).toEqual(['olá']);
    // Nome guardado na Oficina (era `slice(0, 40)` em UTF-16, partia o emoji).
    const lv = saneMaker({ uid: 'mk1', name: `${'a'.repeat(39)}💀💀`, ed: { screens: [{ segments: [] }] } })!;
    expect(lv.name).toBe(`${'a'.repeat(39)}💀`);
    expect(saneMaker({ uid: 'mk1', name: '\u202e\n', ed: { screens: [{ segments: [] }] } })!.name).toBe('Fase sem nome');
  });

  it('começos e vento: fora do cenário voltam ao padrão ou saem', () => {
    const s = saneEditable({ screens: [{ segments: [] }, { segments: [] }], storyStart: [1, 1e9], versusStart: [-5e8, 3], winds: [[0, 5, 3], [9, 5, 3], [0, 1e9, 3], [1, 2, 1e9]] })!;
    expect(s.storyStart).toEqual([0, 2]);
    expect(s.versusStart).toEqual([2, 16]);
    expect(s.winds).toEqual([[0, 5, 3]]);
  });

  it('quebra-cabeça e casarão: posições fora da fase saem (chave fora recusa)', () => {
    const base = { screens: [{ segments: [] }] };
    const ok = { key: [0, 1, 0], door: [0, 5, 0], gifts: [[0, 1, 0], [0, 2, 0], [0, 3, 0]], blocks: [[0, 4, 0, 'red'], [0, 1e9, 0, 'red'], [7, 1, 0, 'red'], [0, 4, 0]] };
    expect((saneEditable({ ...base, puzzle: ok })!.puzzle as { blocks: unknown[] }).blocks).toEqual([[0, 4, 0, 'red']]);
    expect(saneEditable({ ...base, puzzle: { ...ok, key: [0, 1, 1e9] } })).toBeNull();
    const h = saneEditable({ ...base, haunt: { crumbles: [{ screen: 0, tile: 3, n: 4 }, { screen: 0, tile: 3, n: 1e9 }] } })!.haunt as { crumbles: unknown[] };
    expect(h.crumbles).toHaveLength(1);
  });

  it('fase grande demais é recusada inteira; cenário e chão de id estranho saem', () => {
    const sc = { segments: [[0, 20, 0]], sign: [3, 'x'.repeat(80)] };
    expect(saneEditable({ screens: Array.from({ length: 40 }, () => sc) })).not.toBeNull();
    // MPOA3-01: trechos sobrepostos agora viram um só; o peso vem dos itens do Versus.
    const fat = { segments: [[0, 20, 0]], versusItems: Array.from({ length: 24 }, () => [3, `v${'x'.repeat(22)}`, 1]), storyItems: Array.from({ length: 24 }, () => [3, `i${'x'.repeat(22)}`, 1]), deco: Array.from({ length: 40 }, (_, i) => [i % 20, `d${'x'.repeat(22)}`, 1]), enemies: Array.from({ length: 24 }, () => [3, `g${'x'.repeat(22)}`, 1]) };
    expect(saneEditable({ screens: Array.from({ length: 40 }, () => fat) })).toBeNull();
    expect(saneEditable({ screens: [{ segments: [] }], props: { theme: 'x y', tiles: '../a' } })?.props).toEqual({});
  });
});

describe('edições estragadas ao acaso (fuzz)', () => {
  it('5000 edições estragadas: nunca derrubam, e o que passa abre no editor e no conferidor', () => {
    const r = new SeededRng(4242);
    const fails: string[] = [];
    for (let i = 0; i < 5000; i++) {
      const d = defs[Math.floor(r.next() * defs.length)];
      let ed: unknown = clone(model.editableOf(d));
      const hits = 1 + Math.floor(r.next() * 4);
      for (let k = 0; k < hits; k++) ed = mutate(ed, r);
      try {
        const s = saneEditable(ed);
        if (!s) continue;
        const copy = clone(d);
        model.applyEditable(copy, s);
        const els = model.listElements(copy);
        for (const e of els) if (!Number.isFinite(e.screen) || !Number.isFinite(e.tile) || !Number.isFinite(e.h) || (e.len !== undefined && !Number.isFinite(e.len))) throw new Error(`posição inválida em ${e.kind}`);
        model.writeElements(copy, els);
        checkLevel(copy, els);
        for (const sc of copy.screens) if (!Array.isArray(sc.segments)) throw new Error('cenário sem chão');
      } catch (e) {
        fails.push(`${d.id} #${i}: ${(e as Error).message}`);
      }
    }
    expect(fails.slice(0, 6)).toEqual([]);
  }, 20000);

  it('applyEdits ignora edição estragada e aplica a boa', () => {
    const d = clone(defs.find((x) => x.id !== 'retro')!);
    const name = d.name;
    const n = model.applyEdits([d], { [d.id]: { screens: [null] } as never });
    expect(n).toBe(0);
    expect(d.name).toBe(name);
  });
});
