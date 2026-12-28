import { describe, expect, it } from 'vitest';
import { attemptsToWin, chargeSlack, chargeHazardF, fightOnce, jumpArc, AVERAGE, REPRESS_F } from './coopbalance';
import { TROLL } from './coopboss';

// Faixa de equilíbrio do Troll do Vau (MECANICAS §6.1). Se uma mudança no troll tirar daqui, recalibre e
// atualize a tabela do MECANICAS junto.
describe('equilíbrio do Troll do Vau (dupla média simulada)', () => {
  it('Fácil: ~2–3 tentativas; Padrão: ~4', () => {
    const easy = attemptsToWin('easy', 40);
    const normal = attemptsToWin('normal', 40);
    expect(easy.mean).toBeGreaterThanOrEqual(1.7);
    expect(easy.mean).toBeLessThanOrEqual(3.2);
    expect(normal.mean).toBeGreaterThanOrEqual(3);
    expect(normal.mean).toBeLessThanOrEqual(5.2);
    expect(normal.mean).toBeGreaterThan(easy.mean);
  }, 60000);

  it('determinístico: mesma semente, mesma luta', () => {
    expect(fightOnce('easy', AVERAGE, 42)).toEqual(fightOnce('easy', AVERAGE, 42));
  });

  // B1 (REVISAO v1.1): a simulação usa a física de pulo do jogo, com o corte do 1º pulo (cutJumpVy).
  it('pulo duplo da simulação = o do jogo (pico, corte, folga na investida)', () => {
    // Segurado até o alto e 2º no alto: ~190 px (o máximo do jogo). Soltar logo corta o 1º pulo.
    expect(Math.max(...jumpArc(22, 23))).toBeCloseTo(190, 0);
    expect(Math.max(...jumpArc(6, 9))).toBeLessThan(TROLL.chargeH);
    // A investida acerta só da testa encostar até o centro passar: 6 quadros.
    expect(chargeHazardF()).toBe(6);
    // chargeH 160 (v1.2): robô do testador (solta com vy > −230 e aperta o 2º já) ±6–7 f; dupla média (segura 16 f)
    // ±8–9 f; toque rápido de 10 f ±2 f (com 170 não passava). Menos de ~9 f ainda não passa.
    expect(TROLL.chargeH).toBe(160);
    expect(chargeSlack(14, 15).n).toBe(14);
    expect(chargeSlack(AVERAGE.hold, AVERAGE.hold + REPRESS_F).n).toBe(18);
    expect(chargeSlack(10, 13).n).toBe(5);
    expect(chargeSlack(10, 13, 170).n).toBe(0);
    expect(chargeSlack(8, 11).n).toBe(0);
  });
});
