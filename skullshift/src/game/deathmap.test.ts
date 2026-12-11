import { describe, expect, it } from 'vitest';
import { DeathLog } from './deathmap';

const mem = () => {
  let v: string | null = null;
  return { get: () => v, set: (x: string) => void (v = x) };
};

describe('mapa de mortes', () => {
  it('guarda e lê de volta', () => {
    const st = mem();
    new DeathLog(st).add('a', 100.4, 500, 'water');
    expect(new DeathLog(st).of('a')).toEqual([[100, 500, 'water']]);
  });

  it('relatório: fase com mais mortes primeiro, trechos quentes e causas', () => {
    const log = new DeathLog(mem());
    for (let i = 0; i < 5; i++) log.add('dura', 700 + i, 400, 'fall');
    log.add('dura', 2000, 400, 'hit');
    log.add('facil', 10, 400, 'hit');
    const r = log.report();
    expect(r[0].level).toBe('dura');
    expect(r[0].total).toBe(6);
    expect(r[0].causes).toEqual({ fall: 5, hit: 1 });
    expect(r[0].hot[0]).toEqual({ from: 640, to: 960, n: 5 });
  });

  it('a ordem não depende de qual fase morreu primeiro; trechos empatados vêm na ordem da fase', () => {
    const log = new DeathLog(mem());
    log.add('facil', 10, 400, 'hit');
    for (const x of [2000, 2010, 700, 710]) log.add('dura', x, 400, 'fall');
    const r = log.report();
    expect(r.map((x) => x.level)).toEqual(['dura', 'facil']);
    expect(r[0].hot.map((h) => h.from)).toEqual([640, 1920]);
  });

  it('limita as mortes guardadas por fase (as mais novas ficam)', () => {
    const log = new DeathLog(mem());
    for (let i = 0; i < 350; i++) log.add('a', i, 0, 'hit');
    expect(log.of('a').length).toBe(300);
    expect(log.of('a')[0][0]).toBe(50);
  });

  it('dados estragados não quebram', () => {
    expect(new DeathLog({ get: () => 'x{', set: () => {} }).report()).toEqual([]);
  });

  it('guardado com tipo errado: só as mortes de verdade ficam, e dá para anotar mais', () => {
    let saved = '';
    const log = new DeathLog({ get: () => '{"a":5,"b":[[1,2,"fall"],"x",[3,null,"fall"]],"c":null}', set: (v) => (saved = v) });
    expect(log.of('b')).toEqual([[1, 2, 'fall']]);
    expect(() => log.add('a', 10, 20, 'fall')).not.toThrow();
    expect(() => log.report()).not.toThrow();
    expect(JSON.parse(saved).a).toEqual([[10, 20, 'fall']]);
    expect(() => new DeathLog({ get: () => '[1,2]', set: () => {} }).add('a', 1, 1, 'fall')).not.toThrow();
  });
});
