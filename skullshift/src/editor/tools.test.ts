import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
import { editableOf, listElements, writeElements, applyEditable } from './model';
import { clearScreen, columns, copyEls, decodeLevel, decodeLevelWhy, deleteScreen, encodeLevel, inRect, insertScreen, moveMany, paintGround, paletteToggleFav, paletteTop, paletteUse, pasteEls, removeMany, sanePalette, swapScreens } from './tools';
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

describe('selo do código (OR2-01)', () => {
  const B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  const B64 = `ABCDEFGHIJKLMNOPQRSTUVWXYZ${B36.slice(10)}${B36.slice(0, 10)}-_`;

  it('600 trocas de uma letra no código de caravan: nenhuma abre uma fase diferente', async () => {
    const { LEVELS } = await import('../game/level');
    const d = (LEVELS as unknown as Array<Record<string, unknown>>).find((x) => x.id === 'caravan')!;
    const ed = editableOf(d);
    const want = JSON.stringify(ed);
    const code = await encodeLevel('caravan', ed);
    expect(code).toMatch(/^SKS1-[A-Za-z0-9_-]+\.[0-9a-z]{1,7}$/);
    // Gerador fixo (as trocas são as mesmas a cada execução).
    let r = 12345;
    const next = () => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 2 ** 32);
    const dot = code.lastIndexOf('.');
    let wrong = 0;
    let typo = 0;
    for (let i = 0; i < 600; i++) {
      const at = 5 + Math.floor(next() * (code.length - 5));
      const was = code[at];
      if (at === dot) continue;
      // No corpo, outra letra do base64; no selo, outra letra de base 36.
      const abc = at > dot ? B36 : B64;
      let c = was;
      while (c === was) c = abc[Math.floor(next() * abc.length)];
      const got = await decodeLevelWhy(code.slice(0, at) + c + code.slice(at + 1));
      if (got.ok && JSON.stringify(got.ed) !== want) wrong++;
      if (!got.ok && got.why === 'typo') typo++;
    }
    expect(wrong).toBe(0);
    expect(typo).toBeGreaterThan(500);
  });

  it('código antigo (sem selo) continua abrindo; o jogo antigo lê o código novo', async () => {
    const ed = editableOf(def());
    const code = await encodeLevel('t', ed);
    const body = code.slice(0, code.lastIndexOf('.'));
    expect(await decodeLevelWhy(body)).toMatchObject({ ok: true, id: 't', sealed: false });
    expect(await decodeLevelWhy(`olha: ${code} valeu`)).toMatchObject({ ok: true, sealed: true });
    // Selo cortado no meio ainda confere; selo trocado é "typo".
    expect(await decodeLevelWhy(code.slice(0, -2))).toMatchObject({ ok: true });
    expect(await decodeLevelWhy(`${body}.zzzzzzz`)).toEqual({ ok: false, why: 'typo' });
    // A leitura da versão anterior (`/^[A-Za-z0-9_-]*/` depois do prefixo) para no ponto: sobra só o corpo.
    expect('SKS1-' + /^[A-Za-z0-9_-]*/.exec(code.slice(5))![0]).toBe(body);
  });

  it('orçamento de tamanho (OR2-05a): toda fase do jogo, com o coop, cabe em 1 200 letras', async () => {
    const { LEVELS } = await import('../game/level');
    await import('../game/coopslot');
    const defs = (LEVELS as unknown as Array<Record<string, unknown>>).filter((x) => !x.dungeon);
    expect(defs.length).toBe(131);
    const big: string[] = [];
    for (const x of defs) {
      const n = (await encodeLevel(String(x.id), editableOf(x))).length;
      if (n > 1200) big.push(`${x.id}: ${n}`);
    }
    expect(big).toEqual([]);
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

describe('paleta: favoritas e recentes', () => {
  const empty = () => sanePalette(undefined);
  it('recentes no topo, sem repetir, até 9', () => {
    let st = empty();
    for (const k of ['seg', 'enemy:goblin', 'float', 'seg']) st = paletteUse(st, k);
    expect(st.recent).toEqual(['seg', 'float', 'enemy:goblin']);
    for (let i = 0; i < 12; i++) st = paletteUse(st, `deco:d${i}`);
    expect(st.recent).toHaveLength(9);
    expect(st.recent[0]).toBe('deco:d11');
  });
  it('favoritas vêm primeiro e não repetem nas recentes', () => {
    let st = empty();
    for (const k of ['a', 'b', 'c']) st = paletteUse(st, k);
    st = paletteToggleFav(st, 'b');
    expect(paletteTop(st)).toEqual(['b', 'c', 'a']);
    st = paletteToggleFav(st, 'b');
    expect(st.fav).toEqual([]);
    expect(paletteTop(st)).toEqual(['c', 'b', 'a']);
  });
  it('teto 9 na faixa e filtro do que a fase aceita', () => {
    let st = empty();
    for (let i = 0; i < 9; i++) st = paletteToggleFav(st, `f${i}`);
    st = paletteToggleFav(st, 'f9');
    expect(st.fav).toHaveLength(9);
    expect(st.fav[8]).toBe('f9');
    for (let i = 0; i < 5; i++) st = paletteUse(st, `r${i}`);
    expect(paletteTop(st)).toHaveLength(9);
    expect(paletteTop(st, (k) => k.startsWith('r'))).toEqual(['r4', 'r3', 'r2', 'r1', 'r0']);
  });
  it('lixo guardado vira vazio', () => {
    expect(sanePalette(null)).toEqual({ fav: [], recent: [] });
    expect(sanePalette('x')).toEqual({ fav: [], recent: [] });
    expect(sanePalette([1, 2])).toEqual({ fav: [], recent: [] });
    expect(sanePalette({ fav: [1, 'a', 'a', null, ''], recent: 'seg' })).toEqual({ fav: ['a'], recent: [] });
    expect(sanePalette({ recent: Array.from({ length: 20 }, (_, i) => `k${i}`) }).recent).toHaveLength(9);
  });
});
