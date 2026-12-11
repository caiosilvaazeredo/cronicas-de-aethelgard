import { describe, expect, it } from 'vitest';
import { inviteUrl, parseInvite, seatNames } from './invite';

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
  it('nome padrão ("Player 1") vira o do lugar, para não ter dois "Player 1"', () => {
    expect(seatNames(0, 'Player 1', 'Player 1')).toEqual(['Player 1', 'Player 2']);
    expect(seatNames(1, 'Player 1', '')).toEqual(['Player 1', 'Player 2']);
  });
});
