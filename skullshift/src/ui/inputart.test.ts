import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
const { DEFAULTS, setSetting } = await import('../game/settings');
const { setInputMode } = await import('./hotkey');
const { inputCodes, inputParts, keyLabel } = await import('./inputart');
const { KEY_LAYOUTS } = await import('../game/controls');
(document as unknown as { querySelector: () => null }).querySelector ??= () => null;
const labels = (...a: Parameters<typeof inputParts>) => (inputParts(...a) ?? []).flatMap((p) => ('label' in p ? [p.label] : []));

// O Phaser de mentira não tem códigos de tecla: aqui vão os de verdade.
Object.assign(KEY_LAYOUTS, {
  'kb-full': { left: [65, 37], right: [68, 39], jump: [87, 38, 32], guard: [81, 75], attack: [70, 74], pick: [69, 76], crouch: [83, 40], sprint: [16], reserve: [82, 9], up: [87, 38] },
  'kb-right': { left: [37], right: [39], jump: [38], guard: [16, 191, 98], attack: [13, 96], pick: [190, 97], crouch: [40], reserve: [188, 99], up: [38] },
});

beforeEach(() => {
  setInputMode('kb');
  setSetting('keys', DEFAULTS.keys);
  setSetting('pad', DEFAULTS.pad);
  setSetting('doubleTapSprint', true);
});

describe('tecla de cada ação', () => {
  it('padrão do teclado', () => {
    expect(labels('kb-full', 'walk')).toEqual(['A', 'D']);
    expect(labels('kb-full', 'jump')).toEqual(['ESPAÇO']);
    expect(labels('kb-right', 'walk')).toEqual(['◀', '▶']);
    expect(labels('kb-right', 'pick')).toEqual(['PONTO']);
    expect(labels('kb-right', 'drop')).toEqual(['VÍRGULA']);
    expect(labels('kb-right', 'reserve')).toEqual(['▼', 'PONTO', 'VÍRGULA']);
  });
  it('tecla trocada aparece, no teclado e no controle', () => {
    setSetting('keys', { 'kb-full': { attack: [17], jump: [101] } });
    setSetting('pad', { attack: [7] });
    expect(labels('kb-full', 'attack')).toEqual(['CTRL']);
    expect(labels('kb-full', 'counter')).toEqual(['CTRL']);
    expect(labels('kb-full', 'jump')).toEqual(['NUM 5']);
    expect(inputCodes('kb-full', 'attack')).toEqual([17]);
    expect(labels('pad0', 'attack')).toEqual(['RT']);
    expect(labels('pad0', 'jump')).toEqual(['A']);
  });
  it('Shift, ponto, vírgula, Ctrl e numérico têm nome', () => {
    expect([16, 190, 188, 17, 96].map(keyLabel)).toEqual(['SHIFT', 'PONTO', 'VÍRGULA', 'CTRL', 'NUM 0']);
  });
  it('CORRER some sem tecla própria e sem toque duplo', () => {
    expect(inputParts('kb-right', 'run')?.[0].k).toBe('twice');
    setSetting('doubleTapSprint', false);
    for (const d of ['kb-right', 'pad0', 'touch'] as const) expect(inputParts(d, 'run')).toBeNull();
    expect(labels('kb-full', 'run')).toEqual(['SHIFT']);
    expect(inputParts('gesture', 'run')).not.toBeNull();
    setSetting('keys', { 'kb-right': { sprint: [17] } });
    expect(labels('kb-right', 'run')).toEqual(['CTRL']);
  });
  it('gestos: mouse sem mão, toque sem mouse; o computador não tem tecla', () => {
    const kinds = () => (['walk', 'jump', 'attack', 'pick', 'guard', 'crouch', 'run', 'reserve', 'drop'] as const).flatMap((m) => inputParts('gesture', m)!.map((p) => p.k));
    expect(kinds()).toContain('mouse');
    expect(kinds()).not.toContain('hand');
    setInputMode('touch');
    expect(kinds()).toContain('hand');
    expect(kinds()).not.toContain('mouse');
    expect(inputParts('cpu', 'walk')).toBeNull();
    expect(inputCodes('gesture', 'walk')).toEqual([]);
  });
});
