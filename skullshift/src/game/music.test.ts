import { describe, expect, it, vi } from 'vitest';

// O módulo de música só toca som no navegador; aqui testamos só a composição (notas).
vi.mock('smplr', () => ({ Soundfont: class {} }));
vi.mock('./settings', () => ({ audio: () => null, settings: () => ({ master: 8, music: 6, sfx: 8 }) }));

const { __composeForTest } = await import('./music');

const TRACKS = ['menu', 'world', 'mare', 'pradaria', 'forja', 'minas', 'ceu', 'versus', 'memory'] as const;

describe('piano que canta junto com a melodia', () => {
  for (const t of TRACKS) {
    it(`${t}: o piano tem voz própria, abaixo da melodia, dentro das amostras`, () => {
      for (const alt of [false, true]) {
        const bars = __composeForTest(t, alt);
        let duet = 0;
        for (const b of bars) {
          const lead = b.events.filter((e) => e.lead && !e.layer);
          for (const p of b.events.filter((e) => e.inst === 'piano' && e.voice === 'duet')) {
            duet++;
            // Amostras do piano aparadas: Ré3 (50) a Dó#5 (73).
            expect(p.midi).toBeGreaterThanOrEqual(50);
            expect(p.midi).toBeLessThanOrEqual(73);
            // Soando junto com a flauta, fica pelo menos uma terça menor abaixo dela.
            for (const l of lead) if (l.at <= p.at + 0.01 && l.at + l.len > p.at + 0.01) expect(l.midi - p.midi).toBeGreaterThanOrEqual(3);
          }
        }
        expect(duet).toBeGreaterThan(bars.length * 1.5);
      }
    });
  }

  it('não é repetitivo: frases diferentes e vários jeitos de acompanhar (terças, eco, resposta, contrário)', () => {
    for (const t of TRACKS) {
      const bars = __composeForTest(t, false);
      const phrases = new Set<string>();
      const modes = new Set<string>();
      for (let i = 0; i < bars.length; i += 4) {
        const ev = bars.slice(i, i + 4).flatMap((b, k) => b.events.filter((e) => e.voice === 'duet').map((e) => `${k}:${e.at.toFixed(2)}:${e.midi}`));
        phrases.add(ev.join(','));
        bars.slice(i, i + 4).forEach((b) => b.mode && modes.add(b.mode));
      }
      expect(phrases.size).toBeGreaterThanOrEqual(6); // de 8 frases, no máximo 2 iguais
      expect(modes.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('a volta seguinte da música muda o piano', () => {
    const a = __composeForTest('world', false).flatMap((b) => b.events.filter((e) => e.voice === 'duet').map((e) => e.midi));
    const b = __composeForTest('world', true).flatMap((b) => b.events.filter((e) => e.voice === 'duet').map((e) => e.midi));
    expect(a.join()).not.toBe(b.join());
  });

  it('nos tempos fortes, o piano canta notas do acorde (soa como harmonia, não como erro)', () => {
    let strong = 0;
    let inChord = 0;
    for (const t of TRACKS) {
      for (const b of __composeForTest(t, false)) {
        for (const p of b.events.filter((e) => e.voice === 'duet' && Number.isInteger(e.at) && e.at % 2 === 0)) {
          strong++;
          if (b.chordPcs!.includes(p.midi % 12)) inChord++;
        }
      }
    }
    expect(inChord / strong).toBeGreaterThan(0.75);
  });
});
