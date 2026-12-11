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
  it('número fora do que o menu deixa escolher volta ao padrão', () => {
    const bad = clean({ brightness: 0, shake: -3, master: 11, textSpeed: 9, touchSize: 1.5, resolution: 5, bestOf: 4, music: 2 });
    expect(bad.brightness).toBe(DEFAULTS.brightness);
    expect(bad.shake).toBe(DEFAULTS.shake);
    expect(bad.master).toBe(DEFAULTS.master);
    expect(bad.textSpeed).toBe(DEFAULTS.textSpeed);
    expect(bad.touchSize).toBe(DEFAULTS.touchSize);
    expect(bad.resolution).toBe(DEFAULTS.resolution);
    expect(bad.bestOf).toBe(DEFAULTS.bestOf);
    expect(bad.music).toBe(2);
    // As pontas de cada faixa valem.
    const ok = clean({ brightness: 5, shake: 0, touchOpacity: 2, textSpeed: 3, resolution: 4, houseStyle: 0, bestOf: 1 });
    expect([ok.brightness, ok.shake, ok.touchOpacity, ok.textSpeed, ok.resolution, ok.houseStyle, ok.bestOf]).toEqual([5, 0, 2, 3, 4, 0, 1]);
    expect(clean({ bestOf: 5 }).bestOf).toBe(5);
  });

  it('os valores padrão passam na própria limpeza', () => {
    expect(clean(DEFAULTS)).toEqual(DEFAULTS);
  });
});
