import Phaser from 'phaser';
import { BODY_FONT, DEPTH, FONT, H, PORTRAIT, W } from '../config';
import type { DeviceId } from '../game/controls';
import { BAL, LIVES, PULL_F, type CoopEvent, type CoopState, type Pi } from '../game/coop';
import { COOP_SPEAKER_NAME } from '../data/coop';
import { tr, trf } from '../i18n';
import { PLAYER_HEX, PLAYER_TINT } from './devices';

/**
 * HUD da dupla no modo coop (ARQUITETURA §7). Fica por cima do Hud de sempre (que continua com os
 * avatares e os pontos dos cenários) e só LÊ `game.coop.state` a cada quadro — não guarda regra
 * nenhuma, então serve igual no local e no online.
 *
 *   - vidas da dupla: dois ossos cruzados + "× 8" no meio (pula e pisca vermelho ao perder uma)
 *   - anel de reanimar sobre cada osso-balão: aro fino = tempo até estourar, aro grosso = quanto
 *     o parceiro já segurou ATAQUE (BAL[diff][1] quadros), e o aviso "SEGURE F" na cor de quem salva
 *   - faixa de espera da câmera: "Esperando Bolota... 3" (s.cam.pull)
 *   - barra do Troll do Vau em 3 partes, com de quem ele está de olho (só na arena)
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
const BONE_SHADE = 0xc8bca4;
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
  private bossName: Phaser.GameObjects.Text;
  private bossEye: Phaser.GameObjects.Text;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private portrait: boolean;
  private livesY: number;
  private bossY: number;
  private waitY: number;

  constructor(
    private scene: Phaser.Scene,
    private game: CoopHudGame,
    style: CoopHudStyle,
  ) {
    this.portrait = style === 'portrait' || style === 'split';
    const pad = this.portrait ? PORTRAIT.topPad : 0;
    // Deitado: entre os dois avatares (embaixo) ou logo abaixo dos pontos (toque, HUD no alto).
    // Em pé: abaixo do MENU, ainda na faixa do HUD.
    this.livesY = style === 'bottom' ? H - 96 : style === 'top' ? 74 : 205 + pad;
    this.bossY = style === 'top' ? 128 : this.portrait ? PORTRAIT.hudH + 46 : 84;
    // Abaixo da barra do troll (quando houver), no alto do mundo.
    this.waitY = this.portrait ? PORTRAIT.hudH + 130 : style === 'top' ? 200 : 152;
    const fs = this.portrait ? 1.5 : 1;

    this.g = this.add(scene.add.graphics());
    const icon = scene.add.graphics();
    this.drawBones(icon, 0, 0, 22 * fs);
    this.livesText = scene.add
      .text(30 * fs, 0, '', { fontFamily: FONT, fontSize: `${Math.round(34 * fs)}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 8 })
      .setOrigin(0, 0.5);
    const plate = scene.add.graphics();
    plate.fillStyle(INK, 0.85).fillRoundedRect(-36 * fs, -28 * fs, 132 * fs, 56 * fs, 16 * fs);
    plate.lineStyle(3, BONE, 0.7).strokeRoundedRect(-36 * fs, -28 * fs, 132 * fs, 56 * fs, 16 * fs);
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
    this.bossName = this.add(
      scene.add
        .text(W / 2, this.bossY - (this.portrait ? 34 : 24), 'TROLL DO VAU', { fontFamily: FONT, fontSize: this.portrait ? '34px' : '22px', color: '#c8e6a0', stroke: '#10223a', strokeThickness: 7 })
        .setOrigin(0.5, 1)
        .setVisible(false),
    );
    this.bossEye = this.add(
      scene.add
        .text(W / 2, this.bossY + (this.portrait ? 34 : 22), '', { fontFamily: BODY_FONT, fontSize: this.portrait ? '26px' : '16px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 5 })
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

  /** Dois ossos cruzados (o laço da dupla), desenhados em pixel grosso como o resto da interface. */
  private drawBones(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
    const bone = (ang: number, tint: number) => {
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const ex = c * r * 0.8;
      const ey = s * r * 0.8;
      g.lineStyle(r * 0.42 + 6, INK, 1).lineBetween(x - ex, y - ey, x + ex, y + ey);
      for (const k of [-1, 1]) {
        const bx = x + k * ex;
        const by = y + k * ey;
        // Duas bolinhas em cada ponta, viradas para os lados do osso.
        g.fillStyle(INK, 1).fillCircle(bx - s * r * 0.2, by + c * r * 0.2, r * 0.3 + 3).fillCircle(bx + s * r * 0.2, by - c * r * 0.2, r * 0.3 + 3);
      }
      g.lineStyle(r * 0.42, tint, 1).lineBetween(x - ex, y - ey, x + ex, y + ey);
      for (const k of [-1, 1]) {
        const bx = x + k * ex;
        const by = y + k * ey;
        g.fillStyle(tint, 1).fillCircle(bx - s * r * 0.2, by + c * r * 0.2, r * 0.3).fillCircle(bx + s * r * 0.2, by - c * r * 0.2, r * 0.3);
      }
    };
    bone(Math.PI / 4, BONE_SHADE);
    bone(-Math.PI / 4, BONE);
    // Fitinhas nas cores da dupla amarrando o meio.
    g.fillStyle(PLAYER_TINT[0], 1).fillRect(x - r * 0.28, y - r * 0.14, r * 0.28, r * 0.28);
    g.fillStyle(PLAYER_TINT[1], 1).fillRect(x, y - r * 0.14, r * 0.28, r * 0.28);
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
      this.bossName.setVisible(false);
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
      // Fundo escuro, aro do tempo (cor do dono) e aro do reanimar (amarelo, de quem salva).
      const t = Phaser.Math.Clamp(b.left / life, 0, 1);
      const k = Phaser.Math.Clamp(b.revive / need, 0, 1);
      const top = -Math.PI / 2;
      this.g.lineStyle(14, INK, 0.55).strokeCircle(x, y, r);
      // Últimos 2 s: o aro do tempo pisca.
      const blink = b.left < 120 && Math.floor(b.left / 8) % 2 === 0;
      this.g.lineStyle(5, PLAYER_TINT[p], blink ? 0.35 : 1).beginPath().arc(x, y, r + 5, top, top + t * Math.PI * 2, false).strokePath();
      if (k > 0) this.g.lineStyle(10, 0xffe066, 1).beginPath().arc(x, y, r - 4, top, top + k * Math.PI * 2, false).strokePath();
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

  private updateWait(s: CoopState): void {
    const late = s.cam.waitFor;
    if (late === undefined || s.cam.pull <= 0) {
      this.waitText.setVisible(false);
      return;
    }
    const secs = Math.max(1, Math.ceil(s.cam.pull / 60));
    this.waitText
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
    this.bossName.setVisible(!!b);
    this.bossEye.setVisible(!!b);
    if (!b) return;
    const w = this.portrait ? 900 : 560;
    const h = this.portrait ? 30 : 20;
    const x0 = W / 2 - w / 2;
    const y0 = this.bossY - h / 2;
    const f = Phaser.Math.Clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
    this.g.fillStyle(INK, 0.9).fillRoundedRect(x0 - 5, y0 - 5, w + 10, h + 10, 8);
    this.g.fillStyle(0x3a2a2a, 1).fillRect(x0, y0, w, h);
    this.g.fillStyle(b.stun > 0 ? 0xffe066 : 0x8fcf5a, 1).fillRect(x0, y0, w * f, h);
    this.g.fillStyle(0xffffff, 0.25).fillRect(x0, y0, w * f, h * 0.35);
    // As 3 partes da barra (cada parte que cai traz falas novas).
    for (const k of [1, 2]) this.g.fillStyle(INK, 1).fillRect(x0 + (w * k) / 3 - 2, y0 - 3, 4, h + 6);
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
