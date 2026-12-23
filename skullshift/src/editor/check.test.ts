/**
 * Verificador de fase do editor: um caso pequeno montado à mão para cada regra (N1 do plano).
 */
import { describe, expect, it } from 'vitest';
import { canJump, checkLevel } from './check';
import { listElements } from './model';

/* eslint-disable @typescript-eslint/no-explicit-any */
const lvl = (screens: any[], more: Record<string, unknown> = {}): any => ({ id: 't', storyStart: [0, 1], versusStart: [0, 10], screens, ...more });
const run = (def: any) => checkLevel(def, listElements(def)).problems;
const has = (def: any, level: string, part: string) => run(def).some((p) => p.level === level && p.msg.includes(part));

describe('pulo (mesmos números do jogo)', () => {
  it('parede de 3 blocos sobe com pulo duplo; de 4 não', () => {
    expect(canJump(0, 3 * 64)).toBe(true);
    expect(canJump(0, 4 * 64)).toBe(false);
  });
  it('vão de 4 blocos passa; de 10 não', () => {
    expect(canJump(4 * 64, 0)).toBe(true);
    expect(canJump(10 * 64, 0)).toBe(false);
  });
  it('escalando, só o que está colado (até um tile de distância) sobe qualquer altura', () => {
    expect(canJump(60, 1000, 0, { climb: true })).toBe(true);
    expect(canJump(100, 1000, 0, { climb: true })).toBe(false);
  });
  it('mola ou escada levam até a altura delas', () => {
    expect(canJump(100, 300, 380)).toBe(true);
    expect(canJump(100, 400, 380)).toBe(false);
  });
});

describe('regras do verificador', () => {
  it('fase reta e simples: nenhum erro nem aviso', () => {
    const p = run(lvl([{ segments: [[0, 20, 0]] }, { segments: [[0, 20, 0]] }]));
    expect(p.filter((x) => x.level !== 'dica')).toEqual([]);
  });
  it('1) vão largo demais: o fim não é alcançável', () => {
    expect(has(lvl([{ segments: [[0, 5, 0]] }, { segments: [[10, 10, 0]] }]), 'erro', 'não é alcançável')).toBe(true);
  });
  it('1) plataforma alta demais fica fora de alcance', () => {
    expect(has(lvl([{ segments: [[0, 20, 0]], floats: [[8, 3, 7]] }]), 'aviso', 'fora de alcance')).toBe(true);
  });
  it('1) o vento sobe até 5 blocos de altura, não mais', () => {
    const w = (h: number) => lvl([{ segments: [[0, 20, 0]], floats: [[10, 3, h]] }], { winds: [[0, 8, 2]] });
    expect(has(w(4), 'aviso', 'fora de alcance')).toBe(false);
    expect(has(w(7), 'aviso', 'fora de alcance')).toBe(true);
  });
  it('1) aranha escala parede de chão alto, mas não sobe até plataforma solta no ar', () => {
    const spider = { trial: { char: 'spider' } };
    // Paredão de 8 blocos logo depois do início: só escalando.
    const wall = lvl([{ segments: [[0, 8, 0], [8, 12, 8]] }], spider);
    expect(has(wall, 'erro', 'não é alcançável')).toBe(false);
    expect(has(lvl([{ segments: [[0, 8, 0], [8, 12, 8]] }]), 'erro', 'não é alcançável')).toBe(true);
    // Plataforma a 9 blocos de altura no meio do ar: escalar não ajuda.
    expect(has(lvl([{ segments: [[0, 20, 0]], floats: [[10, 2, 9]] }], spider), 'aviso', 'fora de alcance')).toBe(true);
  });
  it('2) início em cima de buraco', () => {
    expect(has(lvl([{ segments: [[5, 15, 0]] }]), 'erro', 'buraco')).toBe(true);
  });
  it('3) inimigo em cima de buraco cai; enfeite só ganha dica', () => {
    const d = lvl([{ segments: [[0, 8, 0], [11, 9, 0]], enemies: [[9, 'goblin']], deco: [[10, 'tree']] }]);
    expect(has(d, 'aviso', 'Inimigo em cima de um buraco')).toBe(true);
    expect(has(d, 'dica', 'Enfeite em cima de um buraco')).toBe(true);
  });
  it('4) item enterrado no chão', () => {
    expect(has(lvl([{ segments: [[0, 20, 3]], storyItems: [[8, 'bone', 1]] }]), 'aviso', 'dentro do chão')).toBe(true);
  });
  it('5) quebra-cabeça sem chave ou sem porta', () => {
    const d = lvl([{ segments: [[0, 20, 0]] }], { puzzle: { key: [0, 5, 0], door: [0, 15, 0], gifts: [[0, 2, 0], [0, 3, 0], [0, 4, 0]] } });
    const els = listElements(d);
    expect(checkLevel(d, els).problems.filter((x) => x.level === 'erro')).toEqual([]);
    const noKey = checkLevel(d, els.filter((e) => e.kind !== 'key')).problems;
    const noDoor = checkLevel(d, els.filter((e) => e.kind !== 'door')).problems;
    expect(noKey.some((x) => x.level === 'erro' && x.msg.includes('Falta a chave'))).toBe(true);
    expect(noDoor.some((x) => x.level === 'erro' && x.msg.includes('Falta a porta'))).toBe(true);
  });
  it('6) casa assombrada: porta para lugar que não existe, e nenhuma saída', () => {
    const d = lvl([{ segments: [[0, 20, 0]] }], { haunt: { doors: [{ screen: 0, tile: 5, h: 0, id: 'a', to: 'z' }], key: [0, 8, 0] } });
    expect(has(d, 'erro', '"z", que não existe')).toBe(true);
    expect(has(d, 'aviso', 'Nenhuma porta é a saída')).toBe(true);
  });
  it('7) fase de limpar o cenário com cenário sem inimigos', () => {
    expect(has(lvl([{ segments: [[0, 20, 0]] }], { clearToAdvance: true }), 'dica', 'sem inimigos')).toBe(true);
  });
  it('8) dois elementos iguais no mesmo lugar', () => {
    expect(has(lvl([{ segments: [[0, 20, 0]], enemies: [[9, 'goblin'], [9, 'goblin']] }]), 'dica', 'iguais no mesmo lugar')).toBe(true);
  });
  it('9) mais de 8 inimigos num cenário', () => {
    const enemies = Array.from({ length: 9 }, (_, i) => [2 + i * 2, 'goblin']);
    expect(has(lvl([{ segments: [[0, 20, 0]], enemies }]), 'dica', 'com 9 inimigos')).toBe(true);
  });
  it('10) gatilho com alvo fora da fase', () => {
    const t = (dx: number) => lvl([{ segments: [[0, 20, 0]] }, { segments: [[0, 20, 0]] }], { triggers: [{ screen: 1, tile: 5, h: 0, n: 2, a: 'foes', dx, th: 0, e: ['goblin'] }] });
    expect(has(t(4), 'aviso', 'alvo fora da fase')).toBe(false);
    expect(has(t(30), 'aviso', 'alvo fora da fase')).toBe(true);
    expect(has(t(-30), 'aviso', 'alvo fora da fase')).toBe(true);
  });
  it('10) portão antes da zona fecha o caminho; depois dela, não', () => {
    const t = (dx: number) => lvl([{ segments: [[0, 20, 0]] }], { triggers: [{ screen: 0, tile: 8, h: 0, n: 2, a: 'gate', dx, th: 0, w: 3 }] });
    expect(has(t(-3), 'aviso', 'Portão fecha o caminho')).toBe(true);
    expect(has(t(4), 'aviso', 'Portão fecha o caminho')).toBe(false);
    // Placa não tem alvo: nenhum aviso.
    const s = lvl([{ segments: [[0, 20, 0]] }], { triggers: [{ screen: 0, tile: 8, h: 0, n: 2, a: 'sign', t: 'Oi' }] });
    expect(run(s).some((p) => p.msg.includes('Gatilho') || p.msg.includes('Portão'))).toBe(false);
  });
  it('10) ponte de gatilho conta como caminho por cima do vão', () => {
    const gap = (more: Record<string, unknown> = {}) => lvl([{ segments: [[0, 5, 0], [14, 6, 0]] }], more);
    expect(has(gap(), 'erro', 'não é alcançável')).toBe(true);
    const br = gap({ triggers: [{ screen: 0, tile: 2, h: 0, n: 2, a: 'bridge', dx: 3, th: 0, w: 9 }] });
    expect(has(br, 'erro', 'não é alcançável')).toBe(false);
  });
  it('erros vêm antes dos avisos, e avisos antes das dicas', () => {
    const enemies = Array.from({ length: 9 }, (_, i) => [2 + i * 2, 'goblin']);
    const p = run(lvl([{ segments: [[5, 15, 0]], enemies, floats: [[8, 3, 7]] }]));
    const rank = { erro: 0, aviso: 1, dica: 2 } as const;
    for (let i = 1; i < p.length; i++) expect(rank[p[i - 1].level]).toBeLessThanOrEqual(rank[p[i].level]);
  });
});
