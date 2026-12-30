/** O balão de fala não cobre nem fica embaixo do canto do HUD (avatar, vidas e RESERVA) no celular deitado. */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => ({ default: (await import('./phaser-stub')).default }));

describe('balão de fala e o canto do HUD', () => {
  it('desliza para a direita da RESERVA; sem lugar, desce; longe dela, não se mexe', async () => {
    const { dodgeCorner } = await import('../game/speech');
    // Celular 667x375, primeira fala do Xamã: o balão nascia por baixo da caixa.
    expect(dodgeCorner(215, 90, 470, 1280, 365, 145)).toEqual({ left: 365, top: 90 });
    expect(dodgeCorner(100, 90, 1000, 1280, 365, 145)).toEqual({ left: 100, top: 145 });
    expect(dodgeCorner(400, 90, 470, 1280, 365, 145)).toEqual({ left: 400, top: 90 });
    expect(dodgeCorner(100, 200, 470, 1280, 365, 145)).toEqual({ left: 100, top: 200 });
  });
});
