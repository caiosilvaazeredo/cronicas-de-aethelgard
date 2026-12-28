import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { sfx } from '../settings';
import { shotKind } from './art';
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
  /** Tropa de roteiro (scripts.ts); sem isto, movimento antigo (gerador e ajudantes do chefe). */
  plan?: Plan;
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
  lost: boolean;
}

const WARN_TINT = 0xff5c5c;
/** Raio de quem ainda não apareceu: tiro nenhum acerta. */
const OFF = -200;

/** Ondas de inimigos do voo: roteiro da fase (ou sorteado pela semente), entrada e movimento. */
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
    private o: { width: number; seed?: string; density?: number },
  ) {
    const script = Object.hasOwn(SCRIPTS, w.level) ? SCRIPTS[w.level] : undefined;
    if (script) this.waves = script.map((v) => ({ at: waveAt(v.t, o.width, w.halfView), spawn: () => this.call(v) }));
    else this.planWaves();
  }

  /** Roteiro das ondas ao longo da fase (fica mais apertado no fim). */
  private planWaves(): void {
    const rng = new Phaser.Math.RandomDataGenerator([this.o.seed ?? 'skullshift-night-flight']);
    const dens = this.o.density ?? 1;
    const end = this.o.width - 900;
    // A primeira onda só entra depois da dica (≈5 s de rolagem): antes ela já nascia na tela.
    let at = 1280 + SCROLL * 5.5;
    let k = 0;
    while (at < end) {
      const level = at / end;
      const kind = k % 5;
      const y0 = rng.between(this.w.top + 80, this.w.bottom - 80);
      const more = this.w.hard ? 2 : 0;
      if (kind === 0) this.waves.push({ at, spawn: () => this.line('bat', 3 + more + Math.round(level * 2), y0) });
      else if (kind === 1) this.waves.push({ at, spawn: () => (this.vee(y0), this.w.hard && this.line('imp', 2, y0 > 300 ? y0 - 160 : y0 + 160)) });
      else if (kind === 2) this.waves.push({ at, spawn: () => (this.pair('bee'), this.w.hard && this.spawn('bee', this.w.right + 60, (this.w.top + this.w.bottom) / 2, 600)) });
      else if (kind === 3) this.waves.push({ at, spawn: () => this.line('imp', 2 + more + Math.round(level * 2), y0) });
      else this.waves.push({ at, spawn: () => (this.pair('bee'), this.line('bat', 3 + more, y0)) });
      at += ((rng.between(380, 520) - level * 120) * (this.w.hard ? 0.72 : 1)) / dens;
      k++;
    }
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
    const g: Group = { foes: [], due: team.length, down: 0, lost: false };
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
    this.foes.push(f);
    return f;
  }

  line(kind: Foe['kind'], n: number, y: number): void {
    for (let i = 0; i < n; i++) this.spawn(kind, this.w.right + 60, y, i * 280);
  }
  private vee(y: number): void {
    for (let i = 0; i < 5; i++) this.spawn('bat', this.w.right + 60 + Math.abs(i - 2) * 60, y + (i - 2) * 60);
  }
  private pair(kind: Foe['kind']): void {
    const t = this.w.top + 90;
    const b = this.w.bottom - 90;
    this.spawn(kind, this.w.right + 60, t);
    this.spawn(kind, this.w.right + 60, b, 300);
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
    if (f.sprite.x < this.w.left - 120 || f.sprite.y < -90 || f.sprite.y > 760) this.leave(f);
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
    for (const da of gun.fan) this.w.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, shotKind(this.w.enemy === 'bee' ? 0xffd36b : 0xff6a7a));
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
      sfx('select', 1.6);
    }
  }

  private leave(f: Foe): void {
    f.hp = -1;
    for (const g of this.groups) if (g.foes.includes(f)) g.lost = true;
  }

  /** Quedas da formação: cada uma sobe um tom; a formação inteira rende a recompensa. */
  private score(): void {
    for (const g of this.groups) {
      for (const f of g.foes) {
        if (f.hp > 0) continue;
        g.down++;
        if (g.lost) continue;
        if (g.due > 0 || g.foes.some((o) => o.hp > 0) || !this.w.playerAlive) sfx('select', 0.8 + 0.1 * g.down);
        else {
          sfx('coin');
          this.w.popText(Math.max(this.w.left + 120, Math.min(this.w.right - 120, f.sprite.x)), f.sprite.y - 50, 'ESQUADRÃO!', '#ffe066');
          this.onSquad?.(f.sprite.x, f.sprite.y);
          break;
        }
      }
      g.foes = g.foes.filter((f) => f.hp > 0);
    }
    this.groups = this.groups.filter((g) => !g.lost && (g.due > 0 || g.foes.length > 0));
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
            this.w.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, shotKind(this.w.enemy === 'bee' ? 0xffd36b : 0xff6a7a));
          }
        }
      }
      if (f.sprite.x < this.w.left - 120) f.hp = -1;
    }
  }
}
