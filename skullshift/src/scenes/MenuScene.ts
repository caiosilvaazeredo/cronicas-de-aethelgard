import { openBounty } from './BountyScene';
import { dress } from '../game/ossianskin';
import Phaser from 'phaser';
import { boxTr, lang, noTr, tr } from '../i18n';
import { cloudRider } from '../game/cloudrider';
import { playMusic } from '../game/music';
import { BODY_FONT, FONT, PORTRAIT, VIEW, W } from '../config';
import { wrapFit } from '../ui/boxtext';
import { CARD_INK, CARD_SOFT, card, cardButton, type Card } from '../ui/card';
import { playerBadge } from '../ui/devices';
import { compact, fpx, legible, tapSize } from '../ui/fit';
import { focusNav, type Focus, type FocusItem } from '../ui/focus';
import { footer } from '../ui/footer';
import { hotkey, PAD } from '../ui/hotkey';
import { icon, iconButton, type IconId } from '../ui/icons';
import { island } from '../ui/island';
import { isDesktop, quitGame, steamPresence } from '../game/platform';
import { canInstall, install, iosHint, onInstallChange, registerOffline } from '../game/pwa';
import { prefetchGame } from '../game/gamechunk';
import { CHARS } from '../game/characters';
import { MENU_BLD, loadBld, releaseBld } from '../game/bld';
import { finishActions, queueActions, releaseLevelArt } from '../game/lazytex';
import { currentSlot, loadSlot, setFreePlay } from '../game/progress';
import { DEFAULTS, setSetting, settings, sfx } from '../game/settings';
import { takeInvite } from './OnlineScene';
import { progressLine, seal, storyView } from './SlotsScene';
import { takeLevelLink } from '../maker/link';

type Mode = 'story' | 'versus' | 'coop' | 'online' | 'free' | 'maker' | 'editor';
/** Os cartões médios da escolha de modo (HISTÓRIA tem o seu, grande). */
const MODES: Array<{ mode: Mode; name: string; who: string; help: string; icon: IconId; two?: boolean }> = [
  { mode: 'versus', name: 'VERSUS', who: '2 jogadores', help: 'Derrube o rival e avance.', icon: 'versus', two: true },
  { mode: 'coop', name: 'COOP', who: '2 jogadores', help: 'Um depende do outro.', icon: 'coop', two: true },
  { mode: 'online', name: 'ONLINE', who: 'com um amigo', help: 'Mande o código a um amigo.', icon: 'online' },
];

export class MenuScene extends Phaser.Scene {
  /** Item em foco: de quem abre a tela, ou o último usado na escolha de modo. */
  private index = 0;
  private nav?: Focus;
  /** Tela inicial (nome + JOGAR) ou escolha de modo. */
  private stage: 'title' | 'modes' = 'title';
  /** Volume antes de emudecer. */
  private static loud = DEFAULTS.master;

  constructor() {
    super('menu');
  }

  /** Dados para recriar a cena quando o celular gira. */
  lastData: { stage?: 'title' | 'modes'; level?: number; index?: number } = {};
  keep(): object {
    return { stage: this.stage, level: this.level, index: this.nav?.at() ?? this.index };
  }
  /** Fase do versus: só passa adiante (quem a escolhe são os poderes). */
  private level = 0;

  /** Veio dos créditos com o segredo ("ovelha"): a ovelha entra logo. */
  private munchNow = false;

  init(data: { stage?: 'title' | 'modes'; level?: number; index?: number; munch?: boolean }): void {
    this.munchNow = !!data.munch;
    this.lastData = { stage: data.stage, level: data.level };
    this.level = data.level ?? this.level;
    this.stage = data.stage ?? 'title';
    // Voltou de um modo: o foco fica nele. O título sempre abre em JOGAR.
    this.index = data.index ?? (this.stage === 'modes' ? this.index : 0);
    this.nav = undefined;
  }

  preload(): void {
    loadBld(this, this.bldKeys());
  }

  private bldKeys(): string[] {
    return [...MENU_BLD];
  }

  create(): void {
    steamPresence(tr('No menu inicial'));
    // Abriu pelo link de convite de um amigo (?sala=CÓDIGO): vai direto entrar na sala.
    // Abriu por um link de fase (#fase=CÓDIGO): vai para a Oficina com o código pronto.
    const lvl = takeLevelLink();
    if (lvl) {
      this.scene.start('maker', { code: lvl });
      return;
    }
    const code = takeInvite();
    if (code) {
      this.scene.start('online', { code });
      return;
    }
    // Tela de navegação: solta o que era só das fases e as construções que esta tela não usa.
    releaseLevelArt();
    releaseBld(this, this.bldKeys());
    playMusic('menu');
    // Com o menu já na tela: baixa em segundo plano o código da fase e o que ela vai precisar
    // (ataques etc.).
    prefetchGame(this.game).catch(() => undefined);
    // Depois disso, começa a guardar o jogo para jogar sem internet.
    if (queueActions(this)) {
      this.load.once('complete', () => {
        finishActions();
        registerOffline();
      });
      this.load.start();
      // Saiu do menu antes de terminar: registra mesmo assim (a fase baixa o que faltar).
      this.events.once('shutdown', registerOffline);
    } else registerOffline();
    this.setupMunch();
    if (this.munchNow) {
      this.munchNow = false;
      this.time.delayedCall(700, () => this.munch());
    }
    if (this.stage === 'title') this.title();
    else this.modes();
  }

  // ---------- título ----------

  private title(): void {
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const small = compact();
    // A ilha viva: céu, nuvens, montanhas, casas e mar. Nela, só a ovelha, a caveira e, no alto, o Xamã.
    const isl = island(this, { live: true });
    const gy = isl.ground;
    this.inhabitants(isl.scale, gy);
    // As pedras do mar saem de baixo dos botões discretos.
    if (!P)
      for (const o of this.children.list)
        if (o instanceof Phaser.GameObjects.Sprite && o.texture.key === 'water_rocks2') o.setPosition(236, 606);

    // Um tamanho só, com ou sem passar pelos créditos (o logo desenhado é de lá).
    this.add
      .text(P ? W / 2 : W / 2 - 20, P ? Math.max(PORTRAIT.topPad + 420, Math.round(HH * 0.24)) : 176, 'SKULLSHIFT', { fontFamily: FONT, fontSize: P ? '174px' : '108px', color: '#fff7dc', stroke: '#10223a', strokeThickness: P ? 26 : 18 })
      .setOrigin(0.5);

    const play = cardButton(this, W / 2, P ? (gy + 140 + HH) / 2 - 60 : 614, 'JOGAR', { w: P ? 750 : 390, h: P ? 160 : 84, tone: 'main', act: () => this.toModes(), font: P ? 88 : 46 });
    const playSeal = seal(this, play, 'ENTER', PAD.A);
    // Um pulo curto de vez em quando, para o olho achar o botão.
    if (settings().motionFx) this.tweens.add({ targets: play.inner, scale: 1.04, duration: 150, yoyo: true, delay: 4000, repeat: -1, repeatDelay: 3700, ease: 'Sine.easeInOut' });

    // No alto, só ícones: som, idioma e ajustes.
    const size = P ? Math.min(168, tapSize(124)) : small ? 80 : 64;
    const y1 = P ? PORTRAIT.topPad + 40 + size / 2 : small ? 52 : 48;
    const openSettings = () => this.scene.start('settings', { from: 'title' });
    const openLang = () => this.scene.start('language');
    const mute = () => settings().master === 0;
    const toggle = () => {
      if (!mute()) MenuScene.loud = settings().master;
      setSetting('master', mute() ? MenuScene.loud : 0);
      sound.setIcon(mute() ? 'mute' : 'sound');
      sfx('select');
    };
    const gear = iconButton(this, 0, y1, 'gear', openSettings, { size });
    const globe = iconButton(this, 0, y1, 'globe', openLang, { size, text: lang().slice(0, 2).toUpperCase() });
    const sound = iconButton(this, 0, y1, mute() ? 'mute' : 'sound', toggle, { size });
    // Contar uma falha (e a tela do prêmio).
    const bug = iconButton(this, 0, y1, 'bug', () => void openBounty(this, 'title'), { size });
    let x = W - (P ? 48 : 20);
    for (const b of [gear, globe, sound, bug]) {
      b.x = Math.round(x - b.width / 2);
      x -= b.width + (P ? 32 : 18);
    }
    hotkey(this, gear, 'O', PAD.Y, () => gear.press());
    hotkey(this, globe, 'L', PAD.X, () => globe.press());
    hotkey(this, sound, 'V', null, () => sound.press());
    hotkey(this, bug, 'B', null, () => bug.press());

    // Embaixo, discretos: créditos, editor e, quando existe, instalar (ou sair, no computador).
    const lh = P ? Math.min(150, Math.max(104, tapSize(104))) : small ? 76 : 48;
    const ly = P ? HH - 60 - lh / 2 : HH - 16 - lh / 2;
    const lw = P ? 384 : small ? 194 : 178;
    const slot = (i: number): number => (P ? 40 + lw / 2 + i * (lw + 24) : i === 2 ? W - 20 - lw / 2 : 20 + lw / 2 + i * (lw + 14));
    const low = (i: number, label: string, id: IconId | null, act: () => void, key: string, pad: number | null) => {
      // INSTALAR é a palavra mais longa e tem o canto só para ela.
      const more = small && i === 2 ? 30 : 0;
      const b = cardButton(this, slot(i) - more / 2, ly, label, { w: lw + more, h: lh, act, font: P ? legible(40, 12.5) : small ? 27 : 22, icon: id ? icon(this, 0, 0, id, P ? 64 : 32) : undefined });
      hotkey(this, b, key, pad, () => b.press());
      return b;
    };
    const credits = low(0, 'CRÉDITOS', null, () => this.scene.start('credits', { next: 'menu', data: {} }), 'C', PAD.LB);
    // Editor de fases (arrastar e soltar): abre por cima do jogo, carregado só quando pedido.
    const editor = low(1, 'EDITOR', 'pencil', () => this.openEditor(), 'E', null);
    // Link com ?editor abre o editor direto (uma vez).
    if (!MenuScene.editorAuto && new URLSearchParams(window.location.search).has('editor')) {
      MenuScene.editorAuto = true;
      this.time.delayedCall(300, () => this.openEditor());
    }

    const base = [play, bug, sound, globe, gear, credits, editor];
    const items = (last?: Card): FocusItem[] => [...base, ...(last ? [last] : [])].map((obj) => ({ obj, act: () => obj.press() }));
    this.nav = focusNav(this, items(), { start: this.index, onKey: this.keyF(() => items(third)), onMove: () => seals() });
    const seals = () => playSeal(this.nav!.at() === 0);
    seals();

    // Versão de computador (Steam): fechar o jogo. No navegador: instalar como app (abre sem barra e
    // funciona sem internet), quando ele oferece, ou a dica do iPhone.
    let third: Card | undefined;
    const draw = () => {
      if (!this.sys.isActive() || this.munching) return;
      const at = this.nav!.at();
      third?.destroy();
      third = undefined;
      if (isDesktop()) third = low(2, 'SAIR', 'exit', () => quitGame(), 'Q', PAD.SELECT);
      else if (canInstall() || iosHint()) third = low(2, 'INSTALAR', 'download', () => (canInstall() ? void install() : this.iosTip()), 'I', PAD.RB);
      this.nav!.replace(items(third), at);
      seals();
    };
    draw();
    // Girou com o foco no terceiro botão: ele só existe agora.
    if (this.index === base.length && third) this.nav.set(this.index);
    if (!isDesktop()) this.events.once('shutdown', onInstallChange(draw));
  }

  /** Quem mora na ilha: a ovelha pastando, a caveira passeando e o Xamã parado na sua nuvem. */
  private inhabitants(s: number, gy: number): void {
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const move = settings().motionFx;
    const base = gy + 30;
    // Ovelha solta no gramado aberto do meio: pasta, anda um pouco, pasta de novo.
    const [mid0, mid1] = P ? [500, 720] : [560, 820];
    if (this.textures.exists('sheep_idle')) {
      const sheep = this.add.sprite((mid0 + mid1) / 2 + 60, base, 'sheep_idle').setOrigin(0.5, 0.66).setScale(P ? s : 0.75);
      const wander = (): void => {
        if (!sheep.active) return;
        let to = sheep.x;
        while (Math.abs(to - sheep.x) < 40) to = Phaser.Math.Between(mid0, mid1);
        sheep.setFlipX(to < sheep.x).play('sheep_move');
        this.tweens.add({
          targets: sheep, x: to, duration: Math.abs(to - sheep.x) * 22,
          onComplete: () => { sheep.play('sheep_idle'); this.time.delayedCall(Phaser.Math.Between(2500, 5500), wander); },
        });
      };
      if (move) {
        sheep.play('sheep_idle');
        this.time.delayedCall(Phaser.Math.Between(1500, 3000), wander);
      }
    }
    // A caveira passeia devagar pelo gramado (na frente das casas) e às vezes para.
    const d = CHARS.skull;
    const spr = dress(this.add.sprite(P ? 300 : 420, gy + 44, 'skull_idle')).setOrigin(0.5, d.feetY / d.frame).setScale(s);
    if (move) {
      spr.play('skull_run');
      const w = { dir: 1, pause: 0 };
      const [x0, x1] = P ? [120, 1160] : [160, 1120];
      this.onUpdate((_t, dt) => {
        if (w.pause > 0) {
          w.pause -= dt;
          if (w.pause <= 0) spr.play('skull_run');
          return;
        }
        spr.x += (w.dir * 55 * dt) / 1000;
        if (spr.x < x0 || spr.x > x1) w.dir = -w.dir;
        spr.setFlipX(w.dir < 0);
        if (Math.random() < dt / 9000) {
          w.pause = 1600;
          spr.play('skull_idle');
        }
      });
    }
    // O Xamã na nuvem, parado lá no alto, só flutuando.
    // Em tela em pé e baixa (tablet), fica entre as casas: à direita ele encostaria no telhado.
    const low = P && HH < 2000;
    const sx = low ? 545 : P ? W - 260 : 1120;
    const sy = P ? Math.round(HH * (low ? 0.39 : 0.41)) : 216;
    const glow = this.add.image(0, -10, 'aura').setTint(0x9b6bf0).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 1.3).setAlpha(0.45);
    const ride = cloudRider(this, { y: 52, scale: 0.34, flip: true });
    const rig = this.add.container(sx, sy, [glow, ...ride.parts]).setScale(s);
    if (move) this.tweens.add({ targets: rig, y: sy - 8, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // ---------- modos ----------

  private modes(): void {
    const P = VIEW.portrait;
    const isl = island(this, { title: 'ESCOLHA O MODO' });
    const F = isl.bottom - isl.top;
    const items: FocusItem[] = [];
    const put = (c: Card, key: string, label: string) => {
      hotkey(this, c, key, null, () => c.press(), { label });
      items.push({ obj: c, act: () => c.press() });
    };

    // A história é o centro da tela: o cartão maior e o único amarelo.
    const hh = P ? Math.min(760, Math.floor(F * 0.37)) : 456;
    const mh = P ? Math.min(380, Math.floor((F - hh - 84) / 3)) : 136;
    const top = isl.top + (P ? (F - hh - mh * 3 - 84) / 2 : 0);
    put(this.storyCard(P ? W / 2 : 332, top + hh / 2, P ? 1184 : 568, hh), 'ONE', '1');
    MODES.forEach((m, i) => {
      const y = P ? top + hh + 28 + mh / 2 + i * (mh + 28) : 180 + i * 160;
      put(this.modeCard(m, P ? W / 2 : 940, y, P ? 1184 : 584, mh, (i + 1) * 40), ['TWO', 'THREE', 'FOUR'][i], String(i + 2));
    });
    const foot = footer(this, {
      back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.scene.restart({ stage: 'title' }) },
      extra: [
        { label: 'LIVRE', key: 'L', pad: PAD.X, w: 180, act: () => this.start('free') },
        { label: 'OFICINA', key: 'O', pad: PAD.Y, w: 200, act: () => this.start('maker') },
        { label: 'EDITOR', key: 'E', pad: PAD.RB, w: 200, icon: 'pencil', act: () => this.start('editor') },
      ],
    });
    const all = [...items, ...foot];
    this.nav = focusNav(this, all, { start: this.index, back: () => this.scene.restart({ stage: 'title' }), onKey: this.keyF(() => all), onMove: (i) => (this.index = i) });
  }

  /** HISTÓRIA: a caveira anda atrás da coroa e, embaixo, até onde a pessoa já chegou. */
  private storyCard(x: number, y: number, w: number, h: number): Card {
    const P = VIEW.portrait;
    const c = card(this, x, y, { w, h, tone: 'main', delay: 0, act: () => this.start('story') });
    const save = loadSlot(currentSlot());
    const pad = P ? 34 : 18;
    // Em pé e com pouca altura (tablet): quadro à esquerda e texto à direita.
    const side = P && h < 660;
    const pic = side ? { w: w * 0.44, h: h - pad * 2 } : { w: w - pad * 2 - 10, h: Math.round(h * (P ? 0.52 : 0.53)) };
    const px = side ? -w / 2 + pad + pic.w / 2 : 0;
    const py = -h / 2 + pad + pic.h / 2;
    const left = side ? px + pic.w / 2 + 44 : -w / 2 + pad + (P ? 14 : 8);
    const room = w / 2 - pad - 8 - left;
    const from = side ? -h / 2 + pad : py + pic.h / 2 + 6;
    const to = h / 2 - pad;
    // As linhas dividem por igual o que sobra; sem save são duas.
    const at = (k: number) => from + (to - from) * k;
    const ks = save ? (side ? [0.18, 0.46, 0.78] : [0.23, 0.57, 0.86]) : [0.36, 0.72];
    c.inner.add([
      storyView(this, px, py, pic.w, pic.h, { walk: true }),
      boxTr(this.add.text(left, at(ks[0]), 'HISTÓRIA', { fontFamily: FONT, fontSize: P ? '104px' : '60px', color: CARD_INK }).setOrigin(0, 0.5), side ? room : room * 0.62),
      boxTr(this.add.text(left, at(ks[1]), 'Recupere a coroa.', { fontFamily: BODY_FONT, fontSize: P ? fpx(46, 13) : fpx(26, 13), color: CARD_INK }).setOrigin(0, 0.5), room),
    ]);
    if (!side) {
      // Para quantos é, como nos outros cartões.
      const br = P ? Math.max(34, Math.ceil(legible(38, 12) / 1.2)) : Math.max(17, Math.ceil(legible(19, 11.5) / 1.2));
      const who = boxTr(this.add.text(left + room, at(ks[0]), '1 jogador', { fontFamily: BODY_FONT, fontSize: P ? fpx(36, 12) : fpx(20, 12), color: CARD_SOFT }).setOrigin(1, 0.5), room * 0.24);
      c.inner.add([who, playerBadge(this, left + room - who.width - br * 1.8, at(ks[0]), 1, br)]);
    }
    if (save) {
      const t = noTr(this.add.text(0, at(ks[2]), '', { fontFamily: FONT, fontSize: P ? fpx(36, 12) : fpx(20, 12), color: '#fff7dc' })).setText(progressLine(save)).setOrigin(0, 0.5);
      const ins = P ? 26 : 14;
      // Ao lado do quadro a coluna é estreita: em celular pequeno a linha vira duas.
      if (side) wrapFit(t, room - ins * 2, (to - from) * 0.34);
      else if (t.width > room - ins * 2) t.setScale((room - ins * 2) / t.width);
      t.x = left + ins;
      const th = t.displayHeight + (P ? 20 : 10);
      const g = this.add.graphics().fillStyle(0x10223a).fillRoundedRect(left, t.y - th / 2, t.displayWidth + ins * 2, th, P ? 18 : 10);
      c.inner.add([g, t]);
    }
    return c;
  }

  /** Cartão médio: desenho, nome, uma frase e para quantos é. */
  private modeCard(m: (typeof MODES)[number], x: number, y: number, w: number, h: number, delay: number): Card {
    const P = VIEW.portrait;
    const c = card(this, x, y, { w, h, delay, act: () => this.start(m.mode) });
    const size = P ? 24 * Math.max(3, Math.min(8, Math.floor((h - 60) / 26))) : 72;
    const ix = -w / 2 + (P ? 48 : 26) + size / 2;
    const left = ix + size / 2 + (P ? 44 : 26);
    const right = w / 2 - (P ? 44 : 24);
    const y1 = P ? -h * 0.18 : -24;
    // Para quantos: os números azul e vermelho dos jogadores; online, a frase.
    const br = P ? Math.max(34, Math.ceil(legible(38, 12) / 1.2)) : Math.max(17, Math.ceil(legible(19, 11.5) / 1.2));
    let edge = right;
    const tag = boxTr(this.add.text(0, y1, m.who, { fontFamily: BODY_FONT, fontSize: P ? fpx(36, 12) : fpx(20, 12), color: CARD_SOFT }).setOrigin(1, 0.5), (right - left) * 0.42);
    tag.x = right;
    edge -= tag.width + br * 0.8;
    const badges = m.two ? [2, 1].map((n, k) => playerBadge(this, edge - br - k * (br * 2 + 10), y1, n, br)) : [];
    if (m.two) edge -= br * 4 + 10 + br;
    c.inner.add([
      icon(this, ix, 0, m.icon, size),
      boxTr(this.add.text(left, y1, m.name, { fontFamily: FONT, fontSize: P ? '76px' : '38px', color: CARD_INK }).setOrigin(0, 0.5), edge - left),
      ...badges,
      tag,
      wrapFit(this.add.text(left, P ? h * 0.2 : 28, m.help, { fontFamily: BODY_FONT, fontSize: P ? fpx(40, 13) : fpx(23, 13), color: CARD_SOFT }).setOrigin(0, 0.5), right - left, P ? h * 0.46 : 56),
    ]);
    return c;
  }

  /** F também aciona o item em foco, como antes. */
  private keyF(items: () => FocusItem[]): (e: KeyboardEvent) => boolean {
    return (e) => {
      if (e.code !== 'KeyF') return false;
      if (!e.repeat) items()[this.nav?.at() ?? 0]?.act();
      return true;
    };
  }

  private openEditor(): void {
    void import('../editor/editor').then((m) => m.openEditor(this.game));
  }

  private toModes(): void {
    this.scene.restart({ stage: 'modes', index: 0 });
  }

  // ---------- segredo: a ovelha come o menu ----------

  /** Tempo parado no menu até a ovelha aparecer (10 min) e quanto ela leva comendo (1 min). */
  /** O ?editor do link já abriu o editor nesta sessão. */
  static editorAuto = false;
  static IDLE_MS = 10 * 60 * 1000;
  static EAT_MS = 60 * 1000;
  private idleTimer?: Phaser.Time.TimerEvent;
  private munching = false;

  /** Qualquer toque, tecla ou botão do controle zera a contagem (ou interrompe a ovelha). */
  private setupMunch(): void {
    this.munching = false;
    const poke = () => {
      if (this.munching) {
        // Pegou a ovelha no flagra: ela foge e o menu volta inteiro.
        this.munching = false;
        this.scene.restart({ stage: this.stage, level: this.level });
        return;
      }
      this.idleTimer?.remove();
      this.idleTimer = this.time.delayedCall(MenuScene.IDLE_MS, () => this.munch());
    };
    poke();
    this.input.keyboard?.on('keydown', poke);
    this.input.on('pointerdown', poke);
    this.input.gamepad?.on('down', poke);
  }

  /**
   * A ovelha entra, come a tela inteira em mordidas (1 minuto), a câmera dá um super zoom na
   * cara dela e aparece um dizer. Qualquer comando devolve o menu.
   */
  munch(): void {
    if (this.munching) return;
    this.munching = true;
    this.nav?.pause(true);
    const HH = this.scale.height;
    const P = VIEW.portrait;
    // Daqui em diante, qualquer comando só traz o menu de volta (nada de começar o jogo sem querer).
    const back = () => this.scene.restart({ stage: this.stage, level: this.level });
    this.input.keyboard?.removeAllListeners();
    this.input.removeAllListeners('pointerdown');
    this.input.gamepad?.removeAllListeners('down');
    this.input.keyboard?.once('keydown', back);
    this.input.gamepad?.once('down', back);
    this.add.zone(0, 0, W * 3, HH * 3).setOrigin(0.3).setDepth(8999).setInteractive().once('pointerdown', back);
    const sx = W / 2;
    const sy = P ? HH * 0.62 : 560;
    const s = P ? 2.6 : 1.8;
    const eaten = this.add.graphics().setDepth(9000);
    const sheep = this.add.sprite(-120, sy, 'sheep_move').setOrigin(0.5, 0.66).setScale(s).setDepth(9050).play('sheep_move');
    this.tweens.add({
      targets: sheep,
      x: sx,
      duration: 2600,
      onComplete: () => {
        sheep.play('sheep_idle');
        const t0 = this.time.now;
        const maxR = Math.hypot(W, HH);
        // Farelos: um emissor só para toda a mastigada (explode em cada mordida), em vez de um por mordida.
        const crumbs = this.add
          .particles(0, 0, 'spark', { speed: { min: 60, max: 180 }, angle: { min: 200, max: 340 }, gravityY: 500, lifespan: 700, scale: { start: 0.35, end: 0.1 }, tint: [0xffe066, 0x9fe0ff, 0xfff7dc, 0x7fcf6a], emitting: false })
          .setDepth(9060);
        const stop = () => {
          ev.remove();
          this.time.delayedCall(800, () => crumbs.destroy());
        };
        // Mordidas cada vez mais longe, com farelos e "nhac"; a ovelha vira de um lado para o outro.
        const ev = this.time.addEvent({
          delay: 180,
          loop: true,
          callback: () => {
            if (!this.munching) return stop();
            const k = Math.min(1, (this.time.now - t0) / MenuScene.EAT_MS);
            const reach = 120 + k * maxR;
            for (let i = 0; i < 5; i++) {
              const a = Math.random() * Math.PI * 2;
              const d = Math.random() * reach;
              const bx = sx + Math.cos(a) * d;
              const by = sy + Math.sin(a) * d * 1.2;
              const r = 40 + Math.random() * 70 + k * 80;
              eaten.fillStyle(0x0b1422, 1).fillCircle(bx, by, r);
              // Borda da mordida, com a marquinha dos dentes.
              eaten.fillStyle(0x0b1422, 1).fillCircle(bx + r * 0.7, by, r * 0.35).fillCircle(bx - r * 0.7, by, r * 0.35);
            }
            if (Math.random() < 0.5) {
              sfx('clack', 0.55 + Math.random() * 0.2);
              sheep.setFlipX(!sheep.flipX);
              this.tweens.add({ targets: sheep, angle: { from: 0, to: sheep.flipX ? 10 : -10 }, duration: 120, yoyo: true });
              crumbs.explode(8, sx + (sheep.flipX ? -40 : 40) * s, sy - 10 * s);
            }
            if (k >= 1) {
              stop();
              eaten.fillStyle(0x0b1422, 1).fillRect(-100, -100, W + 200, HH + 200);
              this.munchEnd(sheep, s);
            }
          },
        });
      },
    });
  }

  /** Fim: barriga cheia, super zoom na cara da ovelha e o dizer. */
  private munchEnd(sheep: Phaser.GameObjects.Sprite, s: number): void {
    const cam = this.cameras.main;
    sheep.setFlipX(false).play('sheep_idle');
    sfx('pick', 0.5);
    // A cara da ovelha fica à direita do centro do sprite (ela olha para a direita).
    const fx = sheep.x + 14 * s;
    const fy = sheep.y - 18 * s;
    cam.pan(fx, fy, 1800, 'Cubic.easeInOut');
    cam.zoomTo(7, 1800, 'Cubic.easeInOut');
    // O dizer vem numa câmera à parte (sem zoom).
    const HH = this.scale.height;
    const P = VIEW.portrait;
    const sayings = [
      'Béé.\n(O menu estava delicioso. Volte quando tiver mais.)',
      'Béé.\n(Dez minutos parado? Eu fiquei com fome.)',
      'Béé.\n(Não aceito conversa. Mas aceito menu.)',
      'Béé.\n(Os botões tinham gosto de ouro.)',
    ];
    const text = this.add
      .text(W / 2, P ? HH - 420 : HH - 150, sayings[Math.floor(Math.random() * sayings.length)], {
        fontFamily: FONT,
        fontSize: P ? '56px' : '34px',
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: P ? 12 : 8,
        align: 'center',
        wordWrap: { width: W - 120 },
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setAlpha(0);
    const hint = this.add
      .text(W / 2, text.y + (P ? 160 : 90), 'Toque ou aperte qualquer tecla para pegar o menu de volta', { fontFamily: BODY_FONT, fontSize: fpx(P ? 40 : 18), color: '#9fb4c8', align: 'center', wordWrap: { width: W - 120 } })
      .setOrigin(0.5)
      .setDepth(1000)
      .setAlpha(0);
    const top = this.cameras.add(0, 0, W, HH);
    top.ignore(this.children.list.filter((o) => o !== text && o !== hint));
    cam.ignore([text, hint]);
    this.time.delayedCall(1900, () => {
      sfx('boss', 2.2);
      this.tweens.add({ targets: [text, hint], alpha: 1, duration: 500 });
      this.tweens.add({ targets: text, scale: { from: 0.6, to: 1 }, duration: 500, ease: 'Back.easeOut' });
    });
  }

  private start(mode: Mode): void {
    // Editor de fases: abre por cima do menu (carregado só agora).
    if (mode === 'editor') return this.openEditor();
    if (mode === 'maker') return void this.scene.start('maker');
    // Modo livre (temporário): mapa com todas as fases abertas, nada é salvo.
    setFreePlay(mode === 'free');
    // História: a dificuldade é do save. Coop: dupla, mapa e capítulos ficam na CoopScene.
    if (mode === 'story') this.scene.start('slots');
    else if (mode === 'free') this.scene.start('controls', { mode: 'story', level: this.level });
    else if (mode === 'versus') this.scene.start('controls', { mode, level: this.level });
    else this.scene.start(mode);
  }

  /** Ouve o 'update' só enquanto esta tela existir (ao sair ou reiniciar, o ouvinte é removido). */
  private onUpdate(fn: (time: number, dt: number) => void): void {
    this.events.on('update', fn);
    this.events.once('shutdown', () => this.events.off('update', fn));
  }

  private iosTip(): void {
    const P = VIEW.portrait;
    const t = this.add
      .text(W / 2, this.scale.height / 2, 'Para instalar: toque em Compartilhar\ne depois em "Adicionar à Tela de Início".', {
        fontFamily: BODY_FONT,
        fontSize: P ? fpx(40) : '24px',
        color: '#fff7dc',
        align: 'center',
        backgroundColor: '#10223ae6',
        padding: { x: 30, y: 20 },
      })
      .setOrigin(0.5)
      .setDepth(9999);
    this.time.delayedCall(4500, () => t.destroy());
  }
}
