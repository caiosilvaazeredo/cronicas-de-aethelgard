import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { warnSfx } from '../boss';
import { sfx } from '../settings';
import { makeFlightArt, shotKind, type ShotKind } from './art';
import { SCRIPTS, diveAt, gunOf, members, stopAt, sway, troopHp, waveAt, type Member, type Troop, type Wave } from './scripts';
import { semSombra } from './ridersheets';
import { SCROLL, type FlightWorld } from './world';

export interface Foe {
  sprite: Phaser.GameObjects.Sprite;
  kind: 'bat' | 'bee' | 'imp';
  hp: number;
  t: number;
  baseY: number;
  vx: number;
  shootAt: number;
  r: number;
  /** Cor própria (volta depois do clarão do acerto). */
  tint?: number;
  /** Tropa de roteiro (scripts.ts); sem isto, movimento antigo (ajudantes do chefe). */
  plan?: Plan;
  /** Tiro que o atirador traz na frente, à vista: de longe já se sabe quem atira. */
  ammo?: Phaser.GameObjects.Image;
}

interface Plan {
  m: Member;
  /** Ponto-guia: x a partir da borda direita da tela e altura. */
  gx: number;
  gy: number;
  /** Raio de acerto, só depois de aparecer na tela. */
  r: number;
  /** Quem ele acompanha (roda e cauda). */
  host?: Foe;
  /** Próxima salva (s desde a entrada). */
  shot: number;
  warn: boolean;
  /** Mergulho: instante do aviso e, depois, a velocidade da descida. */
  stopped?: number;
  dive?: { x: number; y: number };
  /** Para que lado o atirador vai embora. */
  exit?: 1 | -1;
}

/** Formação em jogo: conta as quedas para o som em escada e a recompensa. */
interface Group {
  foes: Foe[];
  /** Quantos ainda vão entrar. */
  due: number;
  down: number;
  total: number;
  paid?: boolean;
}

const WARN_TINT = 0xff5c5c;
/** Raio de quem ainda não apareceu: tiro nenhum acerta. */
const OFF = -200;
/** Vida de quem foi embora sem cair. */
const GONE = -99;

/** Ondas de inimigos do voo: roteiro da fase, entrada e movimento. */
export class FlightSquad {
  foes: Foe[] = [];
  waves: Array<{ at: number; spawn: () => void }> = [];
  /** Esquadrão inteiro derrubado (o voo dá a recompensa). */
  onSquad?: (x: number, y: number) => void;
  /** Quem já foi chamado e ainda não entrou. */
  private due: Array<{ wait: number; go: () => void }> = [];
  private groups: Group[] = [];

  constructor(
    private w: FlightWorld,
    width: number,
  ) {
    this.waves = (SCRIPTS[w.level] ?? SCRIPTS.plane).map((v) => ({ at: waveAt(v.t, width, w.halfView), spawn: () => this.call(v) }));
  }

  /** Desenho do inimigo: 'bat' = voador, 'bee' = atirador (os dois do reino inimigo), 'imp' = diabrete. */
  private body(kind: Foe['kind'], x: number, y: number, scale: number): { sprite: Phaser.GameObjects.Sprite; tint?: number } {
    const s = this.w.scene;
    const ember = this.w.ember && this.w.enemy === 'bee' ? 'bee_ember_idle' : '';
    const key = kind === 'imp' ? 'imp_idle' : ember && s.textures.exists(ember) && s.anims.exists(ember) ? ember : `${this.w.enemy}_idle`;
    // No céu ninguém tem sombra de chão.
    const sky = semSombra(s, key);
    const sprite = s.add.sprite(x, y, sky).setScale(scale).setFlipX(true).setDepth(DEPTH.fighters).play(sky);
    let tint: number | undefined;
    if (kind === 'bee' && key !== 'bee_ember_idle') tint = this.w.enemy === 'bee' ? 0xffe0a0 : 0xffb0b0;
    // Céu de Brasa contra os morcegos: não há folha da brasa para eles, então a cor diz.
    else if (kind === 'bat' && this.w.ember && this.w.enemy === 'bat') tint = 0xff9a7a;
    if (tint !== undefined) sprite.setTint(tint);
    return { sprite, tint };
  }

  private spawn(kind: Foe['kind'], x: number, y: number, delay = 0): void {
    // x fica preso ao mundo na hora da chamada, como sempre foi nesta tropa.
    this.due.push({
      wait: delay / 1000,
      go: () => {
        const { sprite, tint } = this.body(kind, x, y, kind === 'bee' ? 0.95 : kind === 'bat' ? 0.8 : 0.75);
        const hp = (kind === 'bee' ? 3 : 1) + (this.w.hard ? 1 : 0);
        this.foes.push({ tint, sprite, kind, hp, t: 0, baseY: y, vx: kind === 'bee' ? -SCROLL * 0.2 : kind === 'imp' ? -260 : -200, shootAt: this.w.scene.time.now + 900, r: kind === 'bee' ? 40 : 28 });
      },
    });
  }

  /** Chama uma onda do roteiro. */
  private call(v: Wave): void {
    const team = members(v, this.w.pact, this.w.halfView);
    // Só formação de verdade conta como esquadrão (o anfitrião entra na conta).
    const g: Group = { foes: [], due: team.length, down: 0, total: team.length };
    if (team.length >= 3) this.groups.push(g);
    let host: Foe | undefined;
    for (const m of team) {
      this.due.push({
        wait: m.delay,
        go: () => {
          const f = this.enlist(m, v, m.hosted ? host : undefined);
          if (!m.hosted) host ??= f;
          g.foes.push(f);
          g.due--;
        },
      });
    }
  }

  private enlist(m: Member, v: Wave, host?: Foe): Foe {
    const LOOK: Record<Troop, [Foe['kind'], number, number]> = { V: ['bat', 0.8, 28], D: ['imp', 0.75, 28], A: ['bee', 0.95, 40], C: ['bee', 1.3, 52] };
    const [kind, scale, r] = LOOK[m.who];
    const { sprite, tint } = this.body(kind, this.w.right + m.x, m.y, scale);
    // Cada um bate as asas no seu tempo.
    sprite.anims?.setProgress((this.foes.length % 5) / 5);
    const gun = gunOf(m.who, this.w.pact, this.w.level);
    const f: Foe = {
      tint, sprite, kind, r: OFF, t: 0, baseY: m.y, vx: m.vx, shootAt: 0,
      hp: troopHp(m.who, this.w.pact, this.w.level, m.who === v.who ? v.hp : undefined),
      plan: { m, gx: m.x, gy: m.y, r, host, shot: gun?.first ?? 0, warn: false },
    };
    if (gun) {
      makeFlightArt(this.w.scene);
      f.ammo = this.w.scene.add.image(sprite.x, sprite.y, `${this.shot}0`).setDepth(DEPTH.fighters + 0.2).setVisible(false);
      if (this.shot !== 'bloodorb') f.ammo.setRotation(Math.PI);
      sprite.once('destroy', () => f.ammo?.destroy());
    }
    this.foes.push(f);
    return f;
  }

  /** Tiro da tropa: no céu de brasa é o frio (o quente some no laranja). */
  private get shot(): ShotKind {
    return this.w.ember ? 'coldbolt' : shotKind(this.w.enemy === 'bee' ? 0xffd36b : 0xff6a7a);
  }

  line(kind: Foe['kind'], n: number, y: number): void {
    for (let i = 0; i < n; i++) this.spawn(kind, this.w.right + 60, y, i * 280);
  }

  /** Move um inimigo de roteiro (contas em coordenadas da tela: a câmera parada não muda o passo). */
  private march(f: Foe, p: Plan, dt: number): void {
    const { m } = p;
    const path = m.path;
    if (path.k === 'para') this.guard(f, p, dt, path.stay);
    else if (path.k === 'mergulho') this.plunge(f, p, dt);
    else if (p.host && p.host.hp > 0 && !p.host.plan?.exit) {
      p.gx = p.host.sprite.x - this.w.right;
      // A cauda da pipa refaz o caminho da cabeça; a roda gira em volta de onde ela está.
      if (path.k === 'giro') p.gy = p.host.sprite.y;
    } else p.gx += m.vx * dt;
    const o = sway(path, f.t);
    f.sprite.setPosition(this.w.right + p.gx + o.x, p.gy + o.y);
    // Fora da tela ninguém é acertado: a formação sempre chega a ser vista.
    f.r = f.sprite.x < this.w.right - 10 ? p.r : OFF;
    this.carry(f, p);
    if (f.sprite.x < this.w.left - 120 || f.sprite.y < -90 || f.sprite.y > 760) this.leave(f);
  }

  /** O tiro armado na frente do atirador: pequeno em repouso, cresce no aviso e some logo depois da salva. */
  private carry(f: Foe, p: Plan): void {
    if (!f.ammo) return;
    const gun = gunOf(p.m.who, this.w.pact, this.w.level)!;
    const left = p.shot - f.t;
    const big = p.m.who === 'C' ? 1.4 : 1;
    f.ammo
      .setVisible(p.exit === undefined && left < gun.every - 0.35)
      .setPosition(f.sprite.x - p.r - 4, f.sprite.y + 4)
      .setTexture(`${this.shot}${Math.floor(f.t * (p.warn ? 14 : 5)) % 2}`)
      .setScale(p.warn ? big * (1 + 0.6 * (1 - Math.max(0, left) / gun.warn)) : big * 0.75);
  }

  /** Atirador e capitão: entram, param, avisam, atiram e vão embora pela borda mais perto. */
  private guard(f: Foe, p: Plan, dt: number, stay?: number): void {
    const gun = gunOf(p.m.who, this.w.pact, this.w.level)!;
    const stop = -stopAt(this.w.halfView);
    if (p.gx > stop) p.gx = Math.max(stop, p.gx + p.m.vx * dt);
    const end = stay ?? gun.stay;
    if (f.t >= end) {
      if (p.warn) this.warn(f, p, false);
      p.exit ??= p.gy < (this.w.top + this.w.bottom) / 2 ? -1 : 1;
      p.gy += p.exit * 260 * dt;
      return;
    }
    if (!p.warn && f.t >= p.shot - gun.warn && this.w.playerAlive) this.warn(f, p, true);
    if (f.t < p.shot) return;
    p.shot += gun.every;
    // Sem aviso não há tiro (o jogador acabou de voltar).
    if (!p.warn) return;
    this.warn(f, p, false);
    if (!this.w.playerAlive) return;
    const a = Math.atan2(this.w.playerY - f.sprite.y, this.w.playerX - f.sprite.x);
    for (const da of gun.fan) this.w.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, this.shot);
  }

  /** Aviso do tiro: cora e incha, sem piscar. */
  private warn(f: Foe, p: Plan, on: boolean): void {
    p.warn = on;
    const size = p.m.who === 'C' ? 1.3 : 0.95;
    f.sprite.setScale(on ? size * 1.14 : size);
    f.tint = on ? WARN_TINT : p.m.who === 'V' || p.m.who === 'D' ? undefined : this.calm(f);
    if (f.tint === undefined) f.sprite.clearTint();
    else f.sprite.setTint(f.tint);
  }
  private calm(f: Foe): number | undefined {
    return f.sprite.texture.key.startsWith('bee_ember') ? undefined : this.w.enemy === 'bee' ? 0xffe0a0 : 0xffb0b0;
  }

  /** Mergulho: para perto do jogador, mostra "!" por 0,6 s e desce reto até onde ele estava. */
  private plunge(f: Foe, p: Plan, dt: number): void {
    if (p.dive) {
      p.gx += p.dive.x * dt;
      p.gy += p.dive.y * dt;
    } else if (p.stopped !== undefined) {
      if (f.t - p.stopped < 0.6) return;
      const a = Math.atan2(Math.max(60, this.w.playerY - 14 - f.sprite.y), this.w.playerX - f.sprite.x);
      p.dive = { x: Math.cos(a) * 560, y: Math.sin(a) * 560 };
      // O desenho olha para a esquerda: inclina no rumo da descida.
      f.sprite.setRotation(a - Math.PI);
    } else {
      p.gx += p.m.vx * dt;
      if (p.gx > -60 || this.w.right + p.gx - this.w.playerX > diveAt(this.w.halfView)) return;
      p.stopped = f.t;
      this.w.popText(f.sprite.x, f.sprite.y - 50, '!', '#ff5c5c');
      warnSfx();
    }
  }

  private leave(f: Foe): void {
    f.hp = GONE;
  }

  /**
   * Quedas da formação: cada uma sobe um tom; a formação inteira rende a recompensa. Na rota da
   * abelha (um ferrão por vez contra mais gente) bastam três quartos dela.
   */
  private score(): void {
    for (const g of this.groups) {
      const need = this.w.pact === 'bee' ? Math.ceil(g.total * 0.75) : g.total;
      let last: Foe | undefined;
      for (const f of g.foes) {
        // Quem fugiu sai com -1 (ver leave): não conta como queda.
        if (f.hp > 0 || f.hp === GONE) continue;
        g.down++;
        last = f;
        if (g.down < need) sfx('pick', 0.7 + 0.08 * g.down);
      }
      g.foes = g.foes.filter((f) => f.hp > 0);
      if (!last || g.down < need || g.paid || !this.w.playerAlive) continue;
      g.paid = true;
      sfx('coin');
      this.w.popText(Math.max(this.w.left + 120, Math.min(this.w.right - 120, last.sprite.x)), last.sprite.y - 50, 'ESQUADRÃO!', '#ffe066');
      this.onSquad?.(last.sprite.x, last.sprite.y);
    }
    this.groups = this.groups.filter((g) => g.due > 0 || g.foes.length > 0);
  }

  /** Solta as ondas que a rolagem alcançou e move a tropa. */
  update(time: number, dt: number): void {
    while (this.waves.length && this.waves[0].at <= this.w.right) this.waves.shift()!.spawn();
    if (this.w.done) this.due = [];
    if (this.due.length) {
      const now = this.due.filter((d) => (d.wait -= dt) <= 0);
      this.due = this.due.filter((d) => d.wait > 0);
      for (const d of now) d.go();
      // Ainda falta gente: segura o fim da fase (que espera as ondas acabarem).
      if (this.due.length && !this.waves.length) this.waves.push({ at: 0, spawn: () => {} });
    }
    this.score();
    // Inimigos.
    for (const f of this.foes) {
      f.t += dt;
      if (f.plan) {
        this.march(f, f.plan, dt);
        continue;
      }
      if (f.kind === 'bat') {
        f.sprite.x += f.vx * dt;
        f.sprite.y = f.baseY + Math.sin(f.t * 3) * 70;
      } else if (f.kind === 'imp') {
        f.sprite.x += f.vx * dt;
        // Zigue-zague (onda triangular).
        f.sprite.y = f.baseY + 60 * (2 * Math.abs(((f.t * 1.2) % 2) - 1) - 1);
      } else {
        // Abelha: entra e para perto da borda, atirando no jogador.
        // Para em right − 360: a lua fica em x de tela W − 220 com halo de raio 90; right − 260 ainda cobria o disco.
        const stop = this.w.right - 360;
        if (f.sprite.x > stop) f.sprite.x -= 220 * dt;
        else f.sprite.x += SCROLL * dt;
        f.sprite.y = f.baseY + Math.sin(f.t * 2) * 30;
        if (time >= f.shootAt && this.w.playerAlive) {
          f.shootAt = time + (this.w.hard ? 950 : 1300);
          const a = Phaser.Math.Angle.Between(f.sprite.x, f.sprite.y, this.w.playerX, this.w.playerY);
          for (const da of this.w.hard ? [-0.22, 0, 0.22] : [0]) {
            this.w.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, this.shot);
          }
        }
      }
      if (f.sprite.x < this.w.left - 120) f.hp = -1;
    }
  }
}
