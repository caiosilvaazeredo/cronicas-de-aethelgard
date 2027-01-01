/**
 * As regras do Firebase (firebase/database.rules.json) e o código da sala precisam falar a mesma
 * língua: o mesmo alfabeto do código e os mesmos campos da sala. O que cada regra deixa ou nega é conferido no
 * emulador do Firebase por scripts/online/regras.cjs.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CODE_ALPHABET, makeCode, ROOM_TTL_MS } from '../net/room';
import { SeededRng } from '../net/rng';
import { GAME_BUILD } from '../net/version';

const rules = JSON.parse(readFileSync(new URL('../../firebase/database.rules.json', import.meta.url), 'utf8'));
const room = rules.rules.rooms.$code;
const codeRe = new RegExp((room['.validate'] as string).match(/\$code\.matches\(\/(.+?)\/\)/)![1]);

describe('regras do Firebase', () => {
  it('aceitam exatamente as letras do código da sala', () => {
    for (let c = 33; c < 127; c++) {
      const ch = String.fromCharCode(c);
      expect(codeRe.test(ch.repeat(5)), ch).toBe(CODE_ALPHABET.includes(ch));
    }
    const r = new SeededRng(7);
    for (let i = 0; i < 500; i++) expect(codeRe.test(makeCode(r))).toBe(true);
    expect(codeRe.test('ABCD')).toBe(false);
    expect(codeRe.test('ABCDEF')).toBe(false);
  });

  it('têm uma regra para cada campo da sala e recusam campo a mais', () => {
    for (const k of ['host', 'guest', 'seed', 'version', 'at']) expect(room.info[k], k).toBeDefined();
    expect(room.$other['.validate']).toBe(false);
    expect(room.info.$other['.validate']).toBe(false);
    expect(room.sig.$other['.validate']).toBe(false);
  });

  it('ninguém lista as salas, e quem só tem o código não lê a sinalização', () => {
    expect(rules.rules['.read']).toBe(false);
    expect(rules.rules.rooms['.read']).toBeUndefined();
    expect(room['.read']).toBeUndefined();
    expect(room.sig['.read']).toContain('info/guest');
  });

  it('a validade da sala é a mesma no jogo e nas regras', () => {
    const times = [...JSON.stringify(rules.rules.rooms).matchAll(/now - (\d+)/g)].map((m) => +m[1]);
    expect(times).toContain(ROOM_TTL_MS);
    // O convite vale 2 h (quem criou renova enquanto espera); o resto segue a validade da sala.
    expect(new Set(times)).toEqual(new Set([ROOM_TTL_MS, 2 * 3600 * 1000]));
  });

  it('a denúncia vale 24 h e as regras limitam a uma por minuto', () => {
    expect(JSON.stringify(rules.rules.reports)).toContain('now - 86400000');
    expect(rules.rules.reportRate.$uid['.write']).toContain('now - 60000');
    expect(rules.rules.reports['.read']).toBeUndefined();
    expect(rules.rules['.read']).toBeFalsy();
  });

  it('a versão do jogo cabe no limite da regra (40 letras)', () => {
    expect(new Date().toISOString().slice(0, 16).length).toBeLessThanOrEqual(40);
    expect(GAME_BUILD.length).toBeLessThanOrEqual(40);
  });
});
