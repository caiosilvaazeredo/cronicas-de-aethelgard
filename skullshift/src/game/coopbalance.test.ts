import { describe, expect, it } from 'vitest';
import { attemptsToWin, fightOnce, AVERAGE } from './coopbalance';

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
});
