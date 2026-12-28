import { describe, expect, it, vi } from 'vitest';

// O módulo de música só toca som no navegador; aqui testamos só a composição (notas).
vi.mock('smplr', () => ({ Soundfont: class {} }));
vi.mock('./settings', () => ({ audio: () => null, settings: () => ({ master: 8, music: 6, sfx: 8 }) }));

const { __composeForTest, __duckPlan } = await import('./music');

describe('tela inicial: dueto de ocarina e violão clássico dedilhado', () => {
  it('só ocarina e violão (sem piano nem harpa), em qualquer camada', () => {
    for (const alt of [false, true]) {
      const insts = new Set(__composeForTest('menu', alt).flatMap((b) => b.events.map((e) => e.inst)));
      expect([...insts].sort()).toEqual(['guitar', 'ocarina']);
    }
  });
  it('o violão dedilha (notas uma a uma, baixo no 1º tempo) em todo compasso', () => {
    for (const b of __composeForTest('menu')) {
      const g = b.events.filter((e) => e.inst === 'guitar' && !e.layer);
      expect(g.length).toBeGreaterThanOrEqual(5);
      const first = g.filter((e) => e.at < 0.2);
      expect(Math.min(...first.map((e) => e.midi))).toBe(Math.min(...g.map((e) => e.midi)));
      // dedilhado: na maioria dos instantes, uma nota só (não é rasgueado)
      const ats = new Set(g.map((e) => e.at.toFixed(2)));
      expect(ats.size).toBeGreaterThanOrEqual(g.length * 0.6);
    }
  });
  it('o violão fica abaixo da ocarina', () => {
    for (const b of __composeForTest('menu')) {
      for (const l of b.events.filter((e) => e.lead))
        for (const g of b.events.filter((e) => e.inst === 'guitar' && Math.abs(e.at - l.at) < 0.01)) expect(g.midi).toBeLessThan(l.midi);
    }
  });
});

describe('abaixamento da trilha (vinhetas e lampejo)', () => {
  it('um abaixamento curto não encurta nem sobe um maior em curso', () => {
    // memoryTheme (5,8 s a 0,35) e logo depois duckMusic(1500) a 0,3
    const a = __duckPlan(10, 5800, 0.35, 0, 1);
    const b = __duckPlan(10.01, 1500, 0.3, a.until, a.to);
    expect(b.until).toBeCloseTo(15.8, 5);
    expect(b.to).toBe(0.3);
  });
  it('depois que o abaixamento acabou, o novo vale sozinho', () => {
    const b = __duckPlan(20, 1500, 0.2, 15.8, 0.3);
    expect(b.until).toBeCloseTo(21.5, 5);
    expect(b.to).toBe(0.2);
  });
});
