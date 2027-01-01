import Phaser from 'phaser';
import { DEPTH, FONT } from '../config';
import { Boss, highY, type BossHost } from './boss';
import type { CharId } from './characters';
import type { Fighter } from './Fighter';
import { sfx } from './settings';
import { Px } from '../ui/pixelart';
import { SPEAKER_NAME } from '../data/lore';

const INK = 0x1d1a2b;

/** Adaga, bolsa de moedas e o letreiro da "liquidação" do Mercador. */
function makeMerchantArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('mk_dagger')) return;
  const d = new Px(14, 5);
  d.rect(0, 1, 3, 3, 0x6a4022);
  d.rect(3, 0, 1, 5, 0xd8a530);
  d.rect(4, 1, 8, 3, 0xd8e0e8);
  d.rect(4, 1, 8, 1, 0xffffff);
  d.rect(12, 2, 2, 1, 0xd8e0e8);
  d.outline(INK);
  d.toTexture(scene, 'mk_dagger', 3);
  const b = new Px(12, 13);
  b.disc(6, 8, 5, 0x8a5a2b);
  b.disc(5, 7, 3, 0xa8743a);
  b.rect(4, 1, 4, 3, 0x8a5a2b);
  b.rect(3, 3, 6, 1, 0xd8a530);
  b.set(6, 9, 0xffd84a);
  b.set(7, 8, 0xffd84a);
  b.outline(INK);
  b.toTexture(scene, 'mk_pouch', 3);
}

/**
 * O Mercador (o ladrão encapuzado do Empório) mostra quem é de verdade no Tesouro dos Goblins.
 * Do tamanho do Ossian, mas rápido e traiçoeiro:
 *  0. bote com a faca (atravessa a arena; em fúria, dois ou três seguidos);
 *  1. leque de adagas alto/baixo (pule ou agache);
 *  2. bomba de fumaça: some e reaparece atrás do jogador já golpeando;
 *  3. bolsas de moedas explosivas em arco, com o lugar marcado no chão;
 *  4. assobia e chama dois Ladrões das Sombras;
 *  5. "liquidação": chuva de adagas marcada no chão.
 * Leva o golpe e muitas vezes pula para longe (difícil de encurralar).
 */
export class MerchantBoss extends Boss {
  private gang: Fighter[] = [];
  private hidden = false;

  constructor(host: BossHost) {
    super(host, 30, 'thief_idle', 1.15, 128, 192, 56, 76, 'O MERCADOR', 'Dono do Empório', 0x9a6ae0);
    makeMerchantArt(host.scene);
    // Manto roxo de mercador: não se confunde com os ladrões comuns do bando.
    this.baseTint = 0xd8b4ff;
  }

  protected get idleAnim(): string {
    return 'thief_idle';
  }
  protected get roarAnim(): string {
    return 'thief_attack';
  }
  protected patternCount(): number {
    return 6;
  }

  /** Antes de lutar: o Ossian reconhece o vendedor. */
  protected async afterIntro(): Promise<void> {
    await this.host.say?.(() => ({ x: this.player.x, y: this.player.feet - 150 }), 'O Mercador?! Então o ouro do Empório vinha daqui.', SPEAKER_NAME.skull, 0x4aa8ff);
  }

  protected async pattern(k: number, t: number): Promise<void> {
    if (this.phase2 && Math.random() < 0.45) {
      // Fúria: some na fumaça e emenda com outro ataque.
      await this.smoke(t);
      if (this.ok(t)) await (Math.random() < 0.5 ? this.lunge(t) : this.daggers(t));
      return;
    }
    if (k === 0) await this.lunge(t);
    else if (k === 1) await this.daggers(t);
    else if (k === 2) await this.smoke(t);
    else if (k === 3) await this.pouches(t);
    else if (k === 4) await this.whistle(t);
    else await this.sale(t);
  }

  /** Bote com a faca, rente ao chão, de um lado ao outro. */
  private async lunge(t: number): Promise<void> {
    const n = this.phase2 ? 3 : this.stage >= 1 ? 2 : 1;
    for (let i = 0; i < n && this.ok(t); i++) {
      this.faceToPlayer();
      this.exclaim();
      this.play('thief_run');
      await this.wait(this.phase2 ? 320 : 400);
      if (!this.ok(t)) return;
      this.replay('thief_attack');
      sfx('attack');
      this.vx = this.facing * (this.phase2 ? 900 : 760);
      const until = this.scene.time.now + 900;
      while (this.ok(t) && this.vx !== 0 && this.scene.time.now < until) await this.wait(40);
      this.vx = 0;
      this.play('thief_idle');
      await this.wait(this.phase2 ? 200 : 380);
    }
  }

  /** Leque de adagas: altas (agache) e baixas (pule), alternando. */
  private async daggers(t: number): Promise<void> {
    const s = this.scene;
    const volleys = this.phase2 ? 3 : 2;
    for (let v = 0; v < volleys && this.ok(t); v++) {
      this.faceToPlayer();
      this.replay('thief_attack');
      // A linha mostra a altura das adagas antes de elas saírem.
      const low = (v + (Math.random() < 0.5 ? 0 : 1)) % 2 === 0;
      const y = low ? this.host.floor - 20 : highY(this.host.floor, 14);
      const dir = this.facing;
      const ms = this.phase2 ? 340 : 400;
      this.warnLine(this.x + dir * 30, dir > 0 ? this.host.x1 : this.host.x0, y, ms, 14);
      await this.wait(ms);
      if (!this.ok(t)) return;
      for (let k = 0; k < 2; k++) {
        const img = s.add.image(this.x + dir * 30, y, 'mk_dagger').setFlipX(dir < 0).setDepth(DEPTH.projectiles);
        const speed = 700 + k * 120;
        this.addHazard({
          x: img.x - dir * k * 50,
          y,
          w: 36,
          h: 14,
          until: s.time.now + 3000,
          obj: img,
          step: (dt, h) => {
            h.x += dir * speed * dt;
            img.setPosition(h.x, h.y);
            if (h.x < this.host.x0 - 40 || h.x > this.host.x1 + 40) h.dead = true;
          },
        });
      }
      sfx('attack');
      await this.wait(this.phase2 ? 520 : 760);
    }
    this.play('thief_idle');
    await this.wait(300);
  }

  /** Bomba de fumaça: some, aparece atrás do jogador (aviso curto) e golpeia. */
  private async smoke(t: number): Promise<void> {
    this.dust(this.x, this.feet, 2);
    sfx('clack');
    this.hidden = true;
    this.sprite.setVisible(false);
    await this.wait(this.phase2 ? 380 : 520);
    if (!this.ok(t)) return this.reveal();
    const p = this.player;
    const side = p.facing;
    const tx = Phaser.Math.Clamp(p.x - side * 110, this.host.x0 + 60, this.host.x1 - 60);
    // Fumaça no lugar onde ele vai surgir: dá tempo de reagir.
    this.dust(tx, this.host.floor, 1.4);
    this.warnMark(tx, 360);
    await this.wait(this.phase2 ? 320 : 380);
    if (!this.ok(t)) return this.reveal();
    this.x = tx;
    this.reveal();
    this.faceToPlayer();
    this.replay('thief_attack');
    sfx('attack');
    const s = this.scene;
    const g = s.add.graphics().setDepth(DEPTH.projectiles);
    this.addHazard({
      x: this.x + this.facing * 50,
      y: this.feet - 40,
      w: 70,
      h: 60,
      until: s.time.now + 220,
      obj: g,
    });
    await this.wait(600);
    this.play('thief_idle');
  }

  private reveal(): void {
    this.hidden = false;
    if (this.sprite.active) this.sprite.setVisible(true);
  }

  /** Bolsas de moedas em arco, que estouram onde a marca vermelha avisa. */
  private async pouches(t: number): Promise<void> {
    const s = this.scene;
    this.faceToPlayer();
    this.replay('thief_attack');
    const n = this.phase2 ? 4 : 3;
    const xs: number[] = [Phaser.Math.Clamp(this.player.x, this.host.x0 + 50, this.host.x1 - 50)];
    for (let i = 1; i < n; i++) xs.push(Phaser.Math.Between(this.host.x0 + 60, this.host.x1 - 60));
    for (const x of xs) this.warnMark(x, 900);
    for (const tx of xs) {
      if (!this.ok(t)) return;
      const x0 = this.x;
      const y0 = this.feet - 60;
      const img = s.add.image(x0, y0, 'mk_pouch').setDepth(DEPTH.projectiles);
      sfx('jump');
      s.tweens.add({
        targets: img,
        x: tx,
        duration: 800,
        onUpdate: (tw) => {
          const k = tw.progress;
          img.y = Phaser.Math.Linear(y0, this.host.floor - 12, k) - Math.sin(k * Math.PI) * 220;
          img.angle += 9;
        },
        onComplete: () => {
          img.destroy();
          if (this.dying) return;
          this.boom(tx, this.host.floor - 30, 0.8);
          // Clarão da explosão (curto) e moedas voando.
          this.addHazard({ x: tx, y: this.host.floor - 34, w: 96, h: 70, until: s.time.now + 260 });
          for (let i = 0; i < 6; i++) {
            const c = s.add.image(tx, this.host.floor - 20, 'gold').setScale(0.6).setDepth(DEPTH.fx);
            s.tweens.add({ targets: c, x: tx + Phaser.Math.Between(-90, 90), y: this.host.floor - Phaser.Math.Between(60, 140), alpha: 0, duration: 600, onComplete: () => c.destroy() });
          }
        },
      });
      await this.wait(180);
    }
    await this.wait(900);
    this.play('thief_idle');
  }

  /** Assobio: chama Ladrões das Sombras (no máximo 2 vivos). */
  private async whistle(t: number): Promise<void> {
    this.gang = this.gang.filter((g) => g.alive);
    if (this.gang.length >= 2) return this.daggers(t);
    this.replay('thief_attack');
    this.note('♪');
    sfx('select');
    for (let i = 0; i < 2 && this.ok(t); i++) {
      const x = i ? this.host.x0 + 200 : this.host.x1 - 80;
      this.warnMark(x, 500);
      await this.wait(450);
      if (!this.ok(t)) return;
      this.gang.push(this.host.spawnEnemy('thief_shadow' as CharId, x, this.host.floor));
    }
    this.play('thief_idle');
    await this.wait(600);
  }

  /** "Liquidação!": adagas caindo do teto nos lugares marcados (um deles é onde o jogador está). */
  private async sale(t: number): Promise<void> {
    const s = this.scene;
    this.replay('thief_attack');
    this.note('LIQUIDAÇÃO!');
    const n = this.phase2 ? 8 : 6;
    const xs = [this.player.x];
    for (let i = 1; i < n; i++) xs.push(Phaser.Math.Between(this.host.x0 + 50, this.host.x1 - 50));
    for (const x of xs) this.warnMark(x, 800);
    await this.wait(800);
    if (!this.ok(t)) return;
    for (const x of xs) {
      const img = s.add.image(x, this.host.ceiling, 'mk_dagger').setAngle(90).setDepth(DEPTH.projectiles);
      this.addHazard({
        x,
        y: this.host.ceiling,
        w: 16,
        h: 40,
        until: s.time.now + 2000,
        obj: img,
        step: (dt, h) => {
          h.y += 820 * dt;
          img.setPosition(h.x, h.y);
          if (h.y > this.host.floor - 14) h.dead = true;
        },
      });
    }
    await this.wait(900);
    this.play('thief_idle');
  }

  /** Texto curto saindo da cabeça dele (ele não fala: é um gesto, um assobio, um anúncio). */
  private note(text: string): void {
    const tx = this.scene.add
      .text(this.x, this.feet - this.hurtH - 30, text, { fontFamily: FONT, fontSize: '26px', color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 7 })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx + 2);
    this.scene.tweens.add({ targets: tx, y: tx.y - 30, alpha: 0, delay: 500, duration: 500, onComplete: () => tx.destroy() });
  }

  /** Escondido na fumaça não leva golpe; levando, muitas vezes salta para longe. */
  protected beforeDamage(): boolean {
    return !this.hidden;
  }

  protected hit(time: number): void {
    const before = this.hp;
    super.hit(time);
    if (this.hp < before && this.hp > 0 && !this.airborne && Math.random() < (this.phase2 ? 0.55 : 0.35)) {
      const away = this.player.x < this.x ? 1 : -1;
      this.airborne = true;
      this.vy = -760;
      this.vx = away * 420;
      this.dust(this.x, this.feet, 1);
    }
  }

  protected onLand(): void {
    this.vx = 0;
  }

  protected onPlayerDied(): void {
    this.dismissMinions(this.gang);
    this.gang = [];
    this.reveal();
  }
}
