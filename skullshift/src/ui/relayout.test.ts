import { beforeEach, describe, expect, it, vi } from 'vitest';
let curtain = false;
vi.mock('./transition', () => ({ transitioning: () => curtain }));
import { applyView, VIEW } from '../config';
import { relayoutAll, viewChanged, type Turns } from './relayout';

type Data = Record<string, unknown>;
/** Cena de mentira: restart() encerra, chama init e create, como o Phaser. */
function scene(key: string, status = 5, extra: Turns & { lastData?: object } = {}) {
  const on = new Map<string, Set<() => void>>();
  const once = new Set<() => void>();
  const emit = (e: string) => [...(on.get(e) ?? [])].forEach((f) => (once.has(f) && on.get(e)!.delete(f), f()));
  const s = {
    sys: { settings: { key, status, data: {} as Data } },
    events: {
      once: (e: string, f: () => void) => (once.add(f), void on.set(e, (on.get(e) ?? new Set()).add(f))),
      off: (e: string, f: () => void) => void on.get(e)?.delete(f),
    },
    emit,
    seen: [] as Data[],
    scene: {
      restart: (d: Data) => {
        emit('shutdown');
        s.sys.settings.data = d;
        s.seen.push({ ...d });
        if (s.lastData) s.lastData = d;
        s.sys.settings.status = 5;
        emit('create');
      },
    },
    ...extra,
  };
  return s;
}
type Fake = ReturnType<typeof scene>;
const turn = (...list: Fake[]) => relayoutAll({ scene: { getScenes: () => list } } as never, () => applyView({ portrait: true, h: 2770, pad: 118 }));

beforeEach(() => {
  curtain = false;
  applyView({ portrait: false, h: 720, pad: 0 });
});

describe('giro: toda cena se refaz', () => {
  it('reinicia com os dados de entrada, o que a pessoa escolheu e turned', () => {
    const s = scene('shop', 5, { lastData: { area: 'mare', sel: 0 }, keep: () => ({ sel: 3 }) });
    const first = s.sys.settings.data;
    expect(turn(s)).toBe(true);
    expect(s.seen).toEqual([{ area: 'mare', sel: 3, turned: true }]);
    expect(s.lastData).toEqual({ area: 'mare', sel: 3 });
    // A próxima visita sem dados não herda o giro.
    expect(s.sys.settings.data).toBe(first);
  });
  it('keep() null: nada muda, em cena nenhuma', () => {
    const a = scene('menu');
    const b = scene('dungeon', 5, { keep: () => null });
    expect(turn(a, b)).toBe(false);
    expect(VIEW.portrait).toBe(false);
    expect(a.seen).toEqual([]);
  });
  it('relayout() no lugar de reiniciar; a fase pausada se refaz na hora', () => {
    const relayout = vi.fn(() => expect(VIEW.portrait).toBe(true));
    const g = scene('game', 6, { relayout });
    const set = scene('settings');
    const ui = scene('ui', 6);
    turn(g, set, ui);
    expect(relayout).toHaveBeenCalledOnce();
    expect(set.seen).toHaveLength(1);
    expect(g.seen.concat(ui.seen)).toEqual([]);
  });
  it('outra cena pausada: só quando voltar, uma vez, e só se o tamanho mudou mesmo', () => {
    const m = scene('menu', 6);
    turn(m);
    turn(m);
    expect(m.seen).toEqual([]);
    m.sys.settings.status = 5;
    m.emit('resume');
    m.emit('resume');
    expect(m.seen).toHaveLength(1);
    const n = scene('menu', 6);
    turn(n); // já estava em pé
    n.sys.settings.status = 5;
    n.emit('resume');
    expect(n.seen).toEqual([]);
  });
  it('carregando: o create ainda vem e já nasce certo; cena parada não acorda', () => {
    const l = scene('map', 3);
    const off = scene('world', 8);
    expect(turn(l, off)).toBe(true);
    expect(l.seen.concat(off.seen)).toEqual([]);
  });
  it('sala online, partida e Oficina nunca reiniciam', () => {
    const list = ['online', 'game', 'maker'].map((k) => scene(k));
    turn(...list);
    expect(list.flatMap((s) => s.seen)).toEqual([]);
  });
  it('troca de tela em andamento: espera', () => {
    curtain = true;
    expect(turn(scene('menu'))).toBe(false);
    curtain = false;
    const out = Object.assign(scene('memory'), { cameras: { main: { fadeEffect: { isRunning: true, direction: true } } } });
    expect(turn(out)).toBe(false);
  });
});

it('a barra do navegador não refaz; girar, crescer e mudar de escala, sim', () => {
  const v = (portrait: boolean, h: number, k: number) => ({ portrait, h, k });
  expect(viewChanged(v(true, 2179, 0.305), v(true, 2265, 0.305))).toBe(false); // 390x664 ↔ 390x690
  expect(viewChanged(v(true, 2179, 0.305), v(true, 2429, 0.305))).toBe(true);
  expect(viewChanged(v(false, 720, 1), v(false, 720, 0.703))).toBe(true);
  expect(viewChanged(v(false, 720, 0.54), v(true, 2770, 0.305))).toBe(true);
});
