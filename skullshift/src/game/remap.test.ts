import { describe, expect, it } from 'vitest';
import { PAD_DEFAULT, bind, keyName, merged } from './remap';

const base = { left: [65], right: [68], jump: [87, 32], attack: [70], guard: [81] };

describe('trocar botões', () => {
  it('tecla livre: só a ação muda; o resto segue o padrão', () => {
    const c = bind(base, undefined, 'attack', 74);
    expect(c).toEqual({ attack: [74] });
    expect(merged(base, c).jump).toEqual([87, 32]);
  });

  it('tecla de outra ação: as duas trocam', () => {
    const c = bind(base, undefined, 'attack', 81); // Q era da defesa
    expect(merged(base, c).attack).toEqual([81]);
    expect(merged(base, c).guard).toEqual([70]);
  });

  it('se a outra ação tinha mais teclas, só perde aquela', () => {
    const c = bind(base, undefined, 'attack', 32); // espaço era um dos pulos
    expect(merged(base, c).jump).toEqual([87]);
    expect(merged(base, c).attack).toEqual([32]);
  });

  it('voltar à tecla padrão tira a troca das configurações', () => {
    let c = bind(base, undefined, 'attack', 74);
    c = bind(base, c, 'attack', 70);
    expect(c).toEqual({});
  });

  it('controle: trocar pular e atacar', () => {
    const c = bind(PAD_DEFAULT, undefined, 'jump', 2);
    expect(merged(PAD_DEFAULT, c)).toMatchObject({ jump: [2], attack: [0] });
  });

  it('nomes das teclas', () => {
    expect(keyName(32)).toBe('ESPAÇO');
    expect(keyName(74)).toBe('J');
    expect(keyName(38)).toBe('↑');
    expect(keyName(97)).toBe('NUM 1');
    // Pontas de cada faixa: letras, números, teclado numérico e F1..F12.
    expect([65, 90, 48, 57, 96, 105, 112, 123].map(keyName)).toEqual(['A', 'Z', '0', '9', 'NUM 0', 'NUM 9', 'F1', 'F12']);
    expect(keyName(124)).toBe('#124');
    expect(keyName(9999)).toBe('#9999');
  });

  it('troca estragada nas configurações não muda nem quebra os controles', () => {
    const base = { jump: [32], attack: [74] };
    const bad = { jump: 5, attack: ['x'], left: [37] } as never;
    expect(merged(base, bad)).toEqual({ jump: [32], attack: [74], left: [37] });
    expect(() => bind(base, bad, 'jump' as never, 87)).not.toThrow();
  });

  it('pular e subir a escada dividem teclas: trocar uma não tira a tecla da outra', () => {
    // Padrão do teclado da história: W (87) e ↑ (38) pulam e sobem; espaço (32) só pula.
    const kb = { jump: [87, 38, 32], up: [87, 38], attack: [70] };
    // Pular só no W: o W continua subindo a escada.
    const a = bind(kb, undefined, 'jump', 87);
    expect(merged(kb, a)).toMatchObject({ jump: [87], up: [87, 38] });
    // Subir com o espaço: o espaço continua pulando.
    const b = bind(kb, undefined, 'up', 32);
    expect(merged(kb, b)).toMatchObject({ jump: [87, 38, 32], up: [32] });
    // Outra ação que pega o W tira o W das duas.
    const c = bind(kb, undefined, 'attack', 87);
    expect(merged(kb, c)).toMatchObject({ attack: [87], jump: [38, 32], up: [38] });
  });
});
