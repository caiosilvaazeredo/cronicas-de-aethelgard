import './setup-node';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanName, defaultName, nameModes, playerName, setNameMode, steamName, tempName } from '../game/names';

type W = { skullshiftSteam?: { personaName?: string } };
const win = window as unknown as W;

afterEach(() => {
  delete win.skullshiftSteam;
  setNameMode(0, 'default', '');
  setNameMode(1, 'default', '');
});

describe('nomes dos jogadores', () => {
  it('limpa o nome: sem quebra de linha, sem invisíveis, até 12 letras', () => {
    expect(cleanName('  Ana\nMaria\t ')).toBe('Ana Maria');
    expect(cleanName('a​\u0000b')).toBe('a b');
    expect(cleanName('X'.repeat(40))).toHaveLength(12);
    expect(cleanName(undefined)).toBe('');
    expect(cleanName(7)).toBe('');
  });

  it('nunca corta um emoji ao meio', () => {
    const n = cleanName('abcdefghijk😀😀');
    expect(n).toBe('abcdefghijk😀');
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(n)).toBe(false);
  });

  it('nome temporário vale só se tiver letra; vazio volta ao padrão', () => {
    setNameMode(0, 'temp', '   ');
    expect(playerName(0)).toBe(defaultName(0));
    setNameMode(0, 'temp', ' Bia\n');
    expect(tempName(0)).toBe('Bia');
    expect(playerName(0)).toBe('Bia');
    expect(playerName(1)).toBe('Jogador 2');
  });

  it('trocar o modo sem nome novo guarda o nome digitado antes', () => {
    setNameMode(1, 'temp', 'Rafa');
    setNameMode(1, 'default');
    expect(playerName(1)).toBe('Jogador 2');
    setNameMode(1, 'temp');
    expect(playerName(1)).toBe('Rafa');
  });

  it('Steam: opção só aparece com conta, e o nome vem limpo', () => {
    expect(nameModes()).toEqual(['default', 'temp']);
    expect(steamName()).toBeNull();
    win.skullshiftSteam = { personaName: 'Caveira😀Muito Comprida' };
    expect(nameModes()).toEqual(['default', 'steam', 'temp']);
    expect(steamName()).toBe('Caveira😀Muit');
    setNameMode(0, 'steam');
    expect(playerName(0)).toBe('Caveira😀Muit');
    win.skullshiftSteam = { personaName: '​\n' };
    expect(steamName()).toBeNull();
    expect(playerName(0)).toBe('Jogador 1');
  });
});
