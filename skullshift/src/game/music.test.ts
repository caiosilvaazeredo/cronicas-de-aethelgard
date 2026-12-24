import { describe, expect, it, vi } from 'vitest';

// O módulo de música só toca som no navegador; aqui testamos só a composição (notas).
vi.mock('smplr', () => ({ Soundfont: class {} }));
vi.mock('./settings', () => ({ audio: () => null, settings: () => ({ master: 8, music: 6, sfx: 8 }) }));

const { __composeForTest, __duckPlan } = await import('./music');

// O menu é um dueto (ocarina e violão), sem piano: fica de fora dos testes do piano.
const TRACKS = ['world', 'mare', 'pradaria', 'forja', 'minas', 'ceu', 'versus', 'memory'] as const;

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
