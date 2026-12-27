import Phaser from 'phaser';
import { BODY_FONT, DEPTH, FONT, H, PORTRAIT, W } from '../config';
import type { DeviceId } from '../game/controls';
import { BAL, LIVES, PULL_F, type CoopEvent, type CoopState, type Pi } from '../game/coop';
import { COOP_SPEAKER_NAME } from '../data/coop';
import { tr, trf } from '../i18n';
import { PLAYER_HEX, PLAYER_TINT } from './devices';
import { Px } from './pixelart';
import { makeCoopArt } from '../game/coopart';

/**
 * HUD da dupla no modo coop (ARQUITETURA §7). Fica por cima do Hud de sempre (que continua com os
 * avatares e os pontos dos cenários) e só LÊ `game.coop.state` a cada quadro — não guarda regra
 * nenhuma, então serve igual no local e no online.
 *
 *   - vidas da dupla: dois ossos cruzados + "× 8" no meio (pula e pisca vermelho ao perder uma)
 *   - anel de reanimar sobre cada osso-balão: aro fino = tempo até estourar, aro grosso = quanto
 *     o parceiro já segurou ATAQUE (BAL[diff][1] quadros), e o aviso "SEGURE F" na cor de quem salva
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
}

/** Tecla de ATAQUE para o aviso de reanimar. */
const ATTACK_LABEL: Record<DeviceId, string> = {
  'kb-full': 'F',
  'kb-left': 'F',
  'kb-right': 'ENTER',
  pad0: 'ATAQUE',
  pad1: 'ATAQUE',
  touch: 'ATAQUE',
  gesture: 'ATAQUE',
  cpu: '',
};

const NAME: [string, string] = [COOP_SPEAKER_NAME.pico, COOP_SPEAKER_NAME.bolota];
const INK = 0x10223a;
const BONE = 0xfff7dc;
/** Contorno da arte em pixel (o mesmo dos sprites). */
const PX_INK = 0x1d1a2b;
/** Quadradinho apagado do anel do balão. */
const RING_OFF = 0x445566;
/** Tons (luz, base, sombra) das fitinhas da dupla: Pico azul, Bolota vermelho. */
const KNOT: [[number, number, number], [number, number, number]] = [
  [0x6fb4ff, 0x2f86e0, 0x1f4f99],
  [0xff8a6e, 0xe5463a, 0x8f2430],
];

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
    const [l, b, d] = KNOT[i];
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

export class CoopHud {
  private g: Phaser.GameObjects.Graphics;
  private livesBox: Phaser.GameObjects.Container;
  private livesText: Phaser.GameObjects.Text;
  private shownLives = -1;
  private waitText: Phaser.GameObjects.Text;
  private prompts: [Phaser.GameObjects.Text, Phaser.GameObjects.Text];
  private bossEye: Phaser.GameObjects.Text;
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
    this.livesY = style === 'bottom' ? H - 96 : style === 'top' ? 74 : 205 + pad;
    // "De olho em..." embaixo da barra do chefe da UIScene (showBossBar: y 88 deitado, topPad + hudH + 56
    // em pé; gomos + marcas I/II/III ocupam ~52 px deitado e ~70 px em pé).
    this.bossY = this.portrait ? PORTRAIT.topPad + PORTRAIT.hudH + 136 : 146;
    // No alto do mundo; com o chefe na tela, desce para baixo do "De olho em...".
    this.waitY = this.portrait ? PORTRAIT.hudH + 130 : style === 'top' ? 200 : 152;
    this.waitBossDy = this.portrait ? 110 : style === 'top' ? 90 : 60;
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
          fontSize: this.portrait ? '44px' : '30px',
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: 8,
          backgroundColor: '#10223a99',
          padding: { x: 18, y: 6 },
        })
        .setOrigin(0.5)
        .setVisible(false),
    );
    const prompt = () =>
      this.add(
        scene.add
          .text(0, 0, '', { fontFamily: FONT, fontSize: this.portrait ? '30px' : '20px', color: '#ffe066', stroke: '#10223a', strokeThickness: 6, align: 'center' })
          .setOrigin(0.5, 1)
          .setVisible(false),
      );
    this.prompts = [prompt(), prompt()];
    this.bossEye = this.add(
      scene.add
        .text(W / 2, this.bossY, '', { fontFamily: BODY_FONT, fontSize: this.portrait ? '26px' : '16px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 5 })
        .setOrigin(0.5, 0)
        .setVisible(false),
    );
    this.update();
  }

  private add<T extends Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T): T {
    o.setScrollFactor(0).setDepth(DEPTH.hud + 2);
    this.objs.push(o);
    return o;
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
    for (const p of [0, 1] as Pi[]) {
      const b = s.balloons[p];
      const prompt = this.prompts[p];
      if (!b) {
        prompt.setVisible(false);
        continue;
      }
      const [x, y, z] = this.toScreen(b.x, b.y);
      const r = 40 * Math.max(0.8, z);
      const mate = (1 - p) as Pi;
      const mateUp = !s.balloons[mate] && s.respawn[mate] === 0;
      // Aro do tempo (cor do dono) e aro do reanimar (amarelo, de quem salva), em quadradinhos de pixel.
      const t = Phaser.Math.Clamp(b.left / life, 0, 1);
      const k = Phaser.Math.Clamp(b.revive / need, 0, 1);
      // Últimos 2 s: o aro do tempo pisca (troca de cor, não de alfa).
      const blink = b.left < 120 && Math.floor(b.left / 8) % 2 === 0;
      this.ring(x, y, r + 5, 24, 6, t, blink ? RING_OFF : PLAYER_TINT[p], PLAYER_TINT[p], true);
      if (k > 0) this.ring(x, y, r - 8, 16, 8, k, 0xffe066, 0xd8a530, false);
      const raw = ATTACK_LABEL[this.game.devices[mate] ?? 'cpu'];
      const key = raw ? tr(raw) : raw;
      if (mateUp && key && k < 1) {
        prompt
          .setText(k > 0 ? trf('SEGURE {0}...', key) : trf('{0}: SEGURE {1}', tr(NAME[mate]).toUpperCase(), key))
          .setColor(PLAYER_HEX[mate])
          .setPosition(x, y - r - 12)
          .setVisible(true);
      } else prompt.setVisible(false);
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
      return;
    }
    const secs = Math.max(1, Math.ceil(s.cam.pull / 60));
    this.waitText
      .setY(this.waitY + (s.boss ? this.waitBossDy : 0))
      .setText(trf('Esperando {0}... {1}', tr(NAME[late]), secs))
      .setColor(PLAYER_HEX[late])
      .setVisible(true);
    // Barrinha embaixo do aviso: quanto falta para puxar.
    const w = Math.max(160, this.waitText.width - 24);
    const y = this.waitText.y + this.waitText.height / 2 + 8;
    const f = Phaser.Math.Clamp(s.cam.pull / PULL_F, 0, 1);
    this.g.fillStyle(INK, 0.8).fillRoundedRect(W / 2 - w / 2 - 3, y - 3, w + 6, 12, 5);
    this.g.fillStyle(PLAYER_TINT[late], 1).fillRoundedRect(W / 2 - w / 2, y, w * f, 6, 3);
  }

  private updateBoss(s: CoopState): void {
    const b = s.boss;
    this.bossEye.setVisible(!!b);
    // Deitado com toque (HUD no alto): as vidas saem de baixo da barra do chefe e vão para baixo do "De olho em...".
    if (this.style === 'top') this.livesBox.setY(b ? 204 : this.livesY);
    if (!b) return;
    const target = b.target;
    this.bossEye
      .setText(b.stun > 0 ? tr('ATORDOADO! Batam agora!') : b.turning > 0 ? tr('Virando...') : trf('De olho em {0}', tr(NAME[target])))
      .setColor(b.stun > 0 ? '#ffe066' : b.turning > 0 ? '#fff7dc' : PLAYER_HEX[target]);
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
      .text(x, y - (this.portrait ? 120 : 80), text, { fontFamily: FONT, fontSize: this.portrait ? '36px' : '24px', color, stroke: '#10223a', strokeThickness: 7 })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 3);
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
