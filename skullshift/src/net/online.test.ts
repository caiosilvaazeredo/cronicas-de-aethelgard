import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

// O document do Node de teste não tem ouvintes: os da aba escondida e do pagehide não fazem nada aqui.
const g = globalThis as unknown as { document: Record<string, unknown>; window: Record<string, unknown> };
for (const o of [g.document, g.window]) if (o) for (const k of ['addEventListener', 'removeEventListener']) o[k] ??= () => {};

const { bindOnline, currentOnline, leaveOnline, leaveTarget } = await import('./online');
const { OnlineMatch } = await import('./match');
type Link = import('./peer').Link;

/** Ligação de mentira (uma ponta só): guarda o que sai. */
function link(): Link & { sent: string[] } {
  const sent: string[] = [];
  return { sent, send: (d) => sent.push(d), sendCtrl: (d) => sent.push(d), onMessage: () => {}, onClose: () => {}, close: () => {} };
}
function fakeScene() {
  const started: Array<{ key: string; data?: object }> = [];
  return { started, scene: { start: (key: string, data?: object) => started.push({ key, data }) } };
}

describe('saída do online volta ao lugar certo (V2)', () => {
  it('coop vai ao mapa do coop; Versus à tela do online; sem partida, ao menu', () => {
    expect(leaveTarget('coop')).toEqual({ key: 'coop', data: { stage: 'map' } });
    expect(leaveTarget('versus')).toEqual({ key: 'online', data: { ended: true } });
    expect(leaveTarget(null)).toEqual({ key: 'menu', data: { stage: 'modes' } });
  });

  it('leaveOnline sem destino escolhe pelo modo da partida ativa, avisa o amigo e fecha a sala', () => {
    const l = link();
    const m = new OnlineMatch(l, 0, '', { pingEveryMs: 0 });
    let closed = 0;
    bindOnline({} as never, m, { close: async () => void closed++ });
    // Sem partida começada, a sala diz o modo: coop.
    m.sendRoom({ mode: 'coop', coop: { level: 'coop_1', diff: 'easy' } });
    expect(currentOnline()).toBe(m);
    const s = fakeScene();
    leaveOnline(s as never);
    expect(s.started).toEqual([{ key: 'coop', data: { stage: 'map' } }]);
    expect(l.sent.some((d) => d.includes('"t":"bye"'))).toBe(true);
    expect(closed).toBe(1);
    expect(currentOnline()).toBeNull();
  });

  it('Versus: vai à tela do online com "a sala acabou"', () => {
    const m = new OnlineMatch(link(), 0, '', { pingEveryMs: 0 });
    bindOnline({} as never, m);
    const s = fakeScene();
    leaveOnline(s as never);
    expect(s.started[0]).toEqual({ key: 'online', data: { ended: true } });
  });
});

describe('nome do amigo (MPJ3-01)', () => {
  it('o padrão vira "Jogador N" do lugar dele; nome escolhido fica', async () => {
    const { onlinePeerName } = await import('./online');
    const m = new OnlineMatch(link(), 0, '', { pingEveryMs: 0 });
    expect(onlinePeerName(m)).toBe('Jogador 2');
    m.peerName = 'Bia';
    expect(onlinePeerName(m)).toBe('Bia');
    expect(onlinePeerName(null)).toBe('');
  });
});
