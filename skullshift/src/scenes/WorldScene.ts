import { dress } from '../game/ossianskin';
import { steamPresence } from '../game/platform';
import { flashesOn, sfx } from '../game/settings';
import { seat } from '../game/foot';
import Phaser from 'phaser';
import { Px } from '../ui/pixelart';
import { boxTr, tr } from '../i18n';
import { announceAchievements } from '../game/achievements';
import { playMusic } from '../game/music';
import { BODY_FONT, FONT, PORTRAIT, VIEW } from '../config';
import { soloDevices, type DeviceId } from '../game/controls';
import { FRONT, ensureFront } from '../game/cloudrider';
import { ALL_AREAS, AREAS, AREA_GOAL, CENTER, PROLOGUE, areaCleared, areaTitle, areaUnlocked, memoryDue, sealsBroken, type AreaDef } from '../game/areas';
import { currentSlot, getEnding, hasSeen, isDone, isFreePlay, getCoins, getLevel, ngPlus, startNewGamePlus, worldFree } from '../game/progress';
import { MEMORIES } from '../data/lore';
import { pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { compact, cssScale, legible, worldPx } from '../ui/fit';
import { topRow, wrapFit } from '../ui/boxtext';
import { loadBld, releaseBld } from '../game/bld';
import { releaseLevelArt } from '../game/lazytex';
import { nextStoryLevel, warmLevel } from '../game/warm';
import { bakeGfx, ellipseImage } from '../game/bake';
import { areaTree, waterRock } from '../game/level';

const MW = 1280;
const MH = 720;
const COLS = 9;
const INK = 0x1d1a2b;

/**
 * Lagoa do mapa-múndi (Lagoa dos Lagartos) em pixel art: feijão irregular de 3 tons de água com
 * margem de grama e contorno escuro, na escala 3 (180x78, o tamanho da antiga elipse lisa).
 */
function makeWorldPond(scene: Phaser.Scene): void {
  if (scene.textures.exists('world_pond')) return;
  const PW = 60, PH = 26;
  const p = new Px(PW, PH);
  const D = 0x2f9ad8, M = 0x39b5fd, L = 0x8fd9ff, BANK = 0x6a9a4a, BANKL = 0x8cc063;
  // Feijão: soma de três "bolhas" elípticas, com um recuo no meio da margem de cima.
  const blobs: Array<[number, number, number, number]> = [[16, 14, 14, 10], [36, 12, 15, 10], [47, 15, 10, 8]];
  const inside = (x: number, y: number, grow = 0) =>
    blobs.some(([cx, cy, rx, ry]) => ((x - cx) / (rx + grow)) ** 2 + ((y - cy) / (ry + grow)) ** 2 <= 1) && !(((x - 27) / 6) ** 2 + ((y - 2) / 4) ** 2 < 1);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (inside(x, y, 1)) p.set(x, y, BANK);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (inside(x, y, 1) && !inside(x, y - 1, 1)) p.set(x, y, BANKL);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (inside(x, y)) p.set(x, y, D);
  // Água média por dentro (borda de cima fica escura: a margem faz sombra), reflexo claro em traços.
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (inside(x, y) && inside(x, y - 2) && inside(x - 1, y) && inside(x + 1, y) && inside(x, y + 1)) p.set(x, y, M);
  for (const [x, y, w] of [[9, 12, 6], [11, 13, 3], [30, 10, 8], [33, 11, 3], [43, 17, 5], [22, 18, 4]]) p.rect(x, y, w, 1, L);
  // Tira os pixels soltos nas pontas das bolhas (contorno sem "espinhos").
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    if (p.get(x, y) === -1) continue;
    const n = [p.get(x - 1, y), p.get(x + 1, y), p.get(x, y - 1), p.get(x, y + 1)].filter((c) => c !== -1).length;
    if (n <= 1) p.set(x, y, -1);
  }
  p.outline(INK);
  p.toTexture(scene, 'world_pond', 3);
}

/**
 * Mapa do mundo: a ilha central (Santuário do Xamã) e as áreas em volta, cada uma com o seu
 * rei. Correntes roxas ligam o santuário a cada área: são os selos. Cada rei derrotado parte
 * uma corrente e o céu sobre o santuário escurece um pouco (pista sutil do que o Xamã quer).
 * Escolher uma área abre o mapa dela, com as suas fases.
 */
/** Passagens entre o continente e as Terras de Fogo (nós do mapa, sem fases). */
const LINK_FIRE: AreaDef = {
  id: 'link-fire',
  name: 'Terras de Fogo',
  blurb: 'Uma fenda quente entre as rochas. Do outro lado: um mar de lava, a Forja Vulcânica e o Céu de Brasa.',
  king: '',
  kingAnim: 'imp_idle',
  color: 0xd84a3a,
  levels: [],
  pos: [860, 505],
  unlock: 'after-pradaria',
};
const LINK_BACK: AreaDef = {
  id: 'link-main',
  name: 'Continente',
  blurb: 'A passagem de volta ao continente, à Vila e às outras áreas.',
  king: '',
  kingAnim: 'skull_idle',
  color: 0x2f86e0,
  levels: [],
  pos: [130, 488],
  unlock: 'start',
};
const isLink = (a: AreaDef): boolean => a === LINK_FIRE || a === LINK_BACK;

export class WorldScene extends Phaser.Scene {
  private devices: DeviceId[] = ['kb-full'];
  private sel = 0;
  private warmTimer?: Phaser.Time.TimerEvent;
  private hero!: Phaser.GameObjects.Sprite;
  private ring!: Phaser.GameObjects.Graphics;
  private infoTitle!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private uiCam?: Phaser.Cameras.Scene2D.Camera;
  private busy = false;
  /** Aberta de novo por um giro da tela: sem clarão de entrada. */
  private turned = false;
  /** Caixa e letra do resumo da área (px do jogo). */
  private infoBox: [number, number, number] = [860, 60, 17];
  private prevPad = { l: true, r: true, u: true, d: true, a: true, b: true, x: true, y: true };
  lastData: { devices?: DeviceId[]; area?: string; cleared?: string; region?: 'main' | 'fire' } = {};
  /** Qual mapa: o continente ou as Terras de Fogo (à parte, como no Super Mario World). */
  private region: 'main' | 'fire' = 'main';
  /** Áreas deste mapa (mais a passagem para o outro). */
  private list: AreaDef[] = [];

  constructor() {
    super('world');
  }

  /** Girou a tela: a mesma área; o selo partido não se repete. */
  keep(): object | null {
    if (this.busy) return null;
    return { area: this.list[this.sel].id, region: this.region, cleared: undefined };
  }

  init(data: { devices?: DeviceId[]; area?: string; cleared?: string; region?: 'main' | 'fire'; turned?: boolean }): void {
    this.lastData = data;
    this.turned = !!data.turned;
    this.devices = data.devices ?? soloDevices(this);
    this.region = data.region ?? (ALL_AREAS.find((a) => a.id === data.area)?.region === 'fire' ? 'fire' : 'main');
    this.list = this.region === 'fire' ? [...ALL_AREAS.filter((a) => a.region === 'fire'), LINK_BACK] : [...ALL_AREAS.filter((a) => !a.region), LINK_FIRE];
    const i = this.list.findIndex((a) => a.id === data.area);
    this.sel = i >= 0 ? i : this.firstOpen();
    this.busy = false;
    this.uiCam = undefined;
    this.prevPad = { l: true, r: true, u: true, d: true, a: true, b: true, x: true, y: true };
  }

  /** Área sugerida: a primeira aberta e ainda não vencida. */
  private firstOpen(): number {
    // No modo livre o prólogo é opcional: o cursor começa na primeira área do mundo.
    const ok = (a: AreaDef) => areaUnlocked(a) && a.levels.length > 0 && !areaCleared(a) && !(isFreePlay() && a === PROLOGUE);
    const i = this.list.findIndex(ok);
    if (i >= 0) return i;
    const j = this.list.findIndex((a) => a !== PROLOGUE && a.levels.length > 0);
    return isFreePlay() && j >= 0 ? j : 0;
  }

  /** Construções desta tela (baixadas só quando ela abre). */
  preload(): void {
    loadBld(this, this.bldKeys());
  }

  private bldKeys(): string[] {
    return ['bld_black_castle', 'bld_black_tower', 'bld_blue_house1', 'bld_blue_house3', 'bld_purple_monastery', 'bld_purple_tower', 'bld_red_castle', 'bld_red_house1', 'bld_yellow_castle', 'bld_yellow_house2', 'bld_yellow_house3'];
  }

  create(): void {
    steamPresence(tr('No mapa do mundo'));
    // Tela de navegação: solta o que era só das fases e as construções que esta tela não usa.
    releaseLevelArt();
    releaseBld(this, this.bldKeys());
    playMusic('world');
    const cam = this.cameras.main;
    cam.setBackgroundColor('#39b5fd');
    const P = VIEW.portrait;
    if (P) {
      // Mapa entre o cabeçalho e o painel de baixo (informação, botões e a dica).
      const top = 250 + PORTRAIT.topPad;
      const band = Math.max(MH, this.scale.height - top - this.panelNeed());
      const zoom = Phaser.Math.Clamp(band / MH, 1, 1.8);
      cam.setViewport(0, top, MW, MH * zoom).setZoom(zoom);
    }
    cam.setBounds(0, 0, MW, MH);

    this.drawSea();
    if (this.region === 'main') this.drawChains();
    this.list.forEach((a, i) => this.drawArea(a, i));
    if (this.region === 'main') {
      this.drawShop();
      this.drawGloom();
    } else {
      if (!this.turned) this.cameras.main.fadeIn(400, 200, 54, 26);
      // Trilhas pontilhadas (como no Super Mario World): passagem → Forja → Céu de Brasa.
      const g = this.add.graphics().setDepth(4.2);
      const forja = this.list.find((a) => a.id === 'forja')!;
      const ceu = this.list.find((a) => a.id === 'ceu')!;
      const trail = (a: [number, number], b: [number, number], bend: number) => {
        const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22);
        for (let i = 2; i < n - 1; i++) {
          const t = i / n;
          const x = a[0] + (b[0] - a[0]) * t;
          const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * bend;
          g.fillStyle(INK, 0.8).fillCircle(x, y, 6);
          g.fillStyle(0xfff7dc, 1).fillCircle(x, y, 4);
        }
      };
      trail(LINK_BACK.pos, forja.pos, 30);
      trail(forja.pos, ceu.pos, 0);
    }

    // Abaixo da placa com o nome (11): o anel não risca a área escolhida.
    this.ring = this.add.graphics().setDepth(10.5);
    this.hero = dress(this.add.sprite(0, 0, 'skull_idle')).play('skull_idle').setScale(0.6).setDepth(20);
    const [hx, hy] = this.anchor(this.list[this.sel]);
    this.hero.setPosition(hx, hy);
    cam.centerOn(hx, MH / 2);
    if (P) cam.startFollow(this.hero, true, 0.1, 0.1);
    this.shootingStars();

    const worldObjs = [...this.children.list];
    if (P) this.createPortraitUI(worldObjs);
    else this.createLandscapeUI();

    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.nav(-1, 0));
    kb.on('keydown-A', () => this.nav(-1, 0));
    kb.on('keydown-RIGHT', () => this.nav(1, 0));
    kb.on('keydown-D', () => this.nav(1, 0));
    kb.on('keydown-UP', () => this.nav(0, -1));
    kb.on('keydown-W', () => this.nav(0, -1));
    kb.on('keydown-DOWN', () => this.nav(0, 1));
    kb.on('keydown-S', () => this.nav(0, 1));
    for (const k of ['ENTER', 'SPACE', 'F']) kb.on(`keydown-${k}`, () => this.enter());
    kb.on('keydown-ESC', () => this.scene.start('menu', { stage: 'modes' }));
    kb.on('keydown-B', () => this.village());
    kb.on('keydown-L', () => this.journal());
    this.select(this.sel, true);

    if (this.lastData.cleared) this.sealBreak(this.lastData.cleared);
    // Memória ganha que não chegou a aparecer (o jogo fechou antes): aparece agora.
    else if (this.memoryDue(this.lastData.area ?? this.list[this.sel]?.id, 700)) this.busy = true;
    // Conquistas que saíram fora das fases (acordo, memórias, finais...).
    this.time.delayedCall(this.lastData.cleared ? 3500 : 400, () => announceAchievements(this));
  }

  update(time: number): void {
    // Anel pulsando em volta da área escolhida.
    const a = this.list[this.sel];
    const [x, y] = a.pos;
    const r = (a === CENTER ? 150 : 112) + Math.sin(time / 220) * 6;
    this.ring.clear();
    this.ring.lineStyle(8, INK, 0.6).strokeEllipse(x, y + 6, r * 2, r * 1.2);
    this.ring.lineStyle(4, 0xffe066, 1).strokeEllipse(x, y + 6, r * 2, r * 1.2);

    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1), x: b(2), y: b(3) };
    const p = this.prevPad;
    if (st.l && !p.l) this.nav(-1, 0);
    if (st.r && !p.r) this.nav(1, 0);
    if (st.u && !p.u) this.nav(0, -1);
    if (st.d && !p.d) this.nav(0, 1);
    if (st.a && !p.a) this.enter();
    if (st.b && !p.b) this.scene.start('menu', { stage: 'modes' });
    if (st.x && !p.x) this.journal();
    if (st.y && !p.y) this.village();
    this.prevPad = st;
  }

  // ---------- interface ----------

  private createLandscapeUI(): void {
    const fix = <T extends Phaser.GameObjects.Components.ScrollFactor>(o: T): T => o.setScrollFactor(0);
    // Celular: botões maiores numa linha só, com rótulos curtos, e o painel mais alto.
    const small = compact();
    const head = fix(
      this.add
        .text(MW / 2, small ? 40 : 30, this.header(), { fontFamily: FONT, fontSize: small ? `${legible(22)}px` : '28px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 9, align: 'center' })
        .setOrigin(0.5)
        .setDepth(30),
    );
    // Entre o MENU e os botões da direita, sem passar por baixo deles.
    const [l, r] = small ? [212, 766] : [200, 940];
    if (small) wrapFit(head, r - l, 74, legible(22)).setX((l + r) / 2);
    else {
      boxTr(head, r - l);
      head.setX(Math.min(MW / 2, r - head.width / 2));
    }
    const ph = small ? 114 : 100;
    const py = MH - (small ? 6 : 12) - ph;
    const g = fix(this.add.graphics().setDepth(29));
    g.fillStyle(0x10223a, 0.92).fillRoundedRect(20, py, 900, ph, 16);
    g.lineStyle(3, 0xfff7dc, 0.8).strokeRoundedRect(20, py, 900, ph, 16);
    this.infoTitle = fix(this.add.text(40, py + (small ? 6 : 12), '', { fontFamily: FONT, fontSize: '24px', color: '#ffe066' }).setDepth(30));
    boxTr(this.infoTitle, 860);
    this.infoBox = [860, small ? 72 : 52, legible(17)];
    this.info = fix(this.add.text(40, py + (small ? 36 : 46), '', { fontFamily: BODY_FONT, fontSize: `${this.infoBox[2]}px`, color: '#fff7dc', wordWrap: { width: 860 }, lineSpacing: 2 }).setDepth(30));
    fix(hotkey(this, pillButton(this, MW - 170, MH - 62, 'ENTRAR  ▶', () => this.enter(), 240, 0xffe066).setScale(small ? 1.15 : 1).setDepth(30), 'ENTER', PAD.A));
    fix(hotkey(this, pillButton(this, small ? 108 : 100, small ? topRow(42) : 36, '◀ MENU', () => this.scene.start('menu', { stage: 'modes' }), 170).setScale(small ? 1.1 : 0.75).setDepth(30), 'ESC', PAD.B));
    // Vila dos Ossos (tecla B, botão Y) e diário (tecla L, botão X).
    if (small) {
      fix(hotkey(this, pillButton(this, MW - 140, topRow(42), `VILA · ${getCoins()}`, () => this.village(), 230, 0xffd84a).setScale(1.1).setDepth(30), 'B', PAD.Y));
      fix(hotkey(this, pillButton(this, MW - 390, topRow(42), 'DIÁRIO', () => this.journal(), 200, 0xd9b478).setScale(1.1).setDepth(30), 'L', PAD.X));
    } else {
      fix(hotkey(this, pillButton(this, MW - 170, 36, `VILA · ${getCoins()} ouro`, () => this.village(), 400, 0xffd84a).setScale(0.75).setDepth(30), 'B', PAD.Y));
      // Botões em escala 0,75: corpo de y-25 a y+29 e a etiqueta da tecla sobe até y-35. Com 68 px
      // entre um e outro, a etiqueta de baixo não encosta no botão de cima.
      fix(hotkey(this, pillButton(this, MW - 170, 104, 'DIÁRIO', () => this.journal(), 200, 0xd9b478).setScale(0.75).setDepth(30), 'L', PAD.X));
    }
    const ng = this.newGamePlusButton(small ? MW - 180 : MW - 170, small ? 132 : 172, small ? 1 : 0.75);
    if (ng) fix(ng.setDepth(30));
  }

  /** Em pé: quanto o painel, os botões e a dica precisam embaixo do mapa. */
  private panelNeed(): number {
    return Math.max(680, 640 + legible(32) * 2.5);
  }

  /**
   * Depois de um final: NOVO JOGO+ (aperta duas vezes para confirmar). A história recomeça com
   * inimigos mais fortes e mais ouro; nível, ouro, habilidades e aprimoramentos ficam.
   */
  private newGamePlusButton(x: number, y: number, sc: number): Phaser.GameObjects.Container | undefined {
    if (!getEnding() || isFreePlay()) return undefined;
    let armed = false;
    const go = () => {
      const label = btn.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
      if (!armed) {
        armed = true;
        label?.setText(tr('CONFIRMAR? (DE NOVO)'));
        this.time.delayedCall(3000, () => {
          armed = false;
          label?.setText(tr('NOVO JOGO+'));
        });
        return;
      }
      startNewGamePlus();
      this.cameras.main.flash(300, 190, 140, 255);
      this.time.delayedCall(320, () => this.scene.start('loading', { next: 'world', data: { devices: this.devices } }));
    };
    const btn = hotkey(this, pillButton(this, x, y, 'NOVO JOGO+', go, 300, 0xd8b8ff).setScale(sc), 'G', PAD.LB, go);
    return btn;
  }

  /** Segredo: de vez em quando (raro), uma estrela cadente risca o céu do mapa. */
  private shootingStars(): void {
    this.time.addEvent({
      delay: 20000,
      loop: true,
      callback: () => {
        if (Math.random() > 0.3) return;
        const v = this.cameras.main.worldView;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const x0 = v.centerX - dir * v.width * Phaser.Math.FloatBetween(0.1, 0.45);
        const y0 = v.y + v.height * Phaser.Math.FloatBetween(0.05, 0.3);
        const len = Math.min(v.width, v.height) * 0.6;
        const tail = this.add.graphics().setDepth(19);
        const head = this.add.image(x0, y0, 'spark').setScale(0.5).setTint(0xfff7dc).setDepth(19.5);
        this.uiCam?.ignore([tail, head]);
        sfx('pick', 1.8);
        const o = { t: 0 };
        this.tweens.add({
          targets: o,
          t: 1,
          duration: 900,
          ease: 'Sine.easeIn',
          onUpdate: () => {
            const hx = x0 + dir * len * o.t;
            const hy = y0 + len * 0.45 * o.t;
            head.setPosition(hx, hy).setAngle(o.t * 720);
            tail.clear();
            for (let i = 0; i < 10; i++) {
              const k = i / 10;
              tail.fillStyle(0xfff7dc, (1 - k) * 0.7 * (1 - o.t * 0.5)).fillCircle(hx - dir * len * 0.25 * k, hy - len * 0.11 * k, 6 * (1 - k) + 1);
            }
          },
          onComplete: () => {
            this.tweens.add({ targets: [tail, head], alpha: 0, duration: 300, onComplete: () => (tail.destroy(), head.destroy()) });
          },
        });
      },
    });
  }

  /** Em pé: título e MENU em cima, painel e botões grandes embaixo (câmera própria). */
  private createPortraitUI(worldObjs: Phaser.GameObjects.GameObject[]): void {
    const H = this.scale.height;
    const uiCam = this.cameras.add(0, 0, MW, H);
    this.uiCam = uiCam;
    uiCam.ignore(worldObjs);
    const first = this.children.list.length;
    const top = PORTRAIT.topPad;
    this.add.rectangle(0, 0, MW, 250 + top, 0x10223a).setOrigin(0);
    // Três botões no alto numa linha: MENU, DIÁRIO e VILA (com o ouro). No celular, do tamanho do dedo.
    const b = cssScale() < 0.4 ? 2 : 1.4;
    const by0 = 80 + top;
    boxTr(this.add.text(MW / 2, by0 + 34 * b + 46, this.header(), { fontFamily: FONT, fontSize: '54px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 10 }).setOrigin(0.5), MW - 60);
    hotkey(this, pillButton(this, 24 + 80 * b, by0, '◀ MENU', () => this.scene.start('menu', { stage: 'modes' }), 160).setScale(b), 'ESC', PAD.B);
    hotkey(this, pillButton(this, 24 + 160 * b + 30 + 90 * b, by0, 'DIÁRIO', () => this.journal(), 180, 0xd9b478).setScale(b), 'L', PAD.X);
    hotkey(this, pillButton(this, MW - 24 - 120 * b, by0, `VILA · ${getCoins()}`, () => this.village(), 240, 0xffd84a).setScale(b), 'B', PAD.Y);
    this.newGamePlusButton(MW / 2, 320 + top, b * 0.85)?.setDepth(30);
    const mapBottom = this.cameras.main.y + this.cameras.main.height;
    this.add.rectangle(0, mapBottom, MW, H - mapBottom, 0x10223a).setOrigin(0);
    // A sobra de altura vira espaço entre o mapa, o painel e os botões.
    const spare = Math.max(0, H - mapBottom - this.panelNeed());
    const py = mapBottom + 30 + spare * 0.25;
    const ph = 340;
    const g = this.add.graphics();
    g.fillStyle(0x1b3a78, 1).fillRoundedRect(40, py, MW - 80, ph, 22);
    g.lineStyle(4, 0xfff7dc, 0.8).strokeRoundedRect(40, py, MW - 80, ph, 22);
    this.infoTitle = this.add.text(76, py + 26, '', { fontFamily: FONT, fontSize: `${legible(46)}px`, color: '#ffe066' });
    boxTr(this.infoTitle, MW - 152);
    this.infoBox = [MW - 152, ph - 112, legible(34)];
    this.info = this.add.text(76, py + 96, '', { fontFamily: BODY_FONT, fontSize: `${this.infoBox[2]}px`, color: '#fff7dc', wordWrap: { width: MW - 160 }, lineSpacing: 6 });
    const by = py + ph + 100 + spare * 0.3;
    // Do tamanho do dedo: quanto mais estreito o aparelho, maior a escala (e a pílula nasce mais curta).
    const e = Math.min(2.4, Math.max(1.7, 42 / 68 / cssScale()));
    const aw = Math.min(140, 250 / e);
    pillButton(this, 30 + (aw * e) / 2, by, '◀', () => this.cycle(-1), aw, 0xbfe9ff).setScale(e);
    hotkey(this, pillButton(this, MW / 2, by, 'ENTRAR', () => this.enter(), Math.min(300, 600 / e), 0xffe066).setScale(e), 'ENTER', PAD.A);
    pillButton(this, MW - 30 - (aw * e) / 2, by, '▶', () => this.cycle(1), aw, 0xbfe9ff).setScale(e);
    this.add.text(MW / 2, by + 125, 'Toque numa área para escolher · toque de novo para entrar', { fontFamily: BODY_FONT, fontSize: `${legible(32)}px`, color: '#bfd0e0', align: 'center', wordWrap: { width: MW - 80 } }).setOrigin(0.5, 0);
    this.cameras.main.ignore(this.children.list.slice(first));
  }

  /** O Empório da Orelha-Preta no mapa: casinha amarela entre a Maré e a Pradaria, com a dona na porta. */
  private drawShop(): void {
    const [x, y] = [360, 392];
    this.add.ellipse(x, y + 2, 90, 16, 0x10223a, 0.25).setDepth(5.9);
    // A Vila: três casinhas juntas (o Empório no meio).
    this.add.image(x - 34, y - 6, 'bld_blue_house1').setOrigin(0.5, 173 / 192).setScale(0.36).setDepth(6 + (y - 6) / 1000);
    this.add.image(x + 30, y - 10, 'bld_red_house1').setOrigin(0.5, 173 / 192).setScale(0.34).setDepth(6 + (y - 10) / 1000);
    this.add.image(x, y + 4, 'bld_yellow_house2').setOrigin(0.5, 178 / 192).setScale(0.5).setDepth(6 + y / 1000);
    const sheep = this.add.sprite(x + 40, y + 6, 'sheep_idle').setScale(0.42).setOrigin(0.5, 0.8).setFlipX(true).setDepth(6.5).play('sheep_idle');
    this.tweens.add({ targets: sheep, y: y + 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Vila dos Ossos: cerquinha de ossos e caveiras nas estacas (o nome vem da área do prólogo).
    for (const dx of [-62, 58]) seat(this.add.image(x + dx, y + 12, 'skull_spike').setOrigin(0.5, 1).setScale(0.32).setDepth(6.6), y + 12, 0);
    this.add.image(x - 8, y + 16, 'bones').setScale(0.5).setDepth(6.6);
    const coin = this.add.image(x + 30, y - 58, 'gold').setScale(0.35).setDepth(12);
    this.tweens.add({ targets: coin, y: y - 64, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private journal(): void {
    this.scene.start('journal', { devices: this.devices, area: this.list[this.sel].id });
  }

  private village(): void {
    this.scene.start('village', {});
  }

  private shop(): void {
    this.scene.start('shop', { devices: this.devices, area: this.list[this.sel].id });
  }

  private header(): string {
    const n = AREAS.length;
    const e = getEnding();
    if (e === 'home') return 'O MUNDO PERTENCE AO XAMÃ';
    if (e === 'free') return 'O MUNDO ESTÁ LIVRE';
    if (e === 'chosen') return 'OS ESCOLHIDOS LEMBRAM SEUS NOMES';
    if (this.region === 'fire') return `TERRAS DE FOGO · NÍVEL ${getLevel()}`;
    const ng = ngPlus() ? ` · ${tr('NOVO JOGO+')}${ngPlus() > 1 ? ngPlus() : ''}` : '';
    return `${isFreePlay() ? 'MODO LIVRE' : `SAVE ${currentSlot()}`} · NÍVEL ${getLevel()} · FRAGMENTOS ${sealsBroken()}/${n}${ng}`;
  }

  private tell(text: string): void {
    const [w, h, size] = this.infoBox;
    wrapFit(this.info.setText(text), w, h, size);
  }

  private select(i: number, instant = false): void {
    this.sel = i;
    const a = this.list[i];
    const open = areaUnlocked(a);
    // Parou numa área aberta: prepara em segundo plano a próxima fase dela (src/game/warm.ts).
    this.warmTimer?.remove();
    if (open && a.levels.length > 0)
      this.warmTimer = this.time.delayedCall(700, () => {
        const n = nextStoryLevel(a);
        if (n >= 0) warmLevel(this, n);
      });
    const t = areaTitle(a);
    const done = a.levels.filter((id) => isDone(id)).length;
    if (!open) {
      this.infoTitle.setText('???');
      this.tell(this.lockedHint(a));
    } else if (isLink(a)) {
      this.infoTitle.setText(a.name.toUpperCase());
      this.tell(a.blurb);
    } else {
      const status = areaCleared(a) ? 'Fragmento da coroa recuperado!' : `${done}/${a.levels.length} fases vencidas (meta: ${AREA_GOAL} fases)`;
      this.infoTitle.setText(`${t.name.toUpperCase()} · ${t.king.toUpperCase()}`);
      this.tell(`${a.blurb}  ·  ${a === CENTER ? `${done}/${a.levels.length} fases` : status}`);
    }
    const [x, y] = this.anchor(a);
    if (instant) this.hero.setPosition(x, y);
    else {
      this.tweens.killTweensOf(this.hero);
      this.hero.play('skull_run', true).setFlipX(x < this.hero.x);
      this.tweens.add({
        targets: this.hero,
        x,
        y,
        duration: Math.min(700, Math.max(200, Phaser.Math.Distance.Between(this.hero.x, this.hero.y, x, y) * 1.4)),
        ease: 'Sine.easeInOut',
        onComplete: () => this.hero.play('skull_idle'),
      });
    }
  }

  private lockedHint(a: AreaDef): string {
    if (a.unlock === 'after-prologo') return 'Uma área ainda coberta de névoa. Termine o prólogo na Vila dos Ossos para chegar até ela.';
    if (a.unlock === 'after-mare') return 'Uma área ainda coberta de névoa. Vença as Ilhas da Maré para chegar até ela.';
    if (a.unlock === 'pact') return 'Um reino que só aparece depois do acordo com os Príncipes (na Caverna das Teias).';
    if (a.unlock === 'all') return 'O Santuário do Xamã. Ele só abre quando todos os fragmentos da coroa estiverem reunidos.';
    return 'Uma área ainda coberta de névoa. Vença a Pradaria dos Ossos para abrir o caminho.';
  }

  /** Setas: escolhe a área mais próxima naquela direção. */
  private nav(dx: number, dy: number): void {
    if (this.busy) return;
    const [x0, y0] = this.list[this.sel].pos;
    let best = -1;
    let bestScore = Infinity;
    this.list.forEach((a, i) => {
      if (i === this.sel) return;
      const vx = a.pos[0] - x0;
      const vy = a.pos[1] - y0;
      const d = Math.hypot(vx, vy);
      const along = (vx * dx + vy * dy) / d;
      if (along < 0.35) return;
      const score = d * (2 - along);
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    });
    if (best >= 0) this.select(best);
  }

  private cycle(dir: number): void {
    if (this.busy) return;
    this.select(Phaser.Math.Wrap(this.sel + dir, 0, this.list.length));
  }

  private enter(): void {
    if (this.busy) return;
    const a = this.list[this.sel];
    if (isLink(a) && areaUnlocked(a)) {
      // Passagem para o outro mapa (como os canos e estradas do Super Mario World).
      this.busy = true;
      sfx('jump');
      const to = a === LINK_FIRE ? 'fire' : 'main';
      const [r, gg, b] = to === 'fire' ? [200, 54, 26] : [16, 34, 58];
      this.cameras.main.fadeOut(400, r, gg, b);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('world', { devices: this.devices, region: to, area: to === 'fire' ? LINK_BACK.id : LINK_FIRE.id }));
      return;
    }
    if (!areaUnlocked(a) || a.levels.length === 0) {
      this.cameras.main.shake(160, 0.004);
      if (areaUnlocked(a)) this.tell(`${a.blurb}  ·  As fases desta área ainda estão sendo construídas.`);
      return;
    }
    this.busy = true;
    this.cameras.main.fadeOut(250, 16, 34, 58);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('map', { devices: this.devices, area: a.id }));
  }

  // ---------- desenho ----------

  /** Onde o esqueleto fica em cada área. */
  private anchor(a: AreaDef): [number, number] {
    return [a.pos[0] - (a === CENTER ? 70 : 50), a.pos[1] - 6];
  }

  /**
   * O continente: uma máscara de terra (20×11 células de 64px) montada com o tileset do jogo
   * (bordas escolhidas pelos vizinhos, espuma na beira). Cada célula pega o chão da área mais
   * perto (areia na Maré, rocha roxa nas Teias, rocha vulcânica na Forja, e assim por diante).
   */
  private static readonly LAND = [
    '....................',
    '....................',
    '...#######...####...',
    '..######.....#####..',
    '.#######.###.######.',
    '.#######.###.######.',
    '.#######.###.######.',
    '..######.....#####..',
    '..#######..#######..',
    '...#####....#####...',
    '....................',
  ];

  /** Terras de Fogo (mapa à parte): a ilha do vulcão num mar de lava e uma ilhota de volta. */
  private static readonly FIRE_LAND = [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '.......#####........',
    '......#######.......',
    '.###..#######.......',
    '.###..#######.......',
    '.......#####........',
    '....................',
  ];

  private land(): string[] {
    return this.region === 'fire' ? WorldScene.FIRE_LAND : WorldScene.LAND;
  }

  private isLand(c: number, r: number): boolean {
    return this.land()[r]?.[c] === '#';
  }

  /**
   * Chão de cada área no mapa do mundo (tileset e tom). Uma massa de terra tem um chão só (a grama
   * do `tilemap`), com tons quase brancos (todos os canais >= 0xe8) para não virar mosaico de
   * quadrados: quem dá a cara da área é a decoração (casas, árvores, teia, lagoa). A areia fica só
   * na Maré, e o chão de vulcão só nas Terras de Fogo, onde é o continente inteiro.
   */
  private static readonly GROUND: Record<string, [string, number]> = {
    mare: ['tiles_sand', 0xffffff],
    pradaria: ['tilemap', 0xfff8e8],
    lagoa: ['tilemap', 0xe8fff0],
    teias: ['tilemap', 0xf0e8ff],
    forja: ['tiles_volcano', 0xffe8e8],
    bosque: ['tilemap', 0xe8ffe8],
    minas: ['tilemap', 0xfff0e8],
    centro: ['tilemap', 0xf4ecff],
  };

  private drawSea(): void {
    const s = this.add.tileSprite(-MW, -MH, MW * 3, MH * 3, 'waves').setOrigin(0).setAlpha(0.35).setDepth(0);
    this.tweens.add({ targets: s, tilePositionX: 256, duration: 9000, repeat: -1 });
    // Terras de Fogo: o mesmo mar, todo em lava (vermelho, com as ondas correndo e um brilho que pulsa).
    if (this.region === 'fire') {
      this.cameras.main.setBackgroundColor('#c8361a');
      s.setTint(0xffd060).setAlpha(0.55);
      const glow = this.add.graphics().setDepth(0.4);
      for (let k = 0; k < 5; k++) glow.fillStyle(0xff7a2a, 0.08).fillEllipse(MW / 2, MH / 2 + 60, MW * (1.4 - k * 0.22), MH * (1.2 - k * 0.2));
      this.tweens.add({ targets: glow, alpha: 0.5, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add
        .particles(0, MH, 'spark', { x: { min: 0, max: MW }, speedY: { min: -50, max: -20 }, lifespan: 4000, scale: { start: 0.3, end: 0 }, tint: [0xffe066, 0xff8a2a], alpha: { start: 0.9, end: 0 }, frequency: 120 })
        .setDepth(1.5);
    }
    const rng = new Phaser.Math.RandomDataGenerator(['world-rocks']);
    // Pedrinhas só na água (fora do continente).
    for (let i = 0; i < 40; i++) {
      const c = rng.between(0, 19);
      const r = rng.between(0, 10);
      if (this.isLand(c, r) || this.isLand(c, r + 1) || this.isLand(c, r - 1)) continue;
      const k = waterRock(rng.between(1, 4));
      const rock = this.add.sprite(c * 64 + 32, r * 64 + 32, k).setScale(1.1).setDepth(1).play({ key: k, startFrame: rng.between(0, 15) });
      if (this.region === 'fire') rock.setTint(0x6a3a30);
    }
    this.drawLand();
  }

  private drawLand(): void {
    const land = this.list.filter((a) => WorldScene.GROUND[a.id]);
    for (let r = 0; r < this.land().length; r++)
      for (let c = 0; c < 20; c++) {
        if (!this.isLand(c, r)) continue;
        const up = !this.isLand(c, r - 1);
        const down = !this.isLand(c, r + 1);
        const left = !this.isLand(c - 1, r);
        const right = !this.isLand(c + 1, r);
        const x = c * 64;
        const y = r * 64;
        if (up || down || left || right) {
          const foam = this.add.sprite(x + 32, y + 32, 'water_foam').setDepth(2).play({ key: 'water_foam', startFrame: (c + r) % 16 });
          // Na beira do mar de lava a espuma é brasa.
          if (this.region === 'fire') foam.setTint(0xffa040);
        }
        // Área mais perto desta célula decide o chão.
        let best = land[0];
        let bd = Infinity;
        for (const a of land) {
          const d = Phaser.Math.Distance.Between(x + 32, y + 32, a.pos[0], a.pos[1]);
          if (d < bd) {
            bd = d;
            best = a;
          }
        }
        const [key, tint] = WorldScene.GROUND[best.id];
        const row = up ? 0 : down ? 2 : 1;
        const col = left ? 0 : right ? 2 : 1;
        this.add.image(x, y, key, row * COLS + col).setOrigin(0).setDepth(3).setTint(tint);
      }
  }

  /** Planalto de 3 tiles (penhasco do tileset), centrado em x, com o topo em y. */
  private plateau(x: number, y: number, w: number, key: string, tint: number): void {
    for (let i = 0; i < w; i++) {
      const col = i === 0 ? 5 : i === w - 1 ? 7 : 6;
      const px = x - (w * 64) / 2 + i * 64;
      this.add.image(px, y, key, 3 * COLS + col).setOrigin(0).setDepth(4).setTint(tint);
      this.add.image(px, y + 64, key, 5 * COLS + col).setOrigin(0).setDepth(4).setTint(tint);
    }
  }

  /** Nuvem flutuante (áreas do céu), com o tom pedido. */
  /** Lago de lava em volta do pé do vulcão (como o lago da Lagoa, mas em brasa), com brilho e bolhas. */
  private drawLavaPool(cx: number, cy: number): void {
    this.add.image(cx, cy, 'prop_lava').setOrigin(150 / 300, 56 / 112).setDepth(4.8);
    const shine = this.add.graphics().setDepth(4.85);
    shine.fillStyle(0xfff1a8, 0.9).fillEllipse(cx - 40, cy + 2, 40, 5).fillEllipse(cx + 40, cy + 12, 30, 4).fillEllipse(cx - 10, cy + 18, 22, 3);
    this.tweens.add({ targets: shine, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Brilho quente no ar acima do lago.
    const glow = this.add.graphics().setDepth(3.6);
    for (let k = 0; k < 4; k++) glow.fillStyle(0xff5a1a, 0.07).fillEllipse(cx, cy - 10, 330 - k * 50, 130 - k * 20);
    this.tweens.add({ targets: glow, alpha: 0.6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Bolhas que estouram na superfície.
    this.add
      .particles(cx, cy, 'spark', { x: { min: -105, max: 105 }, y: { min: -14, max: 14 }, speedY: { min: -26, max: -12 }, lifespan: 700, scale: { start: 0.22, end: 0 }, tint: [0xffe066, 0xff8a2a], frequency: 220 })
      .setDepth(4.9);
  }

  /**
   * Ilha de nuvem com as nuvens em pixel do Tiny Swords (mesmo estilo do céu das fases), com o
   * castelo afundado nela (como o Xamã/Lakitu): a metade da frente da nuvem cobre a base dele e
   * tudo balança junto.
   */
  private cloudIsland(cx: number, cy: number, ember: boolean, castle: string): void {
    ensureFront(this);
    const tint = ember ? 0xffb497 : 0xffffff;
    const cl = (key: string, dx: number, dy: number, sc: number, d = 4) => this.add.image(cx + dx, cy + dy, key).setScale(sc).setTint(tint).setDepth(d);
    const parts = [cl('cloud_02', -78, 14, 0.36), cl('cloud_03', 84, 16, 0.38), cl('cloud_05', 0, 10, 0.48)];
    parts.push(this.add.image(cx, cy + 30, castle).setOrigin(0.5, 1).setScale(0.34).setDepth(4.5));
    parts.push(cl(FRONT, 0, 10, 0.48, 5), cl('cloud_03', 70, 26, 0.3, 5));
    this.tweens.add({ targets: parts, y: '-=5', duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private drawArea(a: AreaDef, i: number): void {
    const [x, y] = a.pos;
    const open = areaUnlocked(a);
    const deco = (key: string, dx: number, dy: number, sc = 1) => seat(this.add.image(x + dx, y + dy, key).setOrigin(0.5, 1).setScale(sc).setDepth(6 + (y + dy) / 1000), y + dy, 0);
    const bush = (dx: number, dy: number, k = 1) => this.add.sprite(x + dx, y + dy, `bush${k}`).setOrigin(0.5, 0.75).setScale(0.45).setDepth(6 + (y + dy) / 1000).play({ key: `bush${k}`, startFrame: (dx + 99) % 8 });
    const tk = areaTree(a.id);
    const tree = (dx: number, dy: number, sc = 0.42) => this.add.sprite(x + dx, y + dy, tk).setOrigin(0.5, 1).setScale(sc).setDepth(6 + (y + dy) / 1000).play({ key: tk, startFrame: Math.abs(dx) % 4 });
    switch (a.id) {
      case 'mare':
        deco('bld_blue_house1', -30, 4, 0.5);
        tree(-80, 10);
        deco('skull_spike', 70, 22, 0.5);
        deco('stone2', 40, 30, 0.7);
        break;
      case 'pradaria':
        deco('bld_yellow_house2', -40, 0, 0.5);
        deco('bld_yellow_house3', 10, 14, 0.42);
        deco('bones', 70, 30, 0.6);
        bush(-80, 30, 2);
        break;
      case 'lagoa': {
        makeWorldPond(this);
        this.add.image(x + 6, y + 8, 'world_pond').setDepth(5);
        this.add.sprite(x + 30, y + 8, 'water_rocks').setScale(0.8).setDepth(5.5).play('water_rocks');
        bush(-90, 4, 3);
        bush(96, 10, 4);
        break;
      }
      case 'teias': {
        this.plateau(x + 10, y - 66, 3, 'tiles_cave', 0xc8b8e0);
        const cave = this.add.graphics().setDepth(5);
        cave.fillStyle(INK, 1).fillEllipse(x + 10, y + 26, 70, 54);
        cave.fillStyle(0x08141a, 1).fillEllipse(x + 10, y + 30, 58, 44);
        this.add.image(x - 54, y - 40, 'web_px').setScale(0.5).setDepth(6);
        deco('stone4', 84, 34, 0.7);
        break;
      }
      case 'forja':
        this.drawLavaPool(x + 10, y + 24);
        deco('stone3', -80, 30, 0.7);
        break;
      case 'bosque':
        tree(-80, 6);
        tree(-30, -14, 0.38);
        tree(80, 0);
        deco('bld_blue_house3', 24, 24, 0.45);
        bush(-60, 34, 1);
        break;
      case 'minas': {
        this.plateau(x - 10, y - 66, 3, 'tiles_cave', 0xf0d8a0);
        const cave = this.add.graphics().setDepth(5);
        cave.fillStyle(INK, 1).fillEllipse(x - 10, y + 26, 66, 52);
        cave.fillStyle(0x1a1208, 1).fillEllipse(x - 10, y + 30, 54, 42);
        deco('gold_stone_big', 70, 34, 0.42);
        // Torre de vigia em cima do planalto, atrás da entrada da mina.
        deco('bld_black_tower', -62, -30, 0.32);
        this.add.sprite(x + 30, y + 10, 'torch_item_anim', 0).setDepth(6.5).play('torch_flame');
        break;
      }
      case 'ceu': {
        // Céu de Brasa: brilho vermelho, nuvem em brasa e um castelo vermelho em cima.
        const glow = this.add.graphics().setDepth(3.5);
        for (let k = 0; k < 4; k++) glow.fillStyle(0xff4a2a, 0.08).fillCircle(x, y - 10, 150 - k * 28);
        this.cloudIsland(x, y, true, 'bld_red_castle');
        this.add
          .particles(x, y + 20, 'spark', { x: { min: -100, max: 100 }, speedY: { min: -40, max: -20 }, lifespan: 1600, scale: { start: 0.25, end: 0 }, tint: [0xffe066, 0xff7a1a, 0xff4a2a], frequency: 160 })
          .setDepth(5);
        break;
      }
      case 'reino': {
        const t = areaTitle(a);
        const moon = this.add.graphics().setDepth(3);
        moon.fillStyle(0xfff7dc, 0.25).fillCircle(x + 92, y - 26, 40);
        moon.fillStyle(0xf4f0d0, 1).fillCircle(x + 92, y - 26, 24);
        this.cloudIsland(x, y, false, t.kingAnim.includes('bee') ? 'bld_yellow_castle' : 'bld_black_castle');
        break;
      }
      case 'link-fire': {
        // Fenda vulcânica entre as rochas: brilho vermelho, fumaça e brasas subindo.
        const glow = this.add.graphics().setDepth(4.5);
        for (let k = 0; k < 4; k++) glow.fillStyle(0xff4a2a, 0.12).fillEllipse(x, y + 4, 150 - k * 30, 80 - k * 14);
        this.tweens.add({ targets: glow, alpha: 0.5, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.image(x, y + 46, 'prop_cave').setOrigin(92 / 182, 1).setScale(0.72).setDepth(5);
        deco('stone3', -74, 44, 0.6);
        this.add
          .particles(x, y + 22, 'spark', { x: { min: -20, max: 20 }, speedY: { min: -60, max: -30 }, lifespan: 1200, scale: { start: 0.3, end: 0 }, tint: [0xffe066, 0xff7a1a], frequency: 140 })
          .setDepth(6);
        // Setinha indicando que leva para outro mapa.
        const arrow = this.add.text(x + 70, y - 36, '▶', { fontFamily: FONT, fontSize: '30px', color: '#ffe066', stroke: '#10223a', strokeThickness: 6 }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: arrow, x: arrow.x + 8, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        break;
      }
      case 'link-main': {
        // Ilhota com um arco de pedra azul: a volta ao continente.
        // Arco de pedra com o redemoinho azul girando dentro.
        const spin = this.add.image(0, 0, 'prop_swirl_blue').setScale(0.36);
        const sw = this.add.container(x, y - 6, [spin]).setScale(1, 1.5).setDepth(5.1);
        this.tweens.add({ targets: spin, angle: 360, duration: 3600, repeat: -1 });
        this.tweens.add({ targets: sw, alpha: 0.75, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.image(x, y + 30, 'prop_arch_blue').setOrigin(60 / 120, 118 / 122).setDepth(5);
        const arrow = this.add.text(x - 62, y - 36, '◀', { fontFamily: FONT, fontSize: '30px', color: '#bfe9ff', stroke: '#10223a', strokeThickness: 6 }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: arrow, x: arrow.x - 8, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        break;
      }
      case 'centro':
        // Trancado: nada à vista, só a tempestade (o suspense fica para o fim).
        if (!open) {
          for (const [dx, dy, sc] of [[-60, -20, 0.5], [50, -40, 0.45], [0, 10, 0.6], [-20, -70, 0.4]] as const)
            this.add.image(x + dx, y + dy, 'cloud_03').setScale(sc).setTint(0x2a1a40).setDepth(8.6).setAlpha(0.95);
          break;
        }
        // Ilhota pequena: o mosteiro no meio e uma torre logo atrás, tudo dentro da terra.
        deco('bld_purple_tower', 52, 4, 0.36);
        deco('bld_purple_monastery', -6, 26, 0.55);
        this.add.sprite(x - 62, y + 32, 'shaman_idle').setScale(0.6).setDepth(7).play('shaman_idle');
        break;
    }
    // Rei da área (silhueta enquanto trancada).
    if (a !== CENTER && a !== PROLOGUE && !isLink(a)) {
      const t = areaTitle(a);
      const k = this.add.sprite(x + 56, y - 34, t.kingAnim).setScale(0.55).setFlipX(true).setDepth(8).play(t.kingAnim);
      if (!open) k.setTintFill(0x10223a).setAlpha(0.5);
      if (areaCleared(a)) k.setAlpha(0.35).setAngle(90).setY(y);
    }
    // Áreas trancadas ficam no ESCURO (terra, casas e rei apagados) até chegar a vez delas.
    // O santuário do Xamã, no meio do mar interno, fica numa tempestade escura até o fim.
    if (!open) {
      // Elipses em imagem (um Graphics com elas era refeito a cada quadro, em cada área).
      const fog = this.add.container(0, 0).setDepth(9);
      const big = a === CENTER ? 1.25 : 1;
      for (let k = 0; k < 5; k++) fog.add(ellipseImage(this, x, y, (260 - k * 26) * big, (170 - k * 16) * big, a === CENTER ? 0x140a22 : 0x0c1422, 0.2));
      const c2 = a === CENTER ? 0x1c0f30 : 0x101a2a;
      fog.add([ellipseImage(this, x - 40, y - 20, 140, 60, c2, 0.55), ellipseImage(this, x + 50, y + 16, 130, 50, c2, 0.55)]);
      this.tweens.add({ targets: fog, alpha: 0.8, duration: 2200 + i * 140, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (a === CENTER && flashesOn()) {
        // Relâmpagos roxos, de vez em quando, dentro da tempestade.
        const bolt = this.add.graphics().setDepth(9.5);
        this.time.addEvent({
          delay: 2600,
          loop: true,
          callback: () => {
            bolt.clear();
            let px = x + Phaser.Math.Between(-60, 60);
            let py = y - 90;
            for (let s = 0; s < 6; s++) {
              const nx = px + Phaser.Math.Between(-18, 18);
              const ny = py + 22;
              bolt.lineStyle(4, 0x7a3ad0, 0.6).lineBetween(px, py, nx, ny);
              bolt.lineStyle(2, 0xe8d4ff, 0.9).lineBetween(px, py, nx, ny);
              px = nx;
              py = ny;
            }
            bolt.setAlpha(1);
            this.tweens.add({ targets: bolt, alpha: 0, duration: 320 });
          },
        });
      }
    }
    // Plaquinha com o nome.
    const t = areaTitle(a);
    const label = open ? t.name.toUpperCase() : '???';
    const small = VIEW.portrait || compact();
    // A letra conta a escala da tela e o zoom do mapa; em pé, nome comprido quebra em duas linhas.
    const px = worldPx(17, this.cameras.main.zoom, 11.3);
    const txt = this.add.text(x, y + (a === CENTER ? 76 : a === PROLOGUE ? 40 : 66), label, { fontFamily: FONT, fontSize: `${px}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 6, align: 'center', lineSpacing: -6 }).setOrigin(0.5).setDepth(12);
    if (VIEW.portrait && px > 20) wrapFit(txt, 240, 90, px);
    const ph = small ? Math.round(txt.height + 4) : 30;
    if (small) txt.y += Math.max(0, (ph - 30) / 2 - 4);
    const plate = this.add.graphics().setDepth(11);
    plate.fillStyle(INK, 1).fillRoundedRect(txt.x - txt.width / 2 - 12, txt.y - ph / 2, txt.width + 24, ph, 10);
    plate.fillStyle(open ? t.color : 0x5f6872, 1).fillRoundedRect(txt.x - txt.width / 2 - 9, txt.y - ph / 2 + 3, txt.width + 18, ph - 6, 8);
    // Fragmento (selo) já recuperado: estrelinha dourada ao lado do nome.
    if (areaCleared(a) && a !== CENTER) {
      const st = this.add.image(txt.x + txt.width / 2 + 22, txt.y, 'spark').setTint(0xffe066).setScale(0.55).setDepth(12);
      this.tweens.add({ targets: st, angle: 360, duration: 4000, repeat: -1 });
    }
    // Toque/clique: escolhe; de novo, entra.
    const zone = this.add.zone(x, y - (a === PROLOGUE ? 20 : 0), a === PROLOGUE ? 140 : 230, a === PROLOGUE ? 110 : 170).setInteractive({ useHandCursor: true }).setDepth(15);
    zone.on('pointerdown', () => {
      if (this.busy) return;
      if (this.sel === i) this.enter();
      else this.select(i);
    });
  }

  /** Correntes roxas do santuário até cada área (os selos). Rei derrotado: corrente partida. */
  private drawChains(): void {
    const g = this.add.graphics().setDepth(1.5);
    // Final livre: os selos voltaram (correntes inteiras de novo).
    for (const a of AREAS) if (!a.region) this.chain(g, a, areaCleared(a) && !worldFree());
    // As Terras de Fogo ficam num mapa à parte: a corrente vai até a passagem.
    const fire = AREAS.filter((a) => a.region === 'fire');
    this.chain(g, LINK_FIRE, fire.every(areaCleared) && !worldFree());
    // Milhares de elos que não mudam: viram uma imagem só (mesma aparência).
    const pts = [CENTER.pos, LINK_FIRE.pos, ...AREAS.filter((a) => !a.region).map((a) => a.pos)];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs) - 16;
    const y0 = Math.min(...ys) - 16;
    bakeGfx(g, x0, y0, Math.max(...xs) + 16 - x0, Math.max(...ys) + 16 - y0);
  }

  private chain(g: Phaser.GameObjects.Graphics, a: AreaDef, broken: boolean): void {
    const [x0, y0] = CENTER.pos;
    const [x1, y1] = a.pos;
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 110; d < len - 80; d += 18) {
      // Partida: falta o pedaço do meio e os elos ficam apagados.
      if (broken && d > len * 0.42 && d < len * 0.58) continue;
      const x = x0 + ((x1 - x0) * d) / len;
      const y = y0 + ((y1 - y0) * d) / len;
      const odd = Math.round(d / 18) % 2;
      g.fillStyle(INK, broken ? 0.25 : 0.55).fillEllipse(x, y, odd ? 14 : 10, odd ? 10 : 14);
      g.fillStyle(broken ? 0x6a6078 : 0x9b6bf0, broken ? 0.35 : 0.7).fillEllipse(x, y, odd ? 10 : 6, odd ? 6 : 10);
    }
  }

  /** O céu sobre o santuário escurece um pouco a cada selo partido (sem explicar por quê). */
  private gloom?: Phaser.GameObjects.Graphics;

  private drawGloom(): void {
    // Final "voltar para casa": o Xamã tomou tudo (o mapa inteiro fica roxo e escuro).
    if (getEnding() === 'home') {
      this.add.rectangle(-MW, -MH, MW * 3, MH * 3, 0x2a0a4a, 0.42).setOrigin(0).setDepth(13);
      this.add
        .particles(0, MH, 'spark', { x: { min: 0, max: MW }, speedY: { min: -60, max: -30 }, lifespan: 5000, scale: { start: 0.3, end: 0 }, tint: [0x9b6bf0, 0xb48aff], alpha: { start: 0.8, end: 0 }, frequency: 90 })
        .setDepth(13);
      return;
    }
    if (worldFree()) return;
    const n = sealsBroken();
    if (!n) return;
    const g = this.add.graphics().setDepth(2.5);
    this.gloom = g;
    const [x, y] = CENTER.pos;
    for (let k = 0; k < 6; k++) g.fillStyle(0x3a1a5a, 0.035 * n * (1 - k / 7)).fillCircle(x, y, 140 + k * 45);
    this.tweens.add({ targets: g, alpha: 0.7, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Se há memória ganha e não vista, abre a tela dela depois de `delay` ms. Diz se abriu. */
  private memoryDue(area: string | undefined, delay: number): boolean {
    if (isFreePlay()) return false;
    const n = memoryDue(MEMORIES.length, (k) => hasSeen(`memory-${k}`));
    if (!n) return false;
    this.time.delayedCall(delay, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('memory', { devices: this.devices, n, area }));
    });
    return true;
  }

  /** Voltou de uma área vencida: a corrente dela parte com faíscas e a tela treme. */
  private sealBreak(id: string): void {
    const a = AREAS.find((x) => x.id === id);
    if (!a) return;
    this.busy = true;
    const [x0, y0] = this.region === 'fire' ? LINK_BACK.pos : CENTER.pos;
    const [x1, y1] = a.pos;
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    this.time.delayedCall(600, () => {
      this.cameras.main.shake(400, 0.008);
      this.cameras.main.flash(250, 200, 160, 255);
      for (let i = 0; i < 16; i++) {
        const s = this.add.image(mx, my, 'spark').setTint(i % 2 ? 0x9b6bf0 : 0xffe066).setScale(0.6).setDepth(40);
        const ang = (i / 16) * Math.PI * 2;
        this.tweens.add({ targets: s, x: mx + Math.cos(ang) * 90, y: my + Math.sin(ang) * 90, scale: 0, duration: 700, onComplete: () => s.destroy() });
      }
      const fx = this.uiCam ? MW / 2 : this.cameras.main.scrollX + MW / 2;
      const fy = this.uiCam ? this.scale.height * 0.2 : 140;
      const t = this.add
        .text(fx, fy, `FRAGMENTO DA COROA ${sealsBroken()}/${AREAS.length}!`, { fontFamily: FONT, fontSize: this.uiCam ? '56px' : '44px', color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 10 })
        .setOrigin(0.5)
        .setDepth(50)
        .setScale(0.4);
      if (this.uiCam) this.cameras.main.ignore(t);
      this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 500, onComplete: () => t.destroy() });
      // Um pedaço da memória volta junto com o fragmento.
      if (!this.memoryDue(a.id, 2400)) this.time.delayedCall(900, () => (this.busy = false));
    });
  }
}
