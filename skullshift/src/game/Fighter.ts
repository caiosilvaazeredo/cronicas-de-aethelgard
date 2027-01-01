import Phaser from 'phaser';
import { CROUCH_SCALE } from './crouch';
import { gfx } from './quality';
import { settings, sfx } from './settings';
import { DEPTH, FONT, GRAVITY, GUARD_WALK_SPEED, INVULN_TIME, JUMP_V, TILE } from '../config';
import { CHARS, playerDef, type CharDef, type CharId } from './characters';
import { emptyIntent, type Intent } from './controls';
import { markerTextures, tagTexture, TAG_ORIGIN_Y } from './coopart';
import { PLAYER_TINT } from '../ui/devices';

type State = 'idle' | 'run' | 'guard' | 'attack' | 'stun' | 'dead';


/** Dash do Goblin Lanceiro. */
const DASH_V = 900;
const DASH_MS = 200;
const DASH_COOLDOWN = 650;
const BODY_W = 30;
const BODY_H = 50;
/** Agachado: o desenho e a caixa de colisão encolhem na altura (estilo Metal Slug). */
const CROUCH_SPEED = 120;
/** O segundo pulo (no ar) é um pouco mais fraco. */
const DOUBLE_JUMP = 0.88;
/** Pulo variável: soltar PULAR subindo corta a velocidade para esta (px/s). Segurado = pulo cheio. */
export const JUMP_CUT_V = 230;
/** Coyote: ainda dá o pulo do chão até este tempo depois de sair da borda (ms). */
export const COYOTE_MS = 100;
/** Preparo mínimo (s) do aviso ao acerto nos golpes inimigos (só a IA; formas do jogador iguais). */
export const ENEMY_WINDUP_S = 0.3;
/** Cor do brilho de aviso do golpe inimigo: laranja (C16; o dano é branco ou vermelho). */
export const WARN_TINT = 0xffb347;
/** Quanto dura o brilho de aviso (ms). */
const WARN_MS = 90;

/** Tempo extra (s) parado no quadro 0 para o golpe da IA levar pelo menos ENEMY_WINDUP_S. */
export function enemyWindup(isPlayer: boolean, meleeFrom: number | undefined, fps: number): number {
  if (isPlayer || meleeFrom === undefined) return 0;
  return Math.max(0, ENEMY_WINDUP_S - meleeFrom / fps);
}
/** Buffer: um PULAR apertado no ar até este tempo antes de pousar pula ao tocar o chão (ms). */
export const JUMP_BUFFER_MS = 120;

/**
 * Velocidade vertical depois do corte do pulo variável: só corta quem ainda sobe mais rápido
 * que JUMP_CUT_V e já soltou o botão.
 */
export function cutJumpVy(vy: number, held: boolean): number {
  return !held && vy < -JUMP_CUT_V ? -JUMP_CUT_V : vy;
}

/** Janela do contra-golpe (apertar ATAQUE no instante do golpe), em ms. */
const PARRY_MS = 170;
/** C17: a janela fechou sem contra → o toque seguinte não abre outra por este tempo (como no coop). */
export const PARRY_LOCK_MS = 400;
/** C10: um mesmo elite só tem o golpe cortado uma vez a cada tanto (não fica preso apanhando). */
const INTERRUPT_GAP_MS = 1500;
/** SEN5-02: pulinho (até esta altura, menos de um bloco) cai com 1,5× a gravidade; o resto não muda. */
export const HOP_MAX = 60;

/**
 * SEN5-09: freio por quadro de 1/60 s, igual em qualquer taxa de quadros. No passo de 1/60 devolve a
 * base exata (sem Math.pow): o online não depende do arredondamento de cada navegador.
 */
export function drag(base: number, dt: number): number {
  const k = dt * 60;
  return Math.abs(k - 1) < 1e-6 ? base : Math.pow(base, k);
}
/** Pique: multiplicador de velocidade. */
const SPRINT = 1.6;

export interface HitBox {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  /** Golpe baixo (dado agachado): só a defesa agachada segura. */
  low?: boolean;
}

/**
 * Um lutador: jogador ou inimigo. Morre com um golpe; defende pela frente
 * (segurando para trás, estilo jogo de luta, ou com o botão de defesa).
 * Também agacha (e anda agachado), dá pulo duplo e pode ficar atordoado.
 */
export class Fighter {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  def: CharDef;
  facing: 1 | -1 = 1;
  state: State = 'idle';
  alive = true;
  /** Sendo trazido de volta pelo xamã (não pode ser revivido de novo). */
  reviving = false;
  /** Puxada pela teia (sentido aranha): ignora mortes por queda enquanto dura. */
  zipping = false;
  crouching = false;
  intent: Intent = emptyIntent();
  /** Posição x do oponente a encarar (null = encara para onde anda). */
  faceTarget: number | null = null;

  private attackT = 0;
  private attackLow = false;
  private cooldown = 0;
  private knockT = 0;
  private knockV = 0;
  private invulnUntil = 0;
  /** Durante a transformação o corpo de verdade some (quem aparece é o giro com raios). */
  shiftHide = false;
  /** Milissegundos a mais na janela do contra (Reflexo de Osso, do Empório). */
  parryBonus = 0;
  /** Versus: o Osso Teimoso já salvou nesta vida (volta a valer ao renascer). */
  stubbornUsed = false;

  /** Fica intocável por um instante (transformação). */
  protect(ms: number): void {
    this.invulnUntil = Math.max(this.invulnUntil, this.scene.time.now + ms);
  }
  private stunUntil = 0;
  private stars: Phaser.GameObjects.Image[] = [];
  private jumps = 0;
  /** Pulo do jogador que ainda pode ser cortado ao soltar PULAR (não vale para truques, molas etc.). */
  private jumpCut = false;
  /** vy do quadro anterior durante o pulo cortável (subiu de repente = impulso de fora: mola, escada). */
  private jumpCutVy = 0;
  /** Último instante no chão (coyote) e último PULAR que não deu em nada (buffer). */
  private groundAt = -Infinity;
  private jumpBufferAt = -Infinity;
  /** SEN5-06: o PULAR guardado foi apertado durante um golpe (vale enquanto o botão segue apertado). */
  private jumpInAttack = false;
  /** SEN5-02: pulo cortado cedo; pés na saída. A queda mais rápida só vale se foi um pulinho. */
  private hopCut = false;
  private hopFeet = 0;
  private hopFall = false;
  private lastDust = 0;
  /** Voo do morcego: tempo restante (ms) até tocar o chão de novo. */
  private flightLeft = 0;
  private flightBar?: Phaser.GameObjects.Graphics;
  /** Aranha grudada numa parede (-1 esquerda, 1 direita, 0 não). */
  private climbDir = 0;
  private climbHop = 0;
  /** R4-11: pés de onde a picareta cravou; sem `def.climb`, a subida para 2 blocos acima. */
  private climbFromY = 0;
  /** A picareta só marca um novo ponto de partida depois de pisar no chão. */
  private climbArmed = true;
  /** R5-01: pés no último chão pisado; a picareta conta os 2 blocos a partir do mais baixo dos dois. */
  private climbGroundFeet = 0;
  /** R5-01: a picareta já pulou da posição presa; não gruda de novo até pisar no chão. */
  private climbSpent = false;
  /** A cena diz se há uma parede de poço ao lado (para a aranha grudar sozinha). */
  wallProbe?: (x: number, feet: number) => number;
  /** Superfície da água (a cena define; ausente = sem água em que dê para nadar). */
  waterY?: number;
  /** Nadando (passiva do lagarto). */
  swimming = false;
  /** Efeitos de nado (ondinha, respingo, bolha), desenhados pela cena. */
  onSwimFx?: (f: Fighter, kind: 'enter' | 'exit' | 'wake' | 'bubble') => void;
  private lastWake = 0;
  private released = false;
  private shield: Phaser.GameObjects.Image;
  /** Alvos já atingidos/bloqueados neste golpe. */
  readonly attackHits = new Set<Fighter>();
  /** Identificador do golpe atual (a IA usa para reagir uma vez por golpe). */
  attackId = 0;

  onProjectile?: (f: Fighter) => void;
  onDoubleJump?: (f: Fighter) => void;
  /** Cada pulo de verdade (do chão, duplo ou saindo da água), para a condição "sem pular". */
  onJump?: (f: Fighter) => void;
  /** Dash do Goblin Lanceiro: até quando dura, direção e quando pode de novo. */
  private dashUntil = 0;
  private dashDir = 1;
  private dashReady = 0;
  private prevSprint = false;
  private dashGravityOff = false;
  private lastGhost = 0;
  /** Sem a arrancada mesmo com `dash` na ficha (coop, FOR4-02: o vau do coop_2 pede o passe). */
  noDash = false;
  /** Cor do rastro do dash (cor do jogador). */
  ghostTint = 0xffffff;
  /** Jogador (toca sons); inimigos ficam em silêncio. */
  isPlayer = false;
  /**
   * R4-10: o golpe só alcança atrás inteiro no 1º quadro ativo (16 px nos outros). Ligado nos
   * inimigos da história e do livre; coop, Versus e as formas do jogador não mudam.
   */
  tightBack = false;
  /** Habilidades liberadas (só o jogador). */
  abilities = new Set<string>();
  /** Golpes extras que aguenta antes de cair (inimigos elite). */
  armor = 0;
  /** Nado livre debaixo d'água (Caverna Submarina): sobe e desce à vontade, sem afogar. */
  freeSwim = false;
  /** Enterrado na areia (Lagarto de Areia): invisível e intocável. */
  buried = false;
  /** Carregando um objeto sobre a cabeça (chave, ovelha): não ataca nem dá pulo duplo. */
  carrying = false;
  /** Martelada no chão em andamento. */
  pounding = false;
  onPound?: (f: Fighter) => void;
  private lastTurnAt = -9999;
  /** Esticar/achatar (só visual): escala de partida e quando começou. */
  private sqFrom: [number, number] = [1, 1];
  private sqT0 = 0;
  private sqDur = 0;
  /** Para detectar o pouso: estava no chão e a velocidade de queda no quadro anterior. */
  private wasGrounded = true;
  private lastVy = 0;
  private lastStep = 0;
  /** Efeitos de passo/pouso/derrapada (a fase escolhe poeira, faísca ou respingo). */
  onStep?: (f: Fighter, kind: 'step' | 'skid' | 'land', power: number) => void;
  /** Dano levado (para o ossinho solto da caveira). */
  onHurt?: (f: Fighter) => void;
  /** Espadada (o mundo reage ao vento do golpe). */
  onSwing?: (f: Fighter) => void;
  private lastMoveSign = 0;
  private moveStartAt = -9999;
  /** Quando ATAQUE foi apertado pela última vez (toque novo), para o contra-golpe. */
  private attackPressAt = -9999;
  /** C17: até quando a última janela trava a próxima, se não virou contra. */
  private parryLockUntil = -9999;
  private interruptAt = -9999;
  /** O "INTERROMPEU!" já apareceu neste inimigo. */
  interruptShown = false;
  /** SEN5-03: o corpo espera este tempo (ms) antes de voar (só a animação da morte). */
  deathHold = 0;
  private prevAttackIntent = false;
  private lastMove = 0;

  constructor(
    private scene: Phaser.Scene,
    x: number,
    feetY: number,
    readonly baseChar: CharId,
    readonly team: number,
    readonly label: string,
    /** Cor do jogador (aura, anel e etiqueta). Inimigos não têm. */
    readonly color?: number,
    /** Texto da etiqueta sobre a cabeça ("P1", "P2"). */
    tagText?: string,
  ) {
    this.def = CHARS[baseChar];
    this.sprite = scene.physics.add.sprite(x, 0, `${baseChar}_idle`, 0);
    this.sprite.setDepth(DEPTH.fighters);
    // Quem não tem escudo no sprite defende com uma bolha de energia (estilo jogo de luta de plataforma).
    this.shield = scene.add.image(x, feetY, 'guard_arc').setDepth(DEPTH.fighters + 1).setVisible(false).setTint(color ?? 0x9fe3ff);
    if (color !== undefined) {
      this.isPlayer = true;
      this.ghostTint = color;
      this.buildMarkers(color, tagText ?? label);
    }
    this.applyChar(baseChar, feetY);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }
  get x(): number {
    return this.sprite.x;
  }
  get feet(): number {
    return this.body.bottom;
  }
  get onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }
  /** Depois de reviver: 1 s em que nada (golpe, tiro, água, espinho, queda) derruba. */
  reviveGraceUntil = 0;
  get invulnerable(): boolean {
    return this.buried || this.scene.time.now < this.invulnUntil || this.scene.time.now < this.reviveGraceUntil;
  }
  get isGuarding(): boolean {
    return this.state === 'guard';
  }
  get isStunned(): boolean {
    return this.state === 'stun';
  }
  get isTransformed(): boolean {
    return this.def.id !== this.baseChar;
  }

  /**
   * AC-05: o que decide a luta e não aparece na posição (recarga, atordoado, intocável, pulos, arrancada…), para o
   * resumo do online. Só leitura; prazos em ms que faltam. Nada visual aqui (rastro, poeira): muda com as opções.
   */
  netState(): Array<number | boolean> {
    const now = this.scene.time.now;
    const left = (t: number) => Math.max(0, t - now);
    return [
      this.attackT, this.attackLow, this.attackId, this.attackHits.size, this.cooldown, this.knockT, this.knockV,
      left(this.invulnUntil), left(this.reviveGraceUntil), left(this.stunUntil), left(this.dashUntil), left(this.dashReady), left(this.parryLockUntil),
      this.jumps, this.jumpCut, this.crouching, this.flightLeft, this.climbDir, this.climbSpent, this.parryBonus, this.stubbornUsed,
      this.buried, this.swimming, this.carrying, this.pounding, this.noDash, this.def.speed, this.def.attack.fps, this.def.melee?.reach ?? 0,
    ];
  }

  /** Troca o personagem mantendo a posição dos pés. */
  applyChar(id: CharId, feetY = this.feet): void {
    this.def = this.isPlayer ? playerDef(id) : CHARS[id];
    const d = this.def;
    this.crouching = false;
    this.climbDir = 0;
    this.dashUntil = 0;
    this.pounding = false;
    if (this.dashGravityOff) {
      this.dashGravityOff = false;
      this.body.setAllowGravity(true);
    }
    this.climbHop = 0;
    this.sprite.setAngle(0);
    this.flightLeft = this.def.fly ?? 0;
    if (this.swimming) {
      this.swimming = false;
      this.body.setAllowGravity(true);
    }
    this.sprite.setScale(1, 1);
    this.sprite.setTexture(`${id}_idle`, 0);
    this.body.setSize(BODY_W, BODY_H, false);
    this.body.setOffset(d.frame / 2 - BODY_W / 2, d.feetY - BODY_H);
    const y = feetY - d.feetY + d.frame / 2;
    this.body.reset(this.sprite.x, y);
    this.sprite.play(`${id}_idle`);
    this.state = 'idle';
  }

  /** Agacha/levanta mantendo os pés no lugar (o corpo encolhe junto com o desenho). */
  private setCrouch(v: boolean): void {
    if (v === this.crouching) return;
    const feet = this.feet;
    this.crouching = v;
    if (this.hasCrouchPose) {
      // Pose agachada em pixel art: o desenho já vem encolhido; só a caixa de colisão baixa.
      const h = v ? Math.round(BODY_H * CROUCH_SCALE) : BODY_H;
      this.sprite.setScale(1, 1);
      this.body.setSize(BODY_W, h, false);
      this.body.setOffset(this.def.frame / 2 - BODY_W / 2, this.def.feetY - h);
      this.sprite.y = feet - (this.def.feetY - this.def.frame / 2);
      this.body.updateFromGameObject();
      if (this.state === 'idle' || this.state === 'run' || this.state === 'guard') this.setState(this.state);
    } else {
      const s = v ? CROUCH_SCALE : 1;
      this.sprite.setScale(1, s);
      this.sprite.y = feet - s * (this.def.feetY - this.def.frame / 2);
      this.body.updateFromGameObject();
    }
    // Mantém o apoio no chão sem "cair" no quadro seguinte.
    this.body.prev.y = this.body.y;
    this.body.prevFrame.y = this.body.y;
  }

  /** Este personagem tem pose agachada desenhada (todos menos a aranha). */
  private get hasCrouchPose(): boolean {
    return this.scene.anims.exists(`${this.def.id}_crouch_idle`);
  }

  /** Caixa de acerto do golpe corpo a corpo, se estiver nos quadros ativos. */
  activeHitBox(): HitBox | null {
    const m = this.def.melee;
    if (!m || this.state !== 'attack') return null;
    const frame = this.attackFrame();
    if (frame < m.from || frame > m.to) return null;
    const front = this.x + this.facing * m.reach;
    // R4-10 (C4): com `tightBack`, o inimigo só acerta atrás no quadro em que o golpe passa atrás.
    const reachBack = this.tightBack && !this.isPlayer && frame !== m.from ? Math.min(m.back, 16) : m.back;
    const back = this.x - this.facing * reachBack;
    return {
      x1: Math.min(front, back),
      x2: Math.max(front, back),
      y1: this.attackLow ? this.feet - 32 : this.feet - 64,
      y2: this.feet + 4,
      low: this.attackLow,
    };
  }

  /** Bloqueia algo vindo de fromX? Golpe baixo só é bloqueado agachado. */
  blocksFrom(fromX: number, low = false): boolean {
    if (!this.isGuarding) return false;
    if (low && !this.crouching) return false;
    const dir = Math.sign(fromX - this.x) || this.facing;
    return dir === this.facing;
  }

  /**
   * Contra-golpe: apertou ATAQUE bem no instante em que o golpe ia acertar. Golpe corpo a corpo:
   * quebra a defesa de quem atacou. Tiro: volta para quem atirou. Defender (segurar a defesa ou
   * recuar) nunca conta: o contra é só para quem bate na hora certa.
   */
  /** Fases de tiro: o ATAQUE vira disparo antes de chegar aqui; o toque ainda vale para o contra. */
  noteAttack(held: boolean): void {
    if (held && !this.prevRawAttack) this.pressAttack(this.scene.time.now);
    this.prevRawAttack = held;
  }
  private prevRawAttack = false;
  private lastPressAt = -9999;

  /** Abre a janela do contra; apertar sem parar (menos de 0,3 s entre toques) não conta. */
  private pressAttack(now: number): void {
    const open = now - this.lastPressAt > 300 && now >= this.parryLockUntil;
    this.attackPressAt = open ? now : -9999;
    // C17: bater num ritmo fixo não apara. Cada janela sem contra trava a seguinte (parries() solta a trava).
    if (open) this.parryLockUntil = now + PARRY_MS + this.parryBonus + PARRY_LOCK_MS;
    this.lastPressAt = now;
  }

  /** C7: apertou ATACAR para o contra, mas cedo demais (a janela fechou há pouco). */
  get counterEarly(): boolean {
    const ago = this.scene.time.now - this.attackPressAt - PARRY_MS - this.parryBonus;
    return this.isPlayer && ago > 0 && ago <= 230;
  }

  parries(_fromX: number): boolean {
    if (!this.isPlayer || !this.alive || this.intent.guard || this.isStunned || this.zipping) return false;
    if (this.scene.time.now - this.attackPressAt > PARRY_MS + this.parryBonus) return false;
    this.parryLockUntil = -9999;
    return true;
  }

  /** C10: corta o golpe que ainda está no preparo (elite atingido primeiro). Devolve se cortou. */
  interrupt(): boolean {
    const now = this.scene.time.now;
    const ready = this.def.melee ? this.def.melee.from : this.def.projectile?.release ?? 0;
    if (!this.alive || this.state !== 'attack' || this.attackFrame() >= ready || this.released || now - this.interruptAt < INTERRUPT_GAP_MS) return false;
    this.interruptAt = now;
    this.state = 'idle';
    this.cooldown = 0.5;
    this.sprite.anims.resume();
    this.sprite.play(`${this.def.id}_idle`);
    return true;
  }

  /** SEN5-03: segura a animação por um instante (só visual; a física não muda). */
  holdAnim(ms: number): void {
    const a = this.sprite.anims;
    a.timeScale = 0;
    this.scene.time.delayedCall(ms, () => {
      if (this.sprite.active && a.timeScale === 0) a.timeScale = 1;
    });
  }

  knockback(dir: number, power = 320): void {
    this.knockT = 0.16;
    this.knockV = dir * power;
    // Gnoll e lagarto: quadros próprios de quem levou o golpe.
    const hitKey = `${this.def.id}_hit`;
    if (this.alive && this.state !== 'attack' && this.scene.anims.exists(hitKey)) {
      this.sprite.play(hitKey);
      this.hitUntil = this.scene.time.now + 260;
    }
    if (this.isPlayer) {
      this.squash(1.2, 0.82, 220);
      this.onHurt?.(this);
    }
  }

  /**
   * Esticar/achatar: começa em (sx, sy) e volta a 1 com um quique. Só visual (os pés ficam no
   * mesmo lugar) e só nos jogadores; desliga com "Efeitos de movimento".
   */
  /** Degrau do coop: impulso para cima que repõe o pulo duplo (sem o corte de quem não segura PULAR). */
  springJump(vy: number): void {
    this.body.setVelocityY(vy);
    this.jumps = this.carrying ? 2 : 1;
    this.hopCut = false;
    this.squash(0.8, 1.24, 260);
  }

  squash(sx: number, sy: number, dur: number): void {
    if (!this.isPlayer || !settings().motionFx || this.crouching || this.swimming) return;
    this.sqFrom = [sx, sy];
    this.sqT0 = this.scene.time.now;
    this.sqDur = dur;
  }

  private applySquash(now: number): void {
    if (!this.sqDur) return;
    const t = Math.min(1, (now - this.sqT0) / this.sqDur);
    // Volta a 1 passando um pouquinho do ponto (quique).
    const k = t >= 1 ? 0 : Math.pow(1 - t, 2) * Math.cos(t * Math.PI * 1.6);
    const sx = 1 + (this.sqFrom[0] - 1) * k;
    const sy = 1 + (this.sqFrom[1] - 1) * k;
    if (t >= 1) this.sqDur = 0;
    if (this.crouching || this.swimming) return void (this.sqDur = 0);
    // A física já andou neste quadro (o corpo está na posição nova) e, logo depois, vai somar ao
    // desenho o mesmo deslocamento (dy). Então o desenho fica em "pés novos − dy": depois da soma,
    // os pés caem exatamente no chão. O corpo não é mexido (só a escala muda o tamanho dele no
    // próximo passo, sempre a partir dos pés).
    const b = this.body as unknown as { bottom: number; position: Phaser.Math.Vector2; prevFrame: Phaser.Math.Vector2 };
    const dy = b.position.y - b.prevFrame.y;
    const target = b.bottom - sy * (this.def.feetY - this.def.frame / 2);
    this.sprite.setScale(sx, sy);
    this.sprite.y = target - dy;
  }

  /** Defesa quebrada: fica tonto por um tempo, sem poder agir nem defender. */
  stun(ms: number): void {
    this.stunUntil = this.scene.time.now + ms;
    this.state = 'stun';
    this.setCrouch(false);
    this.shield.setVisible(false);
    this.sprite.play(`${this.def.id}_idle`);
    this.clearStars();
    for (let i = 0; i < 3; i++) {
      this.stars.push(this.scene.add.image(this.x, this.feet, 'star').setDepth(DEPTH.fx).setTint(0xffe066));
    }
  }

  private clearStars(): void {
    this.stars.forEach((s) => s.destroy());
    this.stars = [];
  }

  update(dtMs: number): void {
    if (!this.alive) return;
    const dt = dtMs / 1000;
    const d = this.def;
    const it = this.intent;
    const now = this.scene.time.now;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const grounded = this.onGround;
    // Pouso: achata (mais quanto maior a queda), poeira e, numa queda grande, a mandíbula bate.
    if (grounded && !this.wasGrounded && this.lastVy > 250 && this.isPlayer) {
      const p = Math.min(1, (this.lastVy - 250) / 900);
      this.squash(1 + 0.12 + p * 0.22, 1 - 0.1 - p * 0.22, 200 + p * 120);
      this.onStep?.(this, 'land', p);
      if (p > 0.45) sfx('clack', 0.9 + Math.random() * 0.2);
    }
    this.wasGrounded = grounded;
    this.lastVy = this.body.velocity.y;
    this.applySquash(now);
    if (grounded && this.body.velocity.y >= 0) {
      this.jumps = 0;
      this.groundAt = now;
      if (d.fly) this.flightLeft = d.fly;
    }
    // Pulo variável (só jogadores): soltou PULAR ainda subindo → o pulo fica curto.
    // A gravidade só aumenta vy; se vy caiu, foi um impulso de fora (mola, escada...) e não se corta.
    if (this.jumpCut) {
      const vy = this.body.velocity.y;
      if (vy >= 0 || vy < this.jumpCutVy - 1 || this.state === 'stun') this.jumpCut = false;
      else if (!it.jumpHeld) {
        this.hopCut = vy < -JUMP_CUT_V && this.jumps === 1;
        this.body.setVelocityY(cutJumpVy(vy, false));
        this.jumpCut = false;
      } else this.jumpCutVy = vy;
    }
    this.updateHop(grounded);
    // SEN5-06: PULAR durante o golpe (ou tonto) fica guardado para o primeiro quadro livre.
    if (this.isPlayer && it.jump && (this.state === 'attack' || this.state === 'stun')) {
      this.jumpBufferAt = now;
      this.jumpInAttack = this.state === 'attack';
    }

    if (this.state === 'stun') {
      this.body.setVelocityX(this.body.velocity.x * drag(0.85, dt));
      // Estrelinhas girando sobre a cabeça.
      const head = d.head;
      this.stars.forEach((s, i) => {
        const a = now / 160 + (i * Math.PI * 2) / 3;
        s.setPosition(this.x + Math.cos(a) * 22, this.feet - head - 6 + Math.sin(a) * 6).setAngle(now / 3);
      });
      if (now >= this.stunUntil) {
        this.clearStars();
        this.state = 'idle';
      }
    }

    if (this.state === 'attack') {
      const wasWindup = this.attackT < 0;
      this.attackT += dt;
      if (wasWindup && this.attackT >= 0) {
        // Fim do preparo: a animação segue e um som mais agudo marca o golpe saindo.
        this.attackT += this.windupSkip;
        this.sprite.anims.resume();
        sfx('attack', 1.3);
      }
      const frame = this.attackFrame();
      if (d.projectile && !this.released && frame >= d.projectile.release) {
        this.released = true;
        this.onProjectile?.(this);
      }
      if (frame >= d.attack.n) {
        this.state = 'idle';
        this.cooldown = 0.12;
      } else if (grounded) {
        this.body.setVelocityX(this.body.velocity.x * drag(0.75, dt));
      }
    }

    if (this.state !== 'attack' && this.state !== 'stun') {
      // Para onde olhar: oponente próximo (estilo luta) ou direção do movimento.
      // Fugindo de um oponente longe, corre normalmente; perto, anda de costas defendendo.
      const near = this.faceTarget !== null && Math.abs(this.faceTarget - this.x) < 220;
      // Jogador: andando, olha para onde anda; parado, encara o oponente. Defendendo perto dele (C6),
      // encara mesmo recuando: a meia-lua fica virada para o golpe.
      if (this.faceTarget !== null && (it.move === 0 || (near && (!this.isPlayer || it.guard)))) {
        const dir = Math.sign(this.faceTarget - this.x);
        if (dir !== 0) this.facing = dir as 1 | -1;
      } else if (it.move !== 0) {
        this.facing = it.move > 0 ? 1 : -1;
      }
      // Virou de lado agora? (para a cambalhota para trás)
      if (it.move !== 0 && this.lastMove !== 0 && Math.sign(it.move) !== Math.sign(this.lastMove)) this.lastTurnAt = now;
      if (it.move !== 0) this.lastMove = it.move;

      const backing = it.move !== 0 && Math.sign(it.move) !== this.facing;
      // Defesa só com o botão (no jogador). A IA ainda recua defendendo.
      const guarding = it.guard || (!this.isPlayer && backing && near);
      // Agachar só no chão (ao encolher, o corpo perde o contato por um quadro; por isso
      // quem já está agachado continua, até soltar o botão ou pular).
      this.setCrouch(it.crouch && (grounded || this.crouching) && this.body.velocity.y >= 0);

      // Martelada no chão (habilidade Martelo): no ar, ▼ + ATACAR.
      if (this.pounding && grounded) {
        this.pounding = false;
        this.onPound?.(this);
      }
      if (!this.pounding && it.attack && it.crouch && !grounded && this.abilities.has('hammer') && !this.carrying) {
        this.pounding = true;
        this.body.setVelocity(0, 1300);
        this.scene.tweens.add({ targets: this.sprite, angle: 360 * this.facing, duration: 220, onComplete: () => this.sprite.setAngle(0) });
      } else if (this.pounding) {
        this.body.setVelocityX(0);
      } else if (it.attack && this.cooldown <= 0 && !this.carrying) {
        // SEN5-06: PULAR e ATACAR no mesmo quadro: pula e já golpeia no ar.
        if (this.isPlayer) this.tryJump(it, grounded, now);
        this.startAttack();
      } else {
        this.tryJump(it, grounded, now);
        const sprinting = it.sprint && !this.crouching && !guarding;
        // Passiva do Goblin Lanceiro: começar a correr = arrancada (dash) com rastro.
        if (d.dash && !this.noDash && sprinting && !this.prevSprint && now >= this.dashReady && it.move !== 0) {
          this.dashUntil = now + DASH_MS;
          this.dashReady = now + DASH_COOLDOWN;
          this.dashDir = it.move > 0 ? 1 : -1;
          this.body.setAllowGravity(false);
          this.dashGravityOff = true;
          this.body.setVelocityY(0);
          this.scene.cameras.main.shake(80, 0.003);
          const puff = this.scene.add.sprite(this.x - this.dashDir * 20, this.feet - 10, 'dust').setScale(1).setDepth(DEPTH.fighters - 1).setFlipX(this.dashDir < 0).play('dust');
          puff.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => puff.destroy());
        }
        this.prevSprint = sprinting;
        const dashing = now < this.dashUntil;
        if (!dashing && this.dashGravityOff) {
          this.dashGravityOff = false;
          this.body.setAllowGravity(true);
        }
        const speed = this.crouching ? CROUCH_SPEED : guarding ? GUARD_WALK_SPEED : d.speed * (sprinting ? SPRINT : 1);
        this.body.setVelocityX(dashing ? this.dashDir * DASH_V : it.move * speed);
        if (dashing) {
          this.body.setVelocityY(0);
          if (now - this.lastGhost > 30) {
            this.lastGhost = now;
            const g = this.scene.add
              .image(this.sprite.x, this.sprite.y, this.sprite.texture.key, this.sprite.frame.name)
              .setFlipX(this.sprite.flipX)
              .setScale(this.sprite.scaleX, this.sprite.scaleY)
              .setDepth(DEPTH.fighters - 0.5)
              .setTintFill(this.ghostTint)
              .setAlpha(0.55);
            this.scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
          }
        }
        this.setState(guarding ? 'guard' : it.move !== 0 ? 'run' : 'idle');
        if (this.isPlayer && grounded && it.move !== 0 && !dashing) {
          // Derrapada ao virar de repente; passos com poeirinha ao andar.
          if (now - this.lastTurnAt < 40 && now - this.lastStep > 120) {
            this.lastStep = now;
            this.onStep?.(this, 'skid', 1);
            this.squash(1.12, 0.9, 160);
          } else if (now - this.lastStep > (sprinting ? 170 : 300)) {
            this.lastStep = now;
            this.onStep?.(this, 'step', sprinting ? 1 : 0.5);
          }
        }
        // Rastro translúcido na corrida rápida.
        if (this.isPlayer && sprinting && it.move !== 0 && !dashing && settings().motionFx && gfx().trails && now - this.lastGhost > 70) {
          this.lastGhost = now;
          const g = this.scene.add
            .image(this.sprite.x, this.sprite.y, this.sprite.texture.key, this.sprite.frame.name)
            .setFlipX(this.sprite.flipX)
            .setScale(this.sprite.scaleX, this.sprite.scaleY)
            .setAngle(this.sprite.angle)
            .setDepth(DEPTH.fighters - 0.5)
            .setTintFill(this.ghostTint)
            .setAlpha(0.3);
          this.scene.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
        }
        if (sprinting) {
          this.sprite.anims.timeScale = 1.6;
          // Poeira saindo dos pés.
          if (grounded && now - this.lastDust > 200) {
            this.lastDust = now;
            const dust = this.scene.add.sprite(this.x - this.facing * 18, this.feet - 8, 'dust').setScale(1).setAlpha(0.7).setDepth(DEPTH.fighters - 1).play('dust');
            dust.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => dust.destroy());
          }
        }
        // Morcego: segurando pular no ar, voa subindo (até acabar o fôlego).
        if (d.fly && !grounded && it.jumpHeld && this.flightLeft > 0) {
          this.flightLeft -= dtMs;
          this.body.setVelocityY(Math.max(this.body.velocity.y - 2600 * dt, -190));
          this.sprite.anims.timeScale = 1.8;
        }
      }
    }

    if ((d.climb || this.abilities.has('pickaxe')) && this.state !== 'stun' && !this.carrying) this.updateClimb(dt, grounded);
    if (d.swim || this.freeSwim) this.updateSwim(dt, now);

    if (this.knockT > 0) {
      this.knockT -= dt;
      this.body.setVelocityX(this.knockV);
    }
    this.updateFlightBar();

    this.sprite.setFlipX(this.facing < 0);

    // Escudo de energia em meia-lua para quem não tem animação própria de defesa: só na frente
    // do corpo (defende o que vem de frente), virando junto com o personagem.
    const showShield = this.state === 'guard' && !d.guard;
    this.shield.setVisible(showShield);
    if (showShield) {
      const head = d.head * (this.crouching ? CROUCH_SCALE : 1);
      const size = (head + 34) / 116;
      const pulse = 1 + Math.sin(now / 90) * 0.03;
      this.shield
        .setPosition(this.x + this.facing * (head * 0.3 + 6), this.feet - head * 0.5 - 4)
        .setScale(size * pulse)
        .setFlipX(this.facing < 0)
        .setAlpha(0.85);
    }
    // Toque novo em ATAQUE (para o contra-golpe).
    if (this.intent.attack && !this.prevAttackIntent) this.pressAttack(now);
    this.prevAttackIntent = this.intent.attack;
    const m = Math.sign(this.intent.move);
    if (m !== this.lastMoveSign) {
      this.lastMoveSign = m;
      if (m !== 0) this.moveStartAt = now;
    }

    // Pisca enquanto invulnerável.
    this.sprite.setAlpha(this.buried || this.shiftHide ? 0 : this.invulnerable ? (Math.floor(now / 80) % 2 ? 0.35 : 1) : 1);
    this.updateMarkers();
  }

  /** Pulo do chão, do coyote ou guardado (buffer), e o pulo duplo. */
  private tryJump(it: Intent, grounded: boolean, now: number): void {
    const d = this.def;
    // Buffer: PULAR apertado pouco antes de pousar vale agora. Coyote: logo depois de sair da
    // borda ainda é pulo do chão (sem gastar o duplo). Os dois só para jogadores.
    // Apertado durante um golpe, o PULAR vale também no ar e enquanto o botão segue apertado.
    const fromAttack = this.jumpInAttack;
    const kept = now - this.jumpBufferAt <= JUMP_BUFFER_MS || (fromAttack && it.jumpHeld);
    const buffered = this.isPlayer && kept && (grounded || fromAttack);
    this.jumpInAttack = false;
    const coyote = this.isPlayer && !grounded && this.jumps === 0 && !this.swimming && now - this.groundAt <= COYOTE_MS;
    if (it.jump || buffered) {
      if (grounded || coyote) {
        this.jumpBufferAt = -Infinity;
        // Parada de mão (agachado) e cambalhota para trás (logo depois de virar): saltos mais altos.
        let k = this.carrying ? 0.92 : 1;
        let trick = 0;
        if (this.abilities.has('flip') && !this.carrying) {
          if (this.crouching) {
            k = 1.34;
            trick = 1;
          } else if (now - this.lastTurnAt < 240 && it.move !== 0) {
            k = 1.28;
            trick = -1;
          }
        }
        this.setCrouch(false);
        this.body.setVelocityY(-JUMP_V * k);
        this.jumps = this.carrying ? 2 : 1;
        this.armJumpCut(!trick);
        this.onJump?.(this);
        if (trick) {
          this.scene.tweens.add({ targets: this.sprite, angle: { from: 0, to: 360 * this.facing * trick }, duration: 460, ease: 'Cubic.easeOut', onComplete: () => this.sprite.setAngle(0) });
        }
        if (this.isPlayer) {
          sfx('jump');
          // Estica no impulso e a mandíbula dá um "clac".
          this.squash(0.8, 1.24, 260);
          if (this.def.id === 'skull') this.scene.time.delayedCall(60, () => sfx('clack', 1.1));
        }
      } else if (this.jumps < 2 && !d.fly && !this.swimming) {
        // Pulo duplo: um segundo impulso no ar, com uma cambalhota.
        this.jumpBufferAt = -Infinity;
        this.body.setVelocityY(-JUMP_V * DOUBLE_JUMP);
        this.jumps = 2;
        this.armJumpCut(true);
        this.onJump?.(this);
        if (this.isPlayer) sfx('jump', 1.25);
        this.squash(0.85, 1.18, 220);
        this.onDoubleJump?.(this);
        this.scene.tweens.add({
          targets: this.sprite,
          angle: { from: 0, to: 360 * this.facing },
          duration: 380,
          ease: 'Cubic.easeOut',
          onComplete: () => this.sprite.setAngle(0),
        });
      } else if (it.jump && this.isPlayer) {
        // No ar sem pulo sobrando: guarda o aperto para o pouso.
        this.jumpBufferAt = now;
      }
    }
  }

  /**
   * SEN5-02: o pulinho (PULAR solto cedo, menos de um bloco de altura) cai mais rápido do que sobe.
   * Vale só até a altura de onde saiu; pulo cheio, pulo duplo, molas e quedas não mudam.
   */
  private updateHop(grounded: boolean): void {
    const vy = this.body.velocity.y;
    if (this.hopCut && vy >= 0) {
      const h = this.hopFeet - this.feet;
      if (grounded || h <= 0 || h > HOP_MAX || this.state === 'stun' || this.pounding || this.climbDir !== 0) this.hopCut = false;
    } else if (this.hopFall) this.hopCut = false;
    const fall = this.hopCut && vy >= 0;
    if (fall === this.hopFall) return;
    this.hopFall = fall;
    this.body.setGravityY(fall ? GRAVITY * 0.5 : 0);
  }

  /**
   * Aranha: encostou numa parede no ar → gruda e sobe sozinha; ao chegar no topo,
   * dá um impulso por cima da borda. Sobre um poço, é puxada para a parede mais próxima.
   */
  private updateClimb(dt: number, grounded: boolean): void {
    const b = this.body;
    if (grounded) {
      this.climbArmed = true;
      this.climbSpent = false;
      this.climbGroundFeet = this.feet;
    }
    if (this.climbHop > 0) {
      this.climbHop -= dt;
      return;
    }
    const wall = b.blocked.left ? -1 : b.blocked.right ? 1 : 0;
    // No chão, o jogador também gruda andando contra a parede (sem precisar pular).
    const push = grounded && this.isPlayer && this.intent.move === wall;
    // R5-01: depois do pulo da posição presa, a picareta só gruda de novo depois de pisar no chão.
    const spent = !this.def.climb && this.climbSpent && !grounded;
    if ((!grounded || push) && wall !== 0 && !spent) {
      if (this.climbDir === 0 && this.climbArmed) {
        this.climbFromY = this.feet;
        this.climbArmed = false;
      }
      // R4-11/R5-01: a picareta (sem a aranha) sobe no máximo 2 blocos (+12 px para passar a borda de
      // um degrau de 2) acima do mais baixo entre o chão pisado e o ponto onde cravou: cravar no alto
      // do pulo duplo não rende mais. Ali fica presa até soltar ou pular.
      const fromY = Math.max(this.climbFromY, this.climbGroundFeet);
      if (!this.def.climb && this.feet <= fromY - 2 * TILE - 12) {
        if (this.intent.jump || this.intent.move !== wall) {
          b.setVelocity(-wall * 160, this.intent.jump ? -380 : 0);
          if (this.intent.jump) this.climbSpent = true;
          this.climbDir = 0;
          this.climbHop = 0.25;
          this.sprite.setAngle(0);
          return;
        }
        this.climbDir = wall;
        b.setVelocity(wall * 60, 0);
        return;
      }
      this.climbDir = wall;
      this.facing = wall as 1 | -1;
      b.setVelocity(wall * 60, -260);
      this.sprite.setAngle(-90 * wall);
      if (this.sprite.anims.currentAnim?.key !== `${this.def.id}_run`) this.sprite.play(`${this.def.id}_run`);
      return;
    }
    if (this.climbDir !== 0) {
      // Passou da borda: impulso para cima do degrau.
      b.setVelocity(this.climbDir * 170, -230);
      this.climbHop = 0.22;
      this.climbDir = 0;
      this.sprite.setAngle(0);
      return;
    }
    if (!grounded && b.velocity.y > 0 && this.wallProbe) {
      const dir = this.wallProbe(this.x, this.feet);
      if (dir !== 0) b.setVelocity(dir * 280, Math.min(b.velocity.y, 120));
    }
  }

  /**
   * Nado do lagarto: na água ele boia com a cabeça para fora (uma mola suave puxa os pés
   * para a linha de flutuação), nada com aceleração macia, mergulha segurando ▼ e salta
   * para fora com PULAR. O corpo balança e inclina conforme nada.
   */
  /** Nado livre: ↑/PULAR sobe, ▼ desce, solto fica parado; o corpo inclina para onde vai. */
  private updateFreeSwim(dt: number, now: number, wy: number): void {
    const b = this.body;
    const it = this.intent;
    const vy = ((it.crouch ? 1 : 0) - (it.up || it.jumpHeld ? 1 : 0)) * this.def.speed * 0.8;
    // Não sai pela superfície (fica com a barbatana de fora, no máximo).
    const minFeet = wy + 50;
    const target = this.feet <= minFeet && vy < 0 ? 0 : vy + Math.sin(now / 400) * 10;
    b.setVelocityY(Phaser.Math.Linear(b.velocity.y, target, Math.min(1, dt * 5)));
    if (this.feet < minFeet) b.setVelocityY(Math.max(b.velocity.y, 40));
    if (this.state !== 'attack' && this.state !== 'stun') {
      const want = it.move * this.def.speed * 0.95;
      b.setVelocityX(Phaser.Math.Linear(b.velocity.x, want, Math.min(1, dt * 5)));
      if (it.move !== 0) this.facing = it.move > 0 ? 1 : -1;
      // Folha de nado (corpo deitado, ondulando) quando existe; senão, a de corrida.
      const swim = `${this.def.id}_swim`;
      const anim = this.scene.anims.exists(swim) ? swim : `${this.def.id}_run`;
      if (this.sprite.anims.currentAnim?.key !== anim) this.sprite.play(anim);
      // Parado ele só abana a cauda devagar; nadando, bate mais rápido.
      const speed01 = Math.min(1, Math.hypot(b.velocity.x, b.velocity.y) / this.def.speed);
      this.sprite.anims.timeScale = 0.35 + speed01 * 0.9;
    }
    // Aponta o focinho para onde nada: sobe e desce inclinando o corpo todo.
    const pitch = (b.velocity.y / (this.def.speed * 0.8)) * 38 * this.facing;
    this.sprite.setAngle(Phaser.Math.Linear(this.sprite.angle, pitch, Math.min(1, dt * 6)));
    if (now - this.lastWake > 420) {
      this.lastWake = now;
      this.onSwimFx?.(this, 'bubble');
    }
  }

  private updateSwim(dt: number, now: number): void {
    const b = this.body;
    const wy = this.waterY;
    const inWater = wy !== undefined && this.feet > wy + 4;
    if (!inWater) {
      if (this.swimming) {
        this.swimming = false;
        b.setAllowGravity(true);
        this.sprite.setAngle(0);
        this.onSwimFx?.(this, 'exit');
      }
      return;
    }
    if (!this.swimming) {
      this.swimming = true;
      b.setAllowGravity(false);
      // Amortece a entrada (sem parar seco).
      b.setVelocityY(Math.min(b.velocity.y, 260) * 0.45);
      this.onSwimFx?.(this, 'enter');
    }
    const it = this.intent;
    if (this.freeSwim) return this.updateFreeSwim(dt, now, wy);
    const diving = it.crouch;
    const floatFeet = wy + 34; // cabeça e ombros para fora
    const target = diving ? wy + 140 : floatFeet;
    // Mola amortecida até a profundidade alvo + leve balanço na superfície.
    const bob = diving ? 0 : Math.sin(now / 320) * 4;
    const desiredVy = (target + bob - this.feet) * (diving ? 2.2 : 4.5);
    b.setVelocityY(Phaser.Math.Linear(b.velocity.y, desiredVy, Math.min(1, dt * 6)));
    // Braçadas: aceleração macia, um pouco mais lenta que correr.
    if (this.state !== 'attack' && this.state !== 'stun') {
      const want = it.move * this.def.speed * (diving ? 0.7 : 0.85);
      b.setVelocityX(Phaser.Math.Linear(b.velocity.x, want, Math.min(1, dt * 5)));
      if (it.move !== 0) this.facing = it.move > 0 ? 1 : -1;
      // Salto para fora d'água (perto da superfície); nadando contra a margem,
      // o jogador sobe nela sozinho, sem precisar apertar pular.
      const shore = this.isPlayer && it.move !== 0 && (it.move > 0 ? b.blocked.right : b.blocked.left);
      if ((it.jump || shore) && this.feet < wy + 70) {
        b.setAllowGravity(true);
        b.setVelocityY(-JUMP_V * 1.08);
        if (shore) b.setVelocityX(it.move * this.def.speed * 0.6);
        this.swimming = false;
        this.jumps = 1;
        if (it.jump) this.onJump?.(this);
        this.sprite.setAngle(0);
        this.onSwimFx?.(this, 'exit');
        return;
      }
      // Nada sem "andar": usa o corpo parado (sem passos) e só ondula.
      const anim = `${this.def.id}_idle`;
      if (this.sprite.anims.currentAnim?.key !== anim) this.sprite.play(anim);
      this.sprite.anims.timeScale = 0.6;
    }
    // Encabeça: o corpo deita para a frente como quem nada, mais quanto mais rápido vai;
    // mergulhando, a cabeça aponta para baixo. Uma ondulação leve dá o ritmo das braçadas.
    const speed01 = Math.min(1, Math.abs(b.velocity.x) / this.def.speed);
    const lean = this.facing * (18 + 42 * speed01) + (diving ? 22 * this.facing : 0);
    const stroke = Math.sin(now / (speed01 > 0.2 ? 140 : 300)) * (4 + 6 * speed01);
    this.sprite.setAngle(Phaser.Math.Linear(this.sprite.angle, lean + stroke, Math.min(1, dt * 6)));
    if (now - this.lastWake > (diving ? 260 : 170)) {
      this.lastWake = now;
      if (diving) this.onSwimFx?.(this, 'bubble');
      else if (Math.abs(b.velocity.x) > 30) this.onSwimFx?.(this, 'wake');
    }
  }

  /** Barrinha de fôlego do voo sobre a cabeça (só aparece enquanto gasta). */
  private updateFlightBar(): void {
    const max = this.def.fly;
    if (!max || this.flightLeft >= max || !this.alive) {
      this.flightBar?.setVisible(false);
      return;
    }
    if (!this.flightBar) this.flightBar = this.scene.add.graphics().setDepth(DEPTH.fx + 1);
    const f = Math.max(0, this.flightLeft / max);
    const x = this.x - 24;
    const y = this.feet - this.def.head - 44;
    this.flightBar.clear().setVisible(true);
    this.flightBar.fillStyle(0x10223a, 0.85).fillRoundedRect(x - 2, y - 2, 52, 10, 4);
    this.flightBar.fillStyle(f > 0.3 ? 0x9fe3ff : 0xff8c1a, 1).fillRoundedRect(x, y, 48 * f, 6, 3);
  }

  private attackFrame(): number {
    return Math.floor(this.attackT * this.def.attack.fps);
  }

  /** Liga o corte do pulo variável para o pulo que acabou de sair (só jogadores). */
  private armJumpCut(on: boolean): void {
    this.jumpCut = on && this.isPlayer;
    this.jumpCutVy = this.body.velocity.y;
    this.hopCut = false;
    this.hopFeet = this.feet;
  }

  private startAttack(): void {
    this.state = 'attack';
    this.attackT = 0;
    this.attackLow = this.crouching;
    this.released = false;
    this.attackHits.clear();
    this.attackId++;
    if (this.isPlayer) {
      sfx('attack');
      this.onSwing?.(this);
    } else {
      // Aviso do golpe inimigo: som mais grave e um brilho de um instante no corpo.
      sfx('attack', 0.7);
      // Clarão de dano em curso (branco/vermelho, 90 ms) tem prioridade: o aviso vem logo depois dele (C10).
      if (!this.sprite.tintFill) this.warnGlow();
      else {
        const id = this.attackId;
        this.scene.time.delayedCall(100, () => {
          if (this.alive && this.attackId === id && this.attackT < 0 && this.state === 'attack' && !this.sprite.tintFill) this.warnGlow();
        });
      }
    }
    // Nadando (nado livre), o ataque também é deitado.
    const swimAtk = `${this.def.id}_swim_attack`;
    if (this.freeSwim && this.scene.anims.exists(swimAtk)) this.sprite.play(swimAtk);
    else this.sprite.play(this.crouching && this.hasCrouchPose ? `${this.def.id}_crouch_attack` : `${this.def.id}_attack`);
    // IA: preparo mínimo. O tempo começa negativo (sem caixa de golpe) e a animação fica parada no
    // quadro logo antes do acerto, com a arma armada (C16), até o tempo chegar a zero. O golpe acerta
    // no mesmo instante de antes: o que se pula da animação (windupSkip) entra no tempo parado.
    const extra = enemyWindup(this.isPlayer, this.def.melee?.from, this.def.attack.fps);
    if (extra > 0) {
      const k = Math.max(0, this.def.melee!.from - 1);
      this.windupSkip = k / this.def.attack.fps + 1e-6;
      this.attackT = -(extra + k / this.def.attack.fps);
      this.sprite.anims.pause(this.sprite.anims.currentAnim?.frames[k]);
    }
  }
  /** Tempo de animação pulado no preparo da IA (s). */
  private windupSkip = 0;

  /** Brilho de aviso do golpe inimigo, por um instante. */
  private warnGlow(): void {
    const s = this.sprite;
    const prev = s.isTinted ? s.tintTopLeft : undefined;
    s.setTintFill(WARN_TINT);
    this.scene.time.delayedCall(WARN_MS, () => {
      // Só desfaz se o brilho ainda é o nosso (dano ou morte trocam a cor).
      if (!s.active || !s.tintFill || s.tintTopLeft !== WARN_TINT) return;
      if (prev !== undefined) s.setTint(prev);
      else s.clearTint();
    });
  }

  /** Até quando os quadros de golpe sofrido seguram a animação. */
  private hitUntil = 0;
  /** Quanto tempo o corpo fica na tela depois de cair (morte animada é mais longa). */
  deathMs = 700;

  private setState(s: State): void {
    const id = this.def.id;
    if (this.scene.time.now < this.hitUntil) {
      this.state = s;
      return;
    }
    let anim = `${id}_idle`;
    if (s === 'run') anim = `${id}_run`;
    if (s === 'guard') anim = this.def.guard ? `${id}_guard` : `${id}_idle`;
    if (!this.onGround && s !== 'guard') anim = `${id}_run`;
    if (this.crouching && this.hasCrouchPose) anim = s === 'run' ? `${id}_crouch_run` : `${id}_crouch_idle`;
    this.state = s;
    if (this.sprite.anims.currentAnim?.key !== anim) this.sprite.play(anim);
    // Andando agachado: passos mais lentos.
    this.sprite.anims.timeScale = this.crouching && s === 'run' ? 0.6 : 1;
  }

  /** Morte. Na água, afunda devagar (a cena recorta o que fica abaixo da superfície). */
  kill(cause: 'hit' | 'water', fromDir: number): void {
    if (!this.alive) return;
    this.alive = false;
    this.state = 'dead';
    this.clearStars();
    this.setCrouch(false);
    this.shield.setVisible(false);
    this.setMarkersVisible(false);
    const vy = this.body.velocity.y;
    this.body.setVelocity(0, 0);
    this.body.setEnable(false);
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setAngle(0);
    if (cause === 'water') {
      this.sprite.anims.timeScale = 0.5;
      this.sprite.setTint(0x7fb8e6);
      this.scene.tweens.add({
        targets: this.sprite,
        y: this.sprite.y + 90 + Math.min(60, vy * 0.05),
        angle: 12 * (fromDir || 1),
        duration: 900,
        ease: 'Quad.easeOut',
      });
      return;
    }
    // Quem tem animação de morte (o troll) cai no chão e some devagar.
    const deadKey = `${this.def.id}_dead`;
    if (this.scene.anims.exists(deadKey)) {
      this.sprite.play(deadKey);
      this.sprite.setTint(0xff9a9a);
      this.scene.time.delayedCall(160, () => this.sprite.active && this.sprite.clearTint());
      this.scene.tweens.add({ targets: this.sprite, alpha: 0, delay: 1300, duration: 450 });
      this.deathMs = 1800;
      return;
    }
    this.sprite.anims.stop();
    this.sprite.setTint(0xff6b6b);
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 90 * (fromDir || 1),
      y: this.sprite.y - 30,
      alpha: 0,
      delay: this.deathHold,
      duration: 650,
      ease: 'Quad.easeOut',
    });
  }

  /** Some da tela (para o xamã trazer de volta em outro lugar). */
  vanish(): void {
    if (!this.alive) return;
    this.kill('hit', 1);
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setVisible(false);
  }

  respawn(x: number, feetY: number): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.clearMask();
    this.sprite.setVisible(true).setAlpha(1).setAngle(0).clearTint();
    this.sprite.anims.timeScale = 1;
    this.body.setEnable(true);
    // Quem morreu agarrado (escada, tirolesa, teia, morcego) renasce solto: sem isso a caveira
    // voltava parada no ar e sem poder pegar outra tirolesa.
    this.zipping = false;
    this.body.moves = true;
    this.alive = true;
    this.reviving = false;
    this.stubbornUsed = false;
    this.knockT = 0;
    this.cooldown = 0.2;
    this.jumps = 0;
    this.jumpCut = false;
    this.hopCut = false;
    this.jumpBufferAt = -Infinity;
    this.jumpInAttack = false;
    this.deathHold = 0;
    this.sprite.setX(x);
    this.applyChar(this.baseChar, feetY);
    this.body.setVelocity(0, 0);
    this.invulnUntil = this.scene.time.now + INVULN_TIME;
    this.reviveGraceUntil = this.scene.time.now + 1000;
    this.setMarkersVisible(true);
    this.updateMarkers();
  }

  // ---------- identificação do jogador ----------

  /** Some/volta com tudo do lutador (o replay desenha cópias no lugar). */
  setShown(v: boolean): void {
    this.sprite.setVisible(v);
    if (!v) this.shield.setVisible(false);
    this.aura?.setVisible(v);
    this.ring?.setVisible(v);
    this.tag?.setVisible(v);
  }

  private aura?: Phaser.GameObjects.Image;
  private ring?: Phaser.GameObjects.Image;
  private tag?: Phaser.GameObjects.Container;

  /** Aura atrás do corpo, anel nos pés e etiqueta "P1/P2" sobre a cabeça. */
  private buildMarkers(color: number, text: string): void {
    const s = this.scene;
    const n = (PLAYER_TINT.indexOf(color) === 1 || text === 'P2' ? 2 : 1) as 1 | 2;
    // Texturas na cor real do jogador (inclui as cores para daltonismo): chave com a cor.
    const art = markerTextures(s, n, color);
    this.aura = s.add.image(0, 0, art.aura).setDepth(DEPTH.fighters - 1);
    s.tweens.add({ targets: this.aura, alpha: { from: 1, to: 0.7 }, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.ring = s.add.image(0, 0, art.ring).setDepth(DEPTH.fighters - 1);
    if (/^P[12]$/.test(text)) {
      this.tag = s.add.container(0, 0, [s.add.image(0, 0, art.mark).setOrigin(0.5, 0.35)]).setDepth(DEPTH.fx + 1);
      return;
    }
    const label = s.add
      .text(0, 0, text, { fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#10223a', strokeThickness: 4 })
      .setOrigin(0.5);
    const plate = s.add.image(0, 0, tagTexture(s, n, label.width, color)).setOrigin(0.5, TAG_ORIGIN_Y);
    this.tag = s.add.container(0, 0, [plate, label]).setDepth(DEPTH.fx + 1);
  }

  /** Topo real do desenho (pixels opacos) de cada folha 'idle', medido uma vez. */
  private static tops = new Map<string, number>();

  /** Quantos px acima dos pés fica o topo visível do personagem (crista, chifres, orelhas...). */
  private visualHeight(): number {
    const key = `${this.def.id}_idle`;
    let top = Fighter.tops.get(key);
    if (top === undefined) {
      top = this.def.feetY - this.def.head;
      try {
        const tex = this.scene.textures.get(key);
        const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
        const c = document.createElement('canvas');
        c.width = src.width;
        c.height = src.height;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(src, 0, 0);
        let best = Infinity;
        for (const name of tex.getFrameNames()) {
          const f = tex.get(name);
          const data = ctx.getImageData(f.cutX, f.cutY, f.cutWidth, f.cutHeight).data;
          for (let y = 0; y < f.cutHeight && y < best; y++) {
            let hit = false;
            for (let x = 0; x < f.cutWidth; x++) if (data[(y * f.cutWidth + x) * 4 + 3] > 40) { hit = true; break; }
            if (hit) best = Math.min(best, y);
          }
        }
        if (Number.isFinite(best)) top = best;
      } catch {
        /* sem leitura de pixels: usa a altura da cabeça */
      }
      Fighter.tops.set(key, top);
    }
    return Math.max(this.def.head, this.def.feetY - top) * Math.abs(this.sprite.scaleY);
  }

  /** Altura (acima dos pés) onde cabem etiquetas e balões sem cobrir o personagem. */
  get labelHeight(): number {
    // Agachado com pose desenhada: o desenho encolhe sem mudar a escala do sprite.
    return this.visualHeight() * (this.crouching && this.hasCrouchPose ? CROUCH_SCALE : 1);
  }

  private updateMarkers(): void {
    if (!this.aura || !this.ring || !this.tag) return;
    const head = this.def.head * (this.crouching ? CROUCH_SCALE : 1);
    const visible = this.sprite.visible && this.alive;
    this.aura.setPosition(this.x, this.feet - head * 0.45).setScale(1.05, (head + 40) / 100).setVisible(visible);
    this.ring.setPosition(this.x, this.feet - 2).setVisible(visible);
    const bob = Math.sin(this.scene.time.now / 220) * 3;
    this.tag.setPosition(this.x, this.feet - Math.max(head, this.labelHeight) - 22 + bob).setVisible(visible);
  }

  setMarkersVisible(v: boolean): void {
    this.aura?.setVisible(v);
    this.ring?.setVisible(v);
    this.tag?.setVisible(v);
  }

  destroy(): void {
    this.flightBar?.destroy();
    this.clearStars();
    this.aura?.destroy();
    this.ring?.destroy();
    this.tag?.destroy();
    this.shield.destroy();
    this.sprite.destroy();
  }
}
