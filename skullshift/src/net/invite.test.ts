import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

const { inviteUrl, isDefaultName, parseInvite, seatDefault, seatNames } = await import('./invite');

describe('convite por link', () => {
  it('lê o código da sala do endereço (?sala=), aceitando minúsculas e espaços', () => {
    expect(parseInvite('?sala=ab3cd')).toBe('AB3CD');
    expect(parseInvite('?lang=pt-BR&sala= k7m2p ')).toBe('K7M2P');
  });
  it('ignora código inválido ou ausente', () => {
    expect(parseInvite('')).toBeNull();
    expect(parseInvite('?sala=abc')).toBeNull();
    expect(parseInvite('?sala=ab3cde')).toBeNull(); // código tem exatamente 5
    expect(parseInvite('?sala=AB1CD')).toBeNull(); // 1 não existe no alfabeto das salas
  });
  it('monta o link mantendo o endereço e os outros parâmetros', () => {
    expect(inviteUrl('https://jogo.com/skull/?lang=en', 'AB3CD')).toBe('https://jogo.com/skull/?lang=en&sala=AB3CD');
    expect(inviteUrl('https://jogo.com/?sala=XXXXX#a', 'AB3CD')).toBe('https://jogo.com/?sala=AB3CD');
  });
});

describe('nomes no placar online', () => {
  it('cada um aparece no seu lugar, nos dois aparelhos', () => {
    expect(seatNames(0, 'Ana', 'Bia')).toEqual(['Ana', 'Bia']);
    expect(seatNames(1, 'Bia', 'Ana')).toEqual(['Ana', 'Bia']);
  });
  it('nome padrão vira o do lugar, traduzido ("Jogador N"), para não ter dois iguais e nenhum "Player" no HUD', () => {
    expect(seatNames(0, 'Player 1', 'Player 1')).toEqual(['Jogador 1', 'Jogador 2']);
    expect(seatNames(1, 'Player 1', '')).toEqual(['Jogador 1', 'Jogador 2']);
    expect(seatNames(1, '', 'Jogador 1')).toEqual(['Jogador 1', 'Jogador 2']);
    expect(seatNames(0, '', '').join(' ')).not.toMatch(/Player/);
  });
  it('nome padrão em todas as telas: o mesmo texto do assento', () => {
    expect(seatDefault(1)).toBe('Jogador 2');
    expect(isDefaultName('  ')).toBe(true);
    expect(isDefaultName('Jogador 22')).toBe(false);
  });
});
