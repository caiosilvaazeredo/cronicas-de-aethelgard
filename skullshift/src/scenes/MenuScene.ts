import { drawMountains } from '../ui/props';
import Phaser from 'phaser';
import { langInfo, noTr, tr } from '../i18n';
import { cloudRider } from '../game/cloudrider';
import { playMusic } from '../game/music';
import { BODY_FONT, FONT, H, PORTRAIT, VIEW, W } from '../config';
import { hotkey, PAD } from '../ui/hotkey';
import { pillButton } from '../ui/devices';
import { isDesktop, quitGame, steamPresence } from '../game/platform';
import { canInstall, install, iosHint, onInstallChange, registerOffline } from '../game/pwa';
import { prefetchGame } from '../game/gamechunk';
import { CHARS } from '../game/characters';
import { LEVELS, versusLevels } from '../game/level';
import { MENU_BLD, loadBld, releaseBld } from '../game/bld';
import { finishActions, queueActions, releaseLevelArt } from '../game/lazytex';
import { setFreePlay } from '../game/progress';
import { setSetting, settings, sfx } from '../game/settings';
import { takeInvite } from './OnlineScene';
import { takeLevelLink } from '../maker/link';

const OPTIONS = [
  { label: 'HISTÓRIA  ·  1 jogador', mode: 'story' },
  { label: 'VERSUS  ·  2 jogadores', mode: 'versus' },
  { label: 'COOP  ·  2 jogadores', mode: 'coop' },
  { label: 'ONLINE  ·  com um amigo', mode: 'online' },
  { label: 'LIVRE  ·  testes', mode: 'free' },
  { label: 'OFICINA DE FASES', mode: 'maker' },
  { label: 'EDITOR DE FASES', mode: 'editor' },
  { label: 'CONFIGURAÇÕES', mode: 'settings' },
] as const;
/** Espaço entre as opções (deitado / em pé). */
const OPT_GAP = 36;
const OPT_GAP_P = 90;

export class MenuScene extends Phaser.Scene {
  private index = 0;
  private texts: Phaser.GameObjects.Text[] = [];
  private prevPad = { up: false, down: false, ok: true, back: true };
  /** Tela inicial (logo + JOGAR) ou escolha de modo. */
  private stage: 'title' | 'modes' = 'title';

  constructor() {
    super('menu');
  }

  /** Dados para recriar a cena quando o celular gira. */
  lastData: { stage?: 'title' | 'modes'; level?: number } = {};
  /** Fase escolhida (0, 1, 2). */
  private level = 0;
  private prevLR = { l: false, r: false };
  private levelText?: Phaser.GameObjects.Text;
  private levelRow: Phaser.GameObjects.Text[] = [];

  /** Veio dos créditos com o segredo ("ovelha"): a ovelha entra logo. */
  private munchNow = false;

  init(data: { stage?: 'title' | 'modes'; level?: number; munch?: boolean }): void {
    this.munchNow = !!data.munch;
    this.lastData = { stage: data.stage, level: data.level };
    this.level = data.level ?? this.level;
    this.stage = data.stage ?? 'title';
    this.prevPad = { up: false, down: false, ok: true, back: true };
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
    this.texts = [];
    this.levelRow = [];
    this.setupMunch();
    if (this.munchNow) {
      this.munchNow = false;
      this.time.delayedCall(700, () => this.munch());
    }
    const P = VIEW.portrait;
    const HH = this.scale.height;
    // Linha do chão: deitado como no jogo; em pé, um pouco abaixo do meio.
    const gy = P ? Math.round(HH * 0.6) : 432;
    // Cenário vivo: céu, nuvens passando, montanhas ao fundo, mar com espuma, árvores e
    // arbustos balançando. No chão, os personagens passam em cenas curtas (perseguições,
    // transformações, desfile...) e, lá no alto, o Xamã observa da sua nuvem.
    this.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(W, ((gy + 68) * 720) / 500);
    const clouds: Array<[string, number, number, number, number]> = [
      ['cloud_01', 40, P ? 470 : 70, 1, 9],
      ['cloud_03', 560, P ? 40 + gy * 0.45 : 40, 0.9, 14],
      ['cloud_05', 900, P ? 110 + gy * 0.6 : 110, 1, 7],
      ['cloud_02', 1300, P ? gy * 0.3 : 230, 0.6, 18],
      ['cloud_04', 260, P ? gy * 0.72 : 290, 0.5, 22],
    ];
    const drifting = clouds.map(([k, x, y, sc, v]) => ({ img: this.add.image(x, y, k).setOrigin(0).setScale(sc).setAlpha(sc < 0.8 ? 0.8 : 1), v }));
    this.onUpdate((_t: number, dt: number) => {
      for (const c of drifting) {
        c.img.x += (c.v * dt) / 1000;
        if (c.img.x > W + 40) c.img.x = -c.img.displayWidth - 40;
      }
    });
    // Mar: corpo, degradê de profundidade, cristas e espuma ondulada.
    this.add.rectangle(0, gy + 68, W, HH - gy - 68, 0x39b5fd).setOrigin(0);
    this.add.image(0, gy + 68, 'water_grad').setOrigin(0).setDisplaySize(W, Math.max(200, HH - gy - 68));
    const wavesA = this.add.tileSprite(0, gy + 80, W, HH - gy - 80, 'waves').setOrigin(0).setAlpha(0.5);
    const foam = this.add.tileSprite(0, gy + 100, W, 28, 'water_top').setOrigin(0).setAlpha(0.8).setDepth(6);
    this.onUpdate((t: number) => {
      wavesA.tilePositionX = Math.round((t * 0.018) / 2) * 2;
      wavesA.tilePositionY = Math.round(Math.sin(t / 1300) * 1.5) * 2;
      wavesA.setAlpha(0.4 + 0.25 * (0.5 + 0.5 * Math.sin(t / 1400)));
      foam.tilePositionX = Math.round((t * 0.03) / 2) * 2;
      foam.tilePositionY = Math.round(Math.sin(t / 560) * 1.5) * 2;
    });
    // Cenário limpo: montanhas ao longe, duas casas, poucas árvores e arbustos, a
    // ovelha pastando e a caveira passeando. Nada voando, nada enterrado, nada explodindo.
    // Em pé a largura virtual é 1280, mas a tela é estreita: tudo fica bem maior (e com menos coisas).
    const bs = P ? 2.2 : 1;
    // Assentadas na grama: a base do desenho na linha do chão, com sombra embaixo.
    const base = gy + 30;
    const far = this.add.graphics().setDepth(1.2).setAlpha(0.55);
    drawMountains(far, -120, W + 120, gy + 40, P ? 29 : 31, [0x6f9fc8, 0x9cc4e4, 0x527aa6]);
    const shadow = (x: number, w: number) => this.add.ellipse(x, base - 2, w, 16 * bs, 0x10223a, 0.22).setDepth(2.5);
    const BLD: Array<[x: number, key: string, sc: number, flip: boolean]> = P
      ? [[200, 'bld_blue_house1', 0.85, false], [880, 'bld_red_house1', 0.78, true]]
      : [[300, 'bld_blue_house1', 0.9, false], [960, 'bld_red_house1', 0.8, true]];
    for (const [x, key, sc, flip] of BLD) {
      if (!this.textures.exists(key)) continue;
      const img = this.add.image(x, base, key).setOrigin(0.5, 173 / 192).setScale(sc * bs).setDepth(3).setFlipX(flip);
      shadow(x, img.displayWidth * 0.82);
    }
    // Árvores nas pontas e entre as casas.
    const TREES: Array<[number, number]> = P ? [[20, 0.9], [1270, 0.85]] : [[130, 0.85], [470, 0.7], [1130, 0.8]];
    for (const [x, sc] of TREES) {
      if (!this.textures.exists('res_tree')) continue;
      shadow(x, 70 * sc * bs);
      this.add.sprite(x, base, 'res_tree').setOrigin(0.5, 0.9).setScale(sc * bs).setDepth(3).play({ key: 'res_tree', startFrame: (x >> 5) % 8 });
    }
    for (let i = 0; i < 20; i++) {
      const col = i === 0 ? 5 : i === 19 ? 7 : 6;
      this.add.image(i * 64, gy, 'tilemap', 27 + col).setOrigin(0).setDepth(2);
      this.add.image(i * 64, gy + 64, 'tilemap', 45 + col).setOrigin(0).setDepth(2);
    }
    // Poucos arbustos, na frente da linha das casas.
    const BUSH: Array<[number, string]> = P ? [[330, 'bush1'], [1180, 'bush3']] : [[210, 'bush1'], [390, 'bush3'], [1050, 'bush2'], [1220, 'bush1']];
    for (const [x, k] of BUSH) {
      if (!this.textures.exists(k)) continue;
      if (!this.anims.exists(`menu_${k}`)) this.anims.create({ key: `menu_${k}`, frames: this.anims.generateFrameNumbers(k, { start: 0, end: 7 }), frameRate: 8, repeat: -1 });
      this.add.sprite(x, gy + 44, k).setOrigin(0.5, 0.78).setScale(0.7 * bs).setDepth(3.2).play({ key: `menu_${k}`, startFrame: x % 8 });
    }
    // Ovelha solta no gramado aberto do meio: pasta, anda um pouco, pasta de novo.
    const [mid0, mid1] = P ? [380, 760] : [560, 820];
    if (this.textures.exists('sheep_idle')) {
      const sheep = this.add.sprite((mid0 + mid1) / 2 + 60, base, 'sheep_idle').setOrigin(0.5, 0.66).setScale(0.75 * bs).setDepth(3.3).play('sheep_idle');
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
      this.time.delayedCall(Phaser.Math.Between(1500, 3000), wander);
    }
    // Pedras no mar, com a espuma batendo (animadas).
    for (const [x, dy, n] of (P ? [[150, 220, 2], [1080, 380, 1]] : [[90, 150, 2], [1190, 120, 4]]) as Array<[number, number, number]>) {
      const k = n <= 1 ? 'water_rocks' : `water_rocks${n}`;
      if (!this.textures.exists(k)) continue;
      if (!this.anims.exists(`menu_${k}`)) this.anims.create({ key: `menu_${k}`, frames: this.anims.generateFrameNumbers(k, { start: 0, end: 15 }), frameRate: 8, repeat: -1 });
      this.add.sprite(x, gy + 68 + dy, k).setScale(1.1 * bs).setDepth(5).play({ key: `menu_${k}`, startFrame: x % 16 });
    }
    // A caveira passeia devagar pelo gramado (na frente das casas) e às vezes para.
    {
      const feet = gy + 40;
      const d = CHARS.skull;
      const spr = this.add.sprite(P ? 300 : 420, feet + 4, 'skull_run').setOrigin(0.5, d.feetY / d.frame).setScale(P ? 1.5 : 1).setDepth(4).play('skull_run');
      const w = { dir: 1, pause: 0 };
      const [x0, x1] = P ? [120, 1160] : [160, 1120];
      this.onUpdate((_t: number, dt: number) => {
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
    // O Xamã na nuvem, parado lá no alto, só flutuando (só na tela de título).
    if (this.stage === 'title') {
      const sx = P ? W - 230 : 990;
      const sy = P ? Math.round(HH * 0.4) : 205;
      const glow = this.add.image(0, -10, 'aura').setTint(0x9b6bf0).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 1.3).setAlpha(0.45);
      const ride = cloudRider(this, { y: 52, scale: 0.34, flip: true });
      const rig = this.add.container(sx, sy, [glow, ...ride.parts]).setScale(P ? 1.5 : 1).setDepth(5);
      this.tweens.add({ targets: rig, y: sy - 8, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    // Tudo o que vem depois (logo, botões, opções) fica na frente do cenário.
    const bgCount = this.children.list.length;
    this.time.delayedCall(0, () => {
      for (const o of this.children.list.slice(bgCount)) {
        const d = o as unknown as Phaser.GameObjects.Components.Depth;
        if (d.depth === 0) d.setDepth(10);
      }
    });
    const hasLogo = this.textures.exists('logo');
    if (this.stage === 'title') {
      // Tela inicial: logo grande respirando + JOGAR.
      if (hasLogo) {
        const lw = P ? 1180 : 700;
        const logo = this.add.image(W / 2, P ? Math.round(HH * 0.24) : 196, 'logo').setDisplaySize(lw, (lw * 640) / 1200);
        const sc = logo.scale;
        logo.setScale(0);
        this.tweens.add({ targets: logo, scale: sc, duration: 700, ease: 'Back.easeOut' });
        this.tweens.add({ targets: logo, y: logo.y - 8, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 700 });
      } else {
        // Em pé, longe dos botões de volume; deitado, cabe entre o botão do idioma e o Xamã.
        this.add
          .text(P ? W / 2 : W / 2 - 4, P ? Math.max(500, Math.round(HH * 0.22)) : 180, 'SKULLSHIFT', { fontFamily: FONT, fontSize: P ? '128px' : '82px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 14 })
          .setOrigin(0.5);
      }
      const play = pillButton(this, W / 2, P ? (gy + 140 + HH) / 2 - 60 : 618, 'JOGAR', () => this.toModes(), 300, 0xffe066).setScale(P ? 2.5 : 1.3);
      // Em pé: botões do topo maiores, abaixo da folga do topo (entalhe/câmera do celular).
      const tp = P ? PORTRAIT.topPad : 0;
      // Engrenagem: configurações direto da tela inicial.
      hotkey(this, play, 'ENTER', PAD.A);
      // Sem clicar: cada botão tem tecla e botão do controle (o selo no canto mostra qual).
      hotkey(this, pillButton(this, P ? W - 190 : W - 120, P ? 110 + tp : 50, '⚙ AJUSTES', () => this.scene.start('settings', { from: 'title' }), 190).setScale(P ? 1.75 : 0.85), 'O', PAD.Y, () => this.scene.start('settings', { from: 'title' }));
      // Volume e música direto da tela inicial: cada toque sobe 20% (depois do máximo, volta ao mudo).
      // Teclado: V e M. O ajuste fino continua em AJUSTES.
      const levels = [0, 2, 4, 6, 8, 10];
      const label = (k: 'master' | 'music') => {
        const v = settings()[k];
        return `${tr(k === 'master' ? 'VOLUME' : 'MÚSICA')} ${v === 0 ? tr('MUDO') : `${v * 10}%`}`;
      };
      const volBtn = (k: 'master' | 'music', x: number, y: number, key: string) => {
        const b = pillButton(this, x, y, '', () => turn(), 190).setScale(P ? 1.45 : 0.85);
        const t = noTr(b.list[1] as Phaser.GameObjects.Text);
        // Texto longo (outros idiomas) encolhe para caber no botão.
        const show = () => t.setScale(1).setText(label(k)).setScale(Math.min(1, 168 / Math.max(1, t.width)));
        show();
        const turn = () => {
          const v = settings()[k];
          const next = levels.find((l) => l > v) ?? 0;
          setSetting(k, next);
          show();
          sfx('select');
        };
        hotkey(this, b, key, null, turn);
      };
      if (P) {
        volBtn('master', W / 2 - 200, 250 + tp, 'V');
        volBtn('music', W / 2 + 200, 250 + tp, 'M');
      } else {
        volBtn('master', W - 120, 124, 'V');
        volBtn('music', W - 120, 198, 'M');
      }
      // Idioma: o botão mostra o nome da língua atual (sem bandeira, sem tradução nem encolher).
      const langBtn = pillButton(this, P ? W / 2 : 180, P ? 110 + tp : 124, '', () => this.scene.start('language'), 330).setScale(P ? 1.45 : 0.85);
      // Em maiúsculas: a fonte do título não tem minúsculas ("Deutsch" saía miúdo, na fonte de reserva).
      const langT = noTr(langBtn.list[1] as Phaser.GameObjects.Text).setText(langInfo().name.toUpperCase());
      if (langT.width > 300) langT.setScale(300 / langT.width);
      hotkey(this, langBtn, 'L', PAD.X, () => this.scene.start('language'));
      // Versão de computador (Steam): botão para fechar o jogo.
      // Celular/navegador: instalar como app (abre sem barra e funciona sem internet).
      if (!isDesktop()) this.installButton(P ? W - 190 : W - 120, P ? 250 + tp : 124, P ? 1.75 : 0.85);
      if (isDesktop()) hotkey(this, pillButton(this, P ? W - 190 : W - 120, P ? 250 + tp : 124, '✕ SAIR', () => quitGame(), 190, 0xe7eef2).setScale(P ? 1.75 : 0.85), 'Q', PAD.SELECT, () => quitGame());
      // Editor de fases (arrastar e soltar): abre por cima do jogo, carregado só quando pedido.
      const editor = () => void import('../editor/editor').then((m) => m.openEditor(this.game));
      hotkey(this, pillButton(this, P ? 190 : 120, P ? HH - 110 : 198, '✎ EDITOR', editor, 190).setScale(P ? 1.75 : 0.85), 'E', null, editor);
      // Link com ?editor abre o editor direto (uma vez).
      if (!MenuScene.editorAuto && new URLSearchParams(window.location.search).has('editor')) {
        MenuScene.editorAuto = true;
        this.time.delayedCall(300, editor);
      }
      const credits = () => this.scene.start('credits', { next: 'menu', data: {} });
      hotkey(this, pillButton(this, P ? 190 : 120, P ? 110 + tp : 50, 'CRÉDITOS', credits, 190).setScale(P ? 1.75 : 0.85), 'C', PAD.LB, credits);
      this.tweens.add({ targets: play, scale: play.scale * 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Tela quase quadrada: não sobra altura entre JOGAR e o EDITOR (canto de baixo), então a dica vai
      // para o lado dele.
      const tight = P && (gy + 140 + HH) / 2 + 130 > HH - 230;
      this.add
        .text(tight ? (380 + W) / 2 : W / 2, tight ? HH - 110 : P ? (gy + 140 + HH) / 2 + 130 : 690, 'Enter · Espaço · botão A · toque', {
          fontFamily: BODY_FONT,
          fontSize: P ? '40px' : '18px',
          color: '#0b2236',
        })
        .setOrigin(0.5);
      const kb = this.input.keyboard!;
      for (const k of ['ENTER', 'SPACE', 'F']) kb.on(`keydown-${k}`, () => this.toModes());
      return;
    }

    if (hasLogo) {
      const lw = P ? 900 : 360;
      this.add.image(W / 2, P ? 320 : 112, 'logo').setDisplaySize(lw, (lw * 640) / 1200);
    } else {
      this.add
        .text(W / 2, P ? 400 : 140, 'SKULLSHIFT', { fontFamily: FONT, fontSize: P ? '128px' : '96px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 14 })
        .setOrigin(0.5);
    }
    OPTIONS.forEach((o, i) => {
      const t = this.add
        .text(W / 2, P ? 630 + i * OPT_GAP_P : 256 + i * OPT_GAP, o.label, {
          fontFamily: FONT,
          fontSize: P ? '68px' : '36px',
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: P ? 12 : 8,
        })
        .setOrigin(0.5)
        .setPadding(P ? 24 : 8)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.select(i))
        .on('pointerdown', () => this.start(i));
      this.texts.push(t);
    });

    // Escolha da fase: ◀ FASE 1 · ILHAS DA MARÉ ▶
    // Logo abaixo da última opção (8 opções desde o COOP).
    const ly = P ? 630 + OPTIONS.length * OPT_GAP_P - 20 : 256 + OPTIONS.length * OPT_GAP - 6;
    this.levelText = this.add
      .text(W / 2, ly, '', { fontFamily: FONT, fontSize: P ? '44px' : '26px', color: '#bfe9ff', stroke: '#10223a', strokeThickness: P ? 10 : 7 })
      .setOrigin(0.5);
    this.levelRow = [this.levelText!];
    for (const dir of [-1, 1]) {
      const arrow = this.add
        .text(W / 2 + dir * (P ? 520 : 330), ly, dir < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: P ? '56px' : '34px', color: '#ffe066', stroke: '#10223a', strokeThickness: 8 })
        .setOrigin(0.5)
        .setPadding(16)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.shift(dir));
      this.levelRow.push(arrow);
    }
    this.setLevel(this.level);

    this.add
      .text(
        W / 2,
        P ? (gy + 140 + HH) / 2 : H - 100,
        [
          'Na próxima tela, cada jogador escolhe teclado, controle ou toque.',
          'P1 = azul  ·  P2 = vermelho. Os dois começam como esqueleto.',
          'DEFESA no botão (Q, K, B). ATAQUE bem na hora do golpe: CONTRA! Sobre o item de outro personagem, aperte PEGAR para se transformar.',
        ].join('\n'),
        {
          fontFamily: BODY_FONT,
          fontSize: P ? '42px' : '19px',
          color: '#0b2236',
          align: 'center',
          lineSpacing: P ? 16 : 8,
          wordWrap: { width: P ? W - 80 : 1240 },
        },
      )
      .setOrigin(0.5);

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.select(this.index - 1));
    kb.on('keydown-W', () => this.select(this.index - 1));
    kb.on('keydown-DOWN', () => this.select(this.index + 1));
    kb.on('keydown-S', () => this.select(this.index + 1));
    kb.on('keydown-ENTER', () => this.start(this.index));
    kb.on('keydown-ESC', () => this.scene.restart({ stage: 'title' }));
    kb.on('keydown-SPACE', () => this.start(this.index));
    kb.on('keydown-F', () => this.start(this.index));
    for (const k of ['LEFT', 'A']) kb.on(`keydown-${k}`, () => this.shift(-1));
    for (const k of ['RIGHT', 'D']) kb.on(`keydown-${k}`, () => this.shift(1));
    kb.on('keydown-ONE', () => this.start(0));
    kb.on('keydown-TWO', () => this.start(1));

    this.select(this.index);
  }

  private toModes(): void {
    this.scene.restart({ stage: 'modes' });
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
    void this.cameras.main;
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
      .text(W / 2, text.y + (P ? 160 : 90), 'Toque ou aperte qualquer tecla para pegar o menu de volta', { fontFamily: BODY_FONT, fontSize: P ? '30px' : '18px', color: '#9fb4c8', align: 'center', wordWrap: { width: W - 120 } })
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

  update(): void {
    if (this.munching) return;
    const pad = this.input.gamepad?.gamepads.find(Boolean);
    if (!pad) return;
    if (this.stage === 'title') {
      const ok = !!pad.buttons[0]?.pressed || !!pad.buttons[9]?.pressed;
      if (ok && !this.prevPad.ok) this.toModes();
      this.prevPad.ok = ok;
      return;
    }
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const up = b(12) || (pad.axes[1]?.getValue() ?? 0) < -0.5;
    const down = b(13) || (pad.axes[1]?.getValue() ?? 0) > 0.5;
    const ok = b(0) || b(9);
    const back = b(1);
    if (back && !this.prevPad.back) {
      this.scene.restart({ stage: 'title' });
      return;
    }
    if (up && !this.prevPad.up) this.select(this.index - 1);
    if (down && !this.prevPad.down) this.select(this.index + 1);
    if (ok && !this.prevPad.ok) this.start(this.index);
    const lr = (pad.axes[0]?.getValue() ?? 0);
    const left = !!pad.buttons[14]?.pressed || lr < -0.5;
    const right = !!pad.buttons[15]?.pressed || lr > 0.5;
    if (left && !this.prevLR.l) this.shift(-1);
    if (right && !this.prevLR.r) this.shift(1);
    this.prevLR = { l: left, r: right };
    this.prevPad = { up, down, ok, back };
  }

  private select(i: number): void {
    if (this.index !== Phaser.Math.Wrap(i, 0, OPTIONS.length)) sfx('select');
    this.index = Phaser.Math.Wrap(i, 0, OPTIONS.length);
    // Versus: escolhe a fase aqui. História: escolhe a dificuldade (a fase vem do mapa).
    this.refreshRow();
    this.texts.forEach((t, j) => {
      const on = j === this.index;
      t.setColor(on ? '#ffe066' : '#fff7dc').setScale(on ? 1.08 : 1);
      t.setText((on ? '▶  ' : '') + OPTIONS[j].label + (on ? '  ◀' : ''));
    });
  }

  /** ◀ ▶: troca a fase (só no versus). */
  private shift(dir: number): void {
    if (this.index !== 1) return;
    // Casas assombradas são quebra-cabeças do modo história: não entram no versus.
    const ok = versusLevels();
    const at = Math.max(0, ok.indexOf(this.level));
    this.level = ok[Phaser.Math.Wrap(at + dir, 0, ok.length)];
    this.refreshRow();
  }

  private setLevel(n: number): void {
    this.level = Phaser.Math.Wrap(n, 0, LEVELS.length);
    this.refreshRow();
  }

  private refreshRow(): void {
    if (!this.levelText) return;
    // Versus: escolhe a fase aqui. História: a dificuldade é do save. Livre: todas abertas no mapa.
    this.levelRow.forEach((o) => o.setVisible(this.index === 1));
    const name = LEVELS[this.level].name.toUpperCase();
    this.levelText.setText(`FASE ${this.level + 1} · ${name}`).setColor('#bfe9ff');
    // Setas afastadas o bastante para o texto mais longo.
    const half = this.levelText.width / 2 + (VIEW.portrait ? 60 : 40);
    this.levelRow.slice(1).forEach((a, k) => a.setX(W / 2 + (k === 0 ? -1 : 1) * half));
  }

  private start(i: number): void {
    const mode = OPTIONS[i].mode;
    if (mode === 'editor') {
      // Editor de fases: abre por cima do menu (carregado só agora).
      void import('../editor/editor').then((m) => m.openEditor(this.game));
      return;
    }
    if (mode === 'maker') {
      this.scene.start('maker');
      return;
    }
    if (mode === 'settings') {
      this.scene.start('settings', { from: 'menu' });
      return;
    }
    if (mode === 'coop') {
      // Modo coop "O Elo Partido": dupla, mapa e capítulos ficam na CoopScene.
      setFreePlay(false);
      this.scene.start('coop');
      return;
    }
    if (mode === 'online') {
      setFreePlay(false);
      this.scene.start('online');
      return;
    }
    if (mode === 'story') {
      setFreePlay(false);
      this.scene.start('slots');
    } else if (mode === 'free') {
      // Modo livre (temporário): mapa com todas as fases abertas, nada é salvo.
      setFreePlay(true);
      this.scene.start('controls', { mode: 'story', level: this.level });
    } else {
      setFreePlay(false);
      this.scene.start('controls', { mode, level: this.level });
    }
  }

  /** Ouve o 'update' só enquanto esta tela existir (ao sair ou reiniciar, o ouvinte é removido). */
  private onUpdate(fn: (time: number, dt: number) => void): void {
    this.events.on('update', fn);
    this.events.once('shutdown', () => this.events.off('update', fn));
  }

  /** Botão "INSTALAR": aparece quando o navegador oferece instalar (ou no iPhone, com a dica). */
  private installButton(x: number, y: number, sc: number): void {
    let btn: Phaser.GameObjects.Container | undefined;
    const draw = () => {
      btn?.destroy();
      btn = undefined;
      if (!this.sys.isActive()) return;
      if (!canInstall() && !iosHint()) return;
      const go = () => {
        if (canInstall()) void install();
        else this.iosTip();
      };
      btn = hotkey(this, pillButton(this, x, y, '⬇ INSTALAR', go, 190, 0x9be37a).setScale(sc), 'I', PAD.RB, go);
    };
    draw();
    const off = onInstallChange(draw);
    this.events.once('shutdown', off);
  }

  private iosTip(): void {
    const P = VIEW.portrait;
    const t = this.add
      .text(W / 2, this.scale.height / 2, 'Para instalar: toque em Compartilhar\ne depois em "Adicionar à Tela de Início".', {
        fontFamily: BODY_FONT,
        fontSize: P ? '40px' : '24px',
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
