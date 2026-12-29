import Phaser from 'phaser';
import { seat } from './foot';
import { BODY_FONT, DEPTH, FLOOR_Y, FONT, TILE } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';
import { sfx } from './settings';
import { openDoor, type HouseDoor } from './houses';
import { makeCrabArt } from './crabart';
import { Climb } from './climb';
import { ladderPalette } from './secrets';
import { makeLadder, Px } from '../ui/pixelart';
import { dsin } from '../net/detmath';

type At = [screen: number, tile: number, h: number];

/**
 * Cadeado da porta trancada em pixel, na família e no tamanho de pixel (3×) da `key_item`:
 * alça de aço, corpo de latão em 3 tons (luz em cima à esquerda), fechadura e contorno escuros.
 * Gera `lock_item` (30×33) uma vez só.
 */
function makeLockArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('lock_item')) return;
  const INKC = 0x1d1a2b;
  const p = new Px(10, 11);
  // Alça em U (luz à esquerda, sombra à direita).
  p.rect(3, 1, 4, 1, 0xc4beca);
  p.rect(2, 2, 1, 3, 0xc4beca);
  p.rect(7, 2, 1, 3, 0x8a8494);
  p.set(6, 1, 0x8a8494);
  // Corpo de latão.
  p.rect(1, 5, 8, 5, 0xd8a530);
  p.rect(1, 5, 8, 1, 0xffe066);
  p.rect(1, 6, 1, 3, 0xffe066);
  p.rect(1, 9, 8, 1, 0x8a6a1a);
  p.rect(8, 6, 1, 3, 0x8a6a1a);
  // Fechadura.
  p.rect(4, 6, 2, 2, INKC);
  p.set(4, 8, INKC);
  p.outline(INKC);
  p.toTexture(scene, 'lock_item', 3);
}

/** Fase de chave e porta: leve a chave dourada até a porta trancada. 3 presentes opcionais. */
export interface PuzzleDef {
  key: At;
  door: At;
  /** Três presentes coloridos (carne, madeira, ouro): opcionais, para os 100%. */
  gifts: [At, At, At];
  /** Escadas: cenário, tile, altura de baixo, altura de cima. */
  ladders?: Array<[screen: number, tile: number, fromH: number, toH: number]>;
  springs?: At[];
  /** Alavancas de cor: um golpe troca a cor ativa (começa no vermelho). */
  switches?: At[];
  /** Blocos coloridos: só a cor ativa é sólida. */
  blocks?: Array<[screen: number, tile: number, h: number, color: 'red' | 'blue']>;
  /** Pedras de ouro: bloqueiam o caminho até uma martelada no chão (habilidade Martelo). */
  stones?: At[];
  /** Árvores: com o Machado, caem para o lado em que você olha e viram ponte de `len` tiles. */
  trees?: Array<[screen: number, tile: number, h: number, len: number]>;
  /** Ovelhas: andam sozinhas, dá para carregar e põem peso nas placas. */
  sheep?: At[];
  /** Placas de pressão: abrem o portão `gate` enquanto algo pesa sobre elas. */
  plates?: Array<[screen: number, tile: number, h: number, gate: string]>;
  /** Portões: cenário, tile, altura do chão, altura do portão em tiles, id. */
  gates?: Array<[screen: number, tile: number, h: number, height: number, id: string]>;
  /** Caranguejos: andam de lado num trecho de `range` tiles; encostar belisca (derruba). */
  crabs?: Array<[screen: number, tile: number, h: number, range: number]>;
  /** O primeiro caranguejo começa carregando a chave: um golpe o vira e ela cai. */
  keyOnCrab?: boolean;
}

interface Crab {
  sprite: Phaser.GameObjects.Sprite;
  x0: number;
  x1: number;
  floor: number;
  dir: number;
  carrying: boolean;
  stunUntil: number;
  hitBy: number;
  /** Ataque: anda, prepara (garras para cima, piscando) e avança de lado com as pinças. */
  atk?: 'wind' | 'dash';
  atkUntil?: number;
  atkDir?: number;
  atkReady?: number;
  /** Estrelinhas girando enquanto está de barriga para cima. */
  stars?: Phaser.GameObjects.Image[];
}

export interface PuzzleHost {
  scene: Phaser.Scene;
  level: Level;
  player(): Fighter;
  /** Coop: todos os jogadores (pisar placa, pegar chave, escada, golpe). Sem isto, só `player()` (história). */
  players?(): Fighter[];
  pickLabel(): string;
  /** Presentes já pegos antes (ficam translúcidos). */
  giftsBefore: number[];
  gift(i: number): void;
  win(gifts: number): void;
  popText(x: number, y: number, text: string, color: string): void;
  /** Beliscão do caranguejo. */
  killPlayer?(p?: Fighter): void;
  /** R5-08: se existir (história, Fácil e Padrão), o beliscão fere em vez de matar. */
  hurtPlayer?(p: Fighter, fromX: number): void;
}

const topOf = (h: number) => FLOOR_Y - h * TILE;
const INK = '#10223a';

interface Block {
  zone: Phaser.GameObjects.Zone;
  img: Phaser.GameObjects.Image;
  color?: 'red' | 'blue';
  x: number;
  top: number;
  broken?: boolean;
}

/**
 * Quebra-cabeças de chave e porta (inspirados nos clássicos de levar a chave até a saída):
 * carregar objetos, escadas, molas, blocos de cor com alavanca, pedras de ouro (martelo),
 * árvores que viram ponte (machado), ovelhas e placas de pressão que abrem portões.
 */
export class PuzzleSystem {
  private key: Phaser.Physics.Arcade.Sprite;
  private keyHome: [number, number];
  private sheep: Phaser.Physics.Arcade.Sprite[] = [];
  private held?: Phaser.Physics.Arcade.Sprite;
  /** Quem está carregando `held` (na história, sempre o jogador). */
  private holder?: Fighter;
  private house: HouseDoor;
  private lock?: Phaser.GameObjects.Image;
  private doorX: number;
  private doorFloor: number;
  private prompt: Phaser.GameObjects.Text;
  private gifts: Array<{ img: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; x: number; y: number; got: boolean }> = [];
  readonly climb: Climb;
  /** Coop: uma escada lógica por jogador além do primeiro (cada um sobe a sua); sem desenho. */
  private climbs: Climb[] = [];
  private ladders: Array<[number, number, number]> = [];
  private springs: Array<{ x: number; top: number; img: Phaser.GameObjects.Sprite }> = [];
  private switches: Array<{ x: number; floor: number; img: Phaser.GameObjects.Image }> = [];
  private blocks: Block[] = [];
  private stones: Block[] = [];
  private gates: Array<Block & { id: string; open: boolean; height: number }> = [];
  private plates: Array<{ x: number; top: number; gate: string; img: Phaser.GameObjects.Image }> = [];
  private trees: Array<{ x: number; top: number; len: number; sprite: Phaser.GameObjects.Sprite; down: boolean }> = [];
  private active: 'red' | 'blue' = 'red';
  /** Por jogador (índice de `all()`): ATAQUE do quadro anterior e se estava vivo. */
  private prevAttack: boolean[] = [];
  private won = false;
  private got = 0;
  private wasAlive: boolean[] = [];
  private crabs: Crab[] = [];

  constructor(
    private host: PuzzleHost,
    private def: PuzzleDef,
  ) {
    const s = host.scene;
    const lvl = host.level;
    const X = (sc: number, t: number) => lvl.tileX(sc, t);

    // Escadas (atrás de tudo), nas cores do mundo; o desenho vai do chão até encostar de leve
    // embaixo da plataforma de cima (a escada lógica continua até o alto dela).
    this.climb = new Climb(s, lvl, () => !!this.held && this.holder === this.all()[0]);
    this.climbs = [this.climb];
    const art = makeLadder(s, ladderPalette(lvl.tilesKey));
    for (const [sc, t, fromH, toH] of def.ladders ?? []) {
      const x = X(sc, t);
      const top = topOf(toH);
      const bottom = topOf(fromH);
      this.climb.add(x, top, bottom, { ...art, artTop: lvl.undersideAt(x, top) - 12 });
      this.ladders.push([x, top, bottom]);
    }
    // Porta trancada.
    const [ds, dt, dh] = def.door;
    this.doorX = X(ds, dt);
    // O chão de verdade embaixo da porta (a fase pode ter mudado de altura ali; antes a casa ficava
    // enterrada atrás do paredão, com o cadeado no meio da pedra).
    this.doorFloor = lvl.groundY(this.doorX) ?? topOf(dh);
    // A saída é a porta de uma casa de verdade, na proporção do Ossian.
    this.house = lvl.drawExitHouse(this.doorX, this.doorFloor);
    // Cadeado na porta (antes era uma chave translúcida, que parecia uma segunda chave por cima
    // da verdadeira quando a caveira chegava com ela). Abre e cai quando a porta destranca.
    makeLockArt(s);
    const lock = s.add.image(0, 0, 'lock_item').setDepth(DEPTH.deco + 0.6);
    lock.setPosition(this.doorX, (this.house.top + this.house.bottom) / 2);
    s.tweens.add({ targets: lock, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.lock = lock;
    this.prompt = s.add
      .text(this.doorX, this.house.top - 40, '', { fontFamily: BODY_FONT, fontSize: '16px', color: '#ffffff', backgroundColor: `${INK}cc`, padding: { x: 8, y: 4 } })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx + 3)
      .setVisible(false);

    // Blocos de cor, pedras de ouro e portões.
    for (const [sc, t, h, color] of def.blocks ?? []) this.blocks.push({ ...this.solid(X(sc, t), topOf(h) - TILE, TILE, TILE, `block_${color}`), color });
    for (const [sc, t, h] of def.stones ?? []) {
      const b = this.solid(X(sc, t), topOf(h) - TILE, TILE, TILE, 'gold_stone_big');
      b.img.setScale(0.85).setY(topOf(h) - TILE / 2 - 4);
      this.stones.push(b);
    }
    for (const [sc, t, h, height, id] of def.gates ?? []) {
      const x = X(sc, t);
      const top = topOf(h) - height * TILE;
      const b = this.solid(x, top, TILE, height * TILE, 'gate');
      b.img.destroy();
      const imgs = s.add.container(0, 0);
      for (let k = 0; k < height; k++) imgs.add(s.add.image(x, top + k * TILE + TILE / 2, k === 0 && s.textures.exists('gate_top') ? 'gate_top' : 'gate'));
      imgs.setDepth(DEPTH.terrain + 0.6);
      this.gates.push({ ...b, img: imgs as unknown as Phaser.GameObjects.Image, id, open: false, height });
    }
    for (const [sc, t, h, gate] of def.plates ?? []) {
      const x = X(sc, t);
      const img = s.add.image(x, topOf(h) + 2, 'plate_up').setOrigin(0.5, 1).setDepth(DEPTH.deco + 0.5);
      this.plates.push({ x, top: topOf(h), gate, img });
    }
    for (const [sc, t, h] of def.switches ?? []) {
      const x = X(sc, t);
      const img = s.add.image(x, topOf(h) + 2, 'switch_red').setOrigin(0.5, 1).setDepth(DEPTH.deco + 0.5);
      this.switches.push({ x, floor: topOf(h), img });
    }
    for (const [sc, t, h] of def.springs ?? []) {
      const x = X(sc, t);
      // Moita-mola: uma moita cor-de-rosa e fofa (no lugar do trampolim). Ao pisar, ela amassa e
      // devolve o pulo bem mais alto, soltando folhinhas.
      const img = s.add.sprite(x, topOf(h) + 4, 'bush_pink', 0).setOrigin(0.5, 79 / 128).setScale(1.1, 1).setDepth(DEPTH.deco + 0.5).play({ key: 'bush_pink', startFrame: t % 8 });
      const glow = s.add.ellipse(x, topOf(h) + 2, 70, 12, 0xff86d6, 0.35).setDepth(DEPTH.deco + 0.4);
      s.tweens.add({ targets: glow, alpha: 0.12, duration: 800, yoyo: true, repeat: -1 });
      this.springs.push({ x, top: topOf(h) - 30, img });
    }
    for (const [sc, t, h, len] of def.trees ?? []) {
      const x = X(sc, t);
      const sprite = seat(s.add.sprite(x, topOf(h) + 4, 'res_tree').setOrigin(0.5, 0.94).setScale((len * TILE) / 170).setDepth(DEPTH.deco + 0.4).play('res_tree'), topOf(h), 8);
      this.trees.push({ x, top: topOf(h), len, sprite, down: false });
    }

    // Chave dourada (com física: cai, pode ser arremessada).
    const [ks, kt, kh] = def.key;
    this.keyHome = [X(ks, kt), topOf(kh) - 30];
    this.key = this.carryable(this.keyHome[0], this.keyHome[1], 'key_item', 1.3, 40, 22);
    // Caranguejos (o primeiro pode começar com a chave nas costas).
    makeCrabArt(s);
    for (const [sc, t, h, range] of def.crabs ?? []) {
      const x = X(sc, t);
      const sprite = s.add.sprite(x, topOf(h), 'crab').setOrigin(0.5, 1).setDepth(DEPTH.items + 0.4).play('crab');
      this.crabs.push({ sprite, x0: x - (range * TILE) / 2, x1: x + (range * TILE) / 2, floor: topOf(h), dir: 1, carrying: false, stunUntil: 0, hitBy: -1 });
    }
    if (def.keyOnCrab && this.crabs[0]) this.crabTakes(this.crabs[0]);
    // Ovelhas.
    for (const [sc, t, h] of def.sheep ?? []) {
      const sh = this.carryable(X(sc, t), topOf(h) - 40, 'sheep_idle', 0.95, 56, 44);
      sh.play('sheep_move');
      sh.setData('dir', -1);
      this.sheep.push(sh);
    }
    // Presentes coloridos.
    const textures = ['meat', 'wood', 'gold'];
    def.gifts.forEach(([sc, t, h], i) => {
      const x = X(sc, t);
      const y = topOf(h) - 44;
      const before = host.giftsBefore.includes(i);
      const ring = s.add.image(x, y, 'gift_ring').setScale(0.9).setDepth(DEPTH.items).setAlpha(before ? 0.3 : 0.9);
      const img = s.add.image(x, y, textures[i]).setScale(i === 2 ? 0.55 : 0.9).setDepth(DEPTH.items + 0.1).setAlpha(before ? 0.45 : 1);
      s.tweens.add({ targets: [img, ring], y: y - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      s.tweens.add({ targets: ring, angle: 360, duration: 4000, repeat: -1 });
      this.gifts.push({ img, ring, x, y, got: false });
    });
  }

  /** Bloco sólido com desenho (some/aparece trocando body.enable). */
  private solid(x: number, top: number, w: number, h: number, tex: string): Block {
    const s = this.host.scene;
    const zone = s.add.zone(x, top + h / 2, w, h);
    s.physics.add.existing(zone, true);
    this.host.level.ground.add(zone);
    const img = s.add.image(x, top + h / 2, tex).setDepth(DEPTH.terrain + 0.5);
    return { zone, img, x, top };
  }

  private setSolid(b: Block, on: boolean): void {
    (b.zone.body as Phaser.Physics.Arcade.StaticBody).enable = on;
  }

  private carryable(x: number, y: number, tex: string, scale: number, bw: number, bh: number): Phaser.Physics.Arcade.Sprite {
    const s = this.host.scene;
    const o = s.physics.add.sprite(x, y, tex).setScale(scale).setDepth(DEPTH.items + 0.5);
    const body = o.body as Phaser.Physics.Arcade.Body;
    body.setSize(bw / scale, bh / scale);
    body.setDrag(600, 0);
    s.physics.add.collider(o, this.host.level.ground);
    return o;
  }

  /** Martelada no chão: quebra pedras de ouro por perto. */
  pound(f: Fighter): void {
    const s = this.host.scene;
    s.cameras.main.shake(220, 0.01);
    for (const st of this.stones) {
      if (st.broken || Math.abs(st.x - f.x) > 130 || Math.abs(st.top + TILE - f.feet) > 140) continue;
      st.broken = true;
      this.setSolid(st, false);
      sfx('boom');
      for (let i = 0; i < 6; i++) {
        const g = s.add.image(st.x, st.top + 30, 'gold').setScale(0.3).setDepth(DEPTH.fx);
        s.tweens.add({ targets: g, x: g.x + Phaser.Math.Between(-80, 80), y: g.y - Phaser.Math.Between(40, 120), alpha: 0, angle: 360, duration: 600, onComplete: () => g.destroy() });
      }
      s.tweens.add({ targets: st.img, scale: 0, alpha: 0, duration: 250 });
    }
  }

  /**
   * Resumo do quebra-cabeça para o online (só inteiros; entra no `hash` a cada 30 quadros): portões abertos,
   * cor ativa das alavancas, pedras quebradas e árvores caídas (bits), chave e ovelhas (posição arredondada),
   * quem carrega o quê, caranguejos (carregando, virados, posição), presentes e vitória.
   */
  netValues(): number[] {
    const bits = <T>(list: T[], on: (x: T) => boolean) => list.reduce((b, x, i) => (on(x) ? b | (1 << (i % 30)) : b), 0);
    const ps = this.all();
    const heldIdx = !this.held ? -1 : this.held === this.key ? 0 : 1 + this.sheep.indexOf(this.held);
    const out = [
      bits(this.gates, (g) => g.open),
      this.active === 'red' ? 0 : 1,
      bits(this.stones, (st) => !!st.broken),
      bits(this.trees, (t) => t.down),
      Math.round(this.key.x),
      Math.round(this.key.y),
      heldIdx,
      this.holder ? ps.indexOf(this.holder) : -1,
      this.got,
      this.won ? 1 : 0,
    ];
    for (const o of this.sheep) out.push(Math.round(o.x), Math.round(o.y));
    for (const c of this.crabs) out.push(c.carrying ? 1 : 0, Math.round(c.stunUntil), Math.round(c.sprite.x));
    return out;
  }

  /** Quem joga: os dois no coop, só o jogador na história. */
  private all(): Fighter[] {
    return this.host.players?.() ?? [this.host.player()];
  }

  /** Escada lógica do jogador `i` (a do desenho é a do primeiro). */
  private climbOf(i: number): Climb {
    while (this.climbs.length <= i) {
      const k = this.climbs.length;
      const c = new Climb(this.host.scene, this.host.level, () => !!this.held && this.holder === this.all()[k]);
      for (const [x, top, bottom] of this.ladders) c.add(x, top, bottom);
      this.climbs.push(c);
    }
    return this.climbs[i];
  }

  update(time: number, dt: number): void {
    if (this.won) return;
    const ps = this.all();
    const solo = ps.length === 1;
    const edges = ps.map((p, i) => {
      const edge = p.intent.attack && !this.prevAttack[i];
      this.prevAttack[i] = p.intent.attack;
      const was = this.wasAlive[i] ?? true;
      // Morreu: a chave e o que estava na mão voltam ao lugar (no coop, só larga onde está: o parceiro busca).
      if (!p.alive && was && this.holder === p) this.dropHeld(false);
      if (p.alive && !was && solo) this.resetKey();
      this.wasAlive[i] = p.alive;
      return edge;
    });
    if (this.key.y > 700) this.resetKey();

    ps.forEach((p, i) => this.climbOf(i).update(p, dt));
    ps.forEach((p, i) => this.updateCarry(p, edges[i]));
    this.updateSprings(ps, time);
    const hitters = ps.filter((p, i) => edges[i] && p.alive);
    this.updateSwitches(hitters);
    this.updatePlates();
    this.updateTrees(hitters);
    this.updateSheep(dt);
    this.updateCrabs(time, dt, ps);
    for (const p of ps) this.updateGifts(p);
    this.updateDoor(ps);
  }

  // ---------- escadas ----------

  /** Escada que a caveira pode usar agora (ao pé dela ou no alto dela), se houver. */
  ladderFor(p: Fighter): { x: number; top: number; bottom: number; dir: 'up' | 'down' } | undefined {
    const i = this.all().indexOf(p);
    return (i > 0 ? this.climbOf(i) : this.climb).ladderFor(p);
  }

  /** Coop: este jogador está agarrado numa escada? */
  climbingOf(p: Fighter): boolean {
    const i = this.all().indexOf(p);
    return (i > 0 ? this.climbOf(i) : this.climb).isClimbing;
  }

  get isClimbing(): boolean {
    return this.climb.isClimbing;
  }

  // ---------- carregar ----------

  private updateCarry(p: Fighter, attackEdge: boolean): void {
    if (this.held) {
      if (this.holder && this.holder !== p) return;
      const o = this.held;
      // Regra: ao arremessar, o objeto parte desta altura (seno determinístico, igual em todo motor).
      o.setPosition(p.x, p.feet - p.labelHeight - 16 + dsin(this.host.scene.time.now / 120) * 2);
      o.setFlipX(p.facing < 0 && o !== this.key);
      if (p.intent.pick) this.dropHeld(true);
      else if (attackEdge) this.throwHeld(p);
      return;
    }
    if (!p.intent.pick || !p.alive || p.zipping) return;
    const candidates = [...(this.crabs.some((c) => c.carrying) ? [] : [this.key]), ...this.sheep];
    const near = candidates.find((o) => Math.abs(o.x - p.x) < 52 && Math.abs(o.y - (p.feet - 30)) < 70);
    if (!near) return;
    if (!p.abilities.has('carry')) {
      this.host.popText(p.x, p.feet - 150, 'Ainda não sabe carregar!', '#ffffff');
      return;
    }
    this.held = near;
    this.holder = p;
    (near.body as Phaser.Physics.Arcade.Body).enable = false;
    p.carrying = true;
    sfx('pick');
  }

  private dropHeld(place: boolean): void {
    const o = this.held;
    if (!o) return;
    const p = this.holder ?? this.host.player();
    this.held = undefined;
    this.holder = undefined;
    p.carrying = false;
    const body = o.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    if (place) body.reset(p.x + p.facing * 34, p.feet - 30);
    body.setVelocity(0, 0);
  }

  private throwHeld(p: Fighter): void {
    const o = this.held;
    if (!o) return;
    this.held = undefined;
    this.holder = undefined;
    p.carrying = false;
    const body = o.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(p.x + p.facing * 20, p.feet - p.labelHeight - 10);
    body.setVelocity(p.facing * 520, -380);
    sfx('attack');
  }

  private resetKey(): void {
    if (this.held === this.key) this.dropHeld(false);
    // Fase do caranguejo: a chave volta para as costas dele.
    if (this.def.keyOnCrab && this.crabs[0]) {
      for (const c of this.crabs) c.carrying = false;
      this.crabTakes(this.crabs[0]);
      return;
    }
    const body = this.key.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(this.keyHome[0], this.keyHome[1]);
    body.setVelocity(0, 0);
  }

  // ---------- molas, alavancas, placas e portões ----------

  private updateSprings(ps: Fighter[], time: number): void {
    for (const sp of this.springs) {
      const bounce = (body: Phaser.Physics.Arcade.Body, x: number, bottom: number, v: number) => {
        if (body.velocity.y <= 0 || Math.abs(x - sp.x) > 30 || bottom < sp.top - 10 || bottom > sp.top + 34) return false;
        body.setVelocityY(-v);
        if (time > ((sp.img.getData('until') as number) ?? 0)) {
          // Amassa e volta com um quique; folhinhas rosa voam.
          const sc = this.host.scene;
          sc.tweens.killTweensOf(sp.img);
          sp.img.setScale(1.45, 0.45);
          sc.tweens.add({ targets: sp.img, scaleX: 1.1, scaleY: 1, duration: 380, ease: 'Back.easeOut' });
          for (let i = 0; i < 6; i++) {
            const leaf = sc.add.image(sp.x + Phaser.Math.Between(-24, 24), sp.top + 18, 'spark').setTint(i % 2 ? 0xff86d6 : 0x9be37a).setScale(0.3).setDepth(DEPTH.fx);
            sc.tweens.add({ targets: leaf, x: leaf.x + Phaser.Math.Between(-40, 40), y: leaf.y - Phaser.Math.Between(30, 70), alpha: 0, angle: 180, duration: 600, onComplete: () => leaf.destroy() });
          }
        }
        sp.img.setData('until', time + 200);
        return true;
      };
      for (const p of ps) if (p.alive && !p.zipping && bounce(p.body, p.x, p.feet, 1080)) sfx('jump');
      for (const o of [this.key, ...this.sheep]) {
        const b = o.body as Phaser.Physics.Arcade.Body;
        if (b.enable) bounce(b, o.x, b.bottom, 900);
      }
    }
  }

  private updateSwitches(hitters: Fighter[]): void {
    // Um toque por quadro (os dois batendo juntos não desfazem um ao outro).
    for (const p of hitters) {
      const sw = this.switches.find((w) => Math.abs(p.x - w.x) <= 80 && Math.abs(p.feet - w.floor) <= 50);
      if (sw) {
        this.active = this.active === 'red' ? 'blue' : 'red';
        sfx('select');
        this.host.scene.cameras.main.flash(90, this.active === 'red' ? 224 : 47, this.active === 'red' ? 72 : 134, this.active === 'red' ? 72 : 224);
        break;
      }
    }
    for (const sw of this.switches) sw.img.setTexture(`switch_${this.active}`);
    for (const b of this.blocks) {
      const on = b.color === this.active;
      this.setSolid(b, on);
      b.img.setTexture(on ? `block_${b.color}` : `block_${b.color}_off`);
      // Só visual: o bloco desligado vira um molde vazado (a regra continua em setSolid).
      b.img.setAlpha(on ? 1 : 0.45);
    }
  }

  private updatePlates(): void {
    const weights: Array<[number, number]> = [];
    for (const p of this.all()) if (p.alive && p.onGround) weights.push([p.x, p.feet]);
    for (const o of [this.key, ...this.sheep]) {
      const b = o.body as Phaser.Physics.Arcade.Body;
      if (b.enable) weights.push([o.x, b.bottom]);
    }
    const openGates = new Set<string>();
    for (const pl of this.plates) {
      const pressed = weights.some(([x, y]) => Math.abs(x - pl.x) < 34 && Math.abs(y - pl.top) < 14);
      pl.img.setTexture(pressed ? 'plate_down' : 'plate_up');
      if (pressed) openGates.add(pl.gate);
    }
    for (const g of this.gates) {
      const open = openGates.has(g.id);
      if (open === g.open) continue;
      g.open = open;
      this.setSolid(g, !open);
      sfx('door');
      this.host.scene.tweens.add({ targets: g.img, y: open ? -g.height * TILE : 0, alpha: open ? 0.25 : 1, duration: 260 });
    }
  }

  // ---------- árvores (machado) ----------

  private updateTrees(hitters: Fighter[]): void {
    for (const p of hitters) this.chop(p);
  }

  private chop(p: Fighter): void {
    for (const t of this.trees) {
      if (t.down || Math.abs(p.x - t.x) > 90 || Math.abs(p.feet - t.top) > 40) continue;
      if (!p.abilities.has('axe')) {
        this.host.popText(t.x, t.top - 200, 'Precisa do MACHADO', '#ffffff');
        return;
      }
      t.down = true;
      const dir = p.x < t.x ? 1 : -1;
      sfx('boom');
      this.host.scene.tweens.add({
        targets: t.sprite,
        angle: dir * 90,
        duration: 700,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.host.scene.cameras.main.shake(200, 0.008);
          t.sprite.anims.stop();
          // Vira ponte: um piso que segura por cima, do pé da árvore até a copa.
          const w = t.len * TILE;
          const zone = this.host.scene.add.zone(t.x + (dir * w) / 2, t.top + 7, w, 14);
          this.host.scene.physics.add.existing(zone, true);
          const body = zone.body as Phaser.Physics.Arcade.StaticBody;
          body.checkCollision.down = false;
          body.checkCollision.left = false;
          body.checkCollision.right = false;
          this.host.level.ground.add(zone);
          this.host.popText(t.x + dir * w * 0.5, t.top - 60, 'PONTE!', '#9dffb0');
        },
      });
      return;
    }
  }

  // ---------- ovelhas ----------

  private updateSheep(dt: number): void {
    for (const sh of this.sheep) {
      if (sh === this.held) continue;
      const b = sh.body as Phaser.Physics.Arcade.Body;
      if (!b.enable) continue;
      if (b.blocked.down) {
        let dir = (sh.getData('dir') as number) ?? -1;
        const ahead = this.host.level.landingY(sh.x + dir * 40, b.bottom - 4, b.bottom + 6);
        const onPlate = this.plates.some((pl) => Math.abs(sh.x - pl.x) < 30 && Math.abs(b.bottom - pl.top) < 14);
        if (b.blocked.left || b.blocked.right || ahead === null) dir = -dir;
        sh.setData('dir', dir);
        // Em cima de uma placa, a ovelha fica pastando.
        b.setVelocityX(onPlate ? 0 : dir * 45);
        sh.setFlipX(dir > 0);
        const anim = onPlate ? 'sheep_idle' : 'sheep_move';
        if (sh.anims.currentAnim?.key !== anim) sh.play(anim);
      }
      if (sh.y > 700) {
        b.reset(this.keyHome[0], this.keyHome[1] - 40);
      }
      void dt;
    }
  }

  // ---------- caranguejos ----------

  private crabTakes(c: Crab): void {
    c.carrying = true;
    (this.key.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  /**
   * Derrubada: o golpe joga o caranguejo para o alto girando; ele cai de barriga para cima,
   * quica, levanta poeira e fica com as perninhas sacudindo e estrelas na cabeça.
   */
  private crabKnockDown(c: Crab, dir: number): void {
    const s = this.host.scene;
    const sp = c.sprite;
    sp.anims.stop();
    s.tweens.killTweensOf(sp);
    const x = Phaser.Math.Clamp(sp.x + dir * 40, c.x0 - 40, c.x1 + 40);
    s.tweens.add({ targets: sp, x, duration: 520, ease: 'Sine.easeOut' });
    s.tweens.add({ targets: sp, angle: dir * 180, duration: 420, ease: 'Sine.easeInOut', onComplete: () => sp.setAngle(0).setFlipY(true) });
    s.tweens.add({
      targets: sp,
      y: c.floor - 90,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () =>
        s.tweens.add({
          targets: sp,
          y: c.floor,
          duration: 300,
          ease: 'Bounce.easeOut',
          onComplete: () => {
            const d = s.add.sprite(sp.x, c.floor - 6, 'dust').setDepth(DEPTH.fx).setScale(0.9).play('dust');
            d.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => d.destroy());
            s.cameras.main.shake(90, 0.004);
            c.stars?.forEach((st) => st.destroy());
            c.stars = [0, 1, 2].map(() => s.add.image(sp.x, c.floor - 40, 'star').setDepth(DEPTH.fx).setTint(0xffe066).setScale(0.8));
          },
        }),
    });
  }

  /** Fim do atordoamento: um pulinho girando e volta a andar. */
  private crabRecover(c: Crab): void {
    const s = this.host.scene;
    const sp = c.sprite;
    c.stars?.forEach((st) => st.destroy());
    c.stars = undefined;
    sp.setScale(1);
    s.tweens.killTweensOf(sp);
    s.tweens.add({
      targets: sp,
      y: c.floor - 40,
      angle: 180,
      duration: 160,
      ease: 'Quad.easeOut',
      onComplete: () => {
        sp.setFlipY(false).setAngle(0);
        s.tweens.add({ targets: sp, y: c.floor, duration: 160, ease: 'Quad.easeIn', onComplete: () => sp.play('crab') });
      },
    });
  }

  /**
   * Ataque do caranguejo: com a caveira perto no mesmo chão, ele para, levanta as garras e pisca
   * vermelho (aviso), e então avança de lado com as pinças abertas. Depois descansa um pouco.
   */
  private crabAttack(c: Crab, time: number, p: Fighter): void {
    const s = this.host.scene;
    const sp = c.sprite;
    if (c.atk === 'wind' && time >= c.atkUntil!) {
      c.atk = 'dash';
      c.atkUntil = time + 340;
      sp.clearTint().play('crab');
      sp.anims.timeScale = 3;
      sfx('clack', 0.7);
      return;
    }
    if (c.atk === 'dash' && time >= c.atkUntil!) {
      c.atk = undefined;
      c.atkReady = time + 1800;
      sp.anims.timeScale = 1;
      return;
    }
    if (c.atk || time < (c.atkReady ?? 0) || !p.alive) return;
    const dx = p.x - sp.x;
    if (Math.abs(dx) > 170 || Math.abs(dx) < 20 || Math.abs(p.feet - c.floor) > 24) return;
    c.atk = 'wind';
    c.atkUntil = time + 480;
    c.atkDir = Math.sign(dx);
    sp.anims.stop();
    sp.setFrame(1);
    // Garras para cima piscando.
    s.tweens.add({ targets: sp, y: c.floor - 6, duration: 120, yoyo: true, repeat: 1 });
    sp.setTint(0xff6a5a);
    s.time.delayedCall(120, () => sp.active && c.atk === 'wind' && sp.clearTint());
    s.time.delayedCall(240, () => sp.active && c.atk === 'wind' && sp.setTint(0xff6a5a));
    s.time.delayedCall(360, () => sp.active && c.atk === 'wind' && sp.clearTint());
    this.host.popText(sp.x, c.floor - 70, '!', '#ff9a8a');
  }

  private updateCrabs(time: number, dt: number, ps: Fighter[]): void {
    const hbs = ps.map((q) => (q.alive ? q.activeHitBox() : null));
    for (const c of this.crabs) {
      // Alvo do caranguejo: o jogador vivo mais perto (na história, sempre o jogador).
      const p = ps.length === 1 ? ps[0] : ps.reduce((a, b) => (!a.alive || (b.alive && Math.abs(b.x - c.sprite.x) < Math.abs(a.x - c.sprite.x)) ? b : a));
      const sp = c.sprite;
      const stunned = time < c.stunUntil;
      if (stunned) {
        // De barriga para cima: perninhas sacudindo e estrelas girando.
        sp.setScale(1 + Math.sin(time / 40) * 0.06, 1); // só visual (perninhas)
        c.stars?.forEach((st, i) => {
          const a = time / 170 + (i * Math.PI * 2) / 3;
          st.setPosition(sp.x + Math.cos(a) * 26, c.floor - 40 + Math.sin(a) * 7).setAngle(time / 3); // só visual (estrelas)
        });
        // Perto de acabar: dá um pulo e se desvira.
        if (c.stunUntil - time < 260 && sp.flipY && !this.host.scene.tweens.isTweening(sp)) this.crabRecover(c);
      } else {
        const busy = this.host.scene.tweens.isTweening(sp);
        if (sp.flipY && !busy) this.crabRecover(c);
        // Fora de pulos e quiques, sempre com as patas na areia.
        if (!busy) sp.y = c.floor;
        if (!busy || c.atk) this.crabAttack(c, time, p);
        const speed = c.atk === 'dash' ? 430 : c.atk === 'wind' ? 0 : c.carrying ? 70 : 95;
        const dir = c.atk === 'dash' ? c.atkDir! : c.dir;
        sp.x += dir * speed * dt;
        if (c.atk === 'dash') sp.x = Phaser.Math.Clamp(sp.x, c.x0 - 60, c.x1 + 60);
        else {
          if (sp.x > c.x1) c.dir = -1;
          if (sp.x < c.x0) c.dir = 1;
        }
      }
      // Leva a chave nas costas (só visual: o corpo da chave está desligado e volta com `reset` ao cair).
      if (c.carrying) this.key.setPosition(sp.x, c.floor - 52 + Math.sin(time / 90) * 2).setAngle(Math.sin(time / 200) * 8);
      // Um golpe vira o caranguejo de barriga para cima: a chave cai.
      const box = { x1: sp.x - 34, x2: sp.x + 34, y1: c.floor - 44, y2: c.floor };
      const hi = stunned ? -1 : ps.findIndex((q, i) => {
        const hb = hbs[i];
        return !!hb && q.attackId !== c.hitBy && hb.x1 < box.x2 && hb.x2 > box.x1 && hb.y1 < box.y2 && hb.y2 > box.y1;
      });
      if (hi >= 0) {
        const p = ps[hi];
        {
          c.hitBy = p.attackId;
          c.stunUntil = time + 2600;
          c.atk = undefined;
          sp.clearTint();
          this.crabKnockDown(c, p.facing);
          sfx('hit');
          if (c.carrying) {
            c.carrying = false;
            const body = this.key.body as Phaser.Physics.Arcade.Body;
            body.enable = true;
            body.reset(sp.x, c.floor - 70);
            body.setVelocity(p.facing * 160, -320);
            this.key.setAngle(0);
            this.host.popText(sp.x, c.floor - 110, 'A CHAVE CAIU!', '#ffe066');
          }
          continue;
        }
      }
      if (stunned) continue;
      // Encostou na chave largada no chão: pega de volta.
      const kb = this.key.body as Phaser.Physics.Arcade.Body;
      if (!c.carrying && this.held !== this.key && kb.enable && kb.blocked.down && Math.abs(this.key.x - sp.x) < 30 && Math.abs(kb.bottom - c.floor) < 20) {
        this.crabTakes(c);
        this.host.popText(sp.x, c.floor - 110, 'O CARANGUEJO PEGOU A CHAVE!', '#ff9a8a');
      }
      this.crabPinch(c, ps);
    }
  }

  /** Beliscão: quem encosta no caranguejo leva (R5-08: fere se o host souber ferir, senão morre). */
  private crabPinch(c: Crab, ps: Fighter[]): void {
    const sp = c.sprite;
    for (const q of ps) {
      if (!q.alive || q.invulnerable || q.zipping || Math.abs(q.x - sp.x) >= 34 || q.feet <= c.floor - 40 || q.feet > c.floor + 6) continue;
      if (this.host.hurtPlayer) this.host.hurtPlayer(q, sp.x);
      else this.host.killPlayer?.(q);
    }
  }

  // ---------- presentes e porta ----------

  private updateGifts(p: Fighter): void {
    if (!p.alive) return;
    this.gifts.forEach((g, i) => {
      if (g.got || Math.abs(p.x - g.x) > 40 || Math.abs(p.feet - 40 - g.y) > 60) return;
      g.got = true;
      this.got++;
      this.host.gift(i);
      sfx('pick');
      this.host.popText(g.x, g.y - 50, `PRESENTE ${this.got}/3`, '#ffe066');
      this.host.scene.tweens.add({ targets: [g.img, g.ring], scale: 0, alpha: 0, duration: 300 });
    });
  }

  private updateDoor(ps: Fighter[]): void {
    const at = ps.filter((q) => q.alive && Math.abs(q.x - this.doorX) < 50 && Math.abs(q.feet - this.doorFloor) < 20);
    if (!at.length) {
      this.prompt.setVisible(false);
      return;
    }
    // Abre com quem chegou carregando a chave (na história, o próprio jogador).
    const p = at.find((q) => this.held === this.key && (ps.length === 1 || this.holder === q));
    if (!p) {
      this.prompt.setText('Traga a CHAVE dourada').setVisible(true);
      return;
    }
    // Chegou com a chave: a porta abre.
    this.won = true;
    this.prompt.setVisible(false);
    this.dropHeld(false);
    this.key.setVisible(false);
    const s = this.host.scene;
    openDoor(s, this.house);
    sfx('door');
    // O cadeado abre e cai girando.
    const lk = this.lock;
    if (lk) {
      s.tweens.killTweensOf(lk);
      s.tweens.add({ targets: lk, y: lk.y + 90, angle: 160, alpha: 0, duration: 600, ease: 'Quad.easeIn', onComplete: () => lk.destroy() });
    }
    s.tweens.add({ targets: p.sprite, x: this.doorX, alpha: 0, duration: 500, delay: 150 });
    s.time.delayedCall(800, () => {
      p.sprite.setAlpha(1);
      this.host.win(this.got);
    });
  }
}
