import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

const { clean, DEFAULTS } = await import('./settings');

describe('configurações lidas do navegador', () => {
  it('arquivo estragado volta ao padrão', () => {
    for (const v of [null, 1, 'x', [], [1, 2]]) expect(clean(v)).toEqual(DEFAULTS);
  });
  it('opção com tipo errado volta ao padrão; as boas ficam', () => {
    const s = clean({ music: 3, shake: 'muito', flashes: 0, keys: null, pad: [1], brightness: NaN, quips: false, extra: 1 });
    expect(s.music).toBe(3);
    expect(s.quips).toBe(false);
    expect(s.shake).toBe(DEFAULTS.shake);
    expect(s.flashes).toBe(DEFAULTS.flashes);
    expect(s.keys).toEqual({});
    expect(s.pad).toEqual({});
    expect(s.brightness).toBe(DEFAULTS.brightness);
    expect('extra' in s).toBe(false);
  });
  it('teclas trocadas pelo jogador continuam', () => {
    const keys = { 'kb-full': { jump: [32] } };
    expect(clean({ keys }).keys).toEqual(keys);
  });
});
