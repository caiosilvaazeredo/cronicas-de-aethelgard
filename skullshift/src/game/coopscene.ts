/**
 * CoopDirector: o modo coop "O Elo Partido" dentro da GameScene (docs/coop/ARQUITETURA.md §§1–3, 8.2).
 *
 * A GameScene só ganha ganchos de 1–2 linhas (`this.coop?.…`, ramos `mode === 'coop'`) e entrega um
 * `CoopHost` com o que já tem. Toda a lógica do coop na cena fica aqui:
 *
 * - converte os dois `Fighter` em `CoopPlayerView` e chama `coopStep` (coop.ts) em PASSO FIXO de STEP_MS
 *   (acumulador, no máximo 4 passos por update: num monitor de 120 Hz o coop não corre 2×);
 * - traduz os `CoopEvent` em jogo: troca de forma no passe, item que cai, balão, reanimar, volta, degrau,
 *   câmera da dupla (paredes invisíveis, avanço, puxão), vida da dupla, fim de jogo;
 * - falas da fase (`COOP_BEATS`) e falas curtas (`COOP_REVIVE`, `COOP_PASS`, `COOP_WIPE`, `COOP_WAIT`);
 * - chefe do coop (`CoopBoss`, coopboss.ts) na arena de `coop_boss`;
 * - save do coop (coopsave.ts) e o resumo para o online (`hash()`).
 *
 * Determinismo: nada de Math.random/Date.now/scene.time na regra. Sorteios pelo `SeededRng` do diretor
 * (semente da sala no online; do id da fase no local). Timers de regra contam passos do coop. O Xamã não
 * aparece para a dupla (cânone): a volta é direta, sem a nuvem de `GameScene.revive`.
 *
 * Este arquivo não importa Phaser em tempo de execução (só tipos): o teste (`coopscene.test.ts`) roda o
 * diretor com um host falso, sem navegador.
 */
import type Phaser from 'phaser';
import type { Sfx } from './settings';
import { DEATH_Y, DEPTH, FLOOR_Y, TILE, W } from '../config';
import { CHAR_TO_ITEM, CHARS, type CharId, type ItemId } from './characters';
import type { Intent } from './controls';
import type { HitBox } from './Fighter';
import type { BossBar } from './boss';
import { SeededRng } from '../net/rng';
import { hashValues } from '../net/hash';
import {
  BAL,
  PERFECT_INVULN,
  PULL_F,
  REVIVE_INVULN,
  REVIVER_INVULN,
  THROW_INVULN,
  coopStep,
  createCoopState,
  hashCoop,
  suppressAttack,
  type CoopBase,
  type CoopDifficulty,
  type CoopEvent,
  type CoopInput,
  type CoopLevelView,
  type CoopPlayerView,
  type CoopPoint,
  type CoopState,
  type Pi,
} from './coop';
import { COOP_BEATS, COOP_BOSS as BOSS_LINES, COOP_PASS, COOP_REVIVE, COOP_REVIVE_EARLY, COOP_REVIVE_LATE, COOP_WAIT, COOP_WIPE, type CoopBeat, type CoopLevelId, type CoopLine } from '../data/coop';
import { COOP_BOSS as BOSS_SPOT, COOP_LEVEL_META, type CoopLevelMeta } from './coopLevels';
import { CoopBoss, type BossAct, type BossPlayer } from './coopboss';
import { markCoopDone } from './coopsave';

/** Passo da simulação do coop (o mesmo 1/60 s do NetSession). */
export const STEP_MS = 1000 / 60;
/** No máximo isto de passos por update (aba que voltou do fundo não roda 10 s de uma vez). */
export const MAX_STEPS = 4;
/** Faixa da borda de saída que conta como "chegou" e parede invisível nas bordas. */
export const EDGE_PX = 48;
export const WALL_PX = 22;
/** Balão sobre o último chão firme (morte na água/buraco). */
export const BALLOON_ABOVE = 48;
/** Meia largura de chão maciço exigida dos dois lados para marco e volta (corpo ~40 px + folga). */
export const FIRM_HALF = 24;
/** Folga (px) além da meia largura do corpo para contar como encostado no portão. */
export const GATE_TOUCH = 4;
/** Quem volta "ao lado do parceiro" fica 32 px atrás dele. */
export const BEHIND_MATE = 32;
/** Forma que caiu fica no chão por isto (ms); na água boia 5 s. */
export const DROP_TTL = 9000;
export const DROP_TTL_WATER = 5000;
/** Fonte de forma contra trava (`meta.formSources`): passos seguidos sem a forma até o item voltar. */
export const SOURCE_F = 180;
/** Fim de jogo: passos até recomeçar a fase (a faixa "A dupla caiu" aparece antes). */
export const GAMEOVER_F = 120;
/** Vitória: passos até chamar host.win (deixa a última fala aparecer). */
export const WIN_F = 90;
/** Entrada do troll (parado) e onde a luta começa. */
export const BOSS_ENTER_F = 90;

/**
 * Sons do coop: chave que o diretor e o troll passam a `host.sfx` → som do jogo (`settings.sfx`).
 * 'win' e 'lose' são vinhetas (`jingle`), tratadas à parte pelo host. Só apresentação: nada vai ao resumo.
 */
export const COOP_SFX: Record<string, Sfx> = {
  throw: 'attack',
  catch: 'pick',
  perfect: 'coin',
  drop: 'door',
  deny: 'click',
  revive: 'coin',
  pop: 'hit',
  death: 'death',
  // Aparar estala; bater na guarda soa pedra: o ouvido separa o acerto do erro.
  parry: 'clack',
  guard: 'door',
  hit: 'hit',
  boss: 'boss',
  slam: 'boom',
  wall: 'door',
  rock: 'hit',
  defeated: 'boom',
  jump: 'jump',
};
/** Vinhetas que o host toca com `jingle`. */
export const COOP_JINGLES = ['win', 'lose'] as const;

/** Formas-base da v1 (sem CharId novo: recolor/acessório do coopart.ts por cima). */
export const COOP_BASE_CHAR: Record<CoopBase, CharId> = { pico: 'goblin', bolota: 'gnome' };
export const COOP_BASES: readonly [CoopBase, CoopBase] = ['pico', 'bolota'];

/**
 * Habilidades da história fora do kit da dupla (testes v1, S1-3): a picareta escala qualquer paredão ou portão
 * e a cambalhota/parada de mão salta 1,34×; as duas furam as réguas de altura feitas para o passe e o degrau.
 */
export const COOP_KIT_DROP: ReadonlySet<string> = new Set(['pickaxe', 'flip']);
const other = (p: Pi): Pi => (p === 0 ? 1 : 0);
/** Distância entre os dois que conta como "se separaram" para o gatilho 'split' das falas (6 tiles). */
export const COOP_SPLIT_PX = 6 * TILE;
/** O kit da dupla a partir da lista de habilidades da história (igual nos dois aparelhos). */
export const coopKit = (all: readonly string[]): string[] => all.filter((id) => !COOP_KIT_DROP.has(id));

// ---------------------------------------------------------------------------------------------
// O que o diretor usa de um Fighter (o Fighter de verdade satisfaz isto sem adaptador)
// ---------------------------------------------------------------------------------------------

export interface CoopFighter {
  /** Salto do degrau, empurrão e esticada (o Fighter tem; dublês de teste podem não ter). */
  springJump?(vy: number): void;
  knockback?(dir: number, power?: number): void;
  squash?(sx: number, sy: number, dur: number): void;
  readonly x: number;
  readonly feet: number;
  readonly onGround: boolean;
  readonly invulnerable: boolean;
  readonly baseChar: CharId;
  alive: boolean;
  facing: 1 | -1;
  attackId: number;
  /** Corta a arrancada da ficha (Fighter.noDash). */
  noDash?: boolean;
  def: { id: CharId; head: number };
  sprite: { y: number; setVisible(v: boolean): unknown };
  body: {
    width: number;
    height: number;
    velocity: { x: number; y: number };
    setVelocityY(v: number): unknown;
    reset(x: number, y: number): unknown;
  };
  onHurt?: (f: never) => void;
  protect(ms: number): void;
  respawn(x: number, feetY: number): void;
  activeHitBox(): HitBox | null;
  setShown?(v: boolean): void;
}

/** Quem fala: o jogador (balão sobre ele), os dois (balão entre eles), legenda no alto ou o troll (no alto, com etiqueta). */
export type CoopSpeakerAt = Pi | 'both' | 'caption' | 'troll';

/** Desenhos do coop (osso em voo, balão, puxão). Opcional: sem ele o diretor roda só a regra. */
export interface CoopFx {
  /** `by`: quem lançou (o rastro sai na cor dele). */
  passStart?(form: string, x: number, y: number, by?: Pi): void;
  pass?(x: number, y: number): void;
  passEnd?(): void;
  balloon?(owner: Pi, x: number, y: number, frac: number, revive: number): void;
  balloonEnd?(owner: Pi, how: 'revive' | 'pop' | 'wipe'): void;
  puff?(x: number, y: number): void;
  /** Reanimou: o elo brilha entre os dois jogadores. */
  link?(x: number, y: number): void;
}

/** O que a GameScene entrega ao diretor (ARQUITETURA §8.2, ampliado para o diretor não importar Phaser). */
export interface CoopHost {
  scene?: Phaser.Scene;
  players(): CoopFighter[];
  screen(): number;
  screenCount(): number;
  transitioning(): boolean;
  goScreen(n: number): void;
  checkpointX(): number;
  setCheckpointX?(x: number): void;
  /** Chão maciço sob x (null = buraco) e o chão mais perto (como Level.nearestGround). */
  groundY(x: number): number | null;
  nearestGround(x: number, dir: number, min?: number, max?: number): number;
  /**
   * Chão que a maré (ou outra água da fase) nunca cobre sob x. Opcional: sem ele, todo chão maciço serve.
   * O diretor junta com `firmAt` (chão maciço dos dois lados do corpo) para marco e volta (testes v1, S1-4).
   */
  dryAt?(x: number): boolean;
  /** Portões da dupla FECHADOS agora (retângulos do mundo). A forma que escala cai ao encostar (FASES §6.8). */
  closedGates?(): ReadonlyArray<{ x1: number; x2: number; top: number; bottom: number }>;
  /** Chão/parede sólido (o osso em voo cai ao encostar). */
  solidAt(x: number, y: number): boolean;
  /** Pés abaixo disto = água/queda (com a maré). */
  deathY(): number;
  tileX(screen: number, tile: number): number;
  /** Cria o jogador `pi` (Fighter + addPlayer, com o dispositivo da tela da dupla). */
  spawnPlayer(pi: Pi, char: CharId, x: number, feet: number): CoopFighter;
  /** Troca de forma (GameScene.transform). `quick`: sem a fumaça demorada (passe). */
  transform(pi: Pi, char: CharId, quick?: boolean): void;
  /**
   * Item no chão. No coop o prazo (`ttl`, ms) conta PASSOS do coop (`tickItems`), não o relógio da cena:
   * vence no mesmo passo nos dois aparelhos.
   */
  spawnItem(x: number, kind: ItemId, ttl: number, floorY?: number): void;
  /** Um passo do coop: desconta o prazo dos itens que o diretor soltou. */
  tickItems?(): void;
  /** Há item `kind` no chão do cenário atual, ou inimigo vivo nele que solta esse item (fonte de forma). */
  formOnField?(kind: ItemId): boolean;
  /** Começo da luta do troll: trilha do chefe. */
  bossMusic?(): void;
  /** Golpe do chefe no jogador (killFighter → died). */
  hitPlayer(pi: Pi): void;
  popText(x: number, y: number, text: string, color: string): void;
  banner(text: string, ms: number, sub?: string): void;
  speak(who: CoopSpeakerAt, text: string, ms: number): void;
  sfx?(key: string, rate?: number): void;
  shake?(ms: number, k: number): void;
  /** Clarões ligados (ajuste) e estouro grande: só desenho do troll. */
  flashes?(): boolean;
  boom?(x: number, y: number): void;
  /** HUD: forma atual de cada jogador. */
  setChar?(pi: Pi, char: CharId): void;
  bar?(): BossBar | undefined;
  /** Recomeça a fase (fim de jogo). */
  restart(): void;
  /** Fase vencida: falas de fim e volta ao mapa do coop. */
  win(timeS: number): void;
  fx?: CoopFx;
}

export interface CoopArgs {
  level: CoopLevelId;
  diff: CoopDifficulty;
  /** Semente da partida (a da sala no online). Padrão: do id da fase. */
  seed?: number;
  /** Os dois aparelhos salvam no online (cada um no proprio save). Padrão: true. */
  save?: boolean;
}

/** Sólido estático do mapa a partir dos segmentos de chão (maciços) e flutuantes (prancha fina). */
export function levelSolidAt(lv: { segments: ReadonlyArray<readonly number[]>; floats: ReadonlyArray<readonly number[]> }, x: number, y: number): boolean {
  for (const [s, n, h = 0] of lv.segments) if (x >= s * TILE && x < (s + n) * TILE && y >= FLOOR_Y - h * TILE) return true;
  for (const [s, n, h = 0] of lv.floats) {
    const top = FLOOR_Y - h * TILE;
    if (x >= s * TILE && x < (s + n) * TILE && y >= top && y <= top + 24) return true;
  }
  return false;
}

const seedOf = (id: string): number => hashValues([id, 'coop']);
/** Item de uma forma (variante: o da forma base, como o "leque" do lagarto azul). */
export const itemOf = (c: string): ItemId | undefined => CHAR_TO_ITEM[c] ?? CHAR_TO_ITEM[CHARS[c as CharId]?.base ?? ''];
const HELD: CoopInput = { reserve: false, attack: false, jump: false, down: false, dirX: 0 };

/** Comando cru do controle → comando do coop. `attack`/`jump` contam segurando (reanimar segura ATAQUE). */
export function toCoopInput(i: Intent | undefined, reserveLatch = false): CoopInput {
  if (!i) return { ...HELD, reserve: reserveLatch };
  return {
    reserve: reserveLatch || !!i.reserve,
    attack: !!(i.attackHeld || i.attack),
    jump: !!(i.jumpHeld || i.jump),
    down: !!i.crouch,
    dirX: i.move > 0.3 ? 1 : i.move < -0.3 ? -1 : 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Diretor
// ---------------------------------------------------------------------------------------------

export class CoopDirector {
  readonly id: CoopLevelId;
  readonly diff: CoopDifficulty;
  readonly state: CoopState;
  readonly meta?: CoopLevelMeta;
  readonly rng: SeededRng;
  boss?: CoopBoss;
  /** Passos do coop desde o começo da fase (tempo da fase = frame / 60). */
  frame = 0;
  private acc = 0;
  private raw: [Intent | undefined, Intent | undefined] = [undefined, undefined];
  /** RESERVA apertada desde o último passo (o update pode não rodar passo nenhum num quadro de 120 Hz). */
  private latch: [boolean, boolean] = [false, false];
  private prev: [{ reserve: boolean; attack: boolean; jump: boolean }, { reserve: boolean; attack: boolean; jump: boolean }] = [
    { reserve: false, attack: false, jump: false },
    { reserve: false, attack: false, jump: false },
  ];
  private diedAt: [CoopPoint | undefined, CoopPoint | undefined] = [undefined, undefined];
  private lastGround: [CoopPoint | undefined, CoopPoint | undefined] = [undefined, undefined];
  private hurtAgo: [number, number] = [255, 255];
  /** Maior x de cada jogador no cenário atual (linha de saída dos pontos de dupla). */
  private reach: [number, number] = [0, 0];
  private pulled?: Pi;
  private beats: CoopBeat[];
  private beatBusy = 0;
  /**
   * Gatilhos das falas no cenário atual (C1/C5): quem pegou o 1º passe e quem foi na frente na 1ª separação.
   * Só apresentação (fora do hash): sai dos eventos e posições da regra, iguais nos dois aparelhos.
   */
  private beatOn: { screen: number; pass?: Pi } = { screen: -1 };
  private bossLines: CoopLine[] = [];
  private bossStarted = false;
  private overF = 0;
  private winF = 0;
  private won = false;
  private readonly save: boolean;
  /** Fonte de forma: itens distintos de `meta.formSources`, passos sem a forma e se já armou (entram no hash). */
  private readonly srcItems: ItemId[];
  private srcIdle: number[];
  private srcArmed: number[];
  /** Pele de Pico/Bolota (só visual, fora da regra e do hash): desliga no `dispose`. */
  private skinOff: Array<() => void> = [];
  private disposed = false;
  /** Fim de jogo pendente / vitória pendente: a regra para de rodar. */
  get ended(): boolean {
    return this.overF > 0 || this.won;
  }

  constructor(
    private host: CoopHost,
    args: CoopArgs,
  ) {
    this.id = args.level;
    this.diff = args.diff;
    this.save = args.save !== false;
    this.meta = COOP_LEVEL_META[args.level as keyof typeof COOP_LEVEL_META];
    this.state = createCoopState(args.diff, { boss: args.level === BOSS_SPOT.level, left: 0 });
    this.rng = new SeededRng(args.seed ?? seedOf(args.level));
    this.beats = [...(COOP_BEATS[args.level] ?? [])];
    this.srcItems = [...new Set((this.meta?.formSources ?? []).map((q) => q.item))];
    this.srcIdle = this.srcItems.map(() => 0);
    this.srcArmed = this.srcItems.map(() => 0);
  }

  // ---------- começo ----------

  /** Cria Pico (P1) e Bolota (P2) nos tiles de início da fase, 96 px entre eles por padrão. */
  spawnPlayers(): CoopFighter[] {
    const [t1, t2] = this.meta?.starts ?? [1, 3];
    const out: CoopFighter[] = [];
    for (const pi of [0, 1] as Pi[]) {
      const want = this.host.tileX(0, pi === 0 ? t1 : t2);
      const x = this.host.nearestGround(want, 1, 48, W - 48);
      const feet = this.host.groundY(x) ?? FLOOR_Y;
      const f = this.host.spawnPlayer(pi, COOP_BASE_CHAR[COOP_BASES[pi]], x, feet);
      // FOR4-02 (FASES §6.10): no coop ninguém tem a arrancada do goblin (793/955 px de pulo dispensavam o passe
      // do vau de 10 tiles). Só o coop: a história e o Versus criam o Fighter sem isto.
      f.noDash = true;
      // A câmera da dupla pausa o puxão de quem está apanhando: anota o dano (mantém o efeito de antes).
      const before = f.onHurt as ((ff: CoopFighter) => void) | undefined;
      (f as { onHurt?: (ff: CoopFighter) => void }).onHurt = (ff) => {
        before?.(ff);
        this.noteHurt(pi);
      };
      this.lastGround[pi] = { x, y: feet };
      out.push(f);
    }
    this.host.setCheckpointX?.(Math.min(out[0].x, out[1].x));
    this.dressPlayers();
    return out;
  }

  /**
   * Arte do coop e pele de Pico (túnica azul) / Bolota (gorro vermelho) sobre o goblin/gnomo. Só visual:
   * import dinâmico (este arquivo não puxa Phaser em tempo de execução; sem cena, como no teste, nada).
   * `makeCoopArt` é idempotente e cobre a entrada pelo online, que não passa pela CoopScene.
   */
  private dressPlayers(): void {
    const scene = this.host.scene;
    if (!scene) return;
    void import('./coopart')
      .then(({ makeCoopArt, attachCoopSkin }) => {
        if (this.disposed || !scene.sys) return;
        makeCoopArt(scene);
        for (const pi of [0, 1] as Pi[])
          this.skinOff.push(attachCoopSkin(scene, () => this.host.players()[pi]?.sprite as Phaser.GameObjects.Sprite | undefined, COOP_BASES[pi]));
      })
      .catch(() => undefined);
  }

  private get fs(): CoopFighter[] {
    return this.host.players();
  }

  // ---------- ganchos de update ----------

  /** Controle lido neste quadro (lido SEMPRE, mesmo do caído: ele guia o balão). */
  noteInput(pi: number, raw: Intent): void {
    if (pi !== 0 && pi !== 1) return;
    this.raw[pi] = raw;
    if (raw.reserve) this.latch[pi] = true;
  }

  /** Zera o golpe de `pi` enquanto ele reanima o parceiro (o ATAQUE não "vaza"). */
  suppress(pi: number): boolean {
    if (pi !== 0 && pi !== 1) return false;
    const f = this.fs[pi];
    // Perto do balão o 1º aperto já é de reanimar: não sai golpe nem tiro junto.
    return suppressAttack(this.state, pi, f ? { x: f.x, feet: f.feet, bodyH: f.body.height } : undefined);
  }

  /** Levou dano (Fighter.onHurt ou golpe que derrubou). */
  noteHurt(pi: Pi): void {
    this.hurtAgo[pi] = 0;
  }

  /**
   * killFighter no coop: só anota onde fica o balão; o próximo passo entrega em `lvl.died`.
   * Na água/queda (ou pés abaixo do chão de morte), o balão fica no último chão firme, 48 px acima.
   */
  died(pi: number, cause: 'hit' | 'water' | 'fall' | 'eaten' = 'hit'): void {
    if (pi !== 0 && pi !== 1) return;
    const f = this.fs[pi];
    this.noteHurt(pi);
    const sunk = cause === 'water' || cause === 'fall' || !f || f.feet > this.host.deathY() - 4;
    const g = this.lastGround[pi];
    this.diedAt[pi] = sunk && g ? { x: g.x, y: g.y - BALLOON_ABOVE } : { x: f ? f.x : 0, y: f ? f.feet - f.body.height / 2 : FLOOR_Y - BALLOON_ABOVE };
  }

  /** Um quadro de update: roda 0..MAX_STEPS passos fixos. Devolve os eventos aplicados (testes/HUD). */
  tick(delta: number): CoopEvent[] {
    this.acc += Math.max(0, delta);
    let n = Math.floor(this.acc / STEP_MS);
    if (n > MAX_STEPS) {
      n = MAX_STEPS;
      this.acc = 0;
    } else this.acc -= n * STEP_MS;
    const all: CoopEvent[] = [];
    for (let i = 0; i < n; i++) all.push(...this.step());
    return all;
  }

  /** Um passo da simulação do coop (o online chama direto, no passo fixo do NetSession). */
  step(): CoopEvent[] {
    const fs = this.fs;
    if (fs.length < 2) return [];
    if (this.overF > 0) {
      if (--this.overF === 0) {
        this.dispose();
        this.host.restart();
      }
      return [];
    }
    if (this.won) {
      if (this.winF > 0 && --this.winF === 0) this.finish();
      return [];
    }
    this.frame++;
    this.host.tickItems?.();
    this.gateDrop();
    const views = [this.view(0), this.view(1)] as [CoopPlayerView, CoopPlayerView];
    for (const p of [0, 1] as Pi[]) {
      const f = fs[p];
      if (f.alive && f.onGround && this.standsFirm(f)) this.lastGround[p] = { x: f.x, y: f.feet };
      if (this.hurtAgo[p] < 255) this.hurtAgo[p]++;
    }
    const lvl = this.levelView(views);
    const acts: BossAct[] = [];
    const bp = this.boss ? ([this.bossPlayer(0), this.bossPlayer(1)] as [BossPlayer, BossPlayer]) : undefined;
    if (this.boss && this.state.boss && bp) {
      this.boss.sim.collect(this.state.boss, bp, acts);
      lvl.boss = this.boss.sim.view();
    }
    const ev = coopStep(this.state, views, lvl);
    if (this.boss && this.state.boss && bp) this.boss.sim.step(this.state.boss, bp, this.diff, ev, acts);
    this.diedAt = [undefined, undefined];
    for (const p of [0, 1] as Pi[]) {
      this.prev[p] = { reserve: views[p].input.reserve, attack: views[p].input.attack, jump: views[p].input.jump };
      this.latch[p] = false;
    }
    this.apply(ev);
    if (acts.length) this.applyBoss(acts);
    this.formSources();
    this.updateFx();
    this.noteBeatTriggers();
    if (this.beatBusy > 0) this.beatBusy--;
    return ev;
  }

  // ---------- retratos ----------

  private view(p: Pi): CoopPlayerView {
    const f = this.fs[p];
    const base = COOP_BASES[p];
    const input = toCoopInput(this.raw[p], this.latch[p]);
    return {
      x: f.x,
      feet: f.feet,
      vy: f.body.velocity.y,
      grounded: f.onGround,
      alive: f.alive,
      form: f.def.id === f.baseChar ? base : f.def.id,
      base,
      facing: f.facing,
      bodyW: f.body.width,
      bodyH: f.body.height,
      input,
      inputPrev: this.prev[p],
      hurtAgo: this.hurtAgo[p],
    };
  }

  private bossPlayer(p: Pi): BossPlayer {
    const f = this.fs[p];
    return {
      x: f.x,
      feet: f.feet,
      vy: f.body.velocity.y,
      alive: f.alive,
      invulnerable: f.invulnerable,
      bodyW: f.body.width,
      bodyH: f.body.height,
      hit: f.alive ? f.activeHitBox() : null,
      attackId: f.attackId,
      formed: f.def.id !== f.baseChar,
    };
  }

  /** Linha de saída (px) do ponto de dupla deste cenário, se houver. */
  private exitLine(screen: number): number | undefined {
    const pts = this.meta?.points.filter((q) => q.screen === screen && q.exitLine > 0);
    if (!pts?.length) return undefined;
    return screen * W + Math.max(...pts.map((q) => q.exitLine)) * TILE;
  }

  private levelView(v: [CoopPlayerView, CoopPlayerView]): CoopLevelView {
    const sc = this.host.screen();
    const right = (sc + 1) * W - EDGE_PX;
    const line = this.exitLine(sc);
    for (const p of [0, 1] as Pi[]) if (v[p].alive) this.reach[p] = Math.max(this.reach[p], v[p].x);
    const lineOk = line === undefined || (this.reach[0] >= line && this.reach[1] >= line);
    const at = (p: Pi) => !this.host.transitioning() && lineOk && v[p].alive && v[p].x >= right;
    return {
      screens: this.host.screenCount(),
      screenIdx: sc,
      edgeReached: [at(0), at(1)],
      solidAt: (x, y) => this.host.solidAt(x, y),
      deathY: Math.max(this.host.deathY(), DEATH_Y - 400),
      died: this.diedAt[0] || this.diedAt[1] ? [this.diedAt[0], this.diedAt[1]] : undefined,
    };
  }

  // ---------- telas (no lugar de updateStoryScreens) ----------

  /**
   * Paredes invisíveis do cenário atual: ninguém volta pela borda de entrada nem passa da de saída sem o
   * outro (só o coop manda avançar, por `camAdvance`). No último cenário a saída fica aberta (meta da fase).
   */
  updateScreens(): void {
    if (this.host.transitioning()) return;
    const sc = this.host.screen();
    const a = sc * W + WALL_PX;
    const last = sc >= this.host.screenCount() - 1;
    const b = last ? Infinity : (sc + 1) * W - WALL_PX;
    for (const f of this.fs) {
      if (!f.alive) continue;
      if (f.x < a) f.body.reset(a, f.sprite.y);
      else if (f.x > b) f.body.reset(b, f.sprite.y);
    }
  }

  /** x da câmera em pé: média dos vivos (deitado a câmera mostra o cenário inteiro). */
  cameraX(): number | undefined {
    const alive = this.fs.filter((f) => f.alive);
    if (!alive.length) return undefined;
    return alive.reduce((s, f) => s + f.x, 0) / alive.length;
  }

  /** Marco de controle no coop: o jogador vivo e no chão MAIS ATRÁS (nunca deixa o atrasado sem chão). */
  checkpointCandidate(): number | undefined {
    const ok = this.fs.filter((f) => f.alive && f.onGround);
    if (ok.length < 2) return undefined;
    const f = ok[0].x <= ok[1].x ? ok[0] : ok[1];
    // Só chão firme (S1-4): em pé sobre o chão maciço (não plataforma, caixote ou beirada do vão) e seco.
    return this.standsFirm(f) ? f.x : undefined;
  }

  /**
   * Porta da dupla (FASES §6.8): a forma que escala parede (aranha) não sobe o portão fechado. Ao encostar
   * nele, a forma cai (vira item no chão, como o passe perdido) e o jogador volta à base: o portão só abre
   * com o parceiro na placa.
   */
  private gateDrop(): void {
    const gates = this.host.closedGates?.();
    if (!gates?.length) return;
    const fs = this.fs;
    for (const p of [0, 1] as Pi[]) {
      const f = fs[p];
      if (!f.alive || f.def.id === f.baseChar || !CHARS[f.def.id]?.climb) continue;
      const hw = f.body.width / 2 + GATE_TOUCH;
      const touch = gates.some((g) => f.x >= g.x1 - hw && f.x <= g.x2 + hw && f.feet > g.top && f.feet - f.body.height < g.bottom);
      if (!touch) continue;
      const form = f.def.id;
      this.host.transform(p, f.baseChar, true);
      this.host.setChar?.(p, f.baseChar);
      const kind = itemOf(form);
      const back = f.facing === 1 ? -1 : 1;
      if (kind) this.host.spawnItem(f.x + back * 48, kind, DROP_TTL);
      this.host.popText(f.x, f.feet - f.def.head - 30, 'PORTÃO!', '#ff8a7a');
    }
  }

  /**
   * Fonte de forma contra trava (LD3-01, R3-02): a forma está "viva" se alguém está nela (de pé ou em balão),
   * se há passe dela no ar, item dela no chão ou inimigo vivo que a solta. Só arma depois que a forma esteve
   * com a dupla ou no cenário da fonte (inimigo que a solta; nunca aparece no começo da fase). Com SOURCE_F passos seguidos sem ela, o item volta na fonte do
   * cenário atual mais perto da dupla. Conta passos; os contadores entram no `hash()`.
   */
  private formSources(): void {
    if (!this.srcItems.length || this.ended) return;
    const fs = this.fs;
    const sc = this.host.screen();
    const busy = this.host.transitioning();
    this.srcItems.forEach((item, i) => {
      const held = ([0, 1] as Pi[]).some((p) => (fs[p].alive || !!this.state.balloons[p]) && fs[p].def.id !== fs[p].baseChar && itemOf(fs[p].def.id) === item);
      const flying = !!this.state.pass && itemOf(this.state.pass.form) === item;
      const here = this.meta!.formSources.filter((q) => q.item === item && q.at[0] === sc);
      // Arma quando a forma esteve com a dupla, ou (S4-9, volta 4) esteve no cenário da fonte: o inimigo que a
      // solta (ou o item no chão). Se o lagarto morre na água sem soltar o leque, a fonte ainda o devolve.
      // Continua sem aparecer no começo: enquanto o inimigo vive, `formOnField` segura a contagem.
      const onField = !!here.length && !busy && !!this.host.formOnField?.(item);
      if (held || flying || onField) this.srcArmed[i] = 1;
      if (!this.srcArmed[i] || !here.length || busy || held || flying || onField) {
        this.srcIdle[i] = 0;
        return;
      }
      if (++this.srcIdle[i] < SOURCE_F) return;
      this.srcIdle[i] = 0;
      // Mais perto da dupla (média dos vivos; empate: a primeira da lista).
      const alive = fs.filter((f) => f.alive);
      const mid = alive.length ? alive.reduce((a, f) => a + f.x, 0) / alive.length : this.host.checkpointX();
      let best = here[0];
      for (const q of here) if (Math.abs(this.host.tileX(sc, q.at[1]) - mid) < Math.abs(this.host.tileX(sc, best.at[1]) - mid)) best = q;
      const x = this.host.tileX(sc, best.at[1]);
      const floor = FLOOR_Y - (best.at[2] ?? 0) * TILE;
      this.host.spawnItem(x, item, DROP_TTL, floor);
      this.host.popText(x, floor - 70, '!', '#ffe066');
    });
  }

  /** Chão firme em x: maciço de `x − FIRM_HALF` a `x + FIRM_HALF`, na mesma altura, e fora da maré. */
  firmAt(x: number): boolean {
    const y = this.host.groundY(x);
    if (y === null) return false;
    if (this.host.groundY(x - FIRM_HALF) !== y || this.host.groundY(x + FIRM_HALF) !== y) return false;
    return this.host.dryAt ? this.host.dryAt(x) : true;
  }

  private standsFirm(f: CoopFighter): boolean {
    const y = this.host.groundY(f.x);
    return y !== null && Math.abs(f.feet - y) <= 4 && this.firmAt(f.x);
  }

  /** O x de chão firme mais perto de `want` no cenário (de 8 em 8 px; empate: para trás). */
  private firmNear(want: number, sc: number): number | undefined {
    const a = sc * W + 60;
    const b = (sc + 1) * W - 60;
    const x0 = Math.round(Math.max(a, Math.min(b, want)));
    for (let d = 0; d <= W; d += 8) {
      if (x0 - d >= a && this.firmAt(x0 - d)) return x0 - d;
      if (d && x0 + d <= b && this.firmAt(x0 + d)) return x0 + d;
    }
    return undefined;
  }

  /** A dupla pode terminar a fase agora (os dois de pé, ou um de pé e o outro em balão). */
  canFinish(): boolean {
    if (this.ended || this.state.respawn[0] > 0 || this.state.respawn[1] > 0) return false;
    const fs = this.fs;
    return (fs[0].alive || !!this.state.balloons[0]) && (fs[1].alive || !!this.state.balloons[1]) && (fs[0].alive || fs[1].alive);
  }

  /** Vitória da fase (checkGoal da GameScene ou derrota do troll). */
  win(): void {
    if (this.won) return;
    this.won = true;
    this.winF = WIN_F;
    this.host.sfx?.('win');
  }

  private finish(): void {
    const t = Math.round((this.frame / 60) * 10) / 10;
    if (this.save) markCoopDone(this.id, t);
    this.host.win(t);
  }

  /** Resumo para o online (somar ao `misc` do netState). */
  hash(): number {
    return hashValues([hashCoop(this.state), this.boss ? this.boss.sim.hash() : 0, this.rng.state, this.frame, ...this.reach, ...this.srcIdle, ...this.srcArmed]);
  }

  // ---------- falas ----------

  /** Gatilhos do cenário atual: zera ao trocar de cenário (o 1º passe vem do `apply`). */
  private noteBeatTriggers(): void {
    const sc = this.host.screen();
    if (this.beatOn.screen !== sc) this.beatOn = { screen: sc };
  }

  /**
   * Gatilho 'split', lido na hora da fala (S4-11, volta 4): os dois vivos, a COOP_SPLIT_PX ou mais, e o da
   * frente numa forma (sem forma na dupla não há o que passar). Devolve quem está na frente agora.
   * R5-11: com `needForm = false` é o gatilho 'apart' (a mesma separação, sem exigir forma).
   */
  private splitAhead(needForm = true): Pi | undefined {
    const [a, b] = this.fs;
    if (!a.alive || !b.alive || Math.abs(a.x - b.x) < COOP_SPLIT_PX) return undefined;
    const front: Pi = b.x > a.x ? 1 : 0;
    const f = this.fs[front];
    return !needForm || f.def.id !== f.baseChar ? front : undefined;
  }

  /**
   * No lugar de updateBeats da história: falas da fase na ordem, cada uma no seu gatilho (`CoopBeat[3]`):
   * 'arrive' quando a câmera chega no cenário; 'pass', 'split' e 'apart' quando acontecem no próprio cenário (a que
   * não aconteceu até a câmera sair é descartada). Falante relativo: 'x' (quem jogou / foi na frente) e 'f'.
   */
  updateBeats(): void {
    if (this.beatBusy > 0 || this.host.transitioning() || this.ended) return;
    const sc = this.host.screen();
    this.beats = this.beats.filter((b) => (b[3] ?? 'arrive') === 'arrive' || b[0] >= sc);
    const pass = this.beatOn.screen === sc ? this.beatOn.pass : undefined;
    const split = this.splitAhead();
    const apart = this.splitAhead(false);
    const i = this.beats.findIndex((b) => {
      const t = b[3] ?? 'arrive';
      return t === 'arrive' ? b[0] <= sc : b[0] === sc && (t === 'pass' ? pass : t === 'apart' ? apart : split) !== undefined;
    });
    if (i >= 0) {
      const b = this.beats.splice(i, 1)[0];
      const t = b[3] ?? 'arrive';
      // 'x'/'f': no passe, quem jogou é o outro de quem pegou; na separação e na chegada, quem está na frente.
      const ahead: Pi =
        t === 'pass'
          ? other(pass as Pi)
          : t === 'split'
            ? (split as Pi)
            : t === 'apart'
              ? (apart as Pi)
              : this.fs[1].x > this.fs[0].x
                ? 1
                : 0;
      const k = b[1];
      const who: CoopSpeakerAt =
        k === 'p' ? 0 : k === 'b' ? 1 : k === 'd' ? 'both' : k === 'x' ? ahead : k === 'f' ? other(ahead) : 'caption';
      const ms = this.say(who, b[2]);
      if (k === 'v') this.showVision(ms);
      return;
    }
    const l = this.bossLines[0];
    if (l) {
      this.bossLines.shift();
      // O troll fala com etiqueta própria ("TROLL DO VAU"), sem o "Troll:" colado no texto.
      this.say(l.who === 'pico' ? 0 : l.who === 'bolota' ? 1 : l.who === 'dupla' ? 'both' : l.who === 'troll' ? 'troll' : 'caption', l.text);
    }
  }

  private say(who: CoopSpeakerAt, text: string, extra = 0): number {
    const f = 90 + text.length * 3 + extra;
    this.beatBusy = f + 20;
    const ms = Math.round(f * STEP_MS);
    this.host.speak(who, text, ms);
    return ms;
  }

  /**
   * Visão de longe (`meta.vision`, coop_3): a figura `coop_vision` no horizonte, atrás do chão e sem corpo,
   * enquanto a legenda 'v' está aberta; some em 600 ms quando ela fecha. Só apresentação (fora do resumo) e
   * só se a textura existir (o coopart.ts entra por import dinâmico).
   */
  private showVision(ms: number): void {
    const scene = this.host.scene;
    const v = this.meta?.vision;
    if (!scene || !v || !scene.textures.exists('coop_vision')) return;
    const img = scene.add
      .image(this.host.tileX(v[0], v[1]), FLOOR_Y - 3 * TILE, 'coop_vision')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.clouds + 0.5)
      .setAlpha(0);
    scene.tweens.add({ targets: img, alpha: 0.85, duration: 400 });
    scene.time.delayedCall(ms, () => {
      if (!img.active) return;
      scene.tweens.add({ targets: img, alpha: 0, duration: 600, onComplete: () => img.destroy() });
    });
  }

  private quip(who: Pi, text: string): void {
    if (this.beatBusy > 0) return;
    this.host.speak(who, text, 1400);
    this.beatBusy = 100;
  }

  // ---------- chefe ----------

  /**
   * Começa a luta do troll (GameScene: no lugar de updateBossArena quando o coop está na arena). Chamado a
   * cada update; só faz algo uma vez, quando a câmera chega no cenário da arena.
   */
  updateBoss(): void {
    if (!this.state.boss || this.bossStarted || this.host.transitioning()) return;
    if (this.host.screen() !== BOSS_SPOT.screen) return;
    this.bossStarted = true;
    const a = BOSS_SPOT.screen * W;
    const x = this.host.tileX(BOSS_SPOT.screen, BOSS_SPOT.tile);
    const floor = this.host.groundY(x) ?? FLOOR_Y;
    this.boss = new CoopBoss(
      { scene: this.host.scene, bar: () => this.host.bar?.(), sfx: (k, r) => this.host.sfx?.(k, r), shake: (ms, k) => this.host.shake?.(ms, k), flashes: () => this.host.flashes?.() ?? true, boom: (x, y) => this.host.boom?.(x, y) },
      BOSS_SPOT.char,
      { x0: a + 50, x1: a + W - 10, floor, x, seed: (this.rng.state ^ 0x7a011) >>> 0, enterF: BOSS_ENTER_F },
      this.diff,
    );
    this.state.boss.facing = BOSS_SPOT.facing;
    this.boss.show();
    this.host.bossMusic?.();
    this.host.setCheckpointX?.(a + 160);
    this.bossLines = [...BOSS_LINES.intro];
  }

  /**
   * Sai da fase (fim de jogo, recomeço, cena fechando): o troll some e a barra dele na UIScene também
   * (testes v1, S2-3: a barra ficava sobre o cenário 0 depois do fim de jogo).
   */
  dispose(): void {
    this.disposed = true;
    for (const off of this.skinOff.splice(0)) off();
    this.boss?.destroy();
    this.boss = undefined;
  }

  /** Visual do troll (a cada update; a regra anda no passo). */
  updateBossFx(): void {
    this.boss?.update(this.state.boss);
  }

  private applyBoss(acts: BossAct[]): void {
    this.boss?.play(acts, this.state.boss);
    for (const a of acts) {
      if (a.k === 'hurt') this.host.hitPlayer(a.p);
      else if (a.k === 'defended') {
        this.host.popText(a.x, a.y - 30, 'DEFENDEU!', '#9fe3ff');
        // MECANICAS §6: o golpe na guarda empurra quem bateu de perto (o tiro da Bolota não).
        const f = this.fs[a.p];
        if (f?.alive && Math.abs(f.x - a.x) < 120) f.knockback?.(f.x < a.x ? -1 : 1, 160);
      }
      else if (a.k === 'damage' && a.dmg > 1) this.host.popText(a.x, a.y - 40, `×${a.dmg}`, '#ffe066');
      else if (a.k === 'stage') this.bossLines.push(...(a.stage === 1 ? BOSS_LINES.phase2 : BOSS_LINES.phase3));
      else if (a.k === 'defeated') {
        this.bossLines = [...BOSS_LINES.defeat];
        this.boss?.hideBar();
        this.win();
        this.winF = WIN_F * 3;
      }
    }
  }

  // ---------- eventos ----------

  private pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.rng.next() * a.length)];
  }

  private respawnAt(p: Pi, wantX: number): void {
    const f = this.fs[p];
    if (f.alive) return;
    const sc = this.host.screen();
    let x = this.host.nearestGround(wantX, -1, sc * W + 60, (sc + 1) * W - 60);
    // Nunca volta sobre o vão, a beirada ou a água (S1-4): o marco pode ter ficado onde a maré cobre.
    if (!this.firmAt(x)) x = this.firmNear(x, sc) ?? x;
    const feet = this.host.groundY(x) ?? FLOOR_Y;
    f.respawn(x, feet);
    f.setShown?.(true);
    this.lastGround[p] = { x, y: feet };
    this.host.setChar?.(p, f.baseChar);
  }

  private apply(ev: CoopEvent[]): void {
    const fs = this.fs;
    for (const e of ev) {
      switch (e.k) {
        case 'passThrow': {
          const f = fs[e.from];
          this.host.transform(e.from, f.baseChar, true);
          f.protect(THROW_INVULN * STEP_MS);
          this.host.sfx?.('throw', 1.5);
          const o = this.state.pass;
          if (o) this.host.fx?.passStart?.(e.form, o.x, o.y, e.from);
          break;
        }
        case 'passDenied':
          if (e.why !== 'base') this.host.sfx?.('deny');
          if (e.why !== 'base') this.host.popText(fs[e.p].x, fs[e.p].feet - fs[e.p].def.head - 30, 'NÃO', '#ff8a7a');
          break;
        case 'passCatch': {
          const f = fs[e.to];
          this.host.fx?.passEnd?.();
          if (e.dropPrev) {
            const kind = itemOf(e.dropPrev);
            if (kind) this.host.spawnItem(f.x - 40 * f.facing, kind, DROP_TTL);
          }
          this.host.transform(e.to, e.form as CharId, true);
          this.host.sfx?.('catch');
          if (e.perfect) {
            f.protect(PERFECT_INVULN * STEP_MS);
            this.host.popText(f.x, f.feet - f.def.head - 40, 'PERFEITO!', '#ffe066');
            this.host.sfx?.('perfect');
          }
          this.quip(e.to, this.pick(COOP_PASS[COOP_BASES[e.to]]));
          // Gatilho 'pass' das falas: o 1º passe pego no cenário (quem pegou; 'x' = quem jogou).
          if (this.beatOn.screen !== this.host.screen()) this.beatOn = { screen: this.host.screen() };
          if (this.beatOn.pass === undefined) this.beatOn.pass = e.to;
          break;
        }
        case 'passDrop': {
          this.host.fx?.passEnd?.();
          this.host.sfx?.('drop', 1.5);
          const kind = itemOf(e.form);
          if (!kind) break;
          const wet = e.y > this.host.deathY() - 8 || this.host.groundY(e.x) === null;
          this.host.spawnItem(e.x, kind, wet ? DROP_TTL_WATER : DROP_TTL);
          break;
        }
        case 'balloon':
          fs[e.owner].setShown?.(false);
          this.host.fx?.puff?.(e.x, e.y);
          break;
        case 'reviverShield':
          fs[e.by].protect(REVIVER_INVULN * STEP_MS);
          break;
        case 'revive': {
          this.host.fx?.balloonEnd?.(e.owner, 'revive');
          const f = fs[e.owner];
          this.respawnAt(e.owner, e.x);
          const m = fs[e.by];
          if (m) this.host.fx?.link?.((f.x + m.x) / 2, (f.feet - f.def.head / 2 + m.feet - m.def.head / 2) / 2);
          f.protect(REVIVE_INVULN * STEP_MS);
          this.host.sfx?.('revive', 0.7);
          {
            // O sorteio não muda (o rng está no resumo); só o texto, conforme a fase.
            const line = this.pick(COOP_REVIVE[COOP_BASES[e.by]]);
            this.quip(e.by, line === COOP_REVIVE_LATE && this.id !== 'coop_boss' ? COOP_REVIVE_EARLY : line);
          }
          break;
        }
        case 'balloonPop':
          this.host.fx?.balloonEnd?.(e.owner, 'pop');
          this.host.sfx?.('pop');
          break;
        case 'respawn': {
          const m = fs[e.p === 0 ? 1 : 0];
          const x = e.at === 'mate' && m.alive ? m.x - BEHIND_MATE * m.facing : this.host.checkpointX();
          this.respawnAt(e.p, x);
          this.reach[e.p] = Math.max(this.reach[e.p], fs[e.p].x);
          break;
        }
        case 'lifeLost':
          // Na arena a faixa cobriria a barra do troll: lá fica só o ícone de vidas da HUD. Durante a espera da
          // câmera a faixa "Esperando..." da HUD ocupa o mesmo lugar: o aviso sai pequeno sobre quem está de pé.
          if (this.state.boss) break;
          if (this.state.cam.waitFor === undefined) this.host.banner(`Vidas da dupla: ${e.left}`, 1200);
          else {
            const f = fs.find((q) => q.alive);
            if (f) this.host.popText(f.x, f.feet - f.def.head - 30, `Vidas da dupla: ${e.left}`, '#ff9a7a');
          }
          break;
        case 'wipe':
          this.host.fx?.balloonEnd?.(0, 'wipe');
          this.host.fx?.balloonEnd?.(1, 'wipe');
          if (this.boss && this.state.boss) {
            // Testes v1, volta 2 (S3-6): a queda da dupla devolve o troll ao começo da parte da barra (de
            // propósito, MECANICAS §6). Mostra quanto voltou, para não parecer que ele se cura sozinho.
            const before = this.state.boss.hp;
            this.boss.sim.onWipe(this.state.boss);
            const up = this.state.boss.hp - before;
            if (up > 0) { this.host.popText(this.boss.x, this.boss.sim.top - 24, `+${up}`, '#ff9a7a'); this.host.popText(this.boss.x, this.boss.sim.top - 58, 'queda da dupla', '#ff9a7a'); }
          }
          if (this.state.boss) this.host.bar?.()?.setBossHp(this.state.boss.hp / this.state.boss.maxHp);
          this.host.sfx?.('death', 0.7);
          {
            // O sorteio é na hora (o rng está no resumo); com outro balão aberto, a fala entra na frente da fila.
            const line = this.pick(COOP_WIPE);
            if (this.beatBusy > 0) this.bossLines.unshift({ who: 'dupla', side: 'center', text: line });
            else this.say('both', line);
          }
          break;
        case 'gameOver':
          this.overF = GAMEOVER_F;
          this.host.sfx?.('lose');
          this.host.banner('A dupla caiu', 1800, 'De novo, do começo da fase. Junto.');
          break;
        case 'step': {
          // Mola: repõe o pulo duplo, estica quem subiu e achata quem serviu de degrau.
          if (fs[e.top].springJump) fs[e.top].springJump!(e.vy);
          else fs[e.top].body.setVelocityY(e.vy);
          fs[e.base].squash?.(1.15, 0.82, 140);
          this.host.fx?.puff?.(fs[e.top].x, fs[e.top].feet);
          if (e.pushVy) {
            const b = fs[e.base].body;
            b.setVelocityY(b.velocity.y + e.pushVy);
          }
          this.host.sfx?.('jump', 0.9);
          break;
        }
        case 'camWait': {
          // Espera da câmera: um balão só no começo (se não houver outro aberto) e a contagem 3·2·1
          // pequena sobre quem chegou. A faixa grande fica para os momentos da fase.
          const early: Pi = e.waitFor === 0 ? 1 : 0;
          const f = fs[early];
          if (e.f === PULL_F) {
            if (this.beatBusy === 0) {
              this.host.speak(early, COOP_WAIT[COOP_BASES[early]], 4000);
              this.beatBusy = Math.round(4000 / STEP_MS);
            }
            break;
          }
          const n = Math.ceil(e.f / 60);
          if (n <= 3) this.host.popText(f.x, f.feet - f.def.head - 30, String(n), '#fff7dc');
          break;
        }
        case 'camPull':
          this.pulled = e.who;
          break;
        case 'camAdvance': {
          const sc = this.host.screen();
          this.host.goScreen(sc + 1);
          this.reach = [0, 0];
          const who = this.pulled;
          this.pulled = undefined;
          if (who !== undefined) {
            const f = fs[who];
            const m = fs[who === 0 ? 1 : 0];
            if (f.alive && m.alive) {
              this.host.fx?.puff?.(f.x, f.feet - 30);
              const x = this.host.nearestGround(m.x - BEHIND_MATE * m.facing, -1);
              f.body.reset(x, f.sprite.y + (m.feet - f.feet));
              f.body.setVelocityY(0);
              this.host.fx?.puff?.(x, m.feet - 30);
            }
          }
          break;
        }
        case 'bossTurn':
          this.host.sfx?.('boss', 2.2);
          break;
        case 'bossParry': {
          const f = fs[e.by];
          this.host.popText(f.x, f.feet - f.def.head - 30, 'APAROU!', '#ffe066');
          this.host.sfx?.('parry', 1.4);
          break;
        }
        case 'bossOpen':
          break;
      }
    }
  }

  /** Desenhos que dependem do estado (osso em voo, balões). */
  private updateFx(): void {
    const fx = this.host.fx;
    if (!fx) return;
    const o = this.state.pass;
    if (o) fx.pass?.(o.x, o.y);
    const [dur, need] = BAL[this.diff];
    for (const p of [0, 1] as Pi[]) {
      const b = this.state.balloons[p];
      if (b) fx.balloon?.(p, b.x, b.y, b.left / dur, b.revive / need);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Desenhos padrão (Phaser), usados pela GameScene se o coopart.ts não trouxer os seus
// ---------------------------------------------------------------------------------------------

const TINT = [0x2f86e0, 0xe5463a] as const;

/**
 * Osso em voo (`coop_formbone`, giro em passos de 90° e rastro `coop_trail_p*` na cor de quem lançou),
 * osso-balão (`coop_balloon_p*`, com fio e laço na textura; o cronômetro fica só no HUD), estouro
 * (`coop_balloon_pop`), elo na reanimação (`coop_link`) e poeira. Tudo em escala 1 (pixel da arte = pixel
 * do sprite). Sem as texturas do coopart.ts, cai no osso/caveira de sempre. Só visual: nada aqui volta à regra.
 */
export function makeCoopFx(scene: Phaser.Scene): CoopFx {
  const has = (k: string) => scene.textures.exists(k);
  /** Sprite que toca a animação `key` (criada aqui se faltar) e some no fim. */
  const once = (x: number, y: number, key: string, depth: number, fps: number, ms = 400) => {
    if (!has(key)) return;
    const s = scene.add.sprite(x, y, key, 0).setDepth(depth);
    if (!scene.anims.exists(key) && scene.textures.get(key).frameTotal > 2)
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, {}), frameRate: fps, repeat: 0 });
    const a = scene.anims.get(key);
    if (a && !a.repeat) s.play(key).once('animationcomplete', () => s.destroy());
    else scene.time.delayedCall(ms, () => s.destroy());
    return s;
  };
  let bone: Phaser.GameObjects.Image | undefined;
  let boneBy: Pi = 0;
  let boneF = 0;
  let boneAt = { x: 0, y: 0 };
  const balloons: Array<Phaser.GameObjects.Image | undefined> = [undefined, undefined];
  return {
    passStart(form, x, y, by = 0) {
      bone?.destroy();
      const item = CHAR_TO_ITEM[form];
      const key = has('coop_formbone') ? 'coop_formbone' : item && has(item) ? item : 'bone';
      bone = scene.add.image(x, y, key).setDepth(14);
      boneBy = by;
      boneF = 0;
      boneAt = { x, y };
    },
    pass(x, y) {
      if (!bone) return;
      // A cada 3 quadros: gira 90° (sem rotação livre, que serrilha o pixel) e solta um losango na posição anterior.
      if (++boneF % 3 === 0) {
        bone.setAngle((Math.round(bone.angle / 90) * 90 + 90) % 360);
        once(boneAt.x, boneAt.y, `coop_trail_p${boneBy + 1}`, 13.9, 20);
        boneAt = { x, y };
      }
      bone.setPosition(x, y);
    },
    passEnd() {
      bone?.destroy();
      bone = undefined;
    },
    balloon(owner, x, y) {
      let b = balloons[owner];
      if (!b) {
        const key = `coop_balloon_p${owner + 1}`;
        if (has(key)) b = scene.add.image(x, y, key).setOrigin(0.5, 0.3);
        else b = scene.add.image(x, y, 'skull_idle').setScale(0.5).setTint(TINT[owner]);
        balloons[owner] = b.setDepth(13);
      }
      b.setPosition(x, y);
    },
    balloonEnd(owner, how) {
      const b = balloons[owner];
      if (!b) return;
      if (how !== 'revive') once(b.x, b.y, 'coop_balloon_pop', 14, 14);
      b.destroy();
      balloons[owner] = undefined;
    },
    link(x, y) {
      if (!has('coop_link')) return;
      const s = scene.add.sprite(x, y, 'coop_link', 0).setDepth(14);
      // `coop_link` repete (brilho de tempos em tempos): aqui um brilho só e some.
      scene.time.delayedCall(260, () => s.active && s.setFrame(1));
      scene.time.delayedCall(560, () => s.destroy());
    },
    puff(x, y) {
      if (!has('dust')) return;
      const s = scene.add.sprite(x, y, 'dust').setDepth(14).setScale(1);
      if (scene.anims.exists('dust')) s.play('dust').once('animationcomplete', () => s.destroy());
      else scene.time.delayedCall(300, () => s.destroy());
    },
  };
}
