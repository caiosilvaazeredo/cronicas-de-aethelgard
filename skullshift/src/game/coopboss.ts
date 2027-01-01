/**
 * Chefe do coop: o Troll do Vau com frente defendida (docs/coop/MECANICAS.md §6; ARQUITETURA.md §§3.3, 9).
 *
 * Por que não estende `Boss` (boss.ts): lá os padrões são `async` com `scene.time.delayedCall`, sorteiam com
 * `Phaser.Math.RND` e miram um jogador só (`host.player()`). Isso não fecha no online (lockstep) nem com dois
 * alvos. Aqui:
 *
 * - `TrollSim` é a luta inteira em QUADROS inteiros do passo fixo do coop (sem Phaser, sem Math.random, sem
 *   Date.now): padrões (pancada, investida, pisão com pedras), andar até o alvo, golpes recebidos, partes da
 *   barra. O "para onde olha", a atenção, o aparar e o dano por lado são as regras puras de coop.ts
 *   (`stepBossCoop`, `bossImpact`, `bossExpose`, `bossHit`), com o estado do troll em `CoopState.boss`
 *   (entra no hashCoop). O resto do estado do troll entra em `values()`.
 * - `CoopBoss` é a casca de Phaser: sprite do `troll_swamp` (arte do Tiny Swords já no jogo), meia-lua
 *   `guard_arc_p1/p2` na frente com a cor do jogador-alvo, avisos no chão (`troll_warn`, `troll_arrow`),
 *   sombras das pedras (`troll_shadow`), balão `coop_target` sobre o alvo e barra de vida. A arte é de
 *   `makeTrollArt` (coopart.ts, chamada por `makeCoopArt`); sem ela cai nos desenhos antigos.
 *   Sem cena (testes) roda só a simulação.
 *
 * O `CoopDirector` (coopscene.ts) é quem chama, uma vez por passo: `collect()` (golpes dos jogadores) →
 * `coopStep` (atenção/viradas) → `step()` (padrões). A GameScene só repassa os tiros (`tryProjectile`).
 */
import type Phaser from 'phaser';
import { DEPTH } from '../config';
import { SeededRng } from '../net/rng';
import { hashValues } from '../net/hash';
import type { BossBar } from './boss';
import type { HitBox } from './Fighter';
import { CHARS, type CharId } from './characters';
import {
  BOSS_HP,
  bossExpose,
  bossHit,
  bossImpact,
  bossStage,
  type BossCoopState,
  type BossView,
  type CoopDifficulty,
  type CoopEvent,
  type Pi,
} from './coop';

// ---------------------------------------------------------------------------------------------
// Números (quadros a 60/s, px). Calibrar com o coop-mecanicas / coop-testador.
// ---------------------------------------------------------------------------------------------

export const TROLL = {
  hurtW: 120,
  hurtH: 180,
  walkV: 2.2, // px/f (troll 140 px/s × 0,95)
  near: 260, // pancada só com o alvo até aqui, à frente
  walkMaxF: 150, // anda no máximo isto atrás do alvo antes de bater assim mesmo
  slamWarn: 36,
  slamReach: 220,
  slamH: 200,
  slamRecover: 30,
  chargeWarn: 45,
  chargeV: 850 / 60,
  chargeMaxF: 150,
  /** Altura que a investida acerta (cabeça baixa): pulo duplo passa por cima com folga (MECANICAS §6.1). */
  chargeH: 160,
  exposeF: 60,
  stompWarn: 50,
  rockW: 80,
  rockSpread: 40,
  stompRecover: 30,
  roarF: 40,
  /** Espera entre padrões por parte da barra. */
  gap: [50, 40, 30] as readonly number[],
  /** Golpes do mesmo jogador: no máximo um a cada HIT_GAP quadros. */
  hitGap: 10,
  /** Dano-base: forma-base (lança/bolota) 1, forma (passe) 2. Teto 3 em coop.ts. */
  baseDmg: 1,
  formDmg: 2,
} as const;

export type TrollPhase = 'enter' | 'idle' | 'walk' | 'slamWarn' | 'slamRecover' | 'chargeWarn' | 'charge' | 'exposed' | 'stompWarn' | 'stompRecover' | 'roar' | 'dead';

/** O que o troll enxerga de cada jogador neste passo. */
export interface BossPlayer {
  x: number;
  feet: number;
  vy: number;
  alive: boolean;
  invulnerable: boolean;
  bodyW: number;
  bodyH: number;
  /** Caixa do golpe corpo a corpo ativo (Fighter.activeHitBox). */
  hit: HitBox | null;
  attackId: number;
  /** Em forma (passe) ou na forma-base. */
  formed: boolean;
}

/** Ações do passo para a cena (som, sprite, dano no jogador). */
export type BossAct =
  | { k: 'hurt'; p: Pi }
  | { k: 'defended'; p: Pi; x: number; y: number }
  | { k: 'damage'; p: Pi; dmg: number; x: number; y: number }
  | { k: 'warn'; pattern: 'slam' | 'charge' | 'stomp' }
  | { k: 'slam'; x: number; dir: 1 | -1 }
  | { k: 'shadow'; x: number }
  | { k: 'rock'; x: number }
  | { k: 'wall'; x: number }
  | { k: 'stage'; stage: 1 | 2 }
  | { k: 'defeated' };

export interface TrollOpts {
  /** Limites da arena (x do mundo) e pés no chão. */
  x0: number;
  x1: number;
  floor: number;
  /** x inicial e semente (a mesma nos dois aparelhos do online). */
  x: number;
  seed: number;
  /** Quadros de entrada (parado, sem bater) antes da luta. */
  enterF?: number;
}

const PATTERNS: Record<0 | 1 | 2, ReadonlyArray<'slam' | 'charge' | 'stomp'>> = {
  0: ['slam'],
  1: ['slam', 'charge'],
  2: ['slam', 'charge', 'stomp'],
};

const overlaps = (a: { x1: number; x2: number; y1: number; y2: number }, b: { x1: number; x2: number; y1: number; y2: number }): boolean =>
  a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Luta do troll em quadros, determinística. */
export class TrollSim {
  x: number;
  feet: number;
  phase: TrollPhase = 'enter';
  /** Quadros que faltam na fase atual (ou desde o começo, em 'walk'). */
  t: number;
  /** Direção travada da investida. */
  dir: 1 | -1 = -1;
  next: 'slam' | 'charge' | 'stomp' = 'slam';
  last = -1;
  stage: 0 | 1 | 2 = 0;
  rocks: number[] = [];
  /** Golpes dados NESTE passo por jogador (vai para BossView.hitsBy). */
  hitsBy: [number, number] = [0, 0];
  /** Último golpe contado de cada jogador e quadros desde ele. */
  lastAttack: [number, number] = [-1, -1];
  hitAgo: [number, number] = [255, 255];
  /** Já machucou cada jogador nesta investida/pancada. */
  struck: [boolean, boolean] = [false, false];
  /** Tiros que acertaram desde o último passo (aplicados no próximo collect, na ordem). */
  pending: Array<{ p: Pi; x: number; y: number; vy: number }> = [];
  readonly rng: SeededRng;
  /**
   * Só para o desenho (balão `coop_target` sobre o alvo): onde cada jogador estava no último passo.
   * Fora de `values()`/hash e nunca lido pela simulação.
   */
  readonly seen: [{ x: number; top: number; alive: boolean }, { x: number; top: number; alive: boolean }] = [
    { x: 0, top: 0, alive: false },
    { x: 0, top: 0, alive: false },
  ];

  constructor(readonly o: TrollOpts) {
    this.x = o.x;
    this.feet = o.floor;
    this.t = o.enterF ?? 0;
    this.rng = new SeededRng(o.seed);
  }

  get busy(): boolean {
    return this.phase !== 'idle' && this.phase !== 'walk';
  }
  get top(): number {
    return this.feet - TROLL.hurtH;
  }
  box(): { x1: number; x2: number; y1: number; y2: number } {
    return { x1: this.x - TROLL.hurtW / 2, x2: this.x + TROLL.hurtW / 2, y1: this.top, y2: this.feet };
  }
  view(): BossView {
    return { x: this.x, top: this.top, hitsBy: [this.hitsBy[0], this.hitsBy[1]], busy: this.busy || this.phase === 'enter' };
  }

  /** Tiro de `p` acertou a caixa do troll (a cena testa a sobreposição); conta no próximo passo. */
  queueShot(p: Pi, x: number, y: number, vy = 0): void {
    if (this.phase === 'dead' || this.phase === 'enter') return;
    this.pending.push({ p, x, y, vy });
  }

  /**
   * Golpes dos jogadores neste passo: corpo a corpo (caixa do golpe x caixa do troll, um por attackId) e os
   * tiros na fila. Aplica o dano por lado (`bossHit`) e preenche `hitsBy` para a atenção.
   */
  collect(b: BossCoopState, pl: readonly [BossPlayer, BossPlayer], acts: BossAct[]): void {
    this.hitsBy = [0, 0];
    for (const p of [0, 1] as Pi[]) if (this.hitAgo[p] < 255) this.hitAgo[p]++;
    if (this.phase === 'dead' || this.phase === 'enter') {
      this.pending = [];
      return;
    }
    const bv = this.view();
    const land = (p: Pi, from: { x: number; y: number; vy: number }) => {
      if (b.hp <= 0) return;
      this.hitsBy[p]++;
      this.hitAgo[p] = 0;
      const base = pl[p].formed ? TROLL.formDmg : TROLL.baseDmg;
      const dmg = bossHit(b, bv, from, base);
      const y = this.feet - TROLL.hurtH * 0.55;
      acts.push(dmg > 0 ? { k: 'damage', p, dmg, x: this.x, y } : { k: 'defended', p, x: this.x + b.facing * (TROLL.hurtW / 2), y });
    };
    for (const p of [0, 1] as Pi[]) {
      const v = pl[p];
      if (!v.alive || !v.hit || v.attackId === this.lastAttack[p] || this.hitAgo[p] < TROLL.hitGap) continue;
      if (!overlaps(v.hit, this.box())) continue;
      this.lastAttack[p] = v.attackId;
      land(p, { x: v.x, y: v.feet, vy: v.vy });
    }
    for (const s of this.pending) land(s.p, s);
    this.pending = [];
    if (b.hp <= 0) {
      this.phase = 'dead';
      this.rocks = [];
      acts.push({ k: 'defeated' });
    }
  }

  private target(b: BossCoopState, pl: readonly [BossPlayer, BossPlayer]): BossPlayer | undefined {
    const t = pl[b.target];
    if (t.alive) return t;
    const o = pl[b.target === 0 ? 1 : 0];
    return o.alive ? o : undefined;
  }

  private strike(p: Pi, pl: readonly [BossPlayer, BossPlayer], acts: BossAct[]): void {
    if (this.struck[p] || !pl[p].alive || pl[p].invulnerable) return;
    this.struck[p] = true;
    acts.push({ k: 'hurt', p });
  }

  private clampX(): boolean {
    const m = TROLL.hurtW / 2 + 10;
    if (this.x < this.o.x0 + m) {
      this.x = this.o.x0 + m;
      return true;
    }
    if (this.x > this.o.x1 - m) {
      this.x = this.o.x1 - m;
      return true;
    }
    return false;
  }

  private pick(): 'slam' | 'charge' | 'stomp' {
    const pool = PATTERNS[this.stage];
    let k = Math.floor(this.rng.next() * pool.length);
    if (k === this.last && pool.length > 1) k = (k + 1) % pool.length;
    this.last = k;
    return pool[k];
  }

  /** Padrões e movimento de um passo (depois de coopStep, que cuida de facing/atordoado/virada). */
  step(b: BossCoopState, pl: readonly [BossPlayer, BossPlayer], diff: CoopDifficulty, ev: CoopEvent[], acts: BossAct[]): void {
    for (const p of [0, 1] as Pi[]) {
      const v = this.seen[p];
      v.x = pl[p].x;
      v.top = pl[p].feet - pl[p].bodyH;
      v.alive = pl[p].alive;
    }
    if (this.phase === 'dead') return;
    if (this.phase === 'enter') {
      if (--this.t <= 0) this.toIdle();
      return;
    }
    // Mudou de parte da barra: ruge (os padrões novos entram no próximo).
    const st = bossStage(b);
    if (st > this.stage && this.phase !== 'charge') {
      this.stage = st;
      this.phase = 'roar';
      this.t = TROLL.roarF;
      this.rocks = [];
      acts.push({ k: 'stage', stage: st as 1 | 2 });
      return;
    }
    // Atordoado (aparado): parado, nada acontece; o padrão em andamento acabou.
    if (b.stun > 0) {
      if (this.phase !== 'idle') this.toIdle();
      return;
    }
    const tgt = this.target(b, pl);
    switch (this.phase) {
      case 'roar':
      case 'slamRecover':
      case 'stompRecover':
        if (--this.t <= 0) this.toIdle();
        return;
      case 'exposed':
        if (--this.t <= 0) this.toIdle();
        return;
      case 'idle': {
        if (b.turning > 0 || !tgt) return;
        if (--this.t > 0) return;
        this.next = this.pick();
        if (this.next === 'slam') {
          this.phase = 'walk';
          this.t = 0;
        } else this.begin(this.next, b, pl, acts);
        return;
      }
      case 'walk': {
        if (!tgt) return this.toIdle();
        this.t++;
        const dx = tgt.x - this.x;
        const ahead = Math.sign(dx) === b.facing;
        if ((ahead && Math.abs(dx) <= TROLL.near) || this.t >= TROLL.walkMaxF) return this.begin('slam', b, pl, acts);
        if (ahead && b.turning === 0) {
          this.x += b.facing * TROLL.walkV;
          this.clampX();
        }
        return;
      }
      case 'slamWarn':
        if (--this.t > 0) return;
        this.slam(b, pl, diff, ev, acts);
        this.phase = 'slamRecover';
        this.t = TROLL.slamRecover;
        return;
      case 'chargeWarn':
        if (--this.t > 0) return;
        this.phase = 'charge';
        this.t = TROLL.chargeMaxF;
        this.struck = [false, false];
        return;
      case 'charge': {
        this.x += this.dir * TROLL.chargeV;
        const wall = this.clampX();
        const box = { ...this.box(), y1: this.feet - TROLL.chargeH };
        for (const p of [0, 1] as Pi[]) {
          const v = pl[p];
          const pb = { x1: v.x - v.bodyW / 2, x2: v.x + v.bodyW / 2, y1: v.feet - v.bodyH, y2: v.feet };
          // Só quem está à frente do centro (no caminho): encostado nas costas não leva a investida (MECANICAS §6.1).
          if (Math.sign(v.x - this.x) === this.dir && overlaps(pb, box)) this.strike(p, pl, acts);
        }
        if (wall || --this.t <= 0) {
          if (wall) acts.push({ k: 'wall', x: this.x + this.dir * (TROLL.hurtW / 2) });
          // De cara para a parede: as costas ficam para a arena (MECANICAS §6, P2).
          bossExpose(b, TROLL.exposeF, ev);
          this.phase = 'exposed';
          this.t = TROLL.exposeF;
        }
        return;
      }
      case 'stompWarn':
        if (--this.t > 0) return;
        for (const x of this.rocks) {
          acts.push({ k: 'rock', x });
          for (const p of [0, 1] as Pi[]) if (Math.abs(pl[p].x - x) < (TROLL.rockW + pl[p].bodyW) / 2) this.strike(p, pl, acts);
        }
        this.rocks = [];
        this.phase = 'stompRecover';
        this.t = TROLL.stompRecover;
        return;
    }
  }

  private toIdle(): void {
    this.phase = 'idle';
    this.t = TROLL.gap[this.stage];
  }

  private begin(k: 'slam' | 'charge' | 'stomp', b: BossCoopState, pl: readonly [BossPlayer, BossPlayer], acts: BossAct[]): void {
    this.struck = [false, false];
    acts.push({ k: 'warn', pattern: k });
    if (k === 'slam') {
      this.phase = 'slamWarn';
      this.t = TROLL.slamWarn;
    } else if (k === 'charge') {
      this.phase = 'chargeWarn';
      this.t = TROLL.chargeWarn;
      this.dir = b.facing;
    } else {
      this.phase = 'stompWarn';
      this.t = TROLL.stompWarn;
      // Uma pedra sobre cada jogador de pé (posição com o rng da partida).
      this.rocks = [];
      for (const p of [0, 1] as Pi[]) {
        if (!pl[p].alive) continue;
        const off = Math.floor(this.rng.next() * (TROLL.rockSpread * 2 + 1)) - TROLL.rockSpread;
        const x = Math.max(this.o.x0 + 40, Math.min(this.o.x1 - 40, pl[p].x + off));
        this.rocks.push(x);
        acts.push({ k: 'shadow', x });
      }
    }
  }

  /** Impacto da pancada: área à frente; quem apertou ATAQUE na janela apara (bossImpact). */
  private slam(b: BossCoopState, pl: readonly [BossPlayer, BossPlayer], diff: CoopDifficulty, ev: CoopEvent[], acts: BossAct[]): void {
    const dir = b.facing;
    acts.push({ k: 'slam', x: this.x + dir * (TROLL.slamReach / 2), dir });
    const a = this.x;
    const z = this.x + dir * TROLL.slamReach;
    const area = { x1: Math.min(a, z), x2: Math.max(a, z), y1: this.feet - TROLL.slamH, y2: this.feet + 4 };
    for (const p of [0, 1] as Pi[]) {
      const v = pl[p];
      if (!v.alive) continue;
      const pb = { x1: v.x - v.bodyW / 2, x2: v.x + v.bodyW / 2, y1: v.feet - v.bodyH, y2: v.feet };
      if (!overlaps(pb, area)) continue;
      if (bossImpact(b, p, diff, ev) === 'hit') this.strike(p, pl, acts);
    }
  }

  /** Queda da dupla: o troll volta ao começo da parte atual da barra (não da luta toda). */
  onWipe(b: BossCoopState): void {
    if (this.phase === 'dead') return;
    const st = bossStage(b);
    b.hp = b.maxHp - Math.ceil((st * b.maxHp) / 3);
    b.stun = 0;
    b.exposed = 0;
    this.stage = st;
    this.x = this.o.x;
    this.rocks = [];
    this.pending = [];
    this.struck = [false, false];
    this.toIdle();
    this.t = TROLL.gap[0] + 40;
  }

  values(): Array<number | string | boolean> {
    return [this.x, this.feet, this.phase, this.t, this.dir, this.next, this.last, this.stage, this.rocks.length, ...this.rocks, ...this.lastAttack, ...this.hitAgo, ...this.struck, this.rng.state];
  }
  hash(): number {
    return hashValues(this.values());
  }
}

// ---------------------------------------------------------------------------------------------
// Casca de Phaser
// ---------------------------------------------------------------------------------------------

export interface CoopBossHost {
  /** Sem cena (testes): só a simulação. */
  scene?: Phaser.Scene;
  bar?: () => BossBar | undefined;
  sfx?: (key: string, rate?: number) => void;
  shake?: (ms: number, k: number) => void;
  /** Clarões de tela ligados? (ajuste de acessibilidade) */
  flashes?(): boolean;
  /** Estouro grande em (x, y). */
  boom?(x: number, y: number): void;
}

/** Cor do jogador-alvo (igual a PLAYER_TINT de ui/devices.ts). */
const TINT = [0x2f86e0, 0xe5463a] as const;

export class CoopBoss {
  readonly sim: TrollSim;
  private sprite?: Phaser.GameObjects.Sprite;
  private arc?: Phaser.GameObjects.Image;
  /** Meia-lua já colorida por jogador (sem tint); se não houver, `guard_arc` tingida em escala 1. */
  private arcPx = false;
  /** Aviso da pancada: faixa de pixel no chão (3 quadros de força). */
  private warnTile?: Phaser.GameObjects.TileSprite;
  /** Aviso da investida: 3 setas `»` no chão, acendendo em sequência. */
  private arrows: Phaser.GameObjects.Image[] = [];
  /** Balão "!" sobre a cabeça do jogador-alvo. */
  private target?: Phaser.GameObjects.Image;
  /** Desenho antigo dos avisos (só se a arte de pixel não existir). */
  private warn?: Phaser.GameObjects.Graphics;
  private shadows: Phaser.GameObjects.Image[] = [];
  private oldShadows: Phaser.GameObjects.GameObject[] = [];
  private flashF = 0;
  private shown = false;

  constructor(
    private host: CoopBossHost,
    readonly char: string,
    o: TrollOpts,
    readonly diff: CoopDifficulty,
    readonly name = 'Troll do Vau',
    readonly title = 'Cobrador de pedágio',
  ) {
    this.sim = new TrollSim(o);
    const s = host.scene;
    if (!s) return;
    const key = `${char}_idle`;
    this.sprite = s.add.sprite(o.x, o.floor, s.textures.exists(key) ? key : '__MISSING').setOrigin(0.5, CHARS[char as CharId] ? CHARS[char as CharId].feetY / CHARS[char as CharId].frame : 0.76).setScale(1.25).setDepth(9.5);
    if (s.anims.exists(key)) this.sprite.play(key);
    // Nasce escondida e já na cor do alvo: só aparece quando update() a põe na frente do troll (S4-2: ficava
    // branca e parada no chão da entrada quando o update não rodava).
    // Na frente do troll (9,5) e atrás dos jogadores, para não tapar quem ela indica.
    this.arcPx = s.textures.exists('guard_arc_p1') && s.textures.exists('guard_arc_p2');
    this.arc = s.add.image(o.x, o.floor - TROLL.hurtH * 0.5, this.arcPx ? 'guard_arc_p1' : 'guard_arc').setDepth(DEPTH.fighters - 0.5).setVisible(false);
    if (!this.arcPx) this.arc.setTint(TINT[0]);
    if (s.textures.exists('troll_warn')) {
      this.warnTile = s.add.tileSprite(o.x, o.floor, TROLL.slamReach, 18, 'troll_warn', 0).setOrigin(0.5, 1).setDepth(DEPTH.fighters - 0.6).setVisible(false);
    }
    if (s.textures.exists('troll_arrow')) {
      for (let i = 0; i < 3; i++) this.arrows.push(s.add.image(o.x, o.floor, 'troll_arrow', 1).setOrigin(0.5, 1).setDepth(DEPTH.fighters - 0.6).setVisible(false));
    }
    if (s.textures.exists('coop_target')) this.target = s.add.image(o.x, o.floor, 'coop_target').setOrigin(0.5, 1).setDepth(DEPTH.fx).setVisible(false);
    if (!this.warnTile || !this.arrows.length) this.warn = s.add.graphics().setDepth(14);
  }

  get x(): number {
    return this.sim.x;
  }
  /** Caixa de dano (para a GameScene testar os tiros). */
  get hurtBox(): { x: number; y: number; width: number; height: number } {
    const b = this.sim.box();
    return { x: b.x1, y: b.y1, width: b.x2 - b.x1, height: b.y2 - b.y1 };
  }

  /** Mostra a barra (uma vez, ao começar a luta). */
  show(): void {
    if (this.shown) return;
    this.shown = true;
    this.host.bar?.()?.showBossBar(this.name, this.title, 0x6f9a52, 3);
    this.host.bar?.()?.setBossHp(1);
  }

  /**
   * Tiro (bolota, osso) de `p`: a cena testa contra a caixa e, se encostou, o troll conta no próximo passo.
   * Devolve se acertou (o tiro some, defendido ou não).
   */
  tryProjectile(r: { x: number; y: number; width: number; height: number }, p: number, vy = 0): boolean {
    if (p !== 0 && p !== 1) return false;
    const b = this.sim.box();
    if (!(r.x < b.x2 && r.x + r.width > b.x1 && r.y < b.y2 && r.y + r.height > b.y1)) return false;
    if (this.sim.phase === 'dead' || this.sim.phase === 'enter') return false;
    this.sim.queueShot(p, r.x + r.width / 2, r.y + r.height / 2, vy);
    return true;
  }

  /** Visual a cada quadro de update (não muda a simulação). */
  update(b: BossCoopState | undefined): void {
    const s = this.host.scene;
    if (!b) {
      this.arc?.setVisible(false);
      this.warnTile?.setVisible(false);
      for (const a of this.arrows) a.setVisible(false);
      this.target?.setVisible(false);
    }
    if (!s || !this.sprite || !b) return;
    const sim = this.sim;
    this.sprite.setPosition(sim.x, sim.feet).setFlipX(b.facing < 0);
    const anim = sim.phase === 'charge' || sim.phase === 'walk' ? `${this.char}_run` : sim.phase === 'slamWarn' || sim.phase === 'stompWarn' ? `${this.char}_attack` : `${this.char}_idle`;
    if (s.anims.exists(anim) && this.sprite.anims?.currentAnim?.key !== anim) this.sprite.play(anim);
    if (this.flashF > 0) this.flashF--;
    if (this.falling) this.sprite.setPosition(sim.x + this.falling.x, sim.feet).setFlipX(false);
    if (sim.phase === 'dead') this.sprite.setTint(0xff9a9a);
    else if (b.stun > 0) this.sprite.setTint(0xb8c8ff);
    // Um clarão só por golpe (4 quadros), depois rosado: nada pisca. Sem clarões, só o rosado.
    else if (this.flashF > 8 && (this.host.flashes?.() ?? true)) this.sprite.setTintFill(0xffffff);
    else if (this.flashF > 0) this.sprite.setTint(0xffc8c8);
    else this.sprite.clearTint();
    // Meia-lua da frente na cor do alvo (some atordoado, virando, exposto e na derrota).
    const open = !this.shown || sim.phase === 'enter' || b.stun > 0 || b.turning > 0 || b.exposed > 0 || sim.phase === 'dead';
    // Posições inteiras: o pixel 3× não "treme" entre colunas da tela.
    const arc = this.arc;
    if (arc) {
      arc.setVisible(!open).setPosition(Math.round(sim.x + b.facing * (TROLL.hurtW / 2 + 12)), Math.round(sim.feet - TROLL.hurtH * 0.5)).setFlipX(b.facing < 0);
      if (this.arcPx) {
        const key = `guard_arc_p${b.target + 1}`;
        if (arc.texture.key !== key) arc.setTexture(key);
      } else arc.setTint(TINT[b.target]);
    }
    // Balão "!" sobre o alvo (acima da etiqueta P1/P2), enquanto a luta corre.
    const tv = sim.seen[b.target];
    const aim = this.shown && sim.phase !== 'enter' && sim.phase !== 'dead' && tv.alive;
    // 34 px a mais: o "!" fica acima da plaquinha P1/P2, sem encostar nela (VIS-17).
    // Na investida ele vai para quem está no caminho e cresce quando é hora de pular (22 quadros antes).
    const hit = sim.phase === 'charge' ? sim.seen.filter((q) => q.alive && (q.x - sim.x) * sim.dir > 0).sort((p, q) => Math.abs(p.x - sim.x) - Math.abs(q.x - sim.x))[0] : undefined;
    const now = !!hit && (Math.abs(hit.x - sim.x) - TROLL.hurtW / 2) / TROLL.chargeV <= 22;
    const at = hit ?? tv;
    this.target?.setVisible(aim || now).setScale(now ? 2 : 1).setPosition(Math.round(at.x), Math.round(at.top - 40 - 34 - (now ? 14 : 0)));

    // Pancada: faixa de listras no chão da área, mais cheia a cada terço da espera (troca de quadro, sem alpha).
    const slam = sim.phase === 'slamWarn';
    const charge = sim.phase === 'chargeWarn';
    if (this.warnTile) {
      this.warnTile.setVisible(slam);
      if (slam) {
        const k = 1 - sim.t / TROLL.slamWarn;
        const f = Math.min(2, Math.floor(k * 3));
        if (String(this.warnTile.frame.name) !== String(f)) this.warnTile.setFrame(f);
        this.warnTile.setPosition(Math.round(sim.x + b.facing * (TROLL.slamReach / 2)), Math.round(sim.feet + 6));
      }
    }
    // Investida: 3 setas no chão à frente, acendendo uma de cada vez (a "onda" anda para onde ele vai).
    const lit = Math.floor((TROLL.chargeWarn - sim.t) / 6) % 3;
    this.arrows.forEach((a, i) => {
      a.setVisible(charge);
      if (!charge) return;
      a.setPosition(Math.round(sim.x + sim.dir * (TROLL.hurtW / 2 + 40 + i * 48)), Math.round(sim.feet + 6)).setFlipX(sim.dir < 0);
      const f = i === lit ? 0 : 1;
      if (String(a.frame.name) !== String(f)) a.setFrame(f);
    });
    // Sombra das pedras: cresce em 3 degraus até a queda.
    if (this.shadows.length) {
      const k = sim.phase === 'stompWarn' ? 1 - sim.t / TROLL.stompWarn : 1;
      const f = Math.min(2, Math.floor(k * 3));
      // Pares (borda, miolo): o miolo é o degrau de baixo, e só aparece do 2º degrau em diante.
      this.shadows.forEach((e, i) => {
        const g = i % 2 === 0 ? f : f - 1;
        e.setVisible(g >= 0);
        if (g >= 0 && String(e.frame.name) !== String(g)) e.setFrame(g);
      });
    }
    // Desenho antigo (só sem a arte de pixel).
    const g = this.warn;
    if (!g) return;
    g.clear();
    if (slam && !this.warnTile) {
      const k = 1 - sim.t / TROLL.slamWarn;
      const a = sim.x;
      const z = sim.x + b.facing * TROLL.slamReach;
      g.fillStyle(0xff4a3a, 0.12 + 0.25 * k).fillRect(Math.min(a, z), sim.feet - TROLL.slamH, TROLL.slamReach, TROLL.slamH);
    } else if (charge && !this.arrows.length) {
      g.fillStyle(0xffb03a, 0.2).fillRect(sim.x + (sim.dir > 0 ? 0 : -900), sim.feet - 40, 900, 40);
    }
  }

  /** Efeitos das ações de um passo (som, barra, tremor). A cena aplica o dano em 'hurt'. */
  play(acts: readonly BossAct[], b: BossCoopState | undefined): void {
    const s = this.host.scene;
    for (const a of acts) {
      switch (a.k) {
        case 'damage':
          this.flashF = 12;
          this.host.sfx?.('hit');
          this.host.shake?.(90, 0.004);
          if (b) this.host.bar?.()?.setBossHp(b.hp / b.maxHp);
          break;
        case 'defended':
          this.host.sfx?.('guard', 0.7);
          break;
        case 'warn':
          this.host.sfx?.('boss', a.pattern === 'charge' ? 1.4 : 1.8);
          break;
        case 'slam':
          this.host.sfx?.('slam', 0.8);
          this.host.shake?.(220, 0.01);
          break;
        case 'wall':
          this.host.sfx?.('slam', 0.6);
          this.host.sfx?.('wall', 0.7);
          this.host.shake?.(300, 0.012);
          break;
        case 'stage':
          this.host.shake?.(500, 0.008);
          this.host.sfx?.('boss');
          break;
        case 'shadow':
          if (s && s.textures.exists('troll_shadow')) {
            // Duas camadas a 0,35 (borda clara, miolo mais escuro), em degraus de pixel.
            const x = Math.round(a.x);
            const y = Math.round(this.sim.feet + 4);
            this.shadows.push(s.add.image(x, y, 'troll_shadow', 0).setOrigin(0.5, 1).setAlpha(0.35).setDepth(9));
            this.shadows.push(s.add.image(x, y, 'troll_shadow', 0).setOrigin(0.5, 1).setAlpha(0.35).setDepth(9).setVisible(false));
          } else if (s) {
            this.oldShadows.push(s.add.ellipse(a.x, this.sim.feet - 2, TROLL.rockW, 18, 0x000000, 0.35).setDepth(9));
          }
          break;
        case 'rock':
          this.host.sfx?.('rock', 1.3);
          this.host.shake?.(160, 0.008);
          this.clearShadows();
          break;
        case 'defeated':
          this.host.sfx?.('defeated', 0.5);
          this.host.sfx?.('boss', 0.6);
          this.fall();
          this.host.shake?.(600, 0.014);
          this.host.bar?.()?.setBossHp(0);
          break;
      }
    }
  }

  /** Derrota (só desenho): três estouros pelo corpo e o troll sai da frente, pela direita. */
  private falling?: { x: number };
  private fall(): void {
    const s = this.host.scene;
    if (!s?.time || !this.sprite) return;
    const { x, feet } = this.sim;
    [[-40, 60], [36, 110], [0, 40]].forEach(([dx, up], i) =>
      s.time.delayedCall(i * 260, () => {
        if (!this.sprite?.active) return;
        this.host.boom?.(x + dx, feet - up);
        if (i) this.host.sfx?.('defeated', 0.7 + i * 0.2);
      }),
    );
    this.falling = { x: 0 };
    s.tweens.add({ targets: this.falling, x: 900, delay: 1100, duration: 2200, ease: 'Sine.easeIn' });
  }

  hideBar(): void {
    this.host.bar?.()?.hideBossBar();
  }

  /** Some com tudo, a barra da UIScene inclusive (ela vive fora da GameScene: S2-3, fim de jogo/saída). */
  destroy(): void {
    this.hideBar();
    this.sprite?.destroy();
    this.sprite = undefined;
    this.arc?.destroy();
    this.arc = undefined;
    this.warn?.destroy();
    this.warn = undefined;
    this.warnTile?.destroy();
    this.warnTile = undefined;
    for (const a of this.arrows) a.destroy();
    this.arrows = [];
    this.target?.destroy();
    this.target = undefined;
    this.clearShadows();
  }

  private clearShadows(): void {
    for (const o of this.shadows) o.destroy();
    for (const o of this.oldShadows) o.destroy();
    this.shadows = [];
    this.oldShadows = [];
  }
}

/** Vida do troll pela dificuldade (atalho para a HUD/testes). */
export const trollHp = (d: CoopDifficulty): number => BOSS_HP[d];
