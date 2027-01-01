import { openBounty } from './BountyScene';
import { dress } from '../game/ossianskin';
import { BAR_TRACK, liftColor } from '../ui/barcolor';
import { flyCoins, rollNumber } from '../ui/juice';
import { boxTr, noTr, tr, trf } from '../i18n';
import { say } from '../game/buttons';
import { endRun, getRun } from '../game/dungeon';
import Phaser from 'phaser';
import { bossMusicHp, setMusicIntensity } from '../game/music';
import { currentOnline, leaveOnline, onlinePeerName } from '../net/online';
import { pingBand } from '../net/match';
import { lastEncounter } from '../net/report';
import { RESERVE_LABEL } from '../game/controls';
import { DEPTH, BODY_FONT, FONT, PORTRAIT, SPLIT, VIEW, W, wantsTouchControls } from '../config';
import { Hud } from '../game/Hud';
import { Px } from '../ui/pixelart';
import { LEVELS } from '../game/level';
import { endlessHideCurrent, endlessSkipCost } from '../maker/endless';
import { TouchPad } from '../game/touch';
import { PLAYER_TINT, pillButton } from '../ui/devices';
import { hotkey, inputMode, PAD } from '../ui/hotkey';
import { cssScale, fpx, legible, readMs, tapSize } from '../ui/fit';
import { settings, sfx } from '../game/settings';
import { getPact } from '../game/progress';
import type { GameScene } from './GameScene';
import { champion, statRows, type Series } from '../game/series';
import { CoopHud, type CoopHudGame, type CoopHudStyle } from '../ui/coophud';

export interface VictoryInfo {
  pi: number;
  title: string;
  sub: string;
  /** Versus local: a série; acabou (alguém levou) → tabela de estatísticas. */
  series?: Series;
}

/** O que `GameScene.relayout()` guarda da interface ao girar o aparelho e devolve no `launch`. */
export interface UiKeep {
  paused: boolean;
  confirm: boolean;
  pauseSel: number;
  /** A ui estava pausada sob as configurações. */
  under: boolean;
}

/** Último estado que a fase mandou mostrar: sobrevive ao giro, zera na partida nova. */
interface UiMemo {
  lives?: [number | null, number];
  hearts?: [number, number];
  bar?: { args: [string, string, number, number]; hp?: number };
  bar2?: { args: [string, string, number]; hp?: number };
  fail?: [string, string, boolean];
  choice?: { title: string; options: string[]; done: (i: number) => void };
  info?: string;
  sign?: { text: string; until: number };
  banner?: { text: string; ms: number; sub?: string; at: number; end: number };
}

/**
 * Camada de interface da partida, desenhada por cima do mundo e sem o zoom da câmera:
 * HUD, botões de toque, botão de menu, faixas e a parte de tela da animação de vitória.
 * É recriada quando o celular gira: o estado vem do GameScene, de `memo` e do `keep` (turnKeep).
 */
type HudLike = Pick<Hud, 'setChar' | 'setScreen' | 'setGo' | 'setVisible' | 'setReserve'> & Partial<Pick<Hud, 'livesSpot' | 'placeLives'>>;

/** Nome do amigo nos avisos da partida; vazio com a opção de esconder o nome. */
const peerShown = (): string => (settings().hideNames ? '' : onlinePeerName());

export class UIScene extends Phaser.Scene {
  hud?: HudLike;
  pads: Array<TouchPad | undefined> = [];
  private g!: GameScene;
  private menuButton?: Phaser.GameObjects.Container;
  /** HUD da dupla (só no modo coop: docs/coop/ARQUITETURA.md §7). */
  coopHud?: CoopHud;

  constructor() {
    super('ui');
  }

  private memo: UiMemo = {};
  private kept?: UiKeep;
  /** Refazendo a tela depois do giro: sem animação, som nem música. */
  private quiet = false;

  /** Sem `keep`, partida nova (a cena é a mesma instância): tudo zera. Com ele, o `create` reaplica. */
  init(data: { game: GameScene; keep?: UiKeep }): void {
    this.kept = data.keep;
    if (!data.keep) this.memo = {};
    this.quiet = false;
    this.photo = undefined;
    this.livesBox = undefined;
    this.bossBox = undefined;
    this.bossBox2 = undefined;
    this.bossCells = [];
    this.bossCells2 = [];
    this.chooseBox = undefined;
    this.chooseRows = [];
    this.bannerTexts = [];
    this.signFaces = [];
    this.infoText = undefined;
    this.goalText = undefined;
    this.prevHearts = undefined;
    this.coinBox = undefined;
    this.coinText = undefined;
    this.g = data.game;
    this.pads = [];
    this.hud = undefined;
    this.coopHud = undefined;
  }

  /** Antes do giro: fecha a foto (zoom, filtro e câmera voltam) e diz como a pausa estava. */
  turnKeep(): UiKeep {
    this.quiet = true;
    this.closePhoto();
    this.quiet = false;
    return { paused: !!this.pauseBox, confirm: this.pauseConfirm, pauseSel: this.pauseSel, under: this.scene.isPaused() };
  }

  /** Fim do `create()` depois de um giro: repõe o que a fase tinha mandado mostrar. */
  private restore(): void {
    const k = this.kept;
    const m = this.memo;
    this.kept = undefined;
    if (!k) return;
    this.quiet = true;
    const now = this.time.now;
    if (m.hearts) this.setHearts(...m.hearts);
    else if (m.lives) this.setLives(...m.lives);
    if (m.bar) {
      const { args, hp } = m.bar;
      this.showBossBar(...args);
      if (hp !== undefined) this.setBossHp(hp);
    }
    if (m.bar2) {
      const { args, hp } = m.bar2;
      this.showBossBar2(...args);
      if (hp !== undefined) this.setBossHp2(hp);
    }
    if (m.info !== undefined) this.setVillageInfo(m.info);
    if (m.banner && now < m.banner.end) {
      const { text, ms, sub, at } = m.banner;
      this.banner(text, ms, sub, now - at);
    }
    if (m.sign && m.sign.until > now) this.signText(m.sign.text, m.sign.until - now);
    if (m.fail) this.showGoalFail(m.fail[0], m.fail[1], 0, m.fail[2]);
    if (m.choice) this.openChoice(m.choice.title, m.choice.options, this.chooseSel);
    if (k.paused) {
      this.openPause(k.confirm);
      this.selectPause(k.pauseSel);
    }
    this.quiet = false;
    // Com as configurações por cima, a ui espera pausada: o `resume('ui')` delas a acorda.
    if (k.under) this.events.once(Phaser.Scenes.Events.CREATE, () => this.scene.pause());
  }

  /** Modo coop: o HUD da dupla por cima do Hud de sempre. */
  private addCoopHud(style: CoopHudStyle): void {
    if ((this.g.mode as string) === 'coop') this.coopHud = new CoopHud(this, this.g as unknown as CoopHudGame, style);
  }

  /** Centro vertical da faixa do mundo (para faixas e vitória). No modo dividido, a do P1. */
  private get worldMidY(): number {
    if (this.g.split) return VIEW.h / 2 + SPLIT.hudS + SPLIT.bandH / 2;
    return VIEW.portrait ? PORTRAIT.hudH + PORTRAIT.worldH / 2 : 360;
  }

  /**
   * Monta algo para o P1 e, no modo dividido, uma cópia girada 180° para o P2
   * (que está do outro lado da mesa).
   */
  private mirrored(build: () => void): void {
    build();
    if (!this.g.split) return;
    const before = this.children.list.length;
    build();
    const made = this.children.list.slice(before);
    this.add.container(W, VIEW.h, made).setRotation(Math.PI).setDepth(DEPTH.hud + 3);
  }

  /** Modo dividido: faixas, HUD de cada lado, botões nas pontas, P2 de ponta-cabeça. */
  private createSplit(): void {
    const g = this.g;
    const half = VIEW.h / 2;
    const panelTop = half + SPLIT.hudS + SPLIT.bandH;
    for (const flip of [false, true]) {
      const rect = (y0: number, h: number, c: number) =>
        this.add.rectangle(0, flip ? VIEW.h - y0 - h : y0, W, h, c).setOrigin(0).setDepth(DEPTH.hud - 1);
      rect(half, SPLIT.hudS, 0x10223a);
      rect(panelTop, VIEW.h - panelTop, 0x16304d);
      rect(panelTop, 8, 0x0b1626);
    }
    this.add.rectangle(0, half - 3, W, 6, 0xfff7dc, 0.6).setOrigin(0).setDepth(DEPTH.hud);
    const players = g.players.map((p, i) => ({ name: p.label, char: p.def.id, color: PLAYER_TINT[i] }));
    const coop = (g.mode as string) === 'coop';
    const reserve = g.reserveOn ? { labels: ['', ''], drop: (i: number) => g.dropReserve(i) } : undefined;
    const h1 = new Hud(this, players, g.level.screenCount, 'split', { only: 0, x: 0, y: half, rotation: 0 }, reserve, false, coop);
    const h2 = new Hud(this, players, g.level.screenCount, 'split', { only: 1, x: W, y: half, rotation: Math.PI }, reserve, false, coop);
    if (!coop) h1.dressAs(0);
    this.hud = {
      setChar: (pl, c) => (h1.setChar(pl, c), h2.setChar(pl, c)),
      setScreen: (n, c) => (h1.setScreen(n, c), h2.setScreen(n, c)),
      setGo: (d, c) => (h1.setGo(d, c), h2.setGo(d, c)),
      setVisible: (v) => (h1.setVisible(v), h2.setVisible(v)),
      setReserve: (pl, k) => (h1.setReserve(pl, k), h2.setReserve(pl, k)),
    };
    g.reserves.forEach((k, i) => this.hud?.setReserve(i, k));
    const area = { top: panelTop, h: VIEW.h - panelTop };
    this.pads = [new TouchPad(this, 'full', PLAYER_TINT[0], area, false), new TouchPad(this, 'full', PLAYER_TINT[1], area, true)];
    this.menuButton = pillButton(this, W / 2, half, 'MENU', () => this.togglePause(), 140)
      .setScale(1.5)
      .setDepth(DEPTH.hud + 4)
      .setAlpha(0.9);
  }

  create(): void {
    this.input.addPointer(4);
    this.pauseBox = undefined;
    // Faixa de espera do online: a da partida anterior (revanche) foi destruída com a cena.
    this.waitText = undefined;
    this.waitAsk = undefined;
    this.waitSay = '';
    this.pingText = undefined;
    this.pingShown = -1;
    const kb = this.input.keyboard!;
    for (const k of ['UP', 'W']) kb.on(`keydown-${k}`, () => this.pauseBox && this.selectPause(this.pauseSel - 1));
    for (const k of ['DOWN', 'S']) kb.on(`keydown-${k}`, () => this.pauseBox && this.selectPause(this.pauseSel + 1));
    for (const k of ['ENTER', 'SPACE']) kb.on(`keydown-${k}`, () => this.pauseBox && this.pauseRows[this.pauseSel]?.act());
    for (const k of ['UP', 'W', 'LEFT', 'A']) kb.on(`keydown-${k}`, () => this.chooseBox && this.selectChoice(this.chooseSel - 1));
    for (const k of ['DOWN', 'S', 'RIGHT', 'D']) kb.on(`keydown-${k}`, () => this.chooseBox && this.selectChoice(this.chooseSel + 1));
    for (const k of ['ENTER', 'SPACE', 'J', 'K']) kb.on(`keydown-${k}`, () => this.chooseBox && this.confirmChoice());
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown', (e: KeyboardEvent) => this.photo?.ready && this.photoKey(e.keyCode));
    // Saiu da janela ou trocou de app: pausa sozinho (o online avisa o amigo e segue: net/online.ts).
    const away = () => !this.photo && !this.g.net && this.g.scene.isActive() && this.openPause(false, true);
    const evs = [Phaser.Core.Events.BLUR, Phaser.Core.Events.HIDDEN];
    for (const e of evs) this.game.events.on(e, away);
    this.events.once('shutdown', () => evs.forEach((e) => this.game.events.off(e, away)));
    const g = this.g;
    if (g.split) {
      this.createSplit();
      this.addCoopHud('split');
      this.hud?.setScreen(g.screen, g.leader >= 0 ? PLAYER_TINT[g.leader] : 0xfff7dc);
      this.restore();
      if (g.victoryInfo) this.showVictory(g.victoryInfo, true);
      return;
    }
    const touch = g.devices.map((d) => d === 'touch');
    const anyTouch = touch.some(Boolean);
    const style = VIEW.portrait ? 'portrait' : anyTouch ? 'top' : 'bottom';

    if (VIEW.portrait) {
      // Fundo do topo e do painel de botões.
      this.add.rectangle(0, 0, W, PORTRAIT.hudH, 0x10223a).setOrigin(0).setDepth(DEPTH.hud - 1);
      const top = PORTRAIT.hudH + PORTRAIT.worldH;
      this.add.rectangle(0, top, W, VIEW.h - top, 0x16304d).setOrigin(0).setDepth(DEPTH.hud - 1);
      this.add.rectangle(0, top, W, 8, 0x0b1626).setOrigin(0).setDepth(DEPTH.hud - 1);
      if (!anyTouch) {
        this.add
          .text(W / 2, top + (VIEW.h - top) / 2, 'Escolha "Toque na tela"\nna tela de controles\npara jogar pelo celular', {
            fontFamily: BODY_FONT,
            fontSize: fpx(40),
            color: '#9fb4c8',
            align: 'center',
          })
          .setOrigin(0.5);
      }
    }

    this.hud = new Hud(
      this,
      g.players.map((p, i) => ({ name: p.label, char: p.def.id, color: PLAYER_TINT[i] })),
      g.level.screenCount,
      style,
      undefined,
      g.reserveOn ? { labels: g.devices.map((d) => RESERVE_LABEL[d]), drop: (i) => g.dropReserve(i) } : undefined,
      g.mode === 'story' && !!LEVELS[g.levelIndex]?.shmup,
      (g.mode as string) === 'coop',
      // R4-01: história (e livre) com 1 jogador: "OSSIAN" pequeno e as vidas junto do disco.
      g.mode === 'story' && g.players.length === 1,
    );
    (this.hud as Hud).dressAs(g.skinSeat);
    g.reserves.forEach((k, i) => this.hud?.setReserve(i, k));
    this.hud.setScreen(g.screen, g.mode === 'versus' && g.leader >= 0 ? PLAYER_TINT[g.leader] : 0xfff7dc);
    this.addCoopHud(style);

    const sides = g.mode === 'story' ? (['full'] as const) : (['left', 'right'] as const);
    // Fases de voo: manche e TIRO no lugar dos botões de sempre.
    const flight = g.mode === 'story' && !!LEVELS[g.levelIndex]?.shmup;
    this.pads = g.devices.map((d, i) => (d === 'touch' ? new TouchPad(this, sides[i], PLAYER_TINT[i], undefined, false, flight, flight && getPact() === 'bat') : undefined));

    // No toque o MENU é o único jeito de pausar: 40 px ou mais, a 8 px da borda de baixo.
    const coop = (g.mode as string) === 'coop';
    const menuY = VIEW.portrait ? (coop ? 112 : 120) + PORTRAIT.topPad : anyTouch ? 666 : 720 - 34;
    this.menuButton = pillButton(this, W / 2, menuY, 'MENU', () => this.togglePause(), VIEW.portrait ? 144 : 120)
      .setScale(VIEW.portrait ? (coop ? 1.3 : 1.6) : anyTouch ? 0.95 : 0.7)
      .setDepth(DEPTH.hud + 4)
      .setAlpha(0.9);

    this.restore();
    if (g.victoryInfo) this.showVictory(g.victoryInfo, true);
  }

  /** `age`: ms que a faixa já ficou na tela (só ao refazer a tela depois do giro). */
  banner(text: string, ms: number, sub?: string, age = 0): void {
    // A frase fica o tempo de ler (contrato C9: quem espera por ela faz a mesma conta).
    const hold = sub ? Math.max(ms + 1400, readMs(say(sub))) : ms;
    const at = this.time.now - age;
    this.memo.banner = { text, ms, sub, at, end: at + hold };
    this.mirrored(() => this.bannerFace(text, ms - age, sub, hold - age));
  }

  /** Ms desde a última faixa de abertura; Infinity se não há faixa na tela. */
  bannerAge(): number {
    const b = this.memo.banner;
    return b && this.time.now < b.end ? this.time.now - b.at : Infinity;
  }

  /**
   * Placa do gatilho de área (Oficina): o texto do criador (sem tradução) na plaquinha escura da
   * frase de abertura, no alto do mundo; some em `ms`. Uma placa nova tira a anterior.
   */
  signText(text: string, ms: number): void {
    this.memo.sign = { text, until: this.time.now + ms };
    this.clearBanner();
    this.signFaces.forEach((f) => f.active && f.destroy());
    this.signFaces = [];
    this.mirrored(() => {
      const P = VIEW.portrait;
      const maxW = P ? W - 120 : 1000;
      const t = noTr(
        this.add.text(W / 2, this.worldMidY - (P ? 175 : 192), text, {
          fontFamily: BODY_FONT,
          fontSize: fpx(P ? 40 : 26),
          wordWrap: { width: maxW },
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: 6,
          align: 'center',
          backgroundColor: '#10223a99',
          padding: { x: 16, y: 8 },
        }),
      )
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.hud)
        .setAlpha(0);
      balance(t, maxW);
      this.signFaces.push(t);
      if (this.quiet) t.setAlpha(1);
      else this.tweens.add({ targets: t, alpha: 1, duration: 180 });
      this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
    });
  }

  private signFaces: Phaser.GameObjects.Text[] = [];

  /** Textos do banner na tela (título e frase de abertura), para apagar quando abre uma cena. */
  private bannerTexts: Phaser.GameObjects.Text[] = [];

  /** Apaga o banner de uma vez: uma cena com balões vai começar e o texto não pode ficar por cima. */
  clearBanner(): void {
    this.memo.banner = undefined;
    for (const t of this.bannerTexts) {
      if (!t.active) continue;
      this.tweens.killTweensOf(t);
      this.tweens.add({ targets: t, alpha: 0, duration: 220, onComplete: () => t.destroy() });
    }
    this.bannerTexts = [];
  }

  private bannerFace(text: string, ms: number, sub?: string, hold = ms): void {
    const P = VIEW.portrait;
    const maxW = P ? W - 120 : 1000;
    // Deitado com a barra do chefe no alto (y 88, marcas I/II/III até ~148): a faixa desce para o vão
    // entre a barra e os balões de fala do alto do mundo (topo em ~262), em uma linha só cada: título
    // em 40 px (centro ~174, de ~150 a ~198) e frase logo abaixo (de 210 a ~242). Em pé a faixa já fica
    // bem abaixo da barra; sem chefe, o lugar de sempre.
    const low = !P && !!this.bossBox;
    // Em pé no voo o herói começa na altura da faixa: ela sobe para o alto do mundo.
    const flight = !this.g.split && !!LEVELS[this.g.levelIndex]?.shmup;
    const high = P && flight;
    // Toque deitado: o HUD está no alto; a faixa passa por baixo da caixa RESERVA (no voo não há caixa).
    const under = !P && !low && !flight && this.g.devices.includes('touch');
    const titleY = high ? PORTRAIT.hudH + (this.bossBox ? 260 : 66) : this.worldMidY - (P ? 240 : low || under ? 186 : 230);
    let subY = this.worldMidY - (P ? 175 : low ? 150 : under ? 148 : 192);
    this.bannerTexts = this.bannerTexts.filter((b) => b.active);
    const t = this.add
      .text(W / 2, titleY, text, {
        fontFamily: FONT,
        fontSize: P ? '70px' : low ? '40px' : '46px',
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: low ? 8 : 10,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
    // Título comprido ("Área 3 — Nome longo"): quebra no travessão em vez de encolher (em inglês,
    // alemão e russo ele passava da largura). A segunda linha cresce para cima, longe da frase.
    // Com a barra do chefe, a segunda linha subiria sobre as marcas I/II/III: encolhe em vez disso.
    // No voo em pé também encolhe: duas linhas empurrariam a frase sobre a montaria.
    if (!low && !high && t.width > W - 160 && text.includes(' — ')) {
      t.setText(t.text.replace(' — ', '\n')).setOrigin(0.5, 1).setY(titleY + 32 + (P ? 8 : 0));
    }
    if (t.width > W - 60) t.setScale((W - 60) / t.width);
    if (high) {
      // No alto do mundo cresce para baixo, e a frase vem depois da altura real do título.
      t.setOrigin(0.5, 0).setY(titleY - 50);
      subY = t.y + t.displayHeight + 6;
    }
    if (sub) {
      // Frase de abertura (a narrativa da fase), embaixo do nome. A largura vai no estilo, na criação:
      // assim a frase traduzida quebra a linha em vez de encolher.
      const st = noTr(this.add
        .text(W / 2, subY, '', {
          fontFamily: BODY_FONT,
          // Em pé a tela é estreita e o texto fica minúsculo: letra maior.
          fontSize: fpx(P ? 40 : 24),
          ...(low ? {} : { wordWrap: { width: maxW } }),
          color: '#ffffff',
          stroke: '#10223a',
          strokeThickness: 6,
          align: 'center',
          // Plaquinha escura translúcida: a frase se lê sobre lanternas, velas e céu claro.
          backgroundColor: '#10223a66',
          padding: { x: 14, y: 6 },
        })
        ).setText(say(sub))
        // Ancorada pelo topo: frases de duas linhas crescem para baixo, nunca por cima do título.
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.hud);
      // Duas linhas equilibradas (nada de uma palavra sozinha embaixo). Com a barra do chefe não cabe
      // a segunda linha (desceria sobre o balão de fala): a frase encolhe numa linha só.
      if (low) {
        if (st.width > W - 80) st.setScale((W - 80) / st.width);
      } else balance(st, maxW);
      this.bannerTexts.push(st);
      this.tweens.add({ targets: st, alpha: 0, delay: hold, duration: 300, onComplete: () => st.destroy() });
    }
    // Girou depois que o título já tinha saído: só a frase volta.
    if (ms <= 0) return void t.destroy();
    this.bannerTexts.push(t);
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 400, onComplete: () => t.destroy() });
  }

  /** Badge pequena no canto quando a passiva da aranha dispara. */
  showSpiderBadge(pi: number): void {
    const flip = this.g.split && pi === 1;
    const right = pi === 1 && !this.g.split;
    const y = this.g.split ? VIEW.h / 2 + SPLIT.hudS + 50 : VIEW.portrait ? PORTRAIT.hudH + 50 : 128;
    const x = right ? W - 24 : 24;
    const label = this.add.text(0, 0, 'SENTIDO ARANHA', { fontFamily: FONT, fontSize: fpx(VIEW.portrait ? 24 : 14, 11.4), color: '#ffffff' }).setOrigin(right ? 1 : 0, 0.5);
    const icon = this.add.image(0, 0, 'spider_avatar').setScale(VIEW.portrait ? 0.2 : 0.12);
    const iw = icon.displayWidth;
    const w = label.width + iw + 26;
    const h = Math.max(VIEW.portrait ? 48 : 30, label.height + 6);
    const g = this.add.graphics();
    const x0 = right ? -w : 0;
    g.fillStyle(0xc81e1e, 0.95).fillRoundedRect(x0, -h / 2, w, h, 8);
    g.lineStyle(2, 0x1d1a2b, 1).strokeRoundedRect(x0, -h / 2, w, h, 8);
    icon.setPosition(right ? -w + 10 + iw / 2 : 10 + iw / 2, 0);
    label.setPosition(right ? -12 : iw + 18, 0);
    const c = this.add.container(right ? W + w : -w, y, [g, icon, label]).setDepth(DEPTH.hud + 6);
    if (flip) {
      // P2 do outro lado da mesa: a badge aparece na metade dele, de ponta-cabeça.
      c.setPosition(W + w, VIEW.h - y).setRotation(Math.PI);
      this.tweens.add({ targets: c, x: W - x, duration: 220, ease: 'Back.easeOut' });
      this.tweens.add({ targets: c, alpha: 0, delay: 1500, duration: 400, onComplete: () => c.destroy() });
      return;
    }
    this.tweens.add({ targets: c, x, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1500, duration: 400, onComplete: () => c.destroy() });
  }

  /** Faixa escura atravessando a tela com o texto de morte em vermelho (estilo "wasted"). */
  showWasted(pi: number, text: string, hold = 3200): void {
    const split = this.g.split;
    const y = split ? (pi === 0 ? VIEW.h * 0.72 : VIEW.h * 0.28) : VIEW.h / 2;
    const band = this.add.rectangle(0, 0, W + 40, VIEW.portrait ? 120 : 110, 0x000000, 0.6);
    const label = this.add
      .text(0, 0, text, {
        fontFamily: FONT,
        fontSize: VIEW.portrait ? '58px' : '64px',
        color: '#d6262b',
        stroke: '#1a0507',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    if (label.width > W - 60) label.setScale((W - 60) / label.width);
    const c = this.add.container(W / 2, y, [band, label]).setDepth(DEPTH.hud + 8).setAlpha(0);
    if (split && pi === 1) c.setRotation(Math.PI);
    const s0 = label.scale;
    label.setScale(s0 * 1.4);
    this.tweens.add({ targets: c, alpha: 1, duration: 200, delay: 250 });
    this.tweens.add({ targets: label, scale: s0, duration: 300, delay: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: hold, duration: 400, onComplete: () => c.destroy() });
  }

  // ---------- desafio da Oficina ----------

  private goalText?: Phaser.GameObjects.Text;

  /** Linha do desafio (condição de vitória da Oficina) no alto, embaixo dos cenários. */
  private goalTick(): void {
    // Desafio sem fim (vidas e fase) ou mundo (nome e fase) e condição da fase dividem a mesma linha.
    const parts = [this.g?.makerEndlessLine?.() ?? null, this.g?.makerWorldLine?.() ?? null, this.g?.makerGoalLine?.() ?? null].filter((l): l is string => !!l);
    const line = parts.length ? parts.join('   ·   ') : null;
    if (line === null || this.g.split || this.g.victoryInfo) {
      this.goalText?.setVisible(false);
      return;
    }
    if (!this.goalText) {
      const P = VIEW.portrait;
      this.goalText = noTr(
        this.add.text(W / 2, P ? PORTRAIT.hudH + 36 : 58, '', {
          fontFamily: FONT,
          fontSize: fpx(P ? 36 : 22, 11.4),
          color: '#ffe066',
          stroke: '#10223a',
          strokeThickness: P ? 8 : 6,
          backgroundColor: '#10223a66',
          padding: { x: 12, y: 4 },
        }),
      )
        .setOrigin(0.5)
        .setDepth(DEPTH.hud + 2);
    }
    if (this.goalText.text !== line) {
      this.goalText.setText(line);
      this.goalText.setScale(1);
      if (this.goalText.width > W - 80) this.goalText.setScale((W - 80) / this.goalText.width);
    }
    this.goalText.setVisible(true);
  }

  /**
   * Desafio da Oficina perdido: faixa escura com o título e o motivo. Com `hold` > 0 some sozinha
   * (a fase recomeça); com 0 fica, com os botões de repetir e de voltar (`noAgain`: só o de voltar,
   * como no fim do desafio sem fim).
   */
  showGoalFail(title: string, reason: string, hold: number, noAgain = false): void {
    if (hold <= 0) this.memo.fail = [title, reason, noAgain];
    const g = this.g;
    const P = VIEW.portrait;
    const y = P ? PORTRAIT.hudH + PORTRAIT.worldH / 2 : VIEW.h / 2 - 40;
    const head = noTr(this.add.text(0, P ? -60 : -44, title, { fontFamily: FONT, fontSize: P ? '58px' : '54px', color: '#d6262b', stroke: '#1a0507', strokeThickness: 8 })).setOrigin(0.5);
    if (head.width > W - 60) head.setScale((W - 60) / head.width);
    const why = noTr(this.add.text(0, P ? 40 : 30, reason, { fontFamily: BODY_FONT, fontSize: fpx(P ? 34 : 26), color: '#fff7dc', stroke: '#10223a', strokeThickness: 6, align: 'center', wordWrap: { width: W - 100 } })).setOrigin(0.5);
    // A faixa tem a altura do texto: o motivo pode quebrar em várias linhas.
    const inner = head.displayHeight + 10 + why.height;
    const bandH = Math.max(P ? 260 : 190, inner + 44);
    if (inner > (P ? 190 : 140)) {
      head.setY(-inner / 2 + head.displayHeight / 2);
      why.setY(inner / 2 - why.height / 2);
    }
    const band = this.add.rectangle(0, 0, W + 40, bandH, 0x000000, 0.7);
    const c = this.add.container(W / 2, y, [band, head, why]).setDepth(DEPTH.hud + 8).setAlpha(this.quiet ? 1 : 0);
    if (!this.quiet) this.tweens.add({ targets: c, alpha: 1, duration: 200 });
    if (hold > 0) {
      this.tweens.add({ targets: c, alpha: 0, delay: hold, duration: 300, onComplete: () => c.destroy() });
      return;
    }
    this.hud?.setVisible(false);
    this.menuButton?.setVisible(false);
    this.pads.forEach((p) => p?.setVisible(false));
    this.goalText?.setVisible(false);
    const { sc, y0: by, step } = endButtons(noAgain ? 1 : 2);
    const again = () => g.restartMatch();
    const back = () => g.leaveMaker();
    if (noAgain) {
      hotkey(this, pillButton(this, W / 2, by, 'MENU', back, 200, 0xffe066), 'ENTER', PAD.A, back, { padOnly: true })
        .setScale(sc)
        .setDepth(DEPTH.hud + 9);
      return;
    }
    hotkey(this, pillButton(this, P ? W / 2 : W / 2 - 170, by, 'JOGAR DE NOVO', again, 280, 0xffe066), 'R', PAD.A, again, { padOnly: true })
      .setScale(sc)
      .setDepth(DEPTH.hud + 9);
    hotkey(this, pillButton(this, P ? W / 2 : W / 2 + 170, P ? by + step : by, 'MENU', back, 200), 'ENTER', PAD.B, back, { padOnly: true })
      .setScale(sc)
      .setDepth(DEPTH.hud + 9);
  }

  // ---------- pausa ----------

  private pauseBox?: Phaser.GameObjects.Container;
  private pauseSel = 0;
  /** A pausa aberta é a pergunta SIM/NÃO do online. */
  private pauseConfirm = false;
  private pauseRows: Array<{ label: string; act: () => void; late?: boolean; t?: Phaser.GameObjects.Text; bg?: Phaser.GameObjects.Graphics }> = [];
  private prevPausePad = { u: true, d: true, a: true, b: true, s: true };

  get paused(): boolean {
    return !!this.pauseBox;
  }

  togglePause(): void {
    if (this.photo) return;
    if (this.pauseBox) this.closePause();
    else this.openPause();
  }

  /**
   * Pausa: o jogo congela e abre o menu (continuar, configurações, reiniciar, sair).
   * `silent`: abriu sozinha (a janela perdeu o foco), sem som. `confirmLeave`: online, a pergunta SIM/NÃO do SAIR DA PARTIDA (MP R3 V2 c), com NÃO em foco.
   */
  openPause(confirmLeave = false, silent = false): void {
    const g = this.g;
    if (this.pauseBox || g.ended) return;
    this.pauseConfirm = confirmLeave;
    // Reaberta depois do giro: a fase já está parada e a música, calma.
    if (!this.quiet) {
      // Online: a partida não para (o amigo continua jogando); só abre o menu.
      if (!g.net) g.scene.pause();
      // MP R3 V2 (d): o amigo vê a faixa "saiu da tela" enquanto o menu está aberto.
      else currentOnline()?.away(true);
      setMusicIntensity('calm');
      if (!silent) sfx('select');
    }
    const P = VIEW.portrait;
    const H = this.scale.height;
    const story = g.mode === 'story';
    const coop = g.mode === 'coop' && !g.net;
    this.pauseRows = [
      { label: 'CONTINUAR', act: () => this.closePause() },
      {
        label: 'CONFIGURAÇÕES',
        act: () => {
          this.scene.launch('settings', { from: 'pause' });
          this.scene.bringToTop('settings');
          this.scene.pause();
        },
      },
      { label: 'MODO FOTO', act: () => this.openPhoto() },
      { label: 'ACHEI UMA FALHA', act: () => void openBounty(this, 'over') },
      { label: 'REINICIAR FASE', late: true, act: () => g.restartMatch() },
      { label: g.makerUid ? 'SAIR PARA A OFICINA' : story || coop ? 'SAIR PARA O MAPA' : 'SAIR PARA O MENU', late: true, act: () => (g.makerUid ? g.leaveMaker() : story ? g.scene.start('map', { devices: g.devices, level: g.levelIndex }) : coop ? g.scene.start('coop', { stage: 'map', devices: g.devices }) : g.scene.start('menu', { stage: 'modes' })) },
    ];
    // MP R3 O2: desafio sem fim: pular é grátis ou custa uma vida (`endlessSkipCost`), e dá para
    // pular tirando a fase do sorteio (antes de sair).
    if (g.endless && !g.net) {
      const skip = endlessSkipCost() === 0 ? 'PASSAR FASE (GRÁTIS)' : 'PASSAR FASE (−1 VIDA)';
      this.pauseRows.splice(
        this.pauseRows.length - 1,
        0,
        { label: skip, late: true, act: () => (this.closePause(), g.endlessSkipLevel()) },
        { label: 'PASSAR E TIRAR DO SORTEIO', late: true, act: () => (this.closePause(), endlessHideCurrent(), g.endlessSkipLevel()) },
      );
    }
    // Online: sem reiniciar (os dois teriam que concordar); sair avisa o amigo, depois de um SIM (MP R3 V2 c).
    if (g.net) this.pauseRows = [this.pauseRows[0], this.pauseRows[1], { label: 'DENUNCIAR / BLOQUEAR', late: true, act: () => this.openReport() }, { label: 'SAIR DA PARTIDA', late: true, act: () => this.reopenPause(true) }];
    if (g.net && confirmLeave)
      this.pauseRows = [
        { label: 'NÃO', act: () => this.reopenPause(false) },
        { label: 'SIM', late: true, act: () => leaveOnline(g) },
      ];
    const last = this.pauseRows.length - 1;
    // Jogo da vila: sair volta para a vila (sem prêmio).
    if (!g.net && LEVELS[g.levelIndex]?.village) this.pauseRows[last] = { label: '◀ VILA', late: true, act: () => g.scene.start('village', {}) };
    // Sala de dungeon: sair é desistir da dungeon (perde o que a run juntou).
    const run = LEVELS[g.levelIndex]?.dungeon ? getRun() : undefined;
    if (run && !g.net) {
      this.pauseRows[last] = {
        label: 'DESISTIR DA DUNGEON',
        late: true,
        act: () => {
          const back = run.from;
          const area = run.area;
          endRun();
          g.scene.start(back === 'village' ? 'village' : 'map', { devices: g.devices, area });
        },
      };
    }
    const items: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, W * 2, H * 3, 0x07040c, 0.65).setInteractive()];
    const pw = P ? 1080 : 520;
    // Linha de 44 px no dedo; deitado, o quanto couber (o desafio sem fim tem 7).
    const rows = this.pauseRows.length;
    const rh = Math.min(tapSize(P ? 98 : 62, 44) + 12, P ? Infinity : Math.max(74, Math.floor((700 - 130) / rows)));
    const ph = rows * rh + (P ? 200 : 140);
    const panel = this.add.graphics();
    panel.fillStyle(0x1d1a2b, 1).fillRoundedRect(-pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 12, 26);
    panel.fillStyle(0x10223a, 0.97).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    panel.lineStyle(4, 0xfff7dc, 0.8).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    items.push(panel);
    // MP R3 V2 (b): online o jogo não para, e o título diz isso (letra menor para caber no painel).
    const title = !g.net ? 'PAUSA' : confirmLeave ? 'SAIR DA PARTIDA?' : 'MENU — A PARTIDA CONTINUA';
    const titleSize = !g.net ? (P ? '64px' : '46px') : fpx(P ? 44 : 30);
    items.push(boxTr(this.add.text(0, -ph / 2 + (P ? 70 : 48), title, { fontFamily: FONT, fontSize: titleSize, color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 10 }).setOrigin(0.5), pw - 50));
    let touched = -1;
    this.pauseRows.forEach((r, i) => {
      const y = -ph / 2 + (P ? 170 : 116) + i * rh + rh / 2;
      const bg = this.add.graphics();
      const t = this.add.text(0, y, r.label, { fontFamily: FONT, fontSize: fpx(P ? 40 : 28, 14), color: '#fff7dc' }).setOrigin(0.5);
      boxTr(t, pw - 90);
      const z = this.add
        .zone(0, y, pw - 60, rh - 12)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.selectPause(i))
        // Reiniciar e sair só ao soltar, e só se o toque começou nesta linha: o dedo que escorrega não perde a fase.
        .on('pointerdown', () => ((touched = i), !r.late && r.act()))
        .on('pointerup', () => touched === i && ((touched = -1), r.late && r.act()));
      r.t = t;
      r.bg = bg;
      bg.setData('y', y).setData('w', pw - 60).setData('h', rh - 12);
      items.push(bg, t, z);
    });
    // Em pé no meio do mundo, sem subir para fora da tela com muitas linhas.
    const cy = P ? Math.max(PORTRAIT.hudH + PORTRAIT.worldH / 2, ph / 2 + 30) : 360;
    this.pauseBox = this.add.container(W / 2, cy, items).setDepth(DEPTH.hud + 20);
    this.pauseSel = 0;
    this.prevPausePad = { u: true, d: true, a: true, b: true, s: true };
    this.selectPause(0);
  }

  /** Online: o painel de denunciar e bloquear (ReportScene), por cima desta tela. */
  openReport(): void {
    if (this.scene.isActive('report') || !lastEncounter()) return;
    this.prevPausePad = { u: true, d: true, a: true, b: true, s: true };
    this.scene.launch('report', { from: 'ui' });
    this.scene.bringToTop('report');
  }

  /** O amigo saiu ou a partida foi anulada: o botão fica embaixo do aviso até a cena sair. */
  reportButton(): void {
    const P = VIEW.portrait;
    const act = () => this.openReport();
    hotkey(this, pillButton(this, W / 2, P ? PORTRAIT.hudH + PORTRAIT.worldH + 200 : 320, 'DENUNCIAR / BLOQUEAR', act, 320), 'D', PAD.X, act)
      .setScale(P ? endButtons(1).sc : 1)
      .setDepth(DEPTH.hud + 30);
  }

  private selectPause(i: number): void {
    this.pauseSel = Phaser.Math.Wrap(i, 0, this.pauseRows.length);
    this.pauseRows.forEach((r, k) => {
      const on = k === this.pauseSel;
      const bg = r.bg!;
      const w = bg.getData('w') as number;
      const h = bg.getData('h') as number;
      const y = bg.getData('y') as number;
      bg.clear();
      if (on) bg.fillStyle(0xffe066, 1).fillRoundedRect(-w / 2, y - h / 2, w, h, 14);
      r.t?.setColor(on ? '#10223a' : '#fff7dc');
    });
  }

  closePause(): void {
    if (!this.pauseBox) return;
    this.pauseBox.destroy();
    this.pauseBox = undefined;
    if (!this.g.net) this.g.scene.resume();
    else currentOnline()?.away(false); // MP R3 V2 (d)
    setMusicIntensity('normal');
  }

  /** MP R3 V2 (c): troca o menu do online pela pergunta SIM/NÃO (ou volta dela), sem fechar a pausa. */
  private reopenPause(confirmLeave: boolean): void {
    this.pauseBox?.destroy();
    this.pauseBox = undefined;
    this.openPause(confirmLeave);
  }

  /** Navegação da pausa pelo teclado e controle (o jogo está parado, então a interface lê). */
  /** Online: aviso quando a partida para esperando os comandos do amigo (rede lenta). */
  private waitText?: Phaser.GameObjects.Text;
  /** Texto atual da faixa (só troca quando muda). */
  private waitSay = '';
  /** Espera longa: [ESPERAR] [ENCERRAR]. */
  private waitAsk?: Phaser.GameObjects.Container[];

  /**
   * Faixa de espera do online. Por quadro só compara números e um booleano; os botões só
   * aparecem (e somem) quando a espera muda de ponto.
   */
  private netWaitTick(): void {
    const net = this.g?.net;
    const stage = net && !this.g.ended ? net.waitStage : 'ok';
    const online = stage === 'ok' ? null : currentOnline();
    if (stage === 'drop') {
      // MP R3 V2 (e): o amigo já saiu de vez: volta para fora da partida em vez de deixar a tela parada.
      if (online?.peerLeft) return leaveOnline(this.g);
      // 30 s sem nada do amigo: desiste como se a conexão tivesse caído.
      online?.drop();
      return this.waitText?.setVisible(false), this.showWaitAsk(false);
    }
    const waiting = stage !== 'ok';
    if (waiting && !this.waitText) {
      this.waitText = this.add
        .text(W / 2, VIEW.portrait ? PORTRAIT.hudH + 60 : 120, '', { fontFamily: FONT, fontSize: fpx(30), color: '#fff7dc', stroke: '#1d1a2b', strokeThickness: 8, align: 'center', wordWrap: { width: W - 80 } })
        .setOrigin(0.5)
        .setDepth(DEPTH.hud + 30);
    }
    if (waiting) {
      // MP R3 V3: o nome do amigo, há quanto tempo ele saiu da tela e se ainda está carregando a fase.
      // Por quadro só monta a chave; o texto só é refeito quando ela muda (no máximo 1 vez por segundo).
      const away = !!online?.peerAway && !online.unstable;
      const loading = !away && !!net?.peerLoading;
      const secs = away ? Math.floor((net?.waitingMs ?? 0) / 1000) : 0;
      const key = `${stage}|${online?.unstable ? 'u' : away ? 'a' : loading ? 'l' : ''}|${secs}`;
      if (key !== this.waitSay) {
        this.waitSay = key;
        const who = peerShown() || tr('o amigo');
        const text = away
          ? trf('{0} saiu da tela… esperando ({1})', who, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`)
          : stage === 'ask'
            ? tr('o amigo não responde')
            : online?.unstable
              ? tr('conexão instável… reconectando')
              : loading
                ? trf('{0} ainda está carregando a fase…', who)
                : tr('esperando o amigo…');
        this.waitText!.setText(say(text));
      }
    }
    this.waitText?.setVisible(waiting);
    this.showWaitAsk(stage === 'ask');
  }

  /** MP R3 V6: canto do ping ("● 48 ms" em verde, amarelo ou vermelho); só refaz quando o número muda. */
  private pingText?: Phaser.GameObjects.Text;
  private pingShown = -1;
  private netPingTick(): void {
    const g = this.g;
    const online = g?.net && !g.ended && settings().showPing ? currentOnline() : null;
    if (!online || online.peerLeft) {
      this.pingText?.setVisible(false);
      return;
    }
    const ms = currentOnline()?.rttNow ?? 0;
    // O jogo do outro está segurando o ritmo (AC-07): só um aviso, pode ser um aparelho lento.
    const slow = !!g.net?.guard?.pace.slow;
    if (!this.pingText?.active) {
      this.pingText = noTr(
        this.add
          .text(W - 16, (VIEW.portrait ? PORTRAIT.hudH : 0) + 12, '', { fontFamily: FONT, fontSize: fpx(22, 11.4), color: '#7be07b', stroke: '#10223a', strokeThickness: 5 })
          .setOrigin(1, 0)
          .setDepth(DEPTH.hud + 2),
      );
      this.pingShown = -1;
    }
    this.pingText.setVisible(true);
    const shown = slow ? -2 - ms : ms;
    if (shown === this.pingShown) return;
    this.pingShown = shown;
    this.pingText.setText(`● ${ms} ms${slow ? ` · ${tr('o jogo do amigo está lento')}` : ''}`).setColor({ good: '#7be07b', ok: '#ffd84a', bad: '#ff6a5a' }[pingBand(ms)]);
  }

  private showWaitAsk(on: boolean): void {
    if (!on) {
      this.waitAsk?.forEach((b) => b.destroy());
      this.waitAsk = undefined;
      return;
    }
    if (this.waitAsk) return;
    const g = this.g;
    const P = VIEW.portrait;
    const sc = P ? Math.min(2, tapSize(58, 44) / 58) : 1;
    const dx = 150 * (P ? Math.max(1, sc * 0.95) : 1);
    const y = (P ? PORTRAIT.hudH + 60 : 120) + (P ? 60 + 50 * sc : 70);
    const wait = () => g.net?.keepWaiting();
    const quit = () => leaveOnline(g);
    this.waitAsk = [
      hotkey(this, pillButton(this, W / 2 - dx, y, 'ESPERAR', wait, 240, 0xffe066), 'ENTER', PAD.A, wait).setScale(sc).setDepth(DEPTH.hud + 31),
      hotkey(this, pillButton(this, W / 2 + dx, y, 'ENCERRAR', quit, 240), 'BACKSPACE', PAD.B, quit).setScale(sc).setDepth(DEPTH.hud + 31),
    ];
  }

  update(): void {
    this.goalTick();
    this.netWaitTick();
    this.netPingTick();
    this.coopHud?.update();
    if (this.chooseBox && !this.pauseBox) {
      const cp = this.input.gamepad?.gamepads.find((p) => p && p.connected);
      if (cp) {
        const b = (i: number) => !!cp.buttons[i]?.pressed;
        const ax = cp.axes[0]?.getValue() ?? 0;
        const ay = cp.axes[1]?.getValue() ?? 0;
        const st = { u: b(12) || b(14) || ay < -0.5 || ax < -0.5, d: b(13) || b(15) || ay > 0.5 || ax > 0.5, a: b(0) };
        const pv = this.prevChoosePad;
        if (st.u && !pv.u) this.selectChoice(this.chooseSel - 1);
        if (st.d && !pv.d) this.selectChoice(this.chooseSel + 1);
        if (st.a && !pv.a) this.confirmChoice();
        this.prevChoosePad = st;
      }
    }
    if (this.photo) return this.photoTick();
    if (!this.pauseBox || this.scene.isActive('settings')) return;
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1), s: b(9) };
    const p = this.prevPausePad;
    if (st.u && !p.u) this.selectPause(this.pauseSel - 1);
    if (st.d && !p.d) this.selectPause(this.pauseSel + 1);
    if (st.a && !p.a) this.pauseRows[this.pauseSel]?.act();
    if ((st.b && !p.b) || (st.s && !p.s)) this.closePause();
    this.prevPausePad = st;
  }

  /** Modo foto: a pausa some, a câmera anda livre (o jogo segue parado) e dá para salvar a tela. */
  private photo?: {
    cam: Phaser.Cameras.Scene2D.Camera;
    sx: number;
    sy: number;
    zoom: number;
    z: number;
    hidden: Phaser.GameObjects.GameObject[];
    ui: Phaser.GameObjects.Container;
    label: Phaser.GameObjects.Text;
    filter: number;
    fx?: Phaser.FX.ColorMatrix;
    pad: Record<string, boolean>;
    keys: Record<string, Phaser.Input.Keyboard.Key>;
    /** A tecla que abriu o modo foto não tira a foto. */
    ready: boolean;
  };

  /** Acima desta linha o dedo arrasta a câmera; abaixo ficam os botões. */
  private photoEdge = 0;

  private static FILTERS = ['NORMAL', 'SÉPIA', 'PRETO E BRANCO', 'POLAROID', 'KODACHROME', 'NOITE'];

  openPhoto(): void {
    if (this.photo || !this.pauseBox) return;
    const cam = this.g.cameras.main;
    const P = VIEW.portrait;
    const H = this.scale.height;
    const hidden = this.children.list.filter((o) => (o as unknown as Phaser.GameObjects.Components.Visible).visible);
    for (const o of hidden) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(false);
    // Botões de 44 px no dedo. Deitado, uma fileira; em pé, duas: na largura de um celular elas não cabem juntas.
    const s = tapSize(58, 44) / 58;
    const edge = 8 / cssScale();
    const by = P ? H - edge * 2 - 39 * s : H - (s > 1 ? edge + 39 * s : 44);
    const label = noTr(this.add.text(W / 2, P ? Math.max(60, PORTRAIT.topPad * 0.6) : 30, '', { fontFamily: FONT, fontSize: fpx(P ? 40 : 24), color: '#ffe066', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5));
    const items: Phaser.GameObjects.GameObject[] = [label];
    const btns: Array<[string, () => void, number]> = [
      ['−', () => this.photoZoom(-1), 67.5],
      ['+', () => this.photoZoom(1), 67.5],
      ['FILTRO', () => this.photoFilter(), 150],
      ['SALVAR FOTO', () => this.photoShoot(), 210],
      ['◀ VOLTAR', () => this.closePhoto(), 150],
    ];
    const rows = P ? [btns.slice(3), btns.slice(0, 3)] : [btns];
    const gap = Math.max(14, edge);
    const pitch = 72 * s + edge;
    rows.forEach((row, k) => {
      const sc = s * Math.min(1.2, (W - 2 * edge - 12 - gap * (row.length - 1)) / row.reduce((a, b) => a + b[2] * s, 0));
      const fit = P ? sc / s : 1;
      const total = row.reduce((a, b) => a + b[2] * s * fit, 0) + gap * (row.length - 1);
      let x = W / 2 - total / 2;
      for (const [t, f, w0] of row) {
        const w = w0 * s * fit;
        items.push(pillButton(this, x + w / 2, by - k * pitch, t, f, w0 * fit, t === 'SALVAR FOTO' ? 0xffe066 : 0xe7eef2).setScale(s));
        x += w + gap;
      }
    });
    const topY = by - (rows.length - 1) * pitch;
    this.photoEdge = s > 1 || P ? topY - 42 * s : H - 100;
    // Teclas para quem tem teclado; no toque, o gesto.
    const keysOn = !wantsTouchControls() || inputMode() === 'kb';
    const help = keysOn ? 'setas / WASD mover  ·  + / − zoom  ·  F filtro  ·  H esconder  ·  Enter salvar  ·  Esc voltar' : 'Arraste para mover';
    items.push(
      this.add
        .text(W / 2, s > 1 || P ? this.photoEdge : by - 44, help, { fontFamily: BODY_FONT, fontSize: fpx(keysOn ? 15 : P ? 34 : 24), color: '#fff7dc', stroke: '#10223a', strokeThickness: 5, align: 'center', wordWrap: { width: W - 60 } })
        .setOrigin(0.5, s > 1 || P ? 1 : 0.5),
    );
    const ui = this.add.container(0, 0, items).setDepth(DEPTH.hud + 40);
    const kb = this.input.keyboard!;
    const keys = kb.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S', false) as Record<string, Phaser.Input.Keyboard.Key>;
    this.photo = { cam, sx: cam.scrollX, sy: cam.scrollY, zoom: cam.zoom, z: 1, hidden, ui, label, filter: 0, pad: { a: true, b: true, s: true, x: true, y: true, lb: true, rb: true }, keys, ready: false };
    this.time.delayedCall(0, () => this.photo && (this.photo.ready = true));
    this.photoLabel();
    sfx('select');
  }

  private photoLabel(): void {
    const p = this.photo;
    if (!p) return;
    p.label.setText(`${say('MODO FOTO')}  ·  ${say(UIScene.FILTERS[p.filter])}  ·  ${Math.round(p.z * 100)}%`);
  }

  private photoKey(k: number): void {
    if (k === 27 || k === 8) this.closePhoto();
    else if (k === 13 || k === 32 || k === 67) this.photoShoot();
    else if (k === 70) this.photoFilter();
    else if (k === 72) this.photo!.ui.setVisible(!this.photo!.ui.visible);
    else if (k === 187 || k === 107 || k === 61 || k === 69) this.photoZoom(1);
    else if (k === 189 || k === 109 || k === 173 || k === 81) this.photoZoom(-1);
  }

  private photoZoom(d: number): void {
    const p = this.photo;
    if (!p) return;
    p.z = Phaser.Math.Clamp(Math.round((p.z + d * 0.25) * 100) / 100, 0.5, 3);
    p.cam.setZoom(p.zoom * p.z);
    this.g.recull();
    this.photoLabel();
    sfx('select');
  }

  private photoFilter(): void {
    const p = this.photo;
    if (!p) return;
    const fxs = p.cam.postFX;
    if (!fxs) return;
    p.filter = (p.filter + 1) % UIScene.FILTERS.length;
    if (!p.fx) p.fx = fxs.addColorMatrix();
    const m = p.fx;
    m.reset();
    if (p.filter === 0) {
      fxs.remove(m as unknown as Phaser.FX.Controller);
      p.fx = undefined;
    } else if (p.filter === 1) m.sepia();
    else if (p.filter === 2) m.blackWhite();
    else if (p.filter === 3) m.polaroid();
    else if (p.filter === 4) m.kodachrome();
    else {
      m.brightness(0.6);
      m.hue(200, true);
    }
    this.photoLabel();
    sfx('select');
  }

  private photoShoot(): void {
    const p = this.photo;
    if (!p) return;
    const wasVisible = p.ui.visible;
    p.ui.setVisible(false);
    this.game.renderer.snapshot((img) => {
      if (img instanceof HTMLImageElement) {
        const a = document.createElement('a');
        a.href = img.src;
        a.download = `skullshift-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      if (this.photo !== p) return;
      p.ui.setVisible(wasVisible);
      const flash = this.add.rectangle(W / 2, this.scale.height / 2, W * 2, this.scale.height * 2, 0xffffff, 0.85).setDepth(DEPTH.hud + 50);
      this.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
      sfx('pick');
    });
  }

  closePhoto(): void {
    const p = this.photo;
    if (!p) return;
    if (p.fx) p.cam.postFX?.remove(p.fx as unknown as Phaser.FX.Controller);
    p.cam.setZoom(p.zoom).setScroll(p.sx, p.sy);
    this.g.recull();
    p.ui.destroy();
    for (const o of p.hidden) if (o.active) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(true);
    this.photo = undefined;
    if (!this.quiet) sfx('select');
  }

  private photoTick(): void {
    const p = this.photo!;
    const dt = this.game.loop.delta / 1000;
    const k = p.keys;
    let dx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
    let dy = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
    const pad = this.input.gamepad?.gamepads.find((g) => g && g.connected);
    if (pad) {
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const ax = pad.axes[0]?.getValue() ?? 0;
      const ay = pad.axes[1]?.getValue() ?? 0;
      if (Math.abs(ax) > 0.2) dx += ax;
      if (Math.abs(ay) > 0.2) dy += ay;
      dx += (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
      dy += (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      const st = { a: b(0), b: b(1), s: b(9), x: b(2), y: b(3), lb: b(4), rb: b(5) };
      const pv = p.pad;
      if (st.lb && !pv.lb) this.photoZoom(-1);
      if (st.rb && !pv.rb) this.photoZoom(1);
      if (st.x && !pv.x) this.photoFilter();
      if (st.y && !pv.y) p.ui.setVisible(!p.ui.visible);
      if (st.a && !pv.a) this.photoShoot();
      if (this.photo && ((st.b && !pv.b) || (st.s && !pv.s))) return this.closePhoto();
      p.pad = st;
    }
    const ptr = this.input.activePointer;
    if (ptr.isDown && ptr.y < this.photoEdge) {
      p.cam.scrollX -= (ptr.x - ptr.prevPosition.x) / p.cam.zoom;
      p.cam.scrollY -= (ptr.y - ptr.prevPosition.y) / p.cam.zoom;
    }
    if (dx || dy) {
      const v = (700 * dt) / p.cam.zoom;
      p.cam.scrollX += dx * v;
      p.cam.scrollY += dy * v;
      this.g.recull();
    }
  }

  private bossBox?: Phaser.GameObjects.Container;
  private bossCells: Phaser.GameObjects.Rectangle[] = [];

  /** Alerta antes do chefe: faixa vermelha piscando "PERIGO" (com a tela tremendo de leve). */
  bossWarning(): void {
    const y = VIEW.portrait ? PORTRAIT.hudH + PORTRAIT.worldH * 0.35 : 300;
    const band = this.add.rectangle(W / 2, y, W + 40, 110, 0x7a0a12, 0.85);
    const t = this.add
      .text(W / 2, y, '!  PERIGO  !', { fontFamily: FONT, fontSize: '72px', color: '#ffe066', stroke: '#1a0507', strokeThickness: 10 })
      .setOrigin(0.5);
    const c = this.add.container(0, 0, [band, t]).setDepth(DEPTH.hud + 9).setAlpha(0);
    this.tweens.add({ targets: c, alpha: { from: 0, to: 1 }, duration: 160, yoyo: true, hold: 120, repeat: 3, onComplete: () => c.destroy() });
  }

  /**
   * Barra de vida do chefe no alto, dividida em 3 partes (cada parte é uma fase da luta, com
   * ataques próprios). Os gomos enchem na entrada e se apagam a cada golpe; quando uma parte
   * acaba, ela racha com um clarão.
   */
  showBossBar(name: string, title: string, color: number, parts = 3): void {
    this.memo.bar = { args: [name, title, color, parts] };
    color = liftColor(color, BAR_TRACK);
    this.bossBox?.destroy();
    this.bossCells = [];
    this.bossParts = parts;
    this.bossColor = color;
    this.bossLastOn = -1;
    const P = VIEW.portrait;
    const n = 30;
    const per = n / parts;
    const cw = P ? 26 : 18;
    const gap = 4;
    const partGap = P ? 18 : 14;
    const ch = P ? 34 : 24;
    const w = n * (cw + gap) - gap + (parts - 1) * partGap + 16;
    const items: Phaser.GameObjects.GameObject[] = [];
    const g = this.add.graphics();
    g.fillStyle(0x1d1a2b, 0.92).fillRoundedRect(-w / 2 - 6, -8, w + 12, ch + 16, 8);
    // Fundo de cada parte (o "trilho" vazio).
    const xOf = (i: number) => -w / 2 + 8 + i * (cw + gap) + Math.floor(i / per) * (partGap - gap);
    for (let k = 0; k < parts; k++) {
      const x0 = xOf(k * per) - 3;
      const x1 = xOf((k + 1) * per - 1) + cw + 3;
      g.fillStyle(BAR_TRACK, 1).fillRoundedRect(x0, -3, x1 - x0, ch + 6, 5);
    }
    items.push(g);
    for (let i = 0; i < n; i++) {
      const cell = this.add.rectangle(xOf(i), 0, cw, ch, color).setOrigin(0, 0).setVisible(false);
      this.bossCells.push(cell);
      items.push(cell);
    }
    // Marcas das partes (I, II, III) embaixo.
    if (parts > 1)
      for (let k = 0; k < parts; k++) {
        const cx = (xOf(k * per) + xOf((k + 1) * per - 1) + cw) / 2;
        items.push(
          noTr(this.add.text(cx, ch + 10, ['I', 'II', 'III', 'IV'][k] ?? `${k + 1}`, { fontFamily: FONT, fontSize: fpx(P ? 22 : 17, 11.4), color: '#d8ccff', stroke: '#1d1a2b', strokeThickness: 4 }).setOrigin(0.5, 0)),
        );
      }
    const label = this.add
      .text(-w / 2, -14, `${name}  ·  ${title}`, { fontFamily: FONT, fontSize: fpx(P ? 28 : 20, 11.4), color: '#fff7dc', stroke: '#1d1a2b', strokeThickness: 6 })
      .setOrigin(0, 1);
    items.push(bossName(label, name, P ? (W + w) / 2 - 20 : w));
    const y = P ? PORTRAIT.hudH + 56 : 88;
    // Toque deitado: o HUD está no alto, à esquerda; a barra vai para a direita da RESERVA. No coop não há
    // caixa e o nome do segundo jogador está à direita: a barra fica no meio, entre os dois.
    this.bossX = W / 2 + (!P && this.g.devices.includes('touch') && (this.g.mode as string) !== 'coop' ? 90 : 0);
    this.bossBox = this.add.container(this.bossX, y, items).setDepth(DEPTH.hud + 3).setAlpha(this.quiet ? 1 : 0);
    if (!this.quiet) this.tweens.add({ targets: this.bossBox, alpha: 1, duration: 250 });
  }

  private bossX = W / 2;
  private bossParts = 3;
  private bossColor = 0xffffff;
  private bossLastOn = -1;

  setBossHp(frac: number): void {
    if (this.memo.bar) this.memo.bar.hp = frac;
    const n = this.bossCells.length;
    if (!n) return;
    const on = Math.max(0, Math.ceil(frac * n - 1e-6));
    this.bossCells.forEach((c, i) => c.setVisible(i < on));
    // Uma parte inteira acabou de se apagar: racha com clarão e treme a barra.
    const per = n / this.bossParts;
    const prev = this.bossLastOn;
    this.bossLastOn = on;
    if (on > 0 && prev > on) bossMusicHp(frac);
    if (prev > on && this.bossBox && Math.ceil(prev / per) > Math.ceil(on / per) && on > 0) {
      const k = Math.ceil(on / per); // primeira parte que sumiu: k (0-based)
      for (let i = k * per; i < (k + 1) * per; i++) {
        const c = this.bossCells[i];
        const ghost = this.add.rectangle(c.x, c.y, c.width, c.height, 0xffffff).setOrigin(0, 0);
        this.bossBox.add(ghost);
        this.tweens.add({ targets: ghost, alpha: 0, y: c.y + 14, duration: 520, delay: (i - k * per) * 18, onComplete: () => ghost.destroy() });
      }
      const box = this.bossBox;
      this.tweens.add({ targets: box, x: { from: this.bossX - 8, to: this.bossX }, duration: 260, ease: 'Bounce.easeOut' });
    }
    // Última parte: os gomos que sobram ficam vermelhos.
    const low = on <= per && on > 0;
    this.bossCells.forEach((c, i) => c.setFillStyle(low && i < on ? 0xff6a5a : this.bossColor));
  }

  hideBossBar(): void {
    this.memo.bar = undefined;
    const b = this.bossBox;
    if (!b) return;
    this.tweens.add({ targets: b, alpha: 0, duration: 600, delay: 900, onComplete: () => b.destroy() });
    this.bossBox = undefined;
    this.bossCells = [];
  }

  private bossBox2?: Phaser.GameObjects.Container;
  private bossCells2: Phaser.GameObjects.Rectangle[] = [];

  /** Segunda barra (um chefe que entra no meio da luta), logo abaixo da primeira. */
  showBossBar2(name: string, title: string, color: number): void {
    this.memo.bar2 = { args: [name, title, color] };
    color = liftColor(color, BAR_TRACK);
    this.bossBox2?.destroy();
    this.bossCells2 = [];
    const P = VIEW.portrait;
    const n = 14;
    const cw = P ? 30 : 18;
    const gap = 4;
    const w = n * (cw + gap) + 16;
    const hh = P ? 30 : 18;
    const g = this.add.graphics();
    g.fillStyle(0x1d1a2b, 0.92).fillRect(-w / 2 - 4, -8, w + 8, hh + 12);
    g.fillStyle(BAR_TRACK, 1).fillRect(-w / 2, -4, w, hh + 4);
    const items: Phaser.GameObjects.GameObject[] = [g];
    for (let i = 0; i < n; i++) {
      const cell = this.add.rectangle(-w / 2 + 8 + i * (cw + gap), 2, cw, hh - 4, color).setOrigin(0, 0);
      this.bossCells2.push(cell);
      items.push(cell);
    }
    items.push(
      bossName(
        this.add
          .text(w / 2 + 12, hh / 2, `${name}  ·  ${title}`, { fontFamily: FONT, fontSize: fpx(P ? 24 : 16, 11.4), color: '#fff7dc', stroke: '#1d1a2b', strokeThickness: 5 })
          .setOrigin(0, 0.5),
        name,
        W / 2 + (P ? 120 : 110) - w / 2 - 32,
      ),
    );
    const y = P ? PORTRAIT.hudH + 150 : 158;
    this.bossBox2 = this.add.container(W / 2 - (P ? 120 : 110), y, items).setDepth(DEPTH.hud + 3).setAlpha(this.quiet ? 1 : 0);
    if (!this.quiet) this.tweens.add({ targets: this.bossBox2, alpha: 1, duration: 300 });
  }

  setBossHp2(frac: number): void {
    if (this.memo.bar2) this.memo.bar2.hp = frac;
    const on = Math.ceil(frac * this.bossCells2.length);
    this.bossCells2.forEach((c, i) => c.setVisible(i < on));
  }

  hideBossBar2(): void {
    this.memo.bar2 = undefined;
    const b = this.bossBox2;
    if (!b) return;
    this.tweens.add({ targets: b, alpha: 0, duration: 400, onComplete: () => b.destroy() });
    this.bossBox2 = undefined;
  }

  private chooseBox?: Phaser.GameObjects.Container;
  private chooseRows: { bg: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; w: number; h: number; y: number }[] = [];
  private chooseSel = 0;
  private chooseAt = 0;
  private prevChoosePad = { u: true, d: true, a: true };

  /** Escolha no meio da história (o jogo fica parado esperando): teclado, controle ou toque. */
  choose(title: string, options: string[]): Promise<number> {
    return new Promise((done) => {
      this.memo.choice = { title, options, done };
      this.openChoice(title, options, 0);
    });
  }

  private openChoice(title: string, options: string[], sel: number): void {
    this.chooseBox?.destroy();
    const P = VIEW.portrait;
    const H = this.scale.height;
    const pw = P ? 1080 : 760;
    const rh = tapSize(P ? 106 : 70, 44) + 14;
    const ph = options.length * rh + (P ? 230 : 170);
    const items: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, W * 2, H * 3, 0x07040c, 0.55).setInteractive()];
    const panel = this.add.graphics();
    panel.fillStyle(0x1d1a2b, 1).fillRoundedRect(-pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 12, 26);
    panel.fillStyle(0x10223a, 0.97).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    panel.lineStyle(4, 0xffe066, 0.9).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    items.push(panel);
    items.push(
      this.add
        .text(0, -ph / 2 + (P ? 64 : 46), title, { fontFamily: FONT, fontSize: fpx(P ? 40 : 30), color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 8, align: 'center', wordWrap: { width: pw - 60 } })
        .setOrigin(0.5),
    );
    items.push(
      this.add
        .text(0, ph / 2 - (P ? 40 : 30), 'Escolha com cuidado: isso muda as fases de voo.', { fontFamily: FONT, fontSize: fpx(P ? 24 : 17), color: '#bfe9ff', align: 'center', wordWrap: { width: pw - 40 } })
        .setOrigin(0.5),
    );
    this.chooseRows = [];
    options.forEach((label, i) => {
      const y = -ph / 2 + (P ? 140 : 100) + i * rh + rh / 2;
      const w = pw - 60;
      const h = rh - 14;
      const bg = this.add.graphics();
      const t = this.add.text(0, y, label, { fontFamily: FONT, fontSize: fpx(P ? 32 : 23), color: '#fff7dc', align: 'center', wordWrap: { width: w - 30 } }).setOrigin(0.5);
      const z = this.add
        .zone(0, y, w, h)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.selectChoice(i))
        .on('pointerdown', () => {
          this.selectChoice(i);
          this.confirmChoice();
        });
      this.chooseRows.push({ bg, t, w, h, y });
      items.push(bg, t, z);
    });
    const cy = P ? PORTRAIT.hudH + PORTRAIT.worldH / 2 : 360;
    this.chooseBox = this.add.container(W / 2, cy, items).setDepth(DEPTH.hud + 18);
    if (!this.quiet) this.tweens.add({ targets: this.chooseBox.setScale(0.8).setAlpha(0), scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this.chooseAt = this.time.now;
    this.prevChoosePad = { u: true, d: true, a: true };
    this.selectChoice(sel);
    if (!this.quiet) sfx('select');
  }

  private selectChoice(i: number): void {
    if (!this.chooseRows.length) return;
    const n = Phaser.Math.Wrap(i, 0, this.chooseRows.length);
    this.chooseSel = n;
    this.chooseRows.forEach((r, k) => {
      const on = k === n;
      r.bg.clear();
      r.bg.fillStyle(on ? 0xffe066 : 0x2a3a5a, 1).fillRoundedRect(-r.w / 2, r.y - r.h / 2, r.w, r.h, 14);
      r.t.setColor(on ? '#10223a' : '#fff7dc');
    });
  }

  private confirmChoice(): void {
    // Uma pausa curta evita escolher sem querer com o botão que passou a última fala.
    if (!this.chooseBox || this.time.now - this.chooseAt < 450) return;
    const box = this.chooseBox;
    this.chooseBox = undefined;
    sfx('select');
    this.tweens.add({ targets: box, alpha: 0, scale: 0.9, duration: 180, onComplete: () => box.destroy() });
    const done = this.memo.choice?.done;
    this.memo.choice = undefined;
    done?.(this.chooseSel);
  }

  private livesBox?: Phaser.GameObjects.Container;
  private infoText?: Phaser.GameObjects.Text;

  /** Placar dos jogos da vila (inimigos da arena, tempo da corrida), no canto das vidas. */
  /** Medalha do contra-relógio: moeda que gira e cai no canto. */
  medal(kind: string, color: string): void {
    const P = VIEW.portrait;
    const x = W - (P ? 130 : 110);
    const y = P ? PORTRAIT.topPad + 200 : 120;
    const c = Phaser.Display.Color.HexStringToColor(color).color;
    const disc = this.add.circle(0, 0, P ? 56 : 42, c).setStrokeStyle(P ? 8 : 6, 0x10223a);
    const shine = this.add.circle(-12, -12, P ? 14 : 10, 0xffffff, 0.6);
    const star = this.add.text(0, 2, '★', { fontFamily: FONT, fontSize: P ? '60px' : '44px', color: '#10223a' }).setOrigin(0.5);
    const ribbon = this.add.text(0, P ? 86 : 64, kind === 'gold' ? 'OURO' : kind === 'silver' ? 'PRATA' : 'BRONZE', { fontFamily: FONT, fontSize: fpx(P ? 32 : 22, 11.4), color, stroke: '#10223a', strokeThickness: 6 }).setOrigin(0.5);
    const m = this.add.container(x, -120, [disc, shine, star, ribbon]).setDepth(DEPTH.hud + 6);
    this.tweens.add({ targets: m, y, duration: 700, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: [disc, shine, star], scaleX: { from: 0.1, to: 1 }, duration: 260, repeat: 3, yoyo: false });
    sfx('pick');
  }

  setVillageInfo(text: string): void {
    this.memo.info = text;
    if (!this.infoText) {
      const P = VIEW.portrait;
      this.infoText = this.add
        .text(W - (P ? 40 : 30), P ? PORTRAIT.topPad + 62 : 30, '', { fontFamily: FONT, fontSize: fpx(P ? 46 : 26, 11.4), color: '#ffe066', stroke: '#10223a', strokeThickness: P ? 9 : 6 })
        .setOrigin(1, 0.5)
        .setDepth(DEPTH.hud + 2);
      noTr(this.infoText);
    }
    this.infoText.setText(text);
  }

  /**
   * Vidas da fase (modo história): caveirinhas no canto; null = infinitas (∞). Solo (R4-01): a
   * fileira fica embaixo do "OSSIAN", encostada ao disco, e com mais de 5 vira "caveira x N".
   */
  setLives(left: number | null, max: number): void {
    this.memo.lives = [left, max];
    this.livesBox?.destroy();
    const P = VIEW.portrait;
    const items: Phaser.GameObjects.GameObject[] = [];
    makeLifeArt(this);
    const spot = this.hud?.livesSpot?.();
    // Caveiras de pixel 3× (4× em pé), na escala inteira do resto do HUD; vazias em cinza (sem alfa).
    const s = spot?.s ?? (P ? 4 : 3);
    const font = spot ? `${spot.font}px` : fpx(P ? 34 : 24, 11.4);
    const half = (11 * s) / 2;
    const count = (t: string) => this.add.text(half + 6, 0, t, { fontFamily: FONT, fontSize: font, color: '#fff7dc', stroke: '#10223a', strokeThickness: 6 }).setOrigin(0, 0.5);
    let width = half;
    if (left === null) {
      items.push(this.add.image(0, 0, 'life_skull').setScale(s / 3));
      const t = count('x ∞');
      if (!spot) t.setX(P ? 30 : 24);
      items.push(t);
      width = t.x + t.width;
    } else if (spot && max > (spot.few ? 3 : 5)) {
      // Fácil (muitas vidas): uma caveira e o número, para o bloco não chegar no MENU.
      items.push(this.add.image(0, 0, left > 0 ? 'life_skull' : 'life_skull_off').setScale(s / 3));
      const t = noTr(count(`x ${left}`));
      items.push(t);
      width = t.x + t.width;
    } else {
      // Solo: da esquerda para a direita, a partir do disco; no canto, da direita para a esquerda.
      const step = spot ? spot.step : -(P ? 50 : 38);
      for (let i = 0; i < max; i++) {
        const on = i < left;
        items.push(this.add.image(i * step, 0, on ? 'life_skull' : 'life_skull_off').setScale(s / 3));
      }
      width = Math.max(0, max - 1) * Math.abs(step) + half;
    }
    const x = spot ? spot.x : left === null ? W - (P ? 130 : 96) : W - (P ? 40 : 30);
    const y = spot ? spot.y : P ? PORTRAIT.topPad + 60 : 30;
    this.livesBox = this.add.container(x, y, items).setDepth(DEPTH.hud + 2);
    this.hud?.placeLives?.(width);
    if (!this.quiet && left !== null && left < max) this.tweens.add({ targets: this.livesBox, scale: { from: 1.25, to: 1 }, duration: 300, ease: 'Back.easeOut' });
  }

  /** Corações da dungeon (no lugar das vidas): cheios, vazios e um tremor quando cai um. */
  private prevHearts?: number;
  private coinBox?: Phaser.GameObjects.Container;
  private coinText?: Phaser.GameObjects.Text;
  private coinShown = 0;

  /** Onde as moedas chegam (canto de cima, embaixo das vidas). */
  coinTarget(): [number, number] {
    const P = VIEW.portrait;
    return [W - (P ? 210 : 150), P ? PORTRAIT.topPad + 130 : 76];
  }

  /**
   * Moedas ganhas na fase: saltam do inimigo, voam até o contador de ouro (que aparece, rola o
   * número e dá um pulinho a cada moeda) e somem depois de um tempo parado.
   */
  flyCoins(sx: number, sy: number, n: number, total: number): void {
    const [tx, ty] = this.coinTarget();
    const P = VIEW.portrait;
    if (!this.coinBox) {
      const icon = this.add.image(0, 0, 'gold').setScale(P ? 0.55 : 0.4);
      this.coinText = noTr(this.add.text(P ? 34 : 24, 0, '', { fontFamily: FONT, fontSize: fpx(P ? 40 : 28, 11.4), color: '#ffd84a', stroke: '#10223a', strokeThickness: P ? 8 : 6 }).setOrigin(0, 0.5));
      this.coinBox = this.add.container(tx, ty, [icon, this.coinText]).setDepth(DEPTH.hud + 2).setAlpha(0);
      this.coinShown = Math.max(0, total - n);
      this.coinText.setText(String(this.coinShown));
    }
    const box = this.coinBox;
    const txt = this.coinText!;
    this.tweens.killTweensOf(box);
    box.setAlpha(1);
    const count = Math.min(6, Math.max(1, n));
    flyCoins(this, sx, sy, tx, ty, n, (i) => {
      if (!box.active) return;
      const from = this.coinShown;
      this.coinShown = i === count - 1 ? total : Math.min(total, from + Math.ceil(n / count));
      rollNumber(this, txt, from, this.coinShown, String, 120);
      this.tweens.add({ targets: box.list[0], scale: { from: (P ? 0.55 : 0.4) * 1.4, to: P ? 0.55 : 0.4 }, duration: 160 });
      if (i === count - 1) this.tweens.add({ targets: box, alpha: 0, delay: 2600, duration: 500 });
    }, DEPTH.hud + 4);
  }

  setHearts(left: number, max: number): void {
    this.memo.hearts = [left, max];
    this.livesBox?.destroy();
    const P = VIEW.portrait;
    const k = P ? 1.4 : 1;
    makeLifeArt(this);
    // Corações de pixel 3× (4× em pé, mais perto dos 1,4× de antes).
    const heart = (on: boolean, cracked = false): Phaser.GameObjects.Image =>
      this.add.image(0, 0, cracked ? 'heart_crack' : on ? 'heart_on' : 'heart_off').setScale(P ? 4 / 3 : 1);
    const step = 34 * k;
    const items: Phaser.GameObjects.GameObject[] = [];
    const prev = this.prevHearts;
    for (let i = 0; i < max; i++) {
      const on = i >= max - left;
      const g = heart(on).setPosition(-i * step, 0);
      items.push(g);
      // O último coração pulsa como batimento (só sobrou ele).
      if (on && left === 1) this.tweens.add({ targets: g, scale: 1.25, duration: 160, yoyo: true, repeat: -1, repeatDelay: 520, ease: 'Sine.easeOut' });
    }
    const x = W - (P ? 50 : 36);
    const y = P ? PORTRAIT.topPad + 60 : 32;
    this.livesBox = this.add.container(x, y, items).setDepth(DEPTH.hud + 2);
    if (prev !== undefined && left < prev) {
      // Coração perdido: racha, salta e cai girando.
      for (let i = max - prev; i < max - left; i++) {
        const piece = heart(true, true).setPosition(x - i * step, y).setDepth(DEPTH.hud + 3);
        this.tweens.add({ targets: piece, y: y + 160, x: piece.x + (i % 2 ? 30 : -30), angle: i % 2 ? 80 : -80, alpha: 0, duration: 700, ease: 'Quad.easeIn', onComplete: () => piece.destroy() });
      }
      this.tweens.add({ targets: this.livesBox, x: { from: x - 6, to: x }, duration: 260, ease: 'Elastic.easeOut' });
    } else if (!this.quiet) this.tweens.add({ targets: this.livesBox, scale: { from: 1.2, to: 1 }, duration: 300, ease: 'Back.easeOut' });
    this.prevHearts = left;
  }

  /** AC-06: o resultado não bateu nos dois jogos. Fica na tela da vitória (e volta depois do REPLAY). Não acusa ninguém. */
  voidLine(): void {
    this.add
      .text(W / 2, this.worldMidY + 128, `${tr('RESULTADO ANULADO')}\n${tr('os dois jogos não terminaram iguais')}`, { fontFamily: FONT, fontSize: fpx(24, 12), color: '#ffb3a8', align: 'center', backgroundColor: '#10223ae0', padding: { x: 18, y: 8 }, wordWrap: { width: W - 120 } })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3);
  }

  /** Parte de tela da vitória: confete, fogos, avatar, faixa e botões. */
  showVictory(v: VictoryInfo, instant = false): void {
    const g = this.g;
    this.hud?.setVisible(false);
    this.menuButton?.setVisible(false);
    this.pads.forEach((p) => p?.setVisible(false));
    const color = PLAYER_TINT[v.pi];
    const mid = this.worldMidY;
    const d = (ms: number) => (instant ? 0 : ms);

    const colors = [0xffe066, 0xe5533d, 0x3d8bd9, 0x58b947, 0xfff7dc, 0xb07de0];
    this.add
      .particles(0, -20, 'confetti', {
        x: { min: 0, max: W },
        speedY: { min: 140, max: 280 },
        speedX: { min: -70, max: 70 },
        rotate: { min: 0, max: 360 },
        scaleX: { min: 0.6, max: 1.2 },
        lifespan: VIEW.portrait ? 9000 : 4200,
        quantity: 2,
        frequency: 45,
        tint: colors,
        gravityY: 60,
      })
      .setDepth(70);
    const fireworks = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 120, max: 300 },
        lifespan: 800,
        scale: { start: 0.5, end: 0 },
        gravityY: 220,
        tint: colors,
        emitting: false,
      })
      .setDepth(65);
    this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => fireworks.explode(26, Phaser.Math.Between(160, W - 160), Phaser.Math.Between(mid - 270, mid - 60)),
    });

    this.mirrored(() => this.victoryFace(v, mid, color, d));
    if (g.net?.guard?.voided) this.voidLine();

    // Botões: deitado, embaixo da tela; em pé, no painel de baixo (maiores).
    const split = g.split;
    const replay = !!g.replay && g.mode === 'versus';
    const slots = (replay ? 3 : 2) + (g.net ? 1 : 0);
    const end = endButtons(slots);
    // Dividido: JOGAR DE NOVO e MENU lado a lado e o REPLAY embaixo, no meio do painel de cada um.
    const panel = VIEW.h / 2 + SPLIT.hudS + SPLIT.bandH;
    const sc = split ? Math.min(2, (VIEW.h - panel - 60) / (replay ? 164 : 72)) : end.sc;
    const by = split ? (panel + VIEW.h) / 2 - (replay ? 46 * sc : 0) : end.y0;
    this.time.delayedCall(d(1200), () => {
      this.mirrored(() => {
        const next = g.hasNextLevel;
        const side = !VIEW.portrait || split;
        // Sem clicar: Enter / R no teclado (tratados na fase), A / B no controle.
        const mid = g.midSeries;
        let again: () => unknown = () => (next ? g.nextLevel() : mid ? g.nextRound() : g.restartMatch());
        let menu: () => unknown = () => (g.makerUid ? g.leaveMaker() : g.scene.start('menu', { stage: 'modes' }));
        const online = g.net ? currentOnline() : null;
        let againBtn: Phaser.GameObjects.Container | undefined;
        if (online) {
          // Revanche quando os dois pedirem (quem pediu espera o outro); sair avisa o amigo.
          again = () => {
            if (online.peerLeft) return;
            online.rematch();
            againBtn?.list.forEach((o) => o instanceof Phaser.GameObjects.Text && o.setText(say('ESPERANDO O AMIGO…')));
          };
          menu = () => leaveOnline(g);
          // O amigo saiu depois do fim: o resultado fica, só a revanche some.
          this.events.once('shutdown', online.onPeerLeft(() => againBtn?.active && againBtn.setVisible(false)));
        }
        againBtn = hotkey(this, pillButton(this, side ? W / 2 - (split ? 106 * sc : 170) : W / 2, by, online ? 'REVANCHE' : next && g.worldHasNext ? 'PRÓXIMA FASE' : next ? 'CONTINUAR' : mid ? 'PRÓXIMA RODADA' : 'JOGAR DE NOVO', again, 280, 0xffe066), next ? 'ENTER' : 'R', PAD.A, again, { padOnly: !online })
          .setScale(sc)
          .setDepth(DEPTH.hud + 4);
        if (online?.peerLeft) againBtn.setVisible(false);
        // MP R3 V6: o amigo pediu a revanche antes.
        const offWants = online?.onPeerRematch(() => againBtn?.active && !online.peerLeft && againBtn.list.forEach((o) => o instanceof Phaser.GameObjects.Text && o.setText(say(trf('✔ {0} quer!', peerShown() || tr('o amigo'))))));
        if (offWants) this.events.once('shutdown', offWants);
        // Versus: rever os últimos segundos, com câmera lenta no lance decisivo.
        if (replay) {
          const rx = side && !split ? W - 150 : W / 2;
          const ry2 = split ? by + 92 * sc : side ? by : by + end.step * 2;
          hotkey(this, pillButton(this, rx, ry2, 'REPLAY ⟲', () => g.playReplay(), 200, 0x9fe8ff), 'V', PAD.Y, () => g.playReplay())
            .setScale(sc * (side && !split ? 0.8 : 1))
            .setDepth(DEPTH.hud + 4);
        }
        if (online) {
          const act = () => this.openReport();
          hotkey(this, pillButton(this, side ? 150 : W / 2, side ? by : by + end.step * (slots - 1), 'DENUNCIAR', act, side ? 220 : 300), 'D', PAD.X, act)
            .setScale(sc * (side ? 0.8 : 1))
            .setDepth(DEPTH.hud + 4);
        }
        hotkey(this, pillButton(this, side ? W / 2 + (split ? 146 * sc : 170) : W / 2, side ? by : by + end.step, online ? 'SAIR' : 'MENU', menu, 200), online ? 'ESC' : next ? 'M' : 'ENTER', PAD.B, menu, { padOnly: !next && !online })
          .setScale(sc)
          .setDepth(DEPTH.hud + 4);
      });
    });
  }

  /** Fim da série: tabela com as estatísticas dos dois (o melhor de cada linha em destaque). */
  private seriesTable(s: Series, top: number, d: (ms: number) => number): void {
    const g = this.g;
    const P = VIEW.portrait;
    const fs = legible(P ? 30 : 17, 11.4);
    const rowH = Math.max(P ? 44 : 24, Math.round(fs * 1.3));
    const colX = [W / 2 + (P ? 150 : 120), W / 2 + (P ? 330 : 250)];
    const labelX = W / 2 - (P ? 390 : 300);
    const rows = statRows(s);
    const box = this.add.graphics().setDepth(DEPTH.hud + 1).setAlpha(0);
    box.fillStyle(0x10223a, 0.82).fillRoundedRect(labelX - 30, top - rowH * 0.8, colX[1] - labelX + 110, rowH * (rows.length + 1) + 14, 14);
    const objs: Phaser.GameObjects.GameObject[] = [box];
    const style = (size: number, color: string) => ({ fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#10223a', strokeThickness: 5 });
    g.players.forEach((_, i) => objs.push(this.add.text(colX[i], top, `P${i + 1}`, style(fs, Phaser.Display.Color.IntegerToColor(PLAYER_TINT[i]).rgba)).setOrigin(0.5)));
    rows.forEach((r, k) => {
      const y = top + rowH * (k + 1);
      objs.push(this.add.text(labelX, y, r.label, { ...style(fs, '#fff7dc'), fontFamily: BODY_FONT }).setOrigin(0, 0.5));
      r.values.forEach((v, i) => {
        const t = this.add.text(colX[i], y, String(v), style(fs + 2, r.best === i ? '#ffe066' : '#bfd0e0')).setOrigin(0.5);
        if (r.best === i) t.setText(`★ ${v}`);
        objs.push(t);
      });
    });
    objs.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(DEPTH.hud + 3));
    box.setDepth(DEPTH.hud + 2);
    objs.slice(1).forEach((o) => (o as Phaser.GameObjects.Text).setAlpha(0));
    this.tweens.add({ targets: objs, alpha: 1, duration: 400, delay: d(1100) });
  }

  private victoryFace(v: VictoryInfo, mid: number, color: number, d: (ms: number) => number): void {
    const g = this.g;
    const avatar = this.add.image(W / 2, mid - 210, `${g.players[v.pi].def.id}_avatar`).setDepth(DEPTH.hud + 2).setScale(0);
    if (v.pi === g.skinSeat) dress(avatar);
    this.tweens.add({ targets: avatar, scale: 0.75, duration: 600, ease: 'Back.easeOut', delay: d(200) });
    this.tweens.add({ targets: avatar, angle: { from: -8, to: 8 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const ry = mid - 98;
    const ribbon = this.add.graphics().setDepth(DEPTH.hud + 1);
    ribbon.fillStyle(0x10223a, 1).fillRect(W / 2 - 420, ry, 840, 104);
    ribbon.fillStyle(color, 1).fillRect(W / 2 - 410, ry + 8, 820, 88);
    ribbon.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(30).color, 1);
    ribbon.fillTriangle(W / 2 - 470, ry + 18, W / 2 - 410, ry + 18, W / 2 - 410, ry + 108).fillTriangle(W / 2 - 470, ry + 118, W / 2 - 410, ry + 78, W / 2 - 410, ry + 118);
    ribbon.fillTriangle(W / 2 + 470, ry + 18, W / 2 + 410, ry + 18, W / 2 + 410, ry + 108).fillTriangle(W / 2 + 470, ry + 118, W / 2 + 410, ry + 78, W / 2 + 410, ry + 118);
    ribbon.setAlpha(0);
    this.tweens.add({ targets: ribbon, alpha: 1, duration: 300, delay: d(350) });

    const title = this.add
      .text(W / 2, ry + 52, v.title, {
        fontFamily: FONT,
        fontSize: '62px',
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3)
      .setScale(0);
    // Nome comprido ou idioma longo: o título encolhe para caber na faixa (820 px).
    const fit = Math.min(1, 780 / title.width);
    this.tweens.add({ targets: title, scale: fit, duration: 650, ease: 'Elastic.easeOut', delay: d(450) });

    const sub = this.add
      .text(W / 2, ry + 122, v.sub, {
        fontFamily: FONT,
        fontSize: fpx(26),
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: 6,
        align: 'center',
      })
      // Âncora no topo: com várias linhas (Oficina), o texto cresce para baixo, longe do título.
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud + 3)
      .setAlpha(0);
    if (sub.width > W - 60) sub.setScale((W - 60) / sub.width);
    this.tweens.add({ targets: sub, alpha: 1, duration: 400, delay: d(900) });
    if (v.series && champion(v.series) >= 0 && !g.split) this.seriesTable(v.series, ry + (VIEW.portrait ? 200 : 172), d);

  }
}

/** Texto em várias linhas equilibradas: a menor largura que não aumenta o número de linhas. */
function balance(t: Phaser.GameObjects.Text, maxW: number): void {
  const lines = () => t.getWrappedText().length;
  t.setWordWrapWidth(maxW);
  const n = lines();
  if (n < 2) return;
  let [lo, hi] = [maxW / (n + 1), maxW];
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) / 2;
    t.setWordWrapWidth(mid);
    if (lines() > n) lo = mid;
    else hi = mid;
  }
  t.setWordWrapWidth(Math.min(maxW, Math.ceil(hi) + 8));
}

/** Nome e título do chefe em `w`; se a letra ficasse abaixo de 11 px na tela, só o nome. */
function bossName(t: Phaser.GameObjects.Text, name: string, w: number): Phaser.GameObjects.Text {
  const base = parseFloat(String(t.style.fontSize));
  boxTr(t, w);
  const px = parseFloat(String(t.style.fontSize));
  if (px < base && px * cssScale() < 10.9) t.setText(name);
  return t;
}

/** Botões do fim da fase: deitado, uma fileira em y 640; em pé, `n` fileiras de 44 px no painel de baixo. */
function endButtons(n: number): { sc: number; y0: number; step: number } {
  if (!VIEW.portrait) return { sc: 1, y0: 640, step: 0 };
  const sc = Phaser.Math.Clamp(tapSize(58, 44) / 58, 1.5, 2.4);
  const step = 72 * sc + 8 / cssScale();
  const top = PORTRAIT.hudH + PORTRAIT.worldH;
  return { sc, step, y0: top + Math.min(200, (VIEW.h - top - (n - 1) * step) / 2) };
}

const LIFE_INK = 0x1d1a2b;

/**
 * Peças de pixel das vidas do HUD (3×, contorno escuro, 3 tons, luz em cima à esquerda), geradas
 * uma vez: `life_skull`/`life_skull_off` (11×10 de arte) e `heart_on`/`heart_off`/`heart_crack` (9×8).
 */
function makeLifeArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists('life_skull')) {
    // Crânio 9×8 dentro da grade 11×10 (o contorno fica na borda): E olho, N nariz, m vão dos dentes.
    const rows = ['.ccccccc.', 'ccccccccc', 'cEEcccEEc', 'cEEcccEEc', 'ccccNcccc', '.ccccccc.', '..cmcmc..', '..ccccc..'];
    for (const off of [false, true]) {
      const [base, shade] = off ? [0x5f6872, 0x445566] : [0xeee3c8, 0xc8b898];
      const p = new Px(11, 10);
      const at = (x: number, y: number) => rows[y]?.[x] ?? '.';
      rows.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          if (ch === 'E' || ch === 'N') return p.set(x + 1, y + 1, LIFE_INK);
          if (ch === 'm') return p.set(x + 1, y + 1, off ? 0x2f3a46 : 0x8a7a66);
          const edge = at(x + 1, y) === '.' || at(x, y + 1) === '.';
          p.set(x + 1, y + 1, edge || (x >= 6 && y >= 4) ? shade : base);
        }),
      );
      if (!off) p.set(2, 2, 0xffffff);
      p.outline(LIFE_INK);
      p.toTexture(scene, off ? 'life_skull_off' : 'life_skull', 3);
    }
  }
  if (!scene.textures.exists('heart_on')) {
    const rows = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
    const at = (x: number, y: number) => rows[y]?.[x] ?? '.';
    const crack: Array<[number, number]> = [[3, 1], [2, 2], [3, 3], [4, 4], [3, 5]];
    for (const kind of ['heart_on', 'heart_off', 'heart_crack'] as const) {
      const on = kind !== 'heart_off';
      const [base, shade, light] = on ? [0xe8463a, 0xa8283a, 0xffb0a0] : [0x5f6872, 0x445566, 0x7a8590];
      const p = new Px(9, 8);
      rows.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          const edge = at(x + 1, y) === '.' || at(x, y + 1) === '.';
          p.set(x + 1, y + 1, edge ? shade : base);
        }),
      );
      p.set(2, 1, light);
      p.set(1, 2, light);
      p.set(2, 2, light);
      if (kind === 'heart_crack') for (const [x, y] of crack) p.set(x + 1, y + 1, LIFE_INK);
      p.outline(LIFE_INK);
      p.toTexture(scene, kind, 3);
    }
  }
}
