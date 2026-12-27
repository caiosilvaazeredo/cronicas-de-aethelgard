import { describe, expect, it } from 'vitest';
import { BOB_PERIOD, dcos, dsin, easeInOut, triBob } from './detmath';

/** Os 32 pontos do vetor guardado (de −12,6 a 11,4, passando pelos quatro quartos de volta). */
const XS = Array.from({ length: 32 }, (_, i) => (i - 16) * 0.7853 + i * i * 0.013);
/**
 * [dsin(x), dcos(x)] de cada ponto, gerados uma vez e guardados aqui: qualquer motor (V8, JavaScriptCore)
 * tem que dar exatamente estes 64 números. Se mudar um bit, o online entre navegadores diferentes divergiria.
 */
const GOLDEN = [0.0015706137134334347,0.9999987665855209,0.7172659613939274,0.6967992554560701,0.9985759308374128,-0.0533489489324264,0.6187275386066071,-0.7856055954569765,-0.2076558497206446,-0.9782019464691359,-0.8963548995655708,-0.4433372215501058,-0.8920290299546296,0.45197810482628714,-0.14698027362344918,0.9891394235220593,0.7398082557235075,0.6728176012669359,0.9642258681021626,-0.2650820161254676,0.26693126536814693,-0.963715569843495,-0.709009527943709,-0.7051986221786164,-0.9548635252810919,0.29704485866156255,-0.1582321604338495,0.9874019360951172,0.8290463079102938,0.5591799297032608,0.842492083140419,-0.538708708868791,-0.18532968271001377,-0.9826764008087076,-0.9855697090973954,-0.16927004610850474,-0.4799391064002644,0.8773018006452529,0.6930521403988327,0.7208872410319558,0.8836385525715111,-0.46816973929594113,-0.2325726556804116,-0.9725790249780539,-0.99996616901822,0.008225619674205296,-0.19108815912784538,0.9815728783135721,0.9334915949019943,0.35859927779195194,0.49276394510661986,-0.8701630238628539,-0.8034317066038095,-0.595396876605223,-0.6700348196540797,0.7423295299577126,0.6932895517369888,0.7206589205065561,0.7507842758348704,-0.6605473448859094,-0.6465484277479563,-0.7628728557674842,-0.7579999365045514,0.652254509136712];

describe('seno e cosseno determinísticos (detmath)', () => {
  it('batem exatamente com o vetor guardado (64 valores)', () => {
    expect(GOLDEN).toHaveLength(64);
    XS.forEach((x, i) => {
      expect(dsin(x), `dsin(${x})`).toBe(GOLDEN[2 * i]);
      expect(dcos(x), `dcos(${x})`).toBe(GOLDEN[2 * i + 1]);
    });
  });

  it('erram menos de 1e-6 contra Math.sin/Math.cos (de −2000 a 2000)', () => {
    let worst = 0;
    for (let x = -2000; x < 2000; x += 0.0371) worst = Math.max(worst, Math.abs(dsin(x) - Math.sin(x)), Math.abs(dcos(x) - Math.cos(x)));
    expect(worst).toBeLessThan(1e-6);
  });

  it('pontos exatos: sen 0 = 0, cos 0 = 1; a curva da maré vai de 0 a 1 e passa por 0,5 no meio', () => {
    expect(dsin(0)).toBe(0);
    expect(dcos(0)).toBe(1);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(-3)).toBe(0);
    expect(easeInOut(7)).toBe(1);
    expect(Math.abs(easeInOut(0.5) - 0.5)).toBeLessThan(1e-9);
    for (let v = 0; v <= 1; v += 0.01) expect(Math.abs(easeInOut(v) - (0.5 - 0.5 * Math.cos(Math.PI * v)))).toBeLessThan(1e-6);
  });

  it('balanço do caixote: inteiro de −2 a 2, período de 188 quadros, passa por todos os valores', () => {
    const seen = new Set<number>();
    for (let f = -400; f < 800; f++) {
      const b = triBob(f);
      expect(Number.isInteger(b)).toBe(true);
      expect(b).toBeGreaterThanOrEqual(-2);
      expect(b).toBeLessThanOrEqual(2);
      expect(triBob(f + BOB_PERIOD)).toBe(b);
      seen.add(b);
    }
    expect([...seen].sort()).toEqual([-1, -2, 0, 1, 2].sort());
  });
});
