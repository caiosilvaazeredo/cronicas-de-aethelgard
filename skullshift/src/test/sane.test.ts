/**
 * N6/N7: edições de fase vindas de fora (código colado, rascunho guardado, arquivo publicado).
 * As edições reais passam intactas; edições estragadas ao acaso nunca derrubam o editor nem
 * entram no jogo com formato errado.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
const model = await import('../editor/model');
const { saneEditable } = await import('../editor/sane');
const { checkLevel } = await import('../editor/check');
const { SeededRng } = await import('../net/rng');

type AnyDef = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const defs = (LEVELS as unknown as AnyDef[]).filter((d) => !d.dungeon);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('saneEditable', () => {
  it('as edições de todas as fases do jogo passam sem mudar nada', () => {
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
  });

  it('applyEdits ignora edição estragada e aplica a boa', () => {
    const d = clone(defs.find((x) => x.id !== 'retro')!);
    const name = d.name;
    const n = model.applyEdits([d], { [d.id]: { screens: [null] } as never });
    expect(n).toBe(0);
    expect(d.name).toBe(name);
  });
});
