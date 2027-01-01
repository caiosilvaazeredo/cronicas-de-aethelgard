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

describe('ouvintes da sala (TEC-12)', () => {
  it('os do bindOnline atravessam 10 partidas sem repetir, e a saída do amigo ainda fecha a sala', async () => {
    const { versusLevels } = await import('../game/level');
    let receive: (d: string) => void = () => {};
    const m = new OnlineMatch({ ...link(), onMessage: (cb) => void (receive = cb) }, 0, '', { pingEveryMs: 0 });
    const s = fakeScene();
    const game = { scene: { getScenes: () => [{ ...s, sys: { settings: { key: 'game' } } }] } };
    let closed = 0;
    bindOnline(game as never, m, { close: async () => void closed++ });
    const before = { ...m.listeners };
    // Peer antigo (sem protocolo no 'hello'): cada start começa na hora.
    for (let k = 0; k < 10; k++) m.start(versusLevels()[0], 4);
    expect(s.started.map((x) => x.key)).toEqual(Array(10).fill('loading'));
    expect(m.listeners).toEqual({ ...before, session: 1, game: 1 });
    expect(closed).toBe(0);
    receive('{"t":"bye"}');
    receive('{"t":"bye"}');
    expect(closed).toBe(1);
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

describe('regras iguais nos dois (AC-10)', () => {
  it('RULES_HASH muda quando a ficha de um personagem muda, e não com o nome', async () => {
    const { computeRules } = await import('./online');
    const { CHARS } = await import('../game/characters');
    const base = computeRules();
    expect(computeRules()).toBe(base);
    const { name, speed } = CHARS.skull;
    try {
      CHARS.skull.name = 'Skull';
      expect(computeRules()).toBe(base);
      CHARS.skull.speed = speed + 1;
      expect(computeRules()).not.toBe(base);
    } finally {
      Object.assign(CHARS.skull, { name, speed });
    }
  });

  it("o outro tem regras diferentes (ou não diz quais): a sala avisa 'versões diferentes' antes de começar", () => {
    for (const rules of [1, undefined]) {
      let receive: (d: string) => void = () => {};
      const l = link();
      const m = new OnlineMatch({ ...l, onMessage: (cb) => void (receive = cb) }, 0, '', { pingEveryMs: 0 });
      receive(JSON.stringify({ t: 'hello', name: 'x', v: 5, rules }));
      expect(m.leftReason).toBe('version');
      expect(l.sent.some((d) => d.includes('"why":"version"'))).toBe(true);
    }
  });
});
