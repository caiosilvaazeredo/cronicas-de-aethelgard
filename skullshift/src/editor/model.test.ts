import { describe, expect, it } from 'vitest';
import { addElement, applyEdits, groundAtEl, editableOf, listElements, moveElement, pristineOf, removeElement, resizeElement, setField, writeElements } from './model';

const def = () => ({
  id: 'teste',
  storyStart: [0, 2] as [number, number],
  versusStart: [5, 14] as [number, number],
  screens: [
    { segments: [[0, 20]], floats: [[5, 3, 3]], enemies: [[10, 'goblin']], deco: [[3, 'tree']], storyItems: [[8, 'bone', 2]], sign: [4, 'Olá'] },
    { segments: [[0, 8, 0], [11, 9, 2]], hangers: [6] },
    { segments: [[0, 20]], versusItems: [[10, 'harpoon']] },
  ],
  puzzle: { key: [1, 15, 2], door: [2, 18, 0], gifts: [[0, 1, 0], [1, 2, 0], [2, 3, 0]], ladders: [[0, 6, 0, 3]] },
  boss: { kind: 'minotaur', arena: { segments: [[0, 20]], enemies: [] } },
});

describe('listElements / writeElements', () => {
  it('ida e volta sem mudar nada', () => {
    const d = def();
    const out = writeElements(d, listElements(d));
    expect(editableOf(out)).toEqual(editableOf(d));
  });
  it('acha chão, plataforma, inimigo, enfeite, item, placa, aranha, início e quebra-cabeça', () => {
    const kinds = new Set(listElements(def()).map((e) => e.kind));
    for (const k of ['seg', 'float', 'enemy', 'deco', 'story', 'versus', 'sign', 'hanger', 'start', 'vstart', 'key', 'door', 'gift', 'ladder']) expect(kinds.has(k as never)).toBe(true);
  });
  it('a arena do chefe é o cenário depois do último', () => {
    const els = listElements(def());
    expect(els.some((e) => e.kind === 'seg' && e.screen === 3)).toBe(true);
  });
});

describe('arrastar', () => {
  it('move um inimigo para outro cenário', () => {
    const d = def();
    const els = listElements(d);
    const gob = els.find((e) => e.kind === 'enemy')!;
    const out = writeElements(d, moveElement(d, els, gob.id, 20 + 7, 0));
    expect(out.screens[0].enemies).toEqual([]);
    expect(out.screens[1].enemies).toEqual([[7, 'goblin']]);
  });
  it('item com altura muda de altura; inimigo continua no chão', () => {
    const d = def();
    let els = listElements(d);
    const bone = els.find((e) => e.kind === 'story')!;
    els = moveElement(d, els, bone.id, 9, 4);
    expect(writeElements(d, els).screens[0].storyItems).toEqual([[9, 'bone', 4]]);
  });
  it('trecho não sai do cenário', () => {
    const d = def();
    const els = listElements(d);
    const f = els.find((e) => e.kind === 'float')!;
    const out = writeElements(d, moveElement(d, els, f.id, 19, 3));
    expect(out.screens[0].floats).toEqual([[17, 3, 3]]);
  });
  it('chão sem altura ganha altura quando sobe', () => {
    const d = def();
    const els = listElements(d);
    const s = els.find((e) => e.kind === 'seg' && e.screen === 0)!;
    const out = writeElements(d, moveElement(d, resizeElement(els, s.id, 0, 6), s.id, 0, 2));
    expect(out.screens[0].segments).toEqual([[0, 6, 2]]);
  });
  it('só uma placa por cenário', () => {
    const d = def();
    const { els, id } = addElement(d, listElements(d), 'sign', 5, 0, 'Outra');
    expect(id).toBe(-1);
    const r = addElement(d, els, 'sign', 25, 0, 'Outra');
    expect(writeElements(d, r.els).screens[1].sign).toEqual([5, 'Outra']);
  });
  it('quebra-cabeça: a chave muda de lugar', () => {
    const d = def();
    const els = listElements(d);
    const k = els.find((e) => e.kind === 'key')!;
    expect(writeElements(d, moveElement(d, els, k.id, 44, 1)).puzzle.key).toEqual([2, 4, 1]);
  });
});

describe('criar, apagar e mudar campos', () => {
  it('cria um inimigo arrastado da paleta', () => {
    const d = def();
    const { els } = addElement(d, listElements(d), 'enemy', 45, 0, 'shark');
    expect(writeElements(d, els).screens[2].enemies).toEqual([[5, 'shark']]);
  });
  it('cria aranha pendurada e plataforma', () => {
    const d = def();
    let { els } = addElement(d, listElements(d), 'hanger', 12, 0);
    ({ els } = addElement(d, els, 'float', 41, 4));
    const out = writeElements(d, els);
    expect(out.screens[0].hangers).toEqual([12]);
    expect(out.screens[2].floats).toEqual([[1, 3, 4]]);
  });
  it('apaga, mas o início da fase não some', () => {
    const d = def();
    const els = listElements(d);
    const start = els.find((e) => e.kind === 'start')!;
    expect(removeElement(els, start.id)).toBe(els);
    const deco = els.find((e) => e.kind === 'deco')!;
    expect(writeElements(d, removeElement(els, deco.id)).screens[0].deco).toEqual([]);
  });
  it('troca o tipo do inimigo e o texto da placa', () => {
    const d = def();
    let els = listElements(d);
    els = setField(els, els.find((e) => e.kind === 'enemy')!.id, 1, 'bear');
    els = setField(els, els.find((e) => e.kind === 'sign')!.id, 1, 'Oi');
    const out = writeElements(d, els);
    expect(out.screens[0].enemies).toEqual([[10, 'bear']]);
    expect(out.screens[0].sign).toEqual([4, 'Oi']);
  });
});

describe('guardar e aplicar', () => {
  it('aplica a edição na fase e lembra o original', () => {
    const d = def();
    const levels = [d];
    const ed = editableOf(d);
    ed.screens[0].enemies = [[2, 'troll']];
    ed.storyStart = [1, 3];
    applyEdits(levels, { teste: ed });
    expect(d.screens[0].enemies).toEqual([[2, 'troll']]);
    expect(d.storyStart).toEqual([1, 3]);
    expect(pristineOf('teste')!.screens[0].enemies).toEqual([[10, 'goblin']]);
  });
});

describe('groundAtEl', () => {
  it('altura do chão no tile, ou null num buraco', () => {
    const els = listElements(def());
    expect(groundAtEl(els, 1, 3)).toBe(0);
    expect(groundAtEl(els, 1, 9)).toBeNull();
    expect(groundAtEl(els, 1, 12)).toBe(2);
  });
});
