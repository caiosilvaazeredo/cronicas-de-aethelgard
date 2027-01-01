import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEATH_Y, FLOOR_Y, W } from '../config';
import type { CharId, ItemId } from './characters';
import type { Intent } from './controls';
import type { HitBox } from './Fighter';
import { BAL, BOSS_HP, COCOON_APART, COCOON_HOLD, COCOON_WARN, LIVES, PULL_F, RESPAWN_F, type CoopDifficulty } from './coop';
import { BOSS_ENTER_F, COOP_COCOON, COOP_KIT_DROP, CoopDirector, DROP_TTL, DROP_TTL_WATER, SOURCE_F, GAMEOVER_F, coopKit, MAX_STEPS, STEP_MS, WIN_F, levelSolidAt, toCoopInput, type CoopFighter, type CoopHost, type CoopSpeakerAt } from './coopscene';
import { TROLL, TrollSim, type BossPlayer } from './coopboss';
import { createBossCoop } from './coop';
import { COOP_BEATS, COOP_REVIVE_EARLY, COOP_REVIVE_LATE, type CoopLevelId } from '../data/coop';

vi.mock('./health', () => ({ storageFailed: () => undefined }));

class FakeF implements CoopFighter {
  onGround = true;
  invulnerable = false;
  alive = true;
  facing: 1 | -1 = 1;
  attackId = 0;
  hit: HitBox | null = null;
  shown = true;
  protectedMs = 0;
  def: { id: CharId; head: number };
  sprite = { y: 0, setVisible: () => undefined };
  body: CoopFighter['body'];
  constructor(
    readonly baseChar: CharId,
    public x: number,
    public feet: number,
  ) {
    this.def = { id: baseChar, head: 60 };
    const self = this;
    this.body = {
      width: 40,
      height: 60,
      velocity: { x: 0, y: 0 },
      setVelocityY(v: number) {
        self.body.velocity.y = v;
      },
      reset(x: number) {
        self.x = x;
      },
    };
  }
  protect(ms: number): void {
    this.protectedMs = Math.max(this.protectedMs, ms);
  }
  respawn(x: number, feet: number): void {
    this.alive = true;
    this.x = x;
    this.feet = feet;
    this.def = { id: this.baseChar, head: 60 };
  }
  activeHitBox(): HitBox | null {
    return this.hit;
  }
  setShown(v: boolean): void {
    this.shown = v;
  }
}

interface Log {
  goScreen: number[];
  items: Array<[number, ItemId, number]>;
  transforms: Array<[number, CharId]>;
  speak: Array<[CoopSpeakerAt, string]>;
  banners: string[];
  restarts: number;
  wins: number;
}

function setup(level: CoopLevelId = 'coop_1', diff: CoopDifficulty = 'normal', screens = 5) {
  const ps: FakeF[] = [];
  const log: Log = { goScreen: [], items: [], transforms: [], speak: [], banners: [], restarts: 0, wins: 0 };
  let screen = 0;
  let checkpoint = 100;
  let dir!: CoopDirector;
  /** Itens no chão (prazo em passos, como o host do coop) e itens que inimigos vivos soltam. */
  const field: Array<{ x: number; kind: ItemId; steps: number }> = [];
  const foes = new Set<ItemId>();
  const host: CoopHost = {
    players: () => ps,
    screen: () => screen,
    screenCount: () => screens,
    transitioning: () => false,
    goScreen: (n) => {
      screen = n;
      log.goScreen.push(n);
    },
    checkpointX: () => checkpoint,
    setCheckpointX: (x) => (checkpoint = x),
    groundY: () => FLOOR_Y,
    nearestGround: (x, _d, min = 48, max = screens * W - 48) => Math.max(min, Math.min(max, x)),
    solidAt: (_x, y) => y >= FLOOR_Y,
    deathY: () => DEATH_Y,
    tileX: (s, t) => s * W + t * 64 + 32,
    spawnPlayer: (_pi, char, x, feet) => {
      const f = new FakeF(char, x, feet);
      ps.push(f);
      return f;
    },
    transform: (pi, char) => {
      ps[pi].def = { id: char, head: 60 };
      log.transforms.push([pi, char]);
    },
    spawnItem: (x, kind, ttl) => {
      log.items.push([x, kind, ttl]);
      field.push({ x, kind, steps: Math.round(ttl / STEP_MS) });
    },
    tickItems: () => {
      for (const it of field) it.steps--;
      for (let i = field.length - 1; i >= 0; i--) if (field[i].steps <= 0) field.splice(i, 1);
    },
    formOnField: (kind) => foes.has(kind) || field.some((it) => it.kind === kind),
    hitPlayer: (pi) => {
      ps[pi].alive = false;
      dir.died(pi, 'hit');
    },
    popText: () => undefined,
    banner: (t) => log.banners.push(t),
    speak: (who, text) => log.speak.push([who, text]),
    restart: () => log.restarts++,
    win: () => log.wins++,
  };
  dir = new CoopDirector(host, { level, diff, save: false });
  dir.spawnPlayers();
  const setScreen = (n: number) => (screen = n);
  return { dir, ps, log, host, setScreen, field, foes };
}

const I = (o: Partial<Intent> = {}): Intent => ({ move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false, ...o });

/** Um passo com os comandos dados (os dois lidos sempre). */
function step(dir: CoopDirector, a: Partial<Intent> = {}, b: Partial<Intent> = {}) {
  dir.noteInput(0, I(a));
  dir.noteInput(1, I(b));
  return dir.step();
}

describe('CoopDirector: base', () => {
  it('cria Pico (goblin) e Bolota (gnome) nos tiles de início', () => {
    const { ps } = setup();
    expect(ps.map((p) => p.baseChar)).toEqual(['goblin', 'gnome']);
    expect(ps[1].x - ps[0].x).toBe(128);
  });

  it('passo fixo: acumula delta e roda no máximo MAX_STEPS por update', () => {
    const { dir } = setup();
    dir.tick(STEP_MS / 2);
    expect(dir.frame).toBe(0);
    dir.tick(STEP_MS / 2 + 0.01);
    expect(dir.frame).toBe(1);
    dir.tick(1000);
    expect(dir.frame).toBe(1 + MAX_STEPS);
    dir.tick(STEP_MS * 3 + 0.5);
    expect(dir.frame).toBe(4 + MAX_STEPS);
  });

  it('RESERVA apertada num quadro sem passo não se perde', () => {
    const { dir, ps } = setup();
    ps[0].def = { id: 'spider', head: 60 };
    dir.noteInput(0, I({ reserve: true }));
    dir.tick(1); // nenhum passo
    dir.noteInput(0, I());
    dir.noteInput(1, I());
    const ev = dir.tick(STEP_MS);
    expect(ev.some((e) => e.k === 'passThrow')).toBe(true);
  });

  it('toCoopInput: ATAQUE e PULAR contam segurando; direcional com zona morta', () => {
    expect(toCoopInput(I({ attackHeld: true, move: 0.2 }))).toEqual({ reserve: false, attack: true, jump: false, down: false, dirX: 0 });
    expect(toCoopInput(I({ jumpHeld: true, crouch: true, move: -1 }), true)).toEqual({ reserve: true, attack: false, jump: true, down: true, dirX: -1 });
  });

  it('levelSolidAt: chão maciço e prancha fina', () => {
    const lv = { segments: [[0, 5, 0]], floats: [[10, 2, 2]] };
    expect(levelSolidAt(lv, 100, FLOOR_Y + 50)).toBe(true);
    expect(levelSolidAt(lv, 100, FLOOR_Y - 5)).toBe(false);
    expect(levelSolidAt(lv, 10 * 64 + 5, FLOOR_Y - 128 + 10)).toBe(true);
    expect(levelSolidAt(lv, 10 * 64 + 5, FLOOR_Y - 128 + 40)).toBe(false);
  });
});

describe('CoopDirector: passe de forma', () => {
  it('lança (volta à base, rápido), voa e o parceiro pega a forma', () => {
    const { dir, ps, log } = setup();
    ps[0].def = { id: 'spider', head: 60 };
    step(dir, { reserve: true });
    expect(log.transforms[0]).toEqual([0, 'goblin']);
    expect(ps[0].protectedMs).toBeGreaterThan(0);
    for (let i = 0; i < 80 && ps[1].def.id !== 'spider'; i++) step(dir);
    expect(ps[1].def.id).toBe('spider');
    expect(dir.state.stats.passes).toBe(1);
    expect(log.items).toEqual([]);
  });

  it('quem já está em forma solta a antiga como item', () => {
    const { dir, ps, log } = setup();
    ps[0].def = { id: 'spider', head: 60 };
    ps[1].def = { id: 'lizard', head: 60 };
    step(dir, { reserve: true });
    for (let i = 0; i < 80 && ps[1].def.id !== 'spider'; i++) step(dir);
    expect(ps[1].def.id).toBe('spider');
    expect(log.items.map((i) => i[1])).toEqual(['crest']);
  });

  it('passe que cai vira item no chão', () => {
    const { dir, ps, log } = setup();
    ps[0].def = { id: 'spider', head: 60 };
    step(dir, { reserve: true });
    ps[1].x += 600; // o parceiro fugiu
    for (let i = 0; i < 120 && !log.items.length; i++) step(dir);
    expect(log.items[0][1]).toBe('web');
    expect(dir.state.stats.passDrops).toBe(1);
  });
});

describe('CoopDirector: fonte de forma contra trava (R3-02)', () => {
  it('coop_2 c2: passe do lagarto cai na água, boia e some; o leque volta em [2,1,1] 180 passos depois', () => {
    const { dir, ps, log, host, setScreen, field } = setup('coop_2');
    setScreen(2);
    host.groundY = (x) => (x > ps[0].x + 100 ? null : FLOOR_Y); // vau: água à frente de Pico
    ps[0].def = { id: 'lizard', head: 60 };
    step(dir, { reserve: true });
    ps[1].x += 600;
    let i = 0;
    for (; i < 200 && !log.items.length; i++) step(dir);
    expect(log.items).toHaveLength(1);
    expect(log.items[0][1]).toBe('crest');
    expect(log.items[0][2]).toBe(DROP_TTL_WATER);
    const src = host.tileX(2, 1);
    let gone = -1;
    let back = -1;
    for (let n = 0; n < 900 && back < 0; n++) {
      step(dir);
      if (gone < 0 && !field.length) gone = n;
      if (log.items.length > 1) back = n;
      // nunca enquanto o item boia
      if (gone < 0) expect(log.items).toHaveLength(1);
    }
    expect(Math.round(DROP_TTL_WATER / STEP_MS) - 1).toBe(gone);
    expect(back - gone).toBe(SOURCE_F - 1);
    expect(log.items[1]).toEqual([src, 'crest', DROP_TTL]);
  });

  it('coop_1 c1: a aranha some e a teia volta em [1,4,0]', () => {
    const { dir, ps, log, host, setScreen } = setup('coop_1');
    setScreen(1);
    ps[0].def = { id: 'spider', head: 60 };
    step(dir);
    ps[0].def = { id: 'goblin', head: 60 }; // perdeu a forma (balão estourou, portão...)
    for (let n = 0; n < SOURCE_F - 1; n++) step(dir);
    expect(log.items).toEqual([]);
    step(dir);
    expect(log.items).toEqual([[host.tileX(1, 4), 'web', DROP_TTL]]);
    // o item no chão segura a contagem
    for (let n = 0; n < SOURCE_F * 2; n++) step(dir);
    expect(log.items).toHaveLength(1);
  });

  it('começo da fase (forma nunca esteve com a dupla) ou inimigo vivo que solta o item: nada aparece', () => {
    const a = setup('coop_1');
    a.setScreen(1);
    for (let n = 0; n < 600; n++) step(a.dir);
    expect(a.log.items).toEqual([]);
    const b = setup('coop_1');
    b.setScreen(1);
    b.ps[0].def = { id: 'spider', head: 60 };
    step(b.dir);
    b.ps[0].def = { id: 'goblin', head: 60 };
    b.foes.add('web'); // outra aranha viva no cenário
    for (let n = 0; n < 600; n++) step(b.dir);
    expect(b.log.items).toEqual([]);
  });

  it('S4-9: o lagarto inimigo morre na água sem soltar o leque (ninguém pegou): o leque volta na fonte', () => {
    const { dir, log, host, setScreen, foes } = setup('coop_2');
    setScreen(2);
    foes.add('crest'); // lagarto vivo no cenário: nada aparece
    for (let n = 0; n < SOURCE_F * 2; n++) step(dir);
    expect(log.items).toEqual([]);
    foes.delete('crest'); // morreu na água, sem item
    for (let n = 0; n < SOURCE_F - 1; n++) step(dir);
    expect(log.items).toEqual([]);
    step(dir);
    expect(log.items).toEqual([[host.tileX(2, 1), 'crest', DROP_TTL]]);
  });

  it('dois diretores com as mesmas entradas: mesmo hash a cada passo (e o contador entra nele)', () => {
    const run = (lose: number) => {
      const { dir, ps, setScreen } = setup('coop_1');
      setScreen(1);
      ps[0].def = { id: 'spider', head: 60 };
      const out: number[] = [];
      for (let n = 0; n < 400; n++) {
        if (n === lose) ps[0].def = { id: 'goblin', head: 60 };
        step(dir);
        out.push(dir.hash());
      }
      return out;
    };
    expect(run(5)).toEqual(run(5));
    expect(run(5)).not.toEqual(run(6));
  });
});

describe('CoopDirector: balão, reanimar, volta', () => {
  it('morte vira balão; o parceiro segura ATAQUE perto e reanima no ponto do balão', () => {
    const { dir, ps } = setup();
    ps[1].x = ps[0].x + 20;
    ps[0].alive = false;
    dir.died(0, 'hit');
    step(dir);
    expect(dir.state.balloons[0]).toBeDefined();
    expect(ps[0].shown).toBe(false);
    // SEN5-12: perto do balão, já no 1º aperto; longe dele, o golpe sai normal.
    expect(dir.suppress(1)).toBe(true);
    const near = ps[1].x;
    ps[1].x = near + 400;
    expect(dir.suppress(1)).toBe(false);
    ps[1].x = near;
    const need = BAL.normal[1];
    for (let i = 0; i < need + 2 && !ps[0].alive; i++) {
      step(dir, {}, { attackHeld: true });
      if (i === 1) expect(dir.suppress(1)).toBe(true);
    }
    expect(ps[0].alive).toBe(true);
    expect(ps[0].shown).toBe(true);
    expect(dir.state.lives).toBe(LIVES.normal);
    expect(dir.state.stats.revives).toBe(1);
  });

  it('balão estoura: gasta 1 vida e volta atrás do parceiro depois de 72 passos', () => {
    const { dir, ps } = setup();
    ps[0].alive = false;
    dir.died(0, 'hit');
    step(dir);
    for (let i = 0; i < BAL.normal[0]; i++) step(dir);
    expect(dir.state.balloons[0]).toBeUndefined();
    expect(dir.state.lives).toBe(LIVES.normal - 1);
    for (let i = 0; i < RESPAWN_F && !ps[0].alive; i++) step(dir);
    expect(ps[0].alive).toBe(true);
    expect(ps[0].x).toBe(ps[1].x - 32);
  });

  it('morte na água: o balão fica no último chão firme, 48 px acima', () => {
    const { dir, ps } = setup();
    step(dir);
    const gx = ps[0].x;
    ps[0].onGround = false;
    ps[0].x += 200;
    ps[0].feet = DEATH_Y + 10;
    ps[0].alive = false;
    dir.died(0, 'water');
    step(dir);
    expect(dir.state.balloons[0]).toMatchObject({ x: gx, y: FLOOR_Y - 48 });
  });

  it('os dois caem: queda da dupla, uma vida, voltam no marco', () => {
    const { dir, ps, log } = setup();
    ps[0].alive = false;
    ps[1].alive = false;
    dir.died(0);
    dir.died(1);
    step(dir);
    expect(dir.state.stats.wipes).toBe(1);
    expect(dir.state.lives).toBe(LIVES.normal - 1);
    expect(log.speak.at(-1)?.[0]).toBe('both');
    for (let i = 0; i < RESPAWN_F; i++) step(dir);
    expect(ps.every((p) => p.alive)).toBe(true);
    expect(ps[0].x).toBe(Math.min(...[ps[0].x, ps[1].x]));
  });

  it('sem vidas: faixa "A dupla caiu" e recomeça a fase', () => {
    const { dir, ps, log } = setup('coop_1', 'hard');
    for (let k = 0; k < LIVES.hard; k++) {
      ps.forEach((p) => (p.alive = false));
      dir.died(0);
      dir.died(1);
      step(dir);
      if (k < LIVES.hard - 1) for (let i = 0; i < RESPAWN_F; i++) step(dir);
    }
    expect(log.banners).toContain('A dupla caiu');
    expect(dir.ended).toBe(true);
    for (let i = 0; i < GAMEOVER_F; i++) step(dir);
    expect(log.restarts).toBe(1);
  });
});

describe('CoopDirector: degrau e câmera', () => {
  it('degrau: quem cai na cabeça do parceiro sobe com −638', () => {
    const { dir, ps } = setup();
    ps[0].x = ps[1].x;
    ps[0].onGround = false;
    ps[0].body.velocity.y = 200;
    ps[0].feet = ps[1].feet - ps[1].body.height;
    step(dir);
    expect(ps[0].body.velocity.y).toBe(-638);
  });

  it('os dois na borda: a câmera avança na hora', () => {
    const { dir, ps, log } = setup();
    ps[0].x = W - 30;
    ps[1].x = W - 20;
    step(dir);
    expect(log.goScreen).toEqual([1]);
  });

  it('um só na borda: espera 4 s e puxa o atrasado para trás do parceiro', () => {
    const { dir, ps, log } = setup();
    ps[1].x = W - 20;
    for (let i = 0; i < PULL_F + 2 && !log.goScreen.length; i++) step(dir);
    expect(log.goScreen).toEqual([1]);
    expect(dir.state.stats.pulls[0]).toBe(1);
    expect(ps[0].x).toBe(ps[1].x - 32);
    // R3-06: a espera não usa a faixa grande; um balão só, sobre quem chegou (Bolota).
    expect(log.banners).toEqual([]);
    expect(log.speak.filter(([w]) => w === 1)).toHaveLength(1);
  });

  it('R3-06: espera com outro balão aberto não abre um segundo', () => {
    const { dir, ps, log } = setup();
    dir.updateBeats(); // fala da fase aberta
    const n = log.speak.length;
    ps[1].x = W - 20;
    for (let i = 0; i < 30; i++) step(dir);
    expect(log.speak).toHaveLength(n);
  });

  it('R3-06: vida perdida durante a espera da câmera não abre faixa (a da espera da HUD ocupa o lugar)', () => {
    const { dir, ps, log } = setup('coop_1');
    ps[0].alive = false;
    dir.died(0, 'hit');
    let waiting: boolean | undefined;
    for (let i = 0; i < BAL.normal[0] + 5 && waiting === undefined; i++) {
      if (i === BAL.normal[0] - 30) ps[1].x = W - 20; // Bolota chega na borda pouco antes do balão estourar
      const ev = step(dir);
      if (ev.some((e) => e.k === 'lifeLost')) waiting = dir.state.cam.waitFor !== undefined;
    }
    expect(waiting).toBe(true);
    expect(log.banners.filter((b) => b.startsWith('Vidas da dupla'))).toEqual([]);
  });

  it('R3-06: vida perdida na arena não abre faixa; fora dela, abre', () => {
    for (const [level, want] of [['coop_boss', 0], ['coop_1', 1]] as const) {
      const { dir, ps, log } = setup(level);
      ps[0].alive = false;
      dir.died(0, 'hit');
      for (let i = 0; i < BAL.normal[0] + 5; i++) step(dir);
      expect(log.banners.filter((b) => b.startsWith('Vidas da dupla'))).toHaveLength(want);
    }
  });

  it('ponto de dupla: a borda não conta enquanto os dois não passarem da linha de saída', () => {
    const { dir, ps, log, setScreen } = setup();
    setScreen(1); // coop_1 · cenário 1: paredão, linha de saída no tile 13
    ps[1].x = 2 * W - 20;
    ps[0].x = W + 5 * 64;
    for (let i = 0; i < PULL_F + 60; i++) step(dir);
    expect(log.goScreen).toEqual([]);
    ps[0].x = W + 14 * 64;
    for (let i = 0; i < PULL_F + 2 && !log.goScreen.length; i++) step(dir);
    expect(log.goScreen).toEqual([2]);
  });

  it('paredes invisíveis nas bordas do cenário; o último fica aberto à direita', () => {
    const { dir, ps, setScreen } = setup();
    ps[0].x = 5;
    ps[1].x = W + 100;
    dir.updateScreens();
    expect(ps[0].x).toBe(22);
    expect(ps[1].x).toBe(W - 22);
    setScreen(4);
    ps[0].x = 5 * W + 300;
    ps[1].x = 4 * W + 600;
    dir.updateScreens();
    expect(ps[0].x).toBe(5 * W + 300);
  });
});

describe('borda do cenário no meio do pulo duplo', () => {
  it('o corpo é medido de novo depois do reset (pés no lugar) e a subida continua', () => {
    const { dir, ps } = setup();
    const f = ps[0];
    f.feet = FLOOR_Y - 90;
    f.onGround = false;
    f.body.velocity.y = -420;
    // Como no Phaser com o sprite girado: o reset erra os pés e zera a velocidade.
    f.body.reset = (x) => ((f.x = x), (f.feet = FLOOR_Y + 142), (f.body.velocity.y = 0));
    f.body.updateFromGameObject = () => {
      f.feet = FLOOR_Y - 90;
      f.body.position = { x: f.x, y: 7 };
    };
    f.body.prevFrame = { x: 0, y: 149 };
    for (const [x, want] of [[W + 5, W - 22], [3, 22]]) {
      f.x = x;
      f.body.velocity.y = -420;
      dir.updateScreens();
      expect([f.x, f.feet, f.body.velocity.y]).toEqual([want, FLOOR_Y - 90, -420]);
      expect(f.body.prevFrame).toEqual(f.body.position); // nada a somar no sprite no fim do quadro
    }
  });
});

describe('CoopDirector: falas, vitória, determinismo', () => {
  it('falas da fase saem na ordem, Pico no P1 e Bolota no P2', () => {
    const { dir, log } = setup();
    dir.updateBeats();
    expect(log.speak[0][0]).toBe(0);
    for (let i = 0; i < 400; i++) {
      step(dir);
      dir.updateBeats();
    }
    expect(log.speak[1][0]).toBe(1);
  });

  it('vitória: espera a última fala e chama host.win uma vez', () => {
    const { dir, log } = setup();
    expect(dir.canFinish()).toBe(true);
    dir.win();
    dir.win();
    for (let i = 0; i < WIN_F + 5; i++) step(dir);
    expect(log.wins).toBe(1);
  });

  it('mesma fita de comandos → mesmo hash em todo passo', () => {
    const run = () => {
      const { dir, ps } = setup();
      ps[0].def = { id: 'spider', head: 60 };
      const out: number[] = [];
      for (let i = 0; i < 300; i++) {
        if (i === 40) {
          ps[1].alive = false;
          dir.died(1);
        }
        step(dir, { reserve: i % 50 === 0, move: i % 7 < 3 ? 1 : 0 }, { attackHeld: i % 3 === 0 });
        out.push(dir.hash());
      }
      return out;
    };
    expect(run()).toEqual(run());
  });
});

describe('falas com gatilho (C1/C5, rodada 4)', () => {
  /** Cada um fala com a própria voz: [Pico, Bolota]. */
  const LADO = ['A maré tá voltando! Joga a forma pra cá! Eu nado igual pedra!', 'A maré está voltando. Você aí, eu aqui. Me passa a forma. Agora.'];
  const PEGOU = ['Pegou? Pegou! Somos bons nisso. Não conta pra ninguém.', 'Um passe, um acerto. Somos bons nisso. Esse eu não anoto.'];
  const sem = (texts: string[], falas: string[]) => falas.forEach((f) => expect(texts).not.toContain(f));
  /** Roda passos até nenhum balão novo sair (as falas de chegada dos cenários 0–2 saem em fila). */
  const drain = (dir: CoopDirector, n = 1200) => {
    for (let i = 0; i < n; i++) {
      step(dir);
      dir.updateBeats();
    }
  };

  it("coop_2 c2: na chegada nenhuma das duas; 'split' sai de quem ficou para trás, 'pass' de quem jogou", () => {
    const { dir, ps, log, setScreen } = setup('coop_2');
    setScreen(2);
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 6 * 64;
    drain(dir);
    const texts = log.speak.map((l) => l[1]);
    sem(texts, LADO);
    sem(texts, PEGOU);
    expect(texts).toHaveLength(4); // as 4 falas de chegada dos cenários 0 e 1 (nenhuma do 2)
    // Pico (P1) vira lagarto e nada até o caixote 17; Bolota (P2) fica no 5: quem fica pede a forma.
    ps[0].x = 2 * W + 17 * 64;
    ps[1].x = 2 * W + 5 * 64;
    ps[0].def = { id: 'lizard', head: 60 };
    drain(dir, 60);
    expect(log.speak.at(-1)).toEqual([1, LADO[1]]);
    drain(dir, 400);
    // o passe: Pico joga, Bolota pega; "Pegou?" sai de quem jogou (Pico)
    ps[0].x = 2 * W + 7 * 64;
    step(dir, { reserve: true });
    for (let i = 0; i < 80 && ps[1].def.id !== 'lizard'; i++) step(dir);
    expect(ps[1].def.id).toBe('lizard');
    drain(dir, 400);
    expect(log.speak.filter((l) => PEGOU.includes(l[1]))).toEqual([[0, PEGOU[0]]]);
  });

  it('o falante relativo troca com a posição: Bolota na frente → Pico pede a forma', () => {
    const { dir, ps, log, setScreen } = setup('coop_2');
    setScreen(2);
    drain(dir);
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 17 * 64;
    ps[1].def = { id: 'lizard', head: 60 };
    drain(dir, 60);
    expect(log.speak.at(-1)).toEqual([0, LADO[0]]);
  });

  it("S4-11: separados sem forma na dupla (ou só quem ficou atrás em forma), 'split' não fala; o falante é o de agora", () => {
    const { dir, ps, log, setScreen } = setup('coop_2');
    setScreen(2);
    drain(dir);
    const n = log.speak.length;
    ps[0].x = 2 * W + 17 * 64;
    ps[1].x = 2 * W + 5 * 64;
    drain(dir, 200);
    ps[1].def = { id: 'lizard', head: 60 }; // a forma com quem ficou atrás: não pede a forma
    drain(dir, 200);
    expect(log.speak).toHaveLength(n);
    // trocam de lugar (a Bolota, lagarto, nadou à frente): quem pede é o Pico, que ficou atrás agora
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 17 * 64;
    drain(dir, 60);
    expect(log.speak.at(-1)).toEqual([0, LADO[0]]);
  });

  it('gatilho que não aconteceu no cenário é descartado ao sair dele; as falas do cenário 3 seguem', () => {
    const { dir, log, setScreen } = setup('coop_2');
    setScreen(2);
    drain(dir);
    setScreen(3);
    drain(dir);
    const texts = log.speak.map((l) => l[1]);
    sem(texts, LADO);
    sem(texts, PEGOU);
    expect(texts).toHaveLength(6); // 0, 1 e 3
  });
});

describe("gatilho 'apart' (R5-11)", () => {
  // Hoje nenhuma fase usa (em coop_3 o casulo tomou o lugar): falas de teste.
  const FICOU = 'fiquei';
  const VOLTO = 'volto';
  const COOP_3 = COOP_BEATS.coop_3;
  beforeEach(() => {
    COOP_BEATS.coop_3 = [[2, 'f', FICOU, 'apart'], [2, 'x', VOLTO, 'apart']];
    return () => void (COOP_BEATS.coop_3 = COOP_3);
  });
  const drain = (dir: CoopDirector, n = 1200) => {
    for (let i = 0; i < n; i++) {
      step(dir);
      dir.updateBeats();
    }
  };

  it('na chegada nenhuma das duas sai', () => {
    const { dir, ps, log, setScreen } = setup('coop_3');
    setScreen(2);
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 6 * 64;
    drain(dir);
    const texts = log.speak.map((l) => l[1]);
    expect(texts).not.toContain(FICOU);
    expect(texts).not.toContain(VOLTO);
  });

  it("separados sem forma: a do 'f' sai pela boca de quem ficou, e a do 'x' pela de quem foi na frente", () => {
    const { dir, ps, log, setScreen } = setup('coop_3');
    setScreen(2);
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 6 * 64;
    drain(dir);
    // Bolota (P2) vai na frente, sem forma; Pico (P1) fica.
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 17 * 64;
    drain(dir, 600);
    expect(log.speak.filter((l) => l[1] === FICOU)).toEqual([[0, FICOU]]);
    expect(log.speak.filter((l) => l[1] === VOLTO)).toEqual([[1, VOLTO]]);
  });

  it('sem separação até sair do cenário, as duas são descartadas', () => {
    const { dir, ps, log, setScreen } = setup('coop_3');
    setScreen(2);
    ps[0].x = 2 * W + 5 * 64;
    ps[1].x = 2 * W + 6 * 64;
    drain(dir);
    setScreen(3);
    ps[0].x = 3 * W + 5 * 64;
    ps[1].x = 3 * W + 17 * 64;
    drain(dir);
    const texts = log.speak.map((l) => l[1]);
    expect(texts).not.toContain(FICOU);
    expect(texts).not.toContain(VOLTO);
  });
});

describe('casulo (coop_3 c2)', () => {
  const C2 = COOP_COCOON.coop_3!;
  const TOP = FLOOR_Y - C2.wall[1] * 64;
  const falas = (on: string, k: string) => COOP_BEATS.coop_3.find((b) => b[3] === on && b[1] === k)![2] as { pico: string; bolota: string };
  /** `up` em cima do paredão, o outro no fundo; a alavanca começa vermelha. */
  function cena(up: 0 | 1, diff: CoopDifficulty = 'normal') {
    const s = setup('coop_3', diff);
    const st = { lever: 'red', shot: false };
    s.host.lever = () => st.lever;
    s.host.shotIn = () => st.shot;
    s.setScreen(2);
    (s.dir as unknown as { beats: unknown[] }).beats = COOP_BEATS.coop_3.filter((b) => b[0] === 2);
    const a = s.ps[up];
    const b = s.ps[1 - up];
    a.x = 2 * W + 15 * 64;
    a.feet = TOP;
    b.x = 2 * W + 5 * 64;
    const go = (n: number) => {
      const k: string[] = [];
      for (let i = 0; i < n; i++) {
        k.push(...step(s.dir, { move: 1, attack: true, reserve: up === 1 && i % 7 === 0 }, { move: 1, attack: true, reserve: up === 0 && i % 5 === 0 }).map((e) => e.k));
        s.dir.updateBeats();
      }
      return k;
    };
    return { ...s, st, a, b, go, c: () => s.dir.state.cocoon };
  }

  it('as medidas batem com a fase (paredão e alavanca)', async () => {
    const { COOP_LEVEL_3 } = await import('./coopLevels');
    expect(COOP_LEVEL_3.screens[C2.screen].segments[1].slice(0, 3)).toEqual([C2.wall[0], 7, C2.wall[1]]);
    expect(COOP_LEVEL_3.puzzle!.switches).toEqual([[C2.screen, ...C2.lever]]);
  });

  it.each([0, 1] as const)('P%i+1 em cima: avisa, prende o outro (parado, sem dano, sem comando) e a alavanca solta', (up) => {
    const t = cena(up);
    const k = t.go(COCOON_APART + COCOON_WARN);
    expect(k).toContain('cocoonWarn');
    expect(t.c()).toMatchObject({ phase: 'held', who: 1 - up, x: t.b.x, floor: FLOOR_Y });
    expect(t.dir.held(1 - up)).toBe(true);
    expect(t.dir.held(up)).toBe(false);
    expect(t.b.shown).toBe(false);
    expect(t.b.protectedMs).toBeGreaterThan(0);
    // RESERVA do preso não vira "NÃO" nem passe.
    expect(t.go(200)).not.toContain('passDenied');
    expect(t.dir.state.balloons).toEqual([undefined, undefined]);
    t.st.lever = 'blue';
    expect(t.go(1)).toContain('cocoonFree');
    expect(t.b.shown).toBe(true);
    expect(t.dir.held(1 - up)).toBe(false);
    t.go(600);
    // As falas saem na voz de quem fala: o preso no aviso, quem volta depois, e o agradecimento.
    const [pres, volta] = up === 0 ? (['bolota', 'pico'] as const) : (['pico', 'bolota'] as const);
    expect(t.log.speak).toEqual([
      [1 - up, falas('held', 'f')[pres]],
      [up, falas('held', 'x')[volta]],
      [1 - up, falas('freed', 'f')[pres]],
    ]);
    // Uma vez por tentativa.
    t.st.lever = 'red';
    expect(t.go(600)).not.toContain('cocoonWarn');
  });

  it('o golpe e o tiro do parceiro no casulo soltam; o do preso não', () => {
    for (const how of ['golpe', 'tiro']) {
      const t = cena(0);
      t.go(COCOON_APART + COCOON_WARN);
      const box = { x1: t.b.x - 10, x2: t.b.x + 10, y1: FLOOR_Y - 60, y2: FLOOR_Y - 20 };
      t.b.hit = box;
      expect(t.go(60)).not.toContain('cocoonFree');
      if (how === 'golpe') t.a.hit = box;
      else t.st.shot = true;
      expect(t.go(1)).toContain('cocoonFree');
    }
  });

  it('abre sozinho por tempo e quando o parceiro cai, e então ninguém agradece', () => {
    for (const how of ['tempo', 'morte']) {
      const t = cena(1);
      t.go(COCOON_APART + COCOON_WARN);
      if (how === 'morte') t.host.hitPlayer(1);
      const k = t.go(how === 'morte' ? 1 : COCOON_HOLD);
      expect(k.at(-1) === 'cocoonFree' || k.includes('cocoonFree')).toBe(true);
      t.go(400);
      const disse = t.log.speak.map((l) => l[1]);
      expect(disse).not.toContain(falas('freed', 'f').pico);
      expect(disse).not.toContain(falas('freed', 'f').bolota);
    }
  });

  it('C2: quem subiu de aranha e joga a forma para baixo não leva casulo, e fala a própria linha', () => {
    const t = cena(0);
    t.a.def = { id: 'spider', head: 40 };
    for (let i = 0; i < 150; i++) step(t.dir);
    expect(t.c().phase).toBe('idle');
    t.a.x = 2 * W + 13 * 64 + 10;
    t.b.x = 2 * W + 11 * 64;
    step(t.dir, { reserve: true });
    for (let i = 0; i < 80 && t.b.def.id !== 'spider'; i++) step(t.dir);
    expect(t.b.def.id).toBe('spider');
    for (let i = 0; i < 400; i++) (step(t.dir), t.dir.updateBeats());
    expect(t.c().phase).toBe('idle');
    expect(t.log.speak.at(-1)).toEqual([0, falas('lift', 'x').pico]);
  });

  it('mesma fita, ritmos de tela diferentes: mesmo hash no mesmo passo, e o casulo muda o hash', () => {
    const x = cena(0);
    const y = cena(0);
    const hx: number[] = [];
    const hy: number[] = [];
    const tape = (d: typeof x, out: number[]) => {
      d.st.lever = d.dir.frame >= 300 ? 'blue' : 'red';
      step(d.dir);
      out[d.dir.frame] = d.dir.hash();
    };
    for (let i = 0; i < 420; i++) tape(x, hx);
    for (let i = 0; i < 140; i++) for (let j = 0; j < 3; j++) tape(y, hy);
    expect(hy).toEqual(hx);
    expect(x.c().phase).toBe('done');
    const before = y.dir.hash();
    y.dir.state.cocoon.left++;
    expect(y.dir.hash()).not.toBe(before);
  });
});

describe('texto por personagem', () => {
  it("só fala relativa tem duas vozes, com as duas preenchidas e diferentes; cabe no balão (≤ 90 letras)", () => {
    for (const [id, bs] of Object.entries(COOP_BEATS))
      for (const [, k, t] of bs) {
        if (typeof t === 'string') continue;
        expect(['x', 'f'], id).toContain(k);
        expect(t.pico).not.toBe(t.bolota);
        for (const s of [t.pico, t.bolota]) expect(s.length, s).toBeLessThanOrEqual(90);
        expect(t.pico).not.toMatch(/você/i);
        expect(t.bolota).not.toMatch(/\btu\b/i);
      }
  });
});

describe('coop v1.3: a fala certa na hora certa', () => {
  it('"Goblin volta, lembra?" só depois da coop_3; antes, Pico disfarça', () => {
    for (const [level, want] of [['coop_1', COOP_REVIVE_EARLY], ['coop_boss', COOP_REVIVE_LATE]] as const) {
      const { dir, ps, log } = setup(level);
      const d = dir as unknown as { pick(a: readonly string[]): string; apply(ev: unknown[]): void; beatBusy: number };
      d.pick = (a) => (a.includes(COOP_REVIVE_LATE) ? COOP_REVIVE_LATE : a[0]);
      d.beatBusy = 0;
      ps[1].alive = false;
      d.apply([{ k: 'revive', owner: 1, by: 0, x: 300, y: 300 }]);
      expect(log.speak.at(-1)).toEqual([0, want]);
    }
  });

  it('coop_1: "Agora eu sou o bicho" só sai de quem pegou o passe', () => {
    const b = COOP_BEATS.coop_1.filter((q) => q[0] === 1);
    expect(b.map((q) => [q[1], q[3] ?? 'arrive'])).toEqual([['p', 'arrive'], ['f', 'pass']]);
  });

  it('degrau: usa o salto de mola de quem sobe e achata a base', () => {
    const { dir, ps } = setup();
    const calls: string[] = [];
    Object.assign(ps[0], { springJump: (v: number) => calls.push(`mola ${v}`) });
    Object.assign(ps[1], { squash: () => calls.push('base') });
    (dir as unknown as { apply(ev: unknown[]): void }).apply([{ k: 'step', top: 0, base: 1, vy: -600 }]);
    expect(calls).toEqual(['mola -600', 'base']);
  });

  it('bater na guarda do troll empurra quem está perto, para longe dele', () => {
    const { dir, ps } = setup('coop_boss');
    const got: number[] = [];
    for (const f of ps) Object.assign(f, { knockback: (d: number) => got.push(d) });
    const d = dir as unknown as { applyBoss(a: unknown[]): void };
    d.applyBoss([{ k: 'defended', p: 0, x: ps[0].x + 40, y: 300 }]);
    d.applyBoss([{ k: 'defended', p: 1, x: ps[1].x + 500, y: 300 }]); // tiro de longe
    expect(got).toEqual([-1]);
  });
});

describe('testes v1: kit, chão firme, barra do troll', () => {
  it('S1-3: o kit da dupla não tem picareta nem cambalhota', () => {
    expect(coopKit(['carry', 'flip', 'hammer', 'axe', 'pickaxe'])).toEqual(['carry', 'hammer', 'axe']);
    expect(COOP_KIT_DROP.has('pickaxe')).toBe(true);
  });

  it('FOR4-02: no coop os dois nascem sem a arrancada (noDash)', () => {
    const { ps } = setup();
    expect(ps.map((p) => (p as { noDash?: boolean }).noDash)).toEqual([true, true]);
  });

  it('S1-4: marco só em chão firme e a volta da queda da dupla nunca cai sobre o vão', () => {
    const s = setup();
    // vão de 300 a 500 (sem chão); o resto é chão em FLOOR_Y
    const gap = (x: number) => x > 300 && x < 500;
    s.host.groundY = (x) => (gap(x) ? null : FLOOR_Y);
    const { dir, ps } = s;
    ps[0].x = 600;
    ps[1].x = 310; // na beirada (o corpo passa do chão)
    ps[0].feet = ps[1].feet = FLOOR_Y;
    expect(dir.checkpointCandidate()).toBeUndefined();
    ps[1].x = 250;
    expect(dir.checkpointCandidate()).toBe(250);
    ps[1].feet = FLOOR_Y - 128; // numa plataforma acima do chão: não serve
    expect(dir.checkpointCandidate()).toBeUndefined();
    // marco ruim (de antes) em cima do vão: a volta procura chão firme perto
    s.host.setCheckpointX!(420);
    ps[0].alive = ps[1].alive = false;
    dir.died(0, 'fall');
    dir.died(1, 'fall');
    for (let i = 0; i < RESPAWN_F + 2 && !(ps[0].alive && ps[1].alive); i++) step(dir);
    expect(ps[0].alive && ps[1].alive).toBe(true);
    for (const f of ps) {
      expect(gap(f.x - 24) || gap(f.x) || gap(f.x + 24)).toBe(false);
      expect(f.feet).toBe(FLOOR_Y);
    }
  });

  it('S1-4: dryAt (maré) tira o chão alagável do marco', () => {
    const s = setup();
    s.host.dryAt = (x) => x < 400;
    s.ps[0].x = 500;
    s.ps[1].x = 700;
    s.ps[0].feet = s.ps[1].feet = FLOOR_Y;
    expect(s.dir.checkpointCandidate()).toBeUndefined();
    expect(s.dir.firmAt(300)).toBe(true);
  });

  it('FASES §6.8: a aranha que encosta no portão fechado perde a forma (vira item); aberto, passa', () => {
    const s = setup();
    let closed = true;
    s.host.closedGates = () => (closed ? [{ x1: 768, x2: 832, top: FLOOR_Y - 320, bottom: FLOOR_Y }] : []);
    const { dir, ps, log } = s;
    ps[0].def = { id: 'spider', head: 40 };
    ps[0].x = 700; // longe
    step(dir);
    expect(log.transforms).toEqual([]);
    closed = false;
    ps[0].x = 768 - 20; // encostado, mas aberto
    step(dir);
    expect(log.transforms).toEqual([]);
    closed = true;
    ps[0].feet = FLOOR_Y - 100; // escalando
    step(dir);
    expect(log.transforms).toEqual([[0, 'goblin']]);
    expect(log.items.length).toBe(1);
    // forma-base não é afetada
    ps[0].def = { id: 'goblin', head: 60 };
    step(dir);
    expect(log.transforms.length).toBe(1);
  });

  it('morcego: o portão fechado tira a forma em qualquer altura (não passa por cima)', () => {
    const s = setup();
    s.host.closedGates = () => [{ x1: 768, x2: 832, top: FLOOR_Y - 320, bottom: FLOOR_Y }];
    s.ps[0].def = { id: 'bat', head: 100 };
    s.ps[0].x = 700;
    s.ps[0].feet = FLOOR_Y - 420;
    step(s.dir);
    expect(s.log.transforms).toEqual([]);
    s.ps[0].x = 768 - 20;
    step(s.dir);
    expect(s.log.transforms).toEqual([[0, 'goblin']]);
    expect(s.log.items[0][1]).toBe('wing');
  });

  it('S2-3: fim de jogo no chefe esconde a barra do troll antes de recomeçar', () => {
    const s = setup('coop_boss', 'hard', 2);
    const bar = { showBossBar: vi.fn(), setBossHp: vi.fn(), hideBossBar: vi.fn() };
    s.host.bar = () => bar as never;
    s.setScreen(1);
    s.dir.updateBoss();
    expect(bar.showBossBar).toHaveBeenCalled();
    s.dir.state.lives = 1;
    s.ps[0].alive = s.ps[1].alive = false;
    s.dir.died(0, 'hit');
    s.dir.died(1, 'hit');
    for (let i = 0; i < GAMEOVER_F + 5 && s.log.restarts === 0; i++) step(s.dir);
    expect(s.log.restarts).toBe(1);
    expect(bar.hideBossBar).toHaveBeenCalled();
    expect(s.dir.boss).toBeUndefined();
  });
});

describe('Troll do Vau (coop_boss)', () => {
  function arena(diff: CoopDifficulty = 'normal') {
    const s = setup('coop_boss', diff, 2);
    s.setScreen(1);
    s.dir.updateBoss();
    s.ps[0].x = W + 300;
    s.ps[1].x = W + 400;
    for (let i = 0; i < BOSS_ENTER_F + 1; i++) step(s.dir);
    return s;
  }

  it('entra na arena com a vida da dificuldade e de frente para a dupla', () => {
    const { dir } = arena('easy');
    expect(dir.boss).toBeDefined();
    expect(dir.state.boss?.hp).toBe(BOSS_HP.easy);
    expect(dir.state.boss?.facing).toBe(-1);
    expect(dir.boss?.sim.phase).not.toBe('enter');
  });

  it('golpe de frente é defendido; pelas costas tira vida', () => {
    const { dir, ps } = arena();
    const b = dir.state.boss!;
    const sim = dir.boss!.sim;
    sim.phase = 'idle';
    sim.t = 999;
    const tx = sim.x;
    ps[0].x = tx - 90; // na frente (troll olha para a esquerda)
    ps[0].attackId = 1;
    ps[0].hit = { x1: tx - 80, x2: tx - 40, y1: FLOOR_Y - 64, y2: FLOOR_Y };
    step(dir);
    expect(b.hp).toBe(BOSS_HP.normal);
    ps[0].hit = null;
    ps[1].x = tx + 90; // atrás
    ps[1].attackId = 1;
    ps[1].hit = { x1: tx + 40, x2: tx + 80, y1: FLOOR_Y - 64, y2: FLOOR_Y };
    step(dir);
    expect(b.hp).toBe(BOSS_HP.normal - 1);
    // Mesmo attackId não conta duas vezes.
    step(dir);
    expect(b.hp).toBe(BOSS_HP.normal - 1);
  });

  it('tiro na caixa conta no passo seguinte', () => {
    const { dir } = arena();
    const box = dir.boss!.hurtBox;
    expect(dir.boss!.tryProjectile({ x: box.x + box.width - 4, y: box.y + 20, width: 8, height: 8 }, 1)).toBe(true);
    expect(dir.boss!.tryProjectile({ x: box.x - 500, y: box.y, width: 8, height: 8 }, 1)).toBe(false);
    step(dir);
    expect(dir.boss!.sim.hitsBy[1]).toBe(1);
  });

  it('pancada acerta quem está na frente; ATAQUE na janela apara e atordoa', () => {
    const { dir, ps } = arena();
    const sim = dir.boss!.sim;
    const b = dir.state.boss!;
    ps[0].x = sim.x - 120;
    ps[1].x = sim.x + 300;
    sim.phase = 'slamWarn';
    sim.t = 3;
    step(dir);
    step(dir);
    step(dir, { attackHeld: true });
    expect(b.stun).toBeGreaterThan(0);
    expect(ps[0].alive).toBe(true);
    // Sem aparar: cai (vira balão no próximo passo).
    b.stun = 0;
    sim.phase = 'idle';
    sim.t = 999;
    for (let i = 0; i < 20; i++) step(dir); // a janela do aparar passou
    sim.phase = 'slamWarn';
    sim.t = 2;
    step(dir);
    step(dir);
    step(dir);
    expect(ps[0].alive).toBe(false);
    expect(dir.state.balloons[0]).toBeDefined();
  });

  it('queda da dupla volta ao começo da parte atual da barra', () => {
    const { dir, ps } = arena();
    const b = dir.state.boss!;
    b.hp = 20; // parte 2 (perdeu > 1/3 de 36)
    ps.forEach((p) => (p.alive = false));
    dir.died(0);
    dir.died(1);
    step(dir);
    expect(b.hp).toBe(24);
  });

  it('derrota do troll vence a fase', () => {
    const { dir, ps, log } = arena();
    const b = dir.state.boss!;
    const sim = dir.boss!.sim;
    sim.phase = 'idle';
    sim.t = 999;
    b.hp = 1;
    ps[1].x = sim.x + 90;
    ps[1].attackId = 7;
    ps[1].hit = { x1: sim.x + 40, x2: sim.x + 80, y1: FLOOR_Y - 64, y2: FLOOR_Y };
    step(dir);
    expect(sim.phase).toBe('dead');
    for (let i = 0; i < WIN_F * 3 + 5; i++) step(dir);
    expect(log.wins).toBe(1);
  });
});

describe('TrollSim (puro)', () => {
  const P = (x: number, o: Partial<BossPlayer> = {}): BossPlayer => ({ x, feet: FLOOR_Y, vy: 0, alive: true, invulnerable: false, bodyW: 40, bodyH: 60, hit: null, attackId: 0, formed: false, ...o });

  it('investida atravessa até a parede e expõe as costas', () => {
    const sim = new TrollSim({ x0: 0, x1: 1280, floor: FLOOR_Y, x: 900, seed: 1 });
    const b = createBossCoop('normal');
    sim.phase = 'chargeWarn';
    sim.t = 1;
    sim.dir = -1;
    const ev: never[] = [];
    for (let i = 0; i < 200 && (sim.phase as string) !== 'exposed'; i++) sim.step(b, [P(2000), P(2000)], 'normal', ev, []);
    expect(sim.phase).toBe('exposed');
    expect(b.exposed).toBe(TROLL.exposeF);
    expect(sim.x).toBe(TROLL.hurtW / 2 + 10);
  });

  it('volta 2: investida não acerta quem está nas costas nem quem pulou acima de chargeH', () => {
    const sim = new TrollSim({ x0: 0, x1: 1280, floor: FLOOR_Y, x: 900, seed: 1 });
    const b = createBossCoop('easy');
    sim.phase = 'chargeWarn';
    sim.t = 1;
    sim.dir = -1;
    const acts: Array<{ k: string; p?: number }> = [];
    // P1 encostado atrás (x 960), P2 no caminho mas no alto (pés 10 px acima de chargeH).
    const pl = [P(960), P(500, { feet: FLOOR_Y - TROLL.chargeH - 10 })] as [BossPlayer, BossPlayer];
    for (let i = 0; i < 60; i++) sim.step(b, pl, 'easy', [], acts as never[]);
    expect(acts.filter((a) => a.k === 'hurt')).toEqual([]);
    pl[1].feet = FLOOR_Y;
    const sim2 = new TrollSim({ x0: 0, x1: 1280, floor: FLOOR_Y, x: 900, seed: 1 });
    Object.assign(sim2, { phase: 'chargeWarn', t: 1, dir: -1 });
    const acts2: Array<{ k: string; p?: number }> = [];
    for (let i = 0; i < 60; i++) sim2.step(createBossCoop('easy'), pl, 'easy', [], acts2 as never[]);
    expect(acts2.filter((a) => a.k === 'hurt')).toEqual([{ k: 'hurt', p: 1 }]);
  });

  it('pisão: uma pedra sobre cada jogador, igual com a mesma semente', () => {
    const run = (seed: number) => {
      const sim = new TrollSim({ x0: 0, x1: 1280, floor: FLOOR_Y, x: 900, seed });
      sim.stage = 2;
      const b = createBossCoop('normal');
      b.hp = 5;
      const acts: Array<{ k: string; x?: number }> = [];
      sim.phase = 'idle';
      sim.t = 1;
      for (let i = 0; i < 400 && !acts.some((a) => a.k === 'rock'); i++) sim.step(b, [P(300), P(700)], 'normal', [], acts as never[]);
      return acts.filter((a) => a.k === 'shadow' || a.k === 'rock').map((a) => `${a.k}:${a.x}`);
    };
    expect(run(5)).toEqual(run(5));
    expect(run(5).some((s) => s.startsWith('rock'))).toBe(true);
  });
});

beforeEach(() => {
  delete (globalThis as { window?: unknown }).window;
});
