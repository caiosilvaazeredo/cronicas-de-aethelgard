import { describe, expect, it } from 'vitest';
import { FixedStepper, Pacer, STEP_MS } from './stepper';

describe('relógio de passo fixo', () => {
  it('60 passos por segundo, seja qual for a taxa de quadros da tela', () => {
    for (const fps of [30, 60, 144, 47]) {
      const s = new FixedStepper();
      let steps = 0;
      for (let i = 0; i < fps * 10; i++) steps += s.advance(1000 / fps, () => true);
      expect(Math.abs(steps - 600)).toBeLessThanOrEqual(1);
    }
  });

  it('esperando a rede: não acumula atraso para despejar depois', () => {
    const s = new FixedStepper();
    let ok = false;
    for (let i = 0; i < 60; i++) s.advance(16.7, () => ok);
    ok = true;
    expect(s.advance(16.7, () => ok)).toBeLessThanOrEqual(2);
  });

  it('aba parada por muito tempo não dispara centenas de passos', () => {
    const s = new FixedStepper();
    expect(s.advance(5000, () => true)).toBeLessThanOrEqual(8);
  });

  it('o passo é de 1/60 s', () => {
    expect(STEP_MS).toBeCloseTo(1000 / 60);
  });
});

describe('ritmo: quem está adiantado espera um passinho', () => {
  it('desvio pequeno (menos de 1 quadro): nunca espera', () => {
    const p = new Pacer();
    for (let i = 0; i < 100; i++) expect(p.shouldWait(0.5)).toBe(false);
  });
  it('adiantado: espera de vez em quando, não sempre (sem travar)', () => {
    const p = new Pacer(6);
    let waits = 0;
    for (let i = 0; i < 60; i++) if (p.shouldWait(2)) waits++;
    expect(waits).toBeGreaterThanOrEqual(8);
    expect(waits).toBeLessThanOrEqual(10);
  });
  it('com every=6, espera exatamente no 6º passo de cada 6', () => {
    const p = new Pacer(6);
    const at = Array.from({ length: 18 }, (_, i) => (p.shouldWait(2) ? i + 1 : 0)).filter(Boolean);
    expect(at).toEqual([6, 12, 18]);
  });
  it('atrasado (desvio negativo): nunca espera', () => {
    const p = new Pacer();
    for (let i = 0; i < 100; i++) expect(p.shouldWait(-3)).toBe(false);
  });
});

describe('ritmo com o desvio suavizado (V5)', () => {
  it('desvio que vai e volta (−2/+2, um pacote atrasado): nenhuma pausa', () => {
    const p = new Pacer(6, 0.1);
    let waits = 0;
    for (let i = 0; i < 600; i++) if (p.shouldWait(i % 2 ? 2 : -2)) waits++;
    expect(waits).toBe(0);
  });
  it('desvio fixo de 2: pausa', () => {
    const p = new Pacer(6, 0.1);
    let waits = 0;
    for (let i = 0; i < 120; i++) if (p.shouldWait(2)) waits++;
    expect(waits).toBeGreaterThanOrEqual(15);
  });
});
