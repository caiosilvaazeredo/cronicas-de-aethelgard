import Phaser from 'phaser';
import { BODY_FONT, DEPTH, FONT, H, PORTRAIT, W } from '../config';
import type { DeviceId } from '../game/controls';
import { BAL, LIVES, PULL_F, type CoopEvent, type CoopState, type Pi } from '../game/coop';
import { COOP_SPEAKER_NAME } from '../data/coop';
import { boxTr, tr, trf } from '../i18n';
import { textPx } from '../game/settings';
import { fpx } from './fit';
import { PLAYER_HEX, PLAYER_TINT } from './devices';
import { Px } from './pixelart';
import { makeCoopArt, markerTextures, tonesFor } from '../game/coopart';
import { actionKey } from '../game/buttons';

/**
 * HUD da dupla no modo coop (ARQUITETURA §7). Fica por cima do Hud de sempre (que continua com os
 * avatares e os pontos dos cenários) e só LÊ `game.coop.state` a cada quadro — não guarda regra
 * nenhuma, então serve igual no local e no online.
 *
 *   - vidas da dupla: dois ossos cruzados + "× 8" no meio (pula e pisca vermelho ao perder uma)
 *   - anel de reanimar sobre cada osso-balão: aro fino = tempo até estourar, aro grosso = quanto
 *     o parceiro já segurou ATAQUE (BAL[diff][1] quadros), e o aviso "SEGURE F" (a tecla de verdade,
 *     com a troca de botões) embaixo do anel, com o escudinho de quem salva; balão fora da câmera vira
 *     anel na borda com seta
 *   - selo "PASSA: R" sob cada retrato: a tecla que joga a forma para o parceiro
 *   - faixa de espera da câmera: "Esperando Bolota... 3" (s.cam.pull)
 *   - de quem o Troll do Vau está de olho, logo abaixo da barra do chefe (a barra com nome e título é
 *     a da UIScene, que o coopboss abre: aqui não se desenha outra, senão os títulos se sobrepõem)
 *   - "não" do passe negado, por cima de quem tentou (onEvent, opcional: o diretor repassa os eventos)
 *
 * Estilos como o Hud: 'bottom' (deitado), 'top' (deitado com toque), 'portrait' (em pé).
 * Pico é sempre o jogador 1 (azul), Bolota o 2 (vermelho): ver CoopScene.
 */

export type CoopHudStyle = 'bottom' | 'top' | 'portrait' | 'split';

/** O pouco da GameScene que o HUD lê (estrutural: não importa a cena). */
export interface CoopHudGame {
  coop?: { state: CoopState };
  cameras: { main: Phaser.Cameras.Scene2D.Camera };
  devices: DeviceId[];
  players: ReadonlyArray<{ x: number; y: number }>;
  /** Lista de objetos da cena do jogo (para achar os balões de fala abertos). */
  children?: { list: Phaser.GameObjects.GameObject[] };
}

/** Tecla de ATAQUE para o aviso de reanimar (lê a troca de botões; gestos: o nome da ação; CPU: nada). */
export function attackKey(d: DeviceId | undefined): string {
  return actionKey(d, 'attack') || (d === 'gesture' ? tr('ATAQUE') : '');
}

/** Teclas que são só um sinal pequeno (somem no contorno do selo): vão pelo nome (VIS-20). */
const SIGN_NAME: Record<string, string> = { '.': 'PONTO', ',': 'VÍRGULA', ';': 'PONTO E VÍRGULA', '/': 'BARRA', "'": 'APÓSTROFO', '`': 'CRASE', '-': 'MENOS' };

/** Selo do passe sob o retrato: "PASSA: R" ("PASSA: VÍRGULA" para um sinal). Toque (o botão já se chama PASSA), gestos e CPU: sem selo. */
export function passSeal(d: DeviceId | undefined): string {
  if (!d || d === 'touch' || d === 'gesture' || d === 'cpu') return '';
  const k = actionKey(d, 'reserve');
  return k ? trf('PASSA: {0}', SIGN_NAME[k] ? tr(SIGN_NAME[k]) : k) : '';
}

/** Contraste WCAG entre duas cores 0xRRGGBB (para conferir os textos do HUD sobre o cenário). */
export function contrast(a: number, b: number): number {
  const lum = (c: number) => {
    const ch = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Mistura `top` com alfa `a` sobre `under` (a plaquinha translúcida sobre o céu). */
export function blend(top: number, a: number, under: number): number {
  let out = 0;
  for (const sh of [16, 8, 0]) out |= Math.round(((top >> sh) & 255) * a + ((under >> sh) & 255) * (1 - a)) << sh;
  return out;
}

/** Texto do HUD do coop: creme com contorno escuro de 6 px numa plaquinha escura (≥ 4,5:1 em qualquer céu). */
export const HUD_TEXT = { color: '#fff7dc', stroke: '#10223a', strokeThickness: 6, backgroundColor: '#10223acc' } as const;
/** Alfa da plaquinha (o `cc` de HUD_TEXT.backgroundColor). */
export const HUD_PLATE_A = 0xcc / 255;

/** Retângulo em px da tela (o de um balão de fala aberto). */
export interface ScreenRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Onde fica o aviso do balão na tela: o anel (cx, cy) e o texto (tx, ty, origem 0.5 em cima, logo abaixo
 * do anel, longe da etiqueta P1/P2 que fica em cima do lutador). Balão fora da câmera: o anel vai para a
 * borda (`edge` -1 esquerda, 1 direita) e o texto fica dentro da tela. `w`/`h` = tamanho do texto.
 * `avoid`: balões de fala abertos (px da tela), que o anel não cobre.
 */
export function balloonSpot(
  x: number,
  y: number,
  r: number,
  w: number,
  h: number,
  view: { left: number; right: number; top: number; bottom: number },
  avoid: ReadonlyArray<ScreenRect> = [],
): { cx: number; cy: number; tx: number; ty: number; edge: -1 | 0 | 1 } {
  const edge = x < view.left ? -1 : x > view.right ? 1 : 0;
  const m = r + 16;
  let cx = edge ? Phaser.Math.Clamp(x, view.left + m + 18, view.right - m - 18) : x;
  const minY = view.top + r + 6;
  const maxY = view.bottom - r - 14 - h - 6;
  let cy = Phaser.Math.Clamp(y, minY, maxY);
  // Balão de fala aberto (B9): o anel (aro de fora r + 8, com a seta da borda) não fica por cima dele.
  // Desce para baixo do balão; sem lugar embaixo, vai para o lado dele que tem espaço.
  const ar = r + 8 + (edge ? 26 : 0);
  const hits = (b: ScreenRect) => cx + ar > b.left && cx - ar < b.right && cy + r + 8 > b.top && cy - r - 8 < b.bottom;
  for (const b of avoid) {
    if (!hits(b)) continue;
    const below = b.bottom + r + 12;
    if (below <= maxY) cy = Math.max(cy, below);
    else {
      const left = b.left - ar - 6;
      const right = b.right + ar + 6;
      cx = left >= view.left + ar ? left : right <= view.right - ar ? right : cx;
    }
  }
  const tx = Phaser.Math.Clamp(cx, view.left + w / 2 + 12, view.right - w / 2 - 12);
  const ty = Phaser.Math.Clamp(cy + r + 14, view.top, view.bottom - h);
  return { cx, cy, tx, ty, edge };
}

const NAME: [string, string] = [COOP_SPEAKER_NAME.pico, COOP_SPEAKER_NAME.bolota];
const INK = 0x10223a;
const BONE = 0xfff7dc;
/** Contorno da arte em pixel (o mesmo dos sprites). */
const PX_INK = 0x1d1a2b;
/** Quadradinho apagado do anel do balão. */
const RING_OFF = 0x8a98a8;
/** Tons (luz, base, sombra) das fitinhas da dupla: Pico azul, Bolota vermelho. */
const KNOT = (i: number): readonly [number, number, number] => tonesFor(PLAYER_TINT[i]);

/**
 * Vidas da dupla: dois ossos em X (o da frente `\\`, o de trás `/` um tom abaixo) amarrados no meio por
 * um nó azul/vermelho. `Px(15,15)`, em 3× (45 px, deitado) e 4× (60 px, em pé). Gerado uma vez.
 */
export function makeCoopBones(scene: Phaser.Scene): void {
  if (scene.textures.exists('coop_bones') && scene.textures.exists('coop_bones_p')) return;
  const p = new Px(15, 15);
  // Osso na diagonal: haste de 3 px (|u| <= 1, u = distância à diagonal) e duas cabeças 2×2 em cada ponta.
  const bone = (mirror: boolean, light: number, base: number, shade: number): void => {
    const X = (x: number) => (mirror ? 14 - x : x);
    for (let y = 1; y <= 13; y++)
      for (let x = 1; x <= 13; x++) {
        const u = x - y;
        if (Math.abs(u) > 1 || x + y < 6 || x + y > 22) continue;
        // Espelhar não troca cima/baixo: u < 0 é sempre o lado de baixo (sombra).
        p.set(X(x), y, u < 0 ? shade : base);
      }
    for (const [hx, hy] of [[3, 1], [1, 3], [10, 12], [12, 10]] as const) {
      p.rect(X(hx) - (mirror ? 1 : 0), hy, 2, 2, base);
      // Sombra embaixo/direita das cabeças, luz no alto à esquerda das de cima.
      p.set(X(hx) + (mirror ? 0 : 1), hy + 1, shade);
      if (hy + hx === 4) p.set(X(hx) - (mirror ? 1 : 0), hy, light);
    }
  };
  bone(true, 0xfff7dc, 0xe0d4b8, 0xb0a48c);
  bone(false, 0xffffff, 0xfff7dc, 0xc8bca4);
  // Nó no cruzamento: azul à esquerda, vermelho à direita, com 1 px de sombra embaixo.
  for (let i = 0; i < 2; i++) {
    const [l, b, d] = KNOT(i);
    const x0 = i === 0 ? 5 : 8;
    p.rect(x0, 6, 2, 3, b);
    p.set(x0, 6, l);
    p.rect(x0, 8, 2, 1, d);
  }
  p.rect(7, 6, 1, 3, PX_INK);
  p.outline(PX_INK);
  p.toTexture(scene, 'coop_bones', 3);
  p.toTexture(scene, 'coop_bones_p', 4);
}
const DENY: Record<'base' | 'cooldown' | 'mateDown' | 'dead', string> = {
  base: 'Nada pra passar!',
  cooldown: 'Calma, já vai!',
  mateDown: 'Primeiro levanta!',
  dead: '',
};

/** O parceiro `mate` está de pé (pode reanimar)? */
const mateUp = (s: CoopState, mate: Pi): boolean => !s.balloons[mate] && s.respawn[mate] === 0;

export class CoopHud {
  private g: Phaser.GameObjects.Graphics;
  private livesBox: Phaser.GameObjects.Container;
  private livesText: Phaser.GameObjects.Text;
  private shownLives = -1;
  private waitText: Phaser.GameObjects.Text;
  private prompts: [Phaser.GameObjects.Text, Phaser.GameObjects.Text];
  private bossEye: Phaser.GameObjects.Text;
  /** Escudinhos P1/P2 (a cor do jogador fica só neles: o texto é creme sobre plaquinha escura). */
  private promptMarks: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private waitMark: Phaser.GameObjects.Image;
  private eyeMark: Phaser.GameObjects.Image;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private portrait: boolean;
  private style: CoopHudStyle;
  private livesY: number;
  private bossY: number;
  private waitY: number;
  /** Quanto o aviso de espera desce quando a barra do chefe está na tela. */
  private waitBossDy: number;

  constructor(
    private scene: Phaser.Scene,
    private game: CoopHudGame,
    style: CoopHudStyle,
  ) {
    this.style = style;
    this.portrait = style === 'portrait' || style === 'split';
    const pad = this.portrait ? PORTRAIT.topPad : 0;
    // Deitado: entre os dois avatares (embaixo) ou logo abaixo dos pontos (toque, HUD no alto).
    // Em pé: abaixo do MENU, ainda na faixa do HUD.
    this.livesY = style === 'bottom' ? H - 96 : style === 'top' ? 74 : 212 + pad;
    // "De olho em..." embaixo da barra do chefe da UIScene (showBossBar: y 88 deitado, hudH + 56
    // em pé; gomos + marcas I/II/III ocupam ~52 px deitado e ~70 px em pé).
    this.bossY = this.portrait ? PORTRAIT.hudH + 166 : style === 'top' ? 152 : 146;
    // No alto do mundo; com o chefe na tela, desce para baixo do "De olho em...".
    this.waitY = this.portrait ? PORTRAIT.hudH + 130 : style === 'top' ? 200 : 152;
    this.waitBossDy = this.portrait ? 156 : style === 'top' ? 90 : 60;
    const fs = this.portrait ? 1.5 : 1;

    this.g = this.add(scene.add.graphics());
    makeCoopBones(scene);
    // Sem a textura (não devia acontecer), o ícone de vidas de coopart em escala inteira.
    if (!scene.textures.exists('coop_bones')) makeCoopArt(scene);
    const icon = scene.textures.exists('coop_bones')
      ? scene.add.image(0, 0, this.portrait ? 'coop_bones_p' : 'coop_bones')
      : scene.add.image(0, 0, 'coop_lives').setScale(this.portrait ? 2 : 1);
    this.livesText = scene.add
      .text(30 * fs, 0, '', { fontFamily: FONT, fontSize: `${Math.round(34 * fs)}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 8 })
      .setOrigin(0, 0.5);
    const plate = scene.add.graphics();
    plate.fillStyle(INK, 0.85).fillRoundedRect(-36 * fs, -28 * fs, 132 * fs, 56 * fs, 16 * fs);
    plate.lineStyle(3, BONE, 1).strokeRoundedRect(-36 * fs, -28 * fs, 132 * fs, 56 * fs, 16 * fs);
    this.livesBox = this.add(scene.add.container(W / 2 - 30 * fs, this.livesY, [plate, icon, this.livesText]));

    this.waitText = this.add(
      scene.add
        .text(W / 2, this.waitY, '', {
          fontFamily: FONT,
          fontSize: fpx(this.portrait ? 44 : 30),
          ...HUD_TEXT,
          padding: { x: 18, y: 6 },
        })
        .setOrigin(0.5)
        .setVisible(false),
    );
    // Presos à largura da tela, com lugar para o escudinho ao lado (nome comprido em alemão, russo...).
    boxTr(this.waitText, W - 220);
    const prompt = () =>
      this.add(
        scene.add
          .text(0, 0, '', { fontFamily: FONT, fontSize: fpx(this.portrait ? 30 : 20), ...HUD_TEXT, padding: { x: 8, y: 3 }, align: 'center' })
          .setOrigin(0.5, 0)
          .setVisible(false),
      );
    this.prompts = [prompt(), prompt()];
    this.prompts.forEach((t) => boxTr(t, this.portrait ? W - 220 : 560));
    this.bossEye = this.add(
      scene.add
        .text(W / 2, this.bossY, '', { fontFamily: BODY_FONT, fontSize: fpx(this.portrait ? 28 : 20), ...HUD_TEXT, padding: { x: 10, y: 3 } })
        .setOrigin(0.5, 0)
        .setVisible(false),
    );
    boxTr(this.bossEye, this.portrait ? 600 : W - 220);
    // Escudinhos (arte do coopart; a GameScene já gerou, mas a UIScene pode abrir antes).
    if (!scene.textures.exists('coop_mark_p1')) makeCoopArt(scene);
    const mark = () => this.add(scene.add.image(0, 0, 'coop_mark_p1').setScale(this.portrait ? 1.5 : 1).setVisible(false));
    this.promptMarks = [mark(), mark()];
    this.waitMark = mark();
    this.eyeMark = mark();
    this.addSeals(style);
    this.update();
  }

  /**
   * Selo "PASSA: R" sob o retrato de cada um (os retratos são do Hud: mesmas contas de Hud.ts). Fixo:
   * a tecla não muda durante a fase. Sem selo para toque (o botão PASSA já está na tela), gestos e CPU.
   */
  private addSeals(style: CoopHudStyle): void {
    if (style === 'split') return;
    const pad = this.portrait ? PORTRAIT.topPad : 0;
    const [ax, ay, r] = style === 'bottom' ? [92, H - 86, 74] : style === 'top' ? [74, 64, 46] : [104, 130 + pad, 86];
    for (const i of [0, 1] as Pi[]) {
      const label = passSeal(this.game.devices[i]);
      if (!label) continue;
      const t = this.add(
        this.scene.add.text(0, 0, label, {
          fontFamily: FONT,
          fontSize: fpx(parseFloat(textPx(this.portrait ? 22 : 14, 1.25)), 11.4),
          ...HUD_TEXT,
          strokeThickness: 4,
          padding: { x: 6, y: 2 },
        }),
      );
      const x = i === 0 ? ax : W - ax;
      // Deitado embaixo não há espaço sob o disco: o selo fica preso na borda de baixo dele.
      if (style === 'bottom') t.setOrigin(0.5, 1).setPosition(x, H - 4);
      else t.setOrigin(0.5, 0).setPosition(x, ay + r + 8);
      t.setX(Phaser.Math.Clamp(t.x, t.width / 2 + 6, W - t.width / 2 - 6));
    }
  }

  /** Faixa da tela onde avisos podem ficar: a câmera do mundo, sem as faixas do HUD nem os botões de toque. */
  private safeView(boss: boolean): { left: number; right: number; top: number; bottom: number } {
    const cam = this.game.cameras.main;
    const portrait = this.portrait;
    let top = portrait ? Math.max(cam.y, PORTRAIT.hudH) + 10 : this.style === 'top' ? 150 : 50;
    if (boss) top = Math.max(top, this.bossY + (portrait ? 72 : 44));
    const bottom = portrait ? cam.y + cam.height - 10 : this.style === 'top' ? 510 : H - 175;
    return { left: Math.max(0, cam.x), right: Math.min(W, cam.x + cam.width), top, bottom };
  }

  /** Põe o escudinho do jogador `p` à esquerda de um texto de origem x 0.5. */
  private markBeside(m: Phaser.GameObjects.Image, t: Phaser.GameObjects.Text, p: Pi): void {
    const oy = t.originY;
    m.setTexture(markerTextures(this.scene, (p + 1) as 1 | 2, PLAYER_TINT[p]).mark)
      .setPosition(t.x - t.width / 2 - m.displayWidth / 2 - 4, t.y + (0.5 - oy) * t.height)
      .setVisible(t.visible);
  }

  private add<T extends Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T): T {
    o.setScrollFactor(0).setDepth(DEPTH.hud + 2);
    this.objs.push(o);
    return o;
  }

  /**
   * Balões de fala abertos na cena do jogo, em px da tela (o `SpeechBubble` é o único container na
   * camada `DEPTH.fx + 3`). A UIScene desenha por cima da cena do jogo, então o anel desvia deles.
   */
  private speechRects(): ScreenRect[] {
    const out: ScreenRect[] = [];
    for (const o of this.game.children?.list ?? []) {
      if (!(o instanceof Phaser.GameObjects.Container) || o.depth !== DEPTH.fx + 3 || !o.visible || o.alpha < 0.3) continue;
      const b = o.getBounds();
      const [l, t] = this.toScreen(b.left, b.top);
      const [rr, bb] = this.toScreen(b.right, b.bottom);
      out.push({ left: l, right: rr, top: t, bottom: bb });
    }
    return out;
  }

  /** Mundo → tela da UIScene (câmera principal da GameScene, com zoom e viewport). */
  private toScreen(wx: number, wy: number): [number, number, number] {
    const cam = this.game.cameras.main;
    return [cam.x + (wx - cam.worldView.x) * cam.zoom, cam.y + (wy - cam.worldView.y) * cam.zoom, cam.zoom];
  }

  update(): void {
    const s = this.game.coop?.state;
    this.g.clear();
    const visible = !!s;
    this.livesBox.setVisible(visible);
    if (!s) {
      this.waitText.setVisible(false);
      this.prompts.forEach((p) => p.setVisible(false));
      this.bossEye.setVisible(false);
      [...this.promptMarks, this.waitMark, this.eyeMark].forEach((m) => m.setVisible(false));
      return;
    }
    this.updateLives(s);
    this.updateBalloons(s);
    this.updateWait(s);
    this.updateBoss(s);
  }

  private updateLives(s: CoopState): void {
    if (s.lives === this.shownLives) return;
    const lost = this.shownLives >= 0 && s.lives < this.shownLives;
    this.shownLives = s.lives;
    this.livesText.setText(`× ${s.lives}`);
    // Última vida: o número fica vermelho para a dupla saber que é a hora de ir com calma.
    this.livesText.setColor(s.lives <= 1 ? '#ff7a6a' : s.lives <= Math.ceil(LIVES[s.diff] / 4) ? '#ffe066' : '#fff7dc');
    if (!lost) return;
    const box = this.livesBox;
    this.scene.tweens.killTweensOf(box);
    box.setScale(1.35);
    this.scene.tweens.add({ targets: box, scale: 1, duration: 360, ease: 'Back.easeOut' });
    this.livesText.setTint(0xff5a4a);
    this.scene.time.delayedCall(420, () => this.livesText.active && this.livesText.clearTint());
  }

  private updateBalloons(s: CoopState): void {
    const [life, need] = BAL[s.diff];
    const talk = s.balloons[0] || s.balloons[1] ? this.speechRects() : [];
    for (const p of [0, 1] as Pi[]) {
      const b = s.balloons[p];
      const prompt = this.prompts[p];
      if (!b) {
        prompt.setVisible(false);
        this.promptMarks[p].setVisible(false);
        continue;
      }
      const [bx, by, z] = this.toScreen(b.x, b.y);
      const r = 40 * Math.max(0.8, z);
      const mate = (1 - p) as Pi;
      const key = attackKey(this.game.devices[mate]);
      const show = mateUp(s, mate) && !!key && b.revive / need < 1;
      if (show) prompt.setText(b.revive > 0 ? trf('SEGURE {0}...', key) : trf('{0}: SEGURE {1}', tr(NAME[mate]).toUpperCase(), key));
      // Anel e aviso dentro da tela: fora da câmera, o anel vai para a borda com uma seta para o balão.
      const mw = this.promptMarks[p].displayWidth + 4;
      const spot = balloonSpot(bx, by, r, prompt.width + mw * 2, prompt.height, this.safeView(!!s.boss), talk);
      const [x, y] = [spot.cx, spot.cy];
      if (spot.edge) this.arrow(x + spot.edge * (r + 18), y, spot.edge, PLAYER_TINT[p]);
      // Aro do tempo (cor do dono) e aro do reanimar (amarelo, de quem salva), em quadradinhos de pixel.
      const t = Phaser.Math.Clamp(b.left / life, 0, 1);
      const k = Phaser.Math.Clamp(b.revive / need, 0, 1);
      // Últimos 2 s: o aro do tempo pisca (troca de cor, não de alfa).
      const blink = b.left < 120 && Math.floor(b.left / 8) % 2 === 0;
      this.ring(x, y, r + 5, 24, 6, t, blink ? RING_OFF : PLAYER_TINT[p], PLAYER_TINT[p], true);
      if (k > 0) this.ring(x, y, r - 8, 16, 8, k, 0xffe066, 0xd8a530, false);
      prompt.setPosition(spot.tx + mw / 2, spot.ty).setVisible(show);
      this.markBeside(this.promptMarks[p], prompt, mate);
    }
  }

  /** Seta em degraus (quadradinhos de 4 px) apontando para `dir`, com contorno INK. */
  private arrow(x: number, y: number, dir: -1 | 1, color: number): void {
    const cell = 4;
    for (const [c, pad] of [[INK, 2], [color, 0]] as const)
      for (let i = 0; i < 5; i++) {
        const hh = (4 - i) * cell + cell / 2;
        const cx = Math.round(x + dir * i * cell - cell / 2);
        this.g.fillStyle(c, 1).fillRect(cx - pad, Math.round(y - hh) - pad, cell + pad * 2, Math.round(hh * 2) + pad * 2);
      }
  }

  /**
   * Anel em degraus: `n` quadradinhos de `size` px em volta de (x, y), do alto no sentido horário. Os `f·n`
   * primeiros acesos em `on` (sombra de 2 px embaixo/direita em `shade`, se diferente); `framed` dá o
   * contorno INK de 2 px e mostra os apagados em RING_OFF (sem `framed`, os apagados não aparecem).
   */
  private ring(x: number, y: number, r: number, n: number, size: number, f: number, on: number, shade: number, framed: boolean): void {
    const lit = Math.round(f * n);
    const h = size / 2;
    for (let i = 0; i < n; i++) {
      if (!framed && i >= lit) break;
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const qx = Math.round(x + Math.cos(a) * r - h);
      const qy = Math.round(y + Math.sin(a) * r - h);
      const c = i < lit ? on : RING_OFF;
      if (framed) this.g.fillStyle(INK, 1).fillRect(qx - 2, qy - 2, size + 4, size + 4);
      else this.g.fillStyle(PX_INK, 1).fillRect(qx - 1, qy - 1, size + 2, size + 2);
      this.g.fillStyle(c, 1).fillRect(qx, qy, size, size);
      if (i < lit && shade !== on && c === on) this.g.fillStyle(shade, 1).fillRect(qx + 2, qy + size - 2, size - 2, 2).fillRect(qx + size - 2, qy + 2, 2, size - 2);
    }
  }

  private updateWait(s: CoopState): void {
    const late = s.cam.waitFor;
    if (late === undefined || s.cam.pull <= 0) {
      this.waitText.setVisible(false);
      this.waitMark.setVisible(false);
      return;
    }
    const secs = Math.max(1, Math.ceil(s.cam.pull / 60));
    this.waitText
      .setY(this.waitY + (s.boss ? this.waitBossDy : 0))
      .setText(trf('Esperando {0}... {1}', tr(NAME[late]), secs))
      .setVisible(true);
    this.markBeside(this.waitMark, this.waitText, late);
    // Barrinha embaixo do aviso: quanto falta para puxar.
    const w = Math.max(160, this.waitText.width - 24);
    const y = this.waitText.y + this.waitText.height / 2 + 8;
    const f = Phaser.Math.Clamp(s.cam.pull / PULL_F, 0, 1);
    this.g.fillStyle(INK, 0.8).fillRoundedRect(W / 2 - w / 2 - 3, y - 3, w + 6, 12, 5);
    this.g.fillStyle(PLAYER_TINT[late], 1).fillRoundedRect(W / 2 - w / 2, y, w * f, 6, 3);
  }

  private updateBoss(s: CoopState): void {
    const b = s.boss;
    // Troll vencido: não vigia mais ninguém.
    const fight = !!b && b.hp > 0;
    this.bossEye.setVisible(fight);
    // Deitado com toque (HUD no alto): as vidas saem de baixo da barra do chefe e vão para baixo do "De olho em...".
    // Em pé, o título do chefe encosta nelas: vão para a direita do "De olho em...".
    if (this.style === 'top') this.livesBox.setY(b ? 220 : this.livesY);
    else if (this.style === 'portrait') this.livesBox.setPosition(b ? 1040 : W / 2 - 45, b ? this.bossY + this.bossEye.height / 2 : this.livesY);
    if (!fight) {
      this.eyeMark.setVisible(false);
      return;
    }
    const target = b.target;
    const eye = b.stun <= 0 && b.turning <= 0;
    this.bossEye.setText(b.stun > 0 ? tr('ATORDOADO! Batam agora!') : b.turning > 0 ? tr('Virando...') : trf('De olho em {0}', tr(NAME[target])));
    // Quem o troll mira: o escudinho P1/P2 ao lado (a cor fica no ícone; o texto, creme, lê em qualquer céu).
    this.markBeside(this.eyeMark, this.bossEye, target);
    this.eyeMark.setVisible(eye);
  }

  /**
   * Eventos do coop que viram efeito na interface (opcional: o diretor pode repassar os eventos de
   * coopStep). Só visual: nada aqui muda o estado.
   */
  onEvent(ev: CoopEvent): void {
    if (ev.k === 'passDenied' && DENY[ev.why]) this.pop(ev.p, DENY[ev.why], '#ff9f8a');
    else if (ev.k === 'passCatch' && ev.perfect) this.pop(ev.to, 'NA MOSCA!', '#ffe066');
    else if (ev.k === 'revive') this.pop(ev.owner, 'DE PÉ!', PLAYER_HEX[ev.by]);
  }

  private pop(p: Pi, text: string, color: string): void {
    const f = this.game.players[p];
    if (!f) return;
    const [x, y] = this.toScreen(f.x, f.y);
    const t = this.scene.add
      .text(x, y - (this.portrait ? 120 : 80), text, { fontFamily: FONT, fontSize: fpx(this.portrait ? 36 : 24), color, stroke: '#10223a', strokeThickness: 7 })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 3);
    t.setX(Phaser.Math.Clamp(x, t.width / 2 + 12, W - t.width / 2 - 12));
    this.scene.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  setVisible(v: boolean): void {
    for (const o of this.objs) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(v);
  }

  destroy(): void {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
  }
}
