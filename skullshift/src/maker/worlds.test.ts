import { beforeEach, describe, expect, it } from 'vitest';
import { WORLDS_MAX, saneWorlds, worldAdd, worldBegin, worldCurrent, worldDone, worldEnd, worldLine, worldOpen, worldRemove, worldRename, worldSetLevels, worldTakeResult, worldWin, type MakerWorld } from './worlds';

const mem = { list: [] as MakerWorld[] };
const store = { read: () => mem.list, write: (l: MakerWorld[]) => ((mem.list = saneWorlds(l)), true) };

describe('mundos do criador', () => {
  beforeEach(() => {
    worldEnd();
    worldTakeResult();
    mem.list = [];
  });

  it('até 4 mundos, ids w1–w4, nome limpo', () => {
    let list: MakerWorld[] = [];
    for (let i = 0; i < WORLDS_MAX; i++) list = worldAdd(list, i === 0 ? '  Ilhas\n do sul ' : '')!.list;
    expect(list.map((w) => w.id)).toEqual(['w1', 'w2', 'w3', 'w4']);
    expect(list[0].name).toBe('Ilhas do sul');
    expect(list[1].name).toBe('Mundo 2');
    expect(worldAdd(list, 'x')).toBeNull();
    list = worldRemove(list, 'w2');
    expect(worldAdd(list, 'novo')!.world.id).toBe('w2');
    expect(worldRename(list, 'w1', 'a'.repeat(40))[0].name).toHaveLength(24);
  });

  it('até 5 fases sem repetir; progresso some se a ordem vencida muda', () => {
    let list = worldAdd([], 'M')!.list;
    list = worldSetLevels(list, 'w1', ['a', 'b', 'a', 'c', 'd', 'e', 'f']);
    expect(list[0].levels).toEqual(['a', 'b', 'c', 'd', 'e']);
    list = [{ ...list[0], won: 2 }];
    expect(worldSetLevels(list, 'w1', ['a', 'b', 'x'])[0].won).toBe(2);
    expect(worldSetLevels(list, 'w1', ['b', 'a'])[0].won).toBe(0);
  });

  it('saneamento: lixo sai, fase apagada sai e o progresso recua', () => {
    for (const v of [null, 'x', {}, [null, { id: 'w9' }, { id: 'x1' }]]) expect(saneWorlds(v)).toEqual([]);
    const got = saneWorlds([{ id: 'w1', name: 7, levels: ['a', 'gone', 'c', 3], won: 3 }, { id: 'w1', levels: [] }], (u) => u !== 'gone');
    expect(got).toEqual([{ id: 'w1', name: 'Mundo 1', levels: ['a', 'c'], won: 2 }]);
    expect(saneWorlds([{ id: 'w2', levels: ['a'], won: 99 }])[0].won).toBe(1);
  });

  it('abre em ordem; partida anda, grava o progresso e termina', () => {
    const w: MakerWorld = { id: 'w1', name: 'M', levels: ['a', 'b', 'c'], won: 0 };
    mem.list = [w];
    expect(worldOpen(w, 0)).toBe(true);
    expect(worldOpen(w, 1)).toBe(false);
    expect(worldBegin(w, 1)).toBeNull();
    worldBegin(w, 0);
    expect(worldCurrent()).toBe('a');
    expect(worldLine()).toEqual({ name: 'M', at: 1, of: 3 });
    expect(worldWin(store)).toEqual({ next: 'b', done: false });
    expect(mem.list[0].won).toBe(1);
    expect(worldWin(store)).toEqual({ next: 'c', done: false });
    expect(worldWin(store)).toEqual({ next: null, done: true });
    expect(worldDone(mem.list[0])).toBe(true);
    expect(worldCurrent()).toBeNull();
    expect(worldTakeResult()).toEqual({ id: 'w1', name: 'M', done: true, reached: 3 });
    expect(worldTakeResult()).toBeNull();
  });

  it('rejogar uma fase já vencida não mexe no progresso; sair encerra', () => {
    mem.list = [{ id: 'w1', name: 'M', levels: ['a', 'b', 'c'], won: 2 }];
    worldBegin(mem.list[0], 0);
    worldWin(store);
    expect(mem.list[0].won).toBe(2);
    worldEnd();
    expect(worldCurrent()).toBeNull();
    expect(worldTakeResult()).toEqual({ id: 'w1', name: 'M', done: false, reached: 1 });
  });
});

describe('mundos guardados (O1)', () => {
  const ls = new Map<string, string>();
  beforeEach(() => {
    ls.clear();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => void ls.set(k, v), removeItem: (k: string) => void ls.delete(k) },
    };
  });

  it('texto corrompido vai para .bak e não é apagado pela próxima gravação', async () => {
    const { WORLDS_BAK, WORLDS_KEY, readWorlds, writeWorlds } = await import('./worlds');
    ls.set(WORLDS_KEY, '[{"id":"w1","levels":["a"');
    expect(readWorlds()).toEqual([]);
    expect(ls.get(WORLDS_BAK)).toBe('[{"id":"w1","levels":["a"');
    expect(writeWorlds(worldAdd([], 'Novo')!.list)).toBe(true);
    expect(ls.get(WORLDS_BAK)).toBe('[{"id":"w1","levels":["a"');
  });

  it('fase guardada à parte (exists verdadeiro) não sai do mundo', async () => {
    const { WORLDS_KEY, readWorlds, writeWorlds } = await import('./worlds');
    ls.set(WORLDS_KEY, JSON.stringify([{ id: 'w1', name: 'M', levels: ['a', 'b'], won: 2 }]));
    const held = new Set(['b']);
    const list = readWorlds((u) => u === 'a' || held.has(u));
    expect(list[0]).toMatchObject({ levels: ['a', 'b'], won: 2 });
    writeWorlds(list);
    expect(JSON.parse(ls.get(WORLDS_KEY)!)[0].levels).toEqual(['a', 'b']);
  });
});
