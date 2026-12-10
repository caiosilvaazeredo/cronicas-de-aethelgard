import { describe, expect, it } from 'vitest';
import { editableOf, listElements, writeElements, applyEditable } from './model';
import { clearScreen, columns, copyEls, decodeLevel, deleteScreen, encodeLevel, inRect, insertScreen, moveMany, paintGround, pasteEls, removeMany, swapScreens } from './tools';
import { canJump, checkLevel } from './check';

const def = () => ({
  id: 't',
  name: 'Teste',
  theme: 'shore',
  tiles: 'tilemap',
  storyStart: [0, 2] as [number, number],
  versusStart: [5, 14] as [number, number],
  screens: [
    { segments: [[0, 20]], floats: [[5, 3, 3]], enemies: [[10, 'goblin']], storyItems: [[8, 'bone', 2]], sign: [4, 'Olá'] },
    { segments: [[0, 8, 0], [11, 9, 2]] },
    { segments: [[0, 20]] },
  ],
});

describe('seleção e grupo', () => {
  it('seleciona por retângulo e move o grupo junto', () => {
    const d = def();
    const els = listElements(d);
    const ids = inRect(els, 4, 12, 0, 4).filter((id) => els.find((e) => e.id === id)!.kind !== 'seg');
    expect(ids.length).toBeGreaterThanOrEqual(3);
    const out = writeElements(d, moveMany(d, els, ids, 2, 0));
    expect(out.screens[0].enemies).toEqual([[12, 'goblin']]);
    expect(out.screens[0].floats).toEqual([[7, 3, 3]]);
  });
  it('apaga em grupo, menos o início', () => {
    const d = def();
    const els = listElements(d);
    const out = removeMany(els, els.map((e) => e.id));
    expect(out.map((e) => e.kind)).toEqual(['start', 'vstart', 'vstart']);
  });
  it('copia e cola em outro cenário', () => {
    const d = def();
    const els = listElements(d);
    const ids = els.filter((e) => e.kind === 'enemy' || e.kind === 'float').map((e) => e.id);
    const r = pasteEls(d, els, copyEls(els, ids), 45, 0);
    expect(r.ids.length).toBe(2);
    const out = writeElements(d, r.els);
    expect(out.screens[2].floats).toEqual([[5, 3, 3]]);
    expect(out.screens[2].enemies).toEqual([[10, 'goblin']]);
  });
  it('placa colada num cenário que já tem placa fica de fora', () => {
    const d = def();
    const els = listElements(d);
    const sign = els.find((e) => e.kind === 'sign')!;
    expect(pasteEls(d, els, copyEls(els, [sign.id]), 10).ids).toEqual([]);
  });
});

describe('pincel de chão', () => {
  it('pinta um degrau e abre um buraco, refazendo os trechos', () => {
    const d = def();
    let els = listElements(d);
    els = paintGround(els, 2, 5, 7, 2);
    els = paintGround(els, 2, 12, 13, null);
    expect(columns(els, 2).slice(4, 15)).toEqual([0, 2, 2, 2, 0, 0, 0, 0, null, null, 0]);
    expect(writeElements(d, els).screens[2].segments).toEqual([[0, 5], [5, 3, 2], [8, 4], [14, 6]]);
  });
  it('sem mudança, devolve a mesma lista', () => {
    const els = listElements(def());
    expect(paintGround(els, 0, 3, 3, 0)).toBe(els);
  });
});

describe('cenários', () => {
  it('insere um cenário vazio e empurra os de depois', () => {
    const d = def();
    const r = insertScreen(d, listElements(d), 1);
    const out = writeElements(r.def, r.els);
    expect(out.screens.length).toBe(4);
    expect(out.screens[1].segments).toEqual([[0, 20]]);
    expect(out.screens[2].segments).toEqual([[0, 8, 0], [11, 9, 2]]);
  });
  it('duplica um cenário', () => {
    const d = def();
    const r = insertScreen(d, listElements(d), 1, 0);
    const out = writeElements(r.def, r.els);
    expect(out.screens[1].enemies).toEqual([[10, 'goblin']]);
    expect(out.screens[1].sign).toEqual([4, 'Olá']);
  });
  it('apaga um cenário (mínimo 3) e troca dois de lugar', () => {
    const d = def();
    expect(deleteScreen(d, listElements(d), 1)).toBeNull();
    const ins = insertScreen(d, listElements(d), 3);
    const del = deleteScreen(ins.def, ins.els, 0)!;
    const out = writeElements(del.def, del.els);
    expect(out.screens.length).toBe(3);
    expect(out.storyStart).toEqual([0, 2]);
    const sw = writeElements(d, swapScreens(d, listElements(d), 0, 1)!);
    expect(sw.screens[1].enemies).toEqual([[10, 'goblin']]);
  });
  it('esvazia um cenário', () => {
    const d = def();
    const out = writeElements(d, clearScreen(listElements(d), 0));
    expect(out.screens[0].enemies).toEqual([]);
    expect(out.screens[0].segments).toEqual([[0, 20]]);
  });
});

describe('propriedades da fase', () => {
  it('nome, tema e regras vão e voltam', () => {
    const d = def() as Record<string, unknown>;
    const ed = editableOf(d);
    ed.props = { ...ed.props, name: 'Nova', clearToAdvance: true, tiles: 'tiles_cave' };
    applyEditable(d, ed);
    expect(d.name).toBe('Nova');
    expect(d.clearToAdvance).toBe(true);
    expect(d.tiles).toBe('tiles_cave');
    ed.props.clearToAdvance = false;
    applyEditable(d, ed);
    expect('clearToAdvance' in d).toBe(false);
  });
});

describe('código de compartilhamento', () => {
  it('codifica e decodifica uma fase', async () => {
    const d = def();
    const code = await encodeLevel('t', editableOf(d));
    expect(code.startsWith('SKS1-')).toBe(true);
    const back = await decodeLevel(code);
    expect(back?.id).toBe('t');
    expect(back?.ed.screens[0].enemies).toEqual([[10, 'goblin']]);
    expect(await decodeLevel('lixo')).toBeNull();
  });

  it('código que descomprime em algo enorme (bomba) é recusado sem travar', async () => {
    // 64 MB de espaços numa fase válida: comprime para poucos KB.
    const big = new TextEncoder().encode(JSON.stringify({ id: 't', ed: { screens: [{ segments: [] }], pad: ' '.repeat(64 << 20) } }));
    const z = new Uint8Array(await new Response(new Blob([big]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let s = '';
    for (const b of z) s += String.fromCharCode(b);
    const code = 'SKS1-' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(code.length).toBeLessThan(200_000);
    expect(await decodeLevel(code)).toBeNull();
  });

  it('código com base64 quebrado ou JSON sem fase é recusado', async () => {
    expect(await decodeLevel('SKS1-!!!')).toBeNull();
    expect(await decodeLevel('SKS1-')).toBeNull();
    const z = new Uint8Array(await new Response(new Blob([new TextEncoder().encode('[1,2]')]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    expect(await decodeLevel('SKS1-' + btoa(String.fromCharCode(...z)))).toBeNull();
  });
});

describe('verificador', () => {
  it('pulo: 3 tiles de buraco sim, 2 de altura sim, 12 de buraco não', () => {
    expect(canJump(3 * 64, 0)).toBe(true);
    expect(canJump(64, 2 * 64)).toBe(true);
    expect(canJump(12 * 64, 0)).toBe(false);
  });
  it('fase boa não tem erro', () => {
    const d = def();
    const { problems } = checkLevel(d, listElements(d));
    expect(problems.filter((p) => p.level === 'erro')).toEqual([]);
  });
  it('buraco grande demais: o fim não é alcançável', () => {
    const d = def();
    d.screens[1].segments = [[0, 2, 0]];
    d.screens[2].segments = [[10, 10]];
    const { problems } = checkLevel(d, listElements(d));
    expect(problems.some((p) => p.level === 'erro' && p.msg.includes('fim da fase'))).toBe(true);
  });
  it('inimigo em cima de buraco e início no vazio', () => {
    const d = def();
    d.screens[0].segments = [[5, 15]];
    (d.screens[0].enemies as unknown[]).push([1, 'bear']);
    const { problems } = checkLevel(d, listElements(d));
    expect(problems.some((p) => p.msg.includes('início'))).toBe(true);
    expect(problems.some((p) => p.msg.includes('Inimigo em cima'))).toBe(true);
  });
  it('plataforma alta demais fica marcada como fora de alcance', () => {
    const d = def();
    d.screens[2].floats = [[8, 2, 8]];
    const { unreachable } = checkLevel(d, listElements(d));
    expect(unreachable.size).toBe(1);
  });
});
