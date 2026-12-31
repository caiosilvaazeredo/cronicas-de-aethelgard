import Phaser from 'phaser';
import { playFx } from './fx';
import { DEPTH, FONT, VIEW } from '../config';
import type { DeviceId, Intent } from './controls';
import { say } from './buttons';
import { readMs, worldPx } from '../ui/fit';
import { settings, sfx } from './settings';
import { setMusicStage } from './music';
import { makeFlightArt, type ShotKind } from './flight/art';
import { FlightBoss } from './flight/boss';
import { FlightScenery } from './flight/scenery';
import { CORE_AT, FlightMount, SHIELD_AT } from './flight/mount';
import { bob } from './flight/riderpose';
import { pace } from './flight/scripts';
import { FlightSquad, type Foe } from './flight/waves';
import { SCROLL, type FlightWorld, type Shot } from './flight/world';
import { noTr } from '../i18n';
import type { BossBar } from './boss';

export { BOSS_DASH_WINDUP, shmupBossHp } from './flight/boss';

const SCREECH_MS = 6000;
const SHIELD_MS = 12000;
/** Com o chefe na tela o escudo demora mais: parado, ele não pode cobrir a luta inteira. */
const SHIELD_BOSS_MS = 20000;
/** Quantos inimigos o ferrão da abelha atravessa. */
const PIERCE = 3;

/** O que a cena do jogo oferece à fase de voo. */
export interface ShmupHost {
  scene: Phaser.Scene;
  /** Comprimento da fase (px do mundo). */
  width: number;
  intent(): Intent;
  /** Metade da largura visível (em pé a câmera mostra menos). */
  halfView(): number;
  /** Faixa vertical jogável (topo e base). */
  top: number;
  bottom: number;
  color: number;
  /** Conta a morte (onde foi); true = acabaram as vidas (a fase recomeça sozinha). */
  died(x: number, y: number): boolean;
  win(): void;
  popText(x: number, y: number, text: string, color: string): void;
  /** Chefe no fim: o Diabrete Gigante ou o rei inimigo (depende do acordo). */
  boss?: 'imp' | 'king';
  /**
   * Acordo dos Príncipes: quem a caveira monta.
   * 'bat' = Príncipe dos Morcegos (forte: tiro triplo, grito sônico, escudo) contra o reino das abelhas.
   * 'bee' = Príncipe das Abelhas (só o tiro simples) contra o reino dos morcegos, mais forte e numeroso.
   */
  pact: 'bat' | 'bee';
  bar?: () => BossBar | undefined;
  /** Céu de Brasa: a tropa é a da brasa (abelhas de brasa e diabretes), não a do Reino das Asas. */
  ember?: boolean;
  /** Controle de quem joga (a dica cita os botões dele). */
  device?: DeviceId;
  /** Id da fase. */
  level?: string;
}

/**
 * Fase de voo (tiro com rolagem automática): a caveira monta o príncipe escolhido no acordo.
 * A tela anda sozinha; dá para voar em todas as direções e atirar ossos para a frente.
 * Aqui ficam as regras; desenho da montaria em flight/mount.ts, ondas em flight/waves.ts e chefe em
 * flight/boss.ts. Um toque derruba.
 */
export class ShmupSystem implements FlightWorld {
  camX: number;
  private x: number;
  private y: number;
  private rider: FlightMount;
  private squad: FlightSquad;
  private scenery: FlightScenery;
  private boss?: FlightBoss;
  shots: Shot[] = [];
  private nextShot = 0;
  /** Toque dado antes da hora do próximo tiro: vale por 120 ms (não se perde). */
  private wantShot = 0;
  private wind = { x: 0, y: 0, until: 0 };
  private sparkAt = 0;
  private roof = 0;
  /** Até quando vale o bônus de cadência da abelha. */
  private rushUntil = 0;
  private alive = true;
  private invulnUntil = 0;
  done = false;
  readonly enemy: 'bat' | 'bee';
  readonly hard: boolean;
  private screechReady = 0;
  private screechWasReady = true;
  /** Hora de lembrar do grito na luta com o chefe (0 = já lembrou, ou já usou nele). */
  private screechTipAt = -1;
  private prevSpecial = true;
  private shieldUp = false;
  private shieldAt = 0;
  /** Último som de tiro inimigo (para não empilhar). */
  private shotSfxAt = 0;

  constructor(private host: ShmupHost) {
    const s = host.scene;
    this.enemy = host.pact === 'bat' ? 'bee' : 'bat';
    this.hard = host.pact === 'bee';
    this.camX = host.halfView();
    this.x = this.home;
    // Começa mais embaixo: o título e a frase de abertura passam por cima do meio da tela.
    this.y = host.top + (host.bottom - host.top) * 0.74;
    this.rider = new FlightMount(s, host.pact, host.color, this.x, this.y);
    this.shieldUp = this.mount.shield;
    // Um respiro no começo: pisca invencível enquanto as primeiras ondas entram na tela.
    this.invulnUntil = s.time.now + 2000;
    this.scenery = new FlightScenery(this);
    this.squad = new FlightSquad(this, host.width);
    // Esquadrão completo: o morcego recarrega o grito mais cedo; a abelha atira mais rápido por 4 s.
    this.squad.onSquad = () => {
      if (this.mount.screech) this.screechReady -= 1500;
      else this.rushUntil = host.scene.time.now + 4000;
    };
  }

  // ---------- o que ondas e chefe enxergam (FlightWorld) ----------

  get scene(): Phaser.Scene {
    return this.host.scene;
  }
  /** Onde a montaria nasce e renasce: em pé, mais perto da borda (sobra tela para ler). */
  private get home(): number {
    return this.left + Math.min(220, this.host.halfView() * 0.36);
  }
  /** As falas do voo esperam os avisos do cenário (raios) passarem. */
  quietFor(ms: number): boolean {
    return this.scenery.quietFor(ms);
  }
  /** Onde está a montaria com o cavaleiro (para o balão das falas do voo, R4-07). */
  riderPos(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  get pact(): 'bat' | 'bee' {
    return this.host.pact;
  }
  get level(): string {
    return this.host.level ?? '';
  }
  get halfView(): number {
    return this.host.halfView();
  }
  get progress(): number {
    const h = this.host.halfView();
    return Phaser.Math.Clamp((this.camX - h) / Math.max(1, this.host.width - 2 * h), 0, 1);
  }
  get bossOn(): boolean {
    return !!this.boss;
  }
  get ember(): boolean {
    return !!this.host.ember;
  }
  get top(): number {
    return this.host.top;
  }
  get bottom(): number {
    return this.host.bottom;
  }
  get right(): number {
    return this.camX + this.host.halfView();
  }
  get left(): number {
    return this.camX - this.host.halfView();
  }
  get playerX(): number {
    return this.x;
  }
  get playerY(): number {
    return this.y;
  }
  get playerAlive(): boolean {
    return this.alive;
  }
  bar(): BossBar | undefined {
    return this.host.bar?.();
  }
  popText(x: number, y: number, text: string, color: string): void {
    this.host.popText(x, y, text, color);
  }
  minions(n: number, y: number): void {
    this.squad.line('bat', n, y);
  }
  gust(vx: number, vy: number, ms: number): void {
    this.wind = { x: vx, y: vy, until: this.scene.time.now + ms };
  }
  strike(x: number, y: number, r: number, dmg: number): void {
    for (const f of this.foes) {
      if (f.hp <= 0 || Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, x, y) > r + f.r) continue;
      f.hp -= dmg;
      if (f.hp <= 0) this.pop(f.sprite.x, f.sprite.y);
    }
  }
  spark(x: number, y: number): void {
    const s = this.scene;
    const o = s.add.image(x, y, 'hit_spark0').setDepth(DEPTH.projectiles + 0.1).setAngle(Phaser.Math.Between(0, 3) * 90);
    s.time.delayedCall(35, () => o.active && o.setTexture('hit_spark1'));
    s.time.delayedCall(75, () => o.destroy());
    if (s.time.now - this.sparkAt < 90) return;
    this.sparkAt = s.time.now;
    sfx('clack', 0.8);
  }
  bossDefeated(): void {
    this.done = true;
    this.scene.time.delayedCall(1700, () => this.host.win());
  }

  private get mount(): FlightMount['def'] {
    return this.rider.def;
  }
  private get foes(): Foe[] {
    return this.squad.foes;
  }

  /** A música cresce com a fase: decolagem, ondas, auge e chefe (ver themes/flight.ts). */
  private musicStage(): void {
    const p = this.progress;
    // Com o chefe na tela, uma etapa por parte da vida dele. Sem chefe, a última etapa (esquadrão final) precisa de uns 15 s para chegar ao triunfo.
    const [a, b, c] = this.host.boss ? [0.2, 0.55, 2] : [0.18, 0.4, 0.66];
    setMusicStage(this.boss ? 3 + this.boss.stage : p >= c ? 3 : p >= b ? 2 : p >= a ? 1 : 0);
  }

  update(time: number, dt: number): void {
    const s = this.host.scene;
    // Rolagem automática até o fim.
    const maxCam = this.host.width - this.host.halfView();
    const cam0 = this.camX;
    if (!this.done) this.camX = Math.min(maxCam, this.camX + SCROLL * dt);
    this.musicStage();

    // Jogador.
    if (this.alive) {
      const it = this.host.intent();
      const up = !!it.up || it.jumpHeld || it.jump;
      // Direcional analógico: a altura também é dosada. A diagonal não anda mais que a reta.
      let dy = it.fly !== undefined && !it.jumpHeld ? it.fly : (it.crouch ? 1 : 0) - (up ? 1 : 0);
      const len = Math.max(1, Math.hypot(it.move, dy));
      const mx = it.move / len;
      dy /= len;
      this.x += mx * this.mount.speed * dt + (this.camX - cam0);
      this.y += dy * this.mount.speed * dt;
      if (time < this.wind.until) {
        this.x += this.wind.x * dt;
        this.y += this.wind.y * dt;
      }
      // Com chefe, o teto desce aos poucos: ninguém fica atrás da barra de vida.
      const roof = this.host.top + (this.boss ? 100 : 40);
      this.roof = Math.min(roof, Math.max(this.roof, this.host.top + 40) + 150 * dt);
      this.x = Phaser.Math.Clamp(this.x, this.left + 60, this.right - Math.min(220, this.host.halfView() * 0.35));
      this.y = Phaser.Math.Clamp(this.y, this.roof, this.host.bottom - 20);
      // Tiro enquanto segura ATACAR; com "Tiro automático" (aba AJUDA) atira sozinho.
      // O voo só existe no modo história: Versus e online nunca passam por aqui.
      if (it.attack) this.wantShot = time + 120;
      if ((time < this.wantShot || it.attackHeld || settings().autoFire) && time >= this.nextShot) {
        this.wantShot = 0;
        this.nextShot = time + (time < this.rushUntil ? Math.min(170, this.mount.rate) : this.mount.rate);
        this.fire();
      }
      // Grito sônico do Príncipe dos Morcegos (PEGAR / DEFENDER / botão GRITO).
      const special = it.pick || it.guard;
      if (this.mount.screech && special && !this.prevSpecial && time >= this.screechReady) this.screech(time);
      this.prevSpecial = special;
      this.powers(time);
      this.rider.update(time, dt, {
        x: this.x,
        y: this.y,
        mx,
        my: dy,
        blink: time < this.invulnUntil,
        shield: this.shieldUp,
        screech: this.mount.screech ? 1 - Math.max(0, this.screechReady - time) / SCREECH_MS : 0,
      });
    }

    this.scenery.update(time, dt);
    this.squad.update(time, dt);

    // Tiros.
    const frame = Math.floor(time / 90) % 2;
    for (const sh of this.shots) {
      sh.move?.(sh, dt, time);
      sh.obj.x += sh.vx * dt;
      sh.obj.y += sh.vy * dt;
      if (sh.anim) sh.obj.setTexture(`${sh.anim}${frame}`);
      if (sh.obj.x > this.right + 80 || sh.obj.x < this.left - 80 || sh.obj.y < -100 || sh.obj.y > 900) sh.r = -1;
      if (sh.r < 0) continue;
      if (!sh.enemy) {
        for (const f of this.foes) {
          if (f.hp <= 0 || sh.went?.has(f)) continue;
          if (Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, f.sprite.x, f.sprite.y) < f.r + sh.r) {
            f.hp--;
            // O ferrão segue em frente depois de acertar; a onda sônica acaba ali.
            if (!sh.went || sh.went.add(f).size >= PIERCE) sh.r = -1;
            this.spark(sh.obj.x, sh.obj.y);
            f.sprite.setTintFill(0xffffff);
            s.time.delayedCall(60, () => f.sprite.active && (f.tint === undefined ? f.sprite.clearTint() : f.sprite.setTint(f.tint)));
            if (f.hp <= 0) this.pop(f.sprite.x, f.sprite.y);
            if (sh.r < 0) break;
          }
        }
      } else if (this.hits(sh.obj.x, sh.obj.y, sh.r, time)) sh.r = -1;
    }
    for (const f of this.foes) if (f.hp > 0 && this.hits(f.sprite.x, f.sprite.y, f.r - 6, time)) f.hp = 0, this.pop(f.sprite.x, f.sprite.y);

    this.squad.foes = this.foes.filter((f) => {
      if (f.hp > 0) return true;
      f.sprite.destroy();
      return false;
    });
    this.shots = this.shots.filter((sh) => {
      if (sh.r >= 0) return true;
      sh.gone?.();
      sh.obj.destroy();
      return false;
    });

    // Chefe: no fim da rolagem, o Diabrete Gigante entra.
    if (this.host.boss && !this.boss && this.camX >= maxCam && this.squad.waves.length === 0 && this.foes.length === 0) this.boss = new FlightBoss(this, this.host.boss === 'king' ? this.enemy : 'imp');
    this.boss?.update(time, dt);

    // Fim da fase: a rolagem chegou ao fim e o céu ficou limpo.
    if (!this.done && !this.host.boss && this.camX >= maxCam && this.squad.waves.length === 0 && this.foes.length === 0 && this.alive) {
      this.done = true;
      this.host.popText(this.x, this.y - 90, 'CÉU LIMPO!', '#9dffb0');
      s.time.delayedCall(900, () => this.host.win());
    }
  }

  /** Tiro inimigo com arte própria. O raio de acerto é o miolo visível do desenho (justo). */
  enemyShot(x: number, y: number, a: number, speed: number, kind: ShotKind): void {
    const s = this.host.scene;
    makeFlightArt(s);
    // Céu de brasa: todo tiro inimigo vira o tiro frio (o quente some no laranja).
    if (this.host.ember) kind = 'coldbolt';
    // Em pé o caminho até o jogador é metade: o tiro também vem mais devagar.
    speed *= Math.max(0.75, pace(this.host.halfView()));
    // Som curto do disparo, no máximo um a cada 120 ms (o anel do chefe solta 14 de uma vez).
    if (s.time.now - this.shotSfxAt > 120) {
      this.shotSfxAt = s.time.now;
      sfx('attack', 0.5);
    }
    const o = s.add.image(x, y, `${kind}0`).setDepth(DEPTH.projectiles);
    if (kind !== 'bloodorb') o.setRotation(a);
    else {
      const wobble = s.tweens.add({ targets: o, angle: { from: -12, to: 12 }, duration: 260, yoyo: true, repeat: -1 });
      o.once('destroy', () => wobble.remove());
    }
    this.shots.push({ obj: o, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: kind === 'fireball' || kind === 'coldbolt' ? 10 : 9, enemy: true, anim: kind });
  }

  private fire(): void {
    const s = this.host.scene;
    makeFlightArt(s);
    this.rider.shot();
    const m = this.rider.muzzle();
    const mx = this.x + m.x;
    const my = this.y + m.y;
    if (this.mount.spread) {
      // Leque fechado: três ossos de uma vez, mas é preciso mirar.
      for (const vy of [-70, 0, 70]) {
        const o = s.add.image(mx, my, 'sonic_wave').setScale(0.6).setDepth(DEPTH.projectiles).setAngle(Math.atan2(vy, 900) * (180 / Math.PI));
        s.tweens.add({ targets: o, scale: 1, duration: 500 });
        // Longe da montaria ele clareia: a metade direita é de quem entra.
        s.tweens.add({ targets: o, alpha: 0.65, delay: 250, duration: 250 });
        this.shots.push({ obj: o, vx: 900, vy, r: 16, enemy: false });
      }
    } else {
      const o = s.add.image(mx, my, 'stinger').setDepth(DEPTH.projectiles);
      this.shots.push({ obj: o, vx: 820, vy: -20, r: 12, enemy: false, went: new Set() });
    }
  }

  /** Grito sônico: apaga os tiros inimigos por perto, machuca quem estiver no anel e atordoa o chefe. */
  private screech(time: number): void {
    const s = this.host.scene;
    this.screechReady = time + SCREECH_MS;
    this.screechWasReady = false;
    this.rider.screechPose();
    // Som próprio: o rugido grave é dos chefes.
    sfx('door', 1.4);
    sfx('boom', 1.8);
    s.cameras.main.shake(180, 0.006);
    const R = 380;
    for (let k = 0; k < 3; k++) {
      // 3 quadros pré-desenhados (aro pequeno, médio, grande), em degraus de alpha.
      const ring = s.add.image(this.x, this.y - 20, 'scr_ring0').setDepth(DEPTH.fx + 1).setVisible(false);
      const st = { t: 0 };
      s.tweens.add({
        targets: st,
        t: 1,
        delay: k * 90,
        duration: 520,
        onStart: () => ring.setVisible(true),
        onUpdate: () => {
          const f = Math.min(2, Math.floor(st.t * 3));
          ring.setTexture(`scr_ring${f}`).setAlpha([1, 0.75, 0.45][f]).setPosition(Math.round(this.x), Math.round(this.y - 20));
        },
        onComplete: () => ring.destroy(),
      });
    }
    for (const sh of this.shots) if (sh.enemy && !sh.tough && Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, this.x, this.y) < R) sh.r = -1;
    for (const f of this.foes) {
      if (f.hp <= 0 || Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, this.x, this.y) > R) continue;
      f.hp -= 2;
      if (f.hp <= 0) this.pop(f.sprite.x, f.sprite.y);
    }
    if (this.boss?.blast(this.x, this.y, R)) this.screechTipAt = 0;
  }

  /** Volta do escudo e carga do grito (os avisos na tela; o desenho é da montaria). */
  private powers(time: number): void {
    if (this.mount.shield && !this.shieldUp && time >= this.shieldAt) {
      this.shieldUp = true;
      this.host.popText(this.x, this.y - 110, 'ESCUDO!', '#bfe9ff');
    }
    if (this.mount.screech && !this.screechWasReady && time >= this.screechReady) {
      this.screechWasReady = true;
      this.host.popText(this.x, this.y - 130, 'GRITO PRONTO!', '#ffe066');
    }
    // Uma vez por luta: o grito serve contra o chefe, mas só de perto.
    if (this.boss && this.mount.screech && this.screechTipAt) {
      if (this.screechTipAt < 0) this.screechTipAt = time + 5000;
      else if (time >= this.screechTipAt && time >= this.screechReady) {
        this.screechTipAt = 0;
        this.host.popText(this.x, this.y - 130, 'GRITE PERTO DO CHEFE!', '#ffe066');
      }
    }
  }

  /** Algo encostou no jogador? (com o tempo de invencibilidade depois de renascer). */
  hits(x: number, y: number, r: number, time: number): boolean {
    if (!this.alive || time < this.invulnUntil || this.done) return false;
    // Com o escudo, vale a borda da bolha; sem ele, só o miolo aceso no peito do cavaleiro. Os dois sobem e
    // descem com o balanço do desenho.
    const core = this.shieldUp ? SHIELD_AT : CORE_AT;
    if (Phaser.Math.Distance.Between(x, y, this.x, this.y + core.y + bob(time)) > r + core.r) return false;
    if (this.shieldUp) {
      // O escudo do morcego segura um golpe e volta depois de um tempo.
      this.shieldUp = false;
      this.shieldAt = time + (this.boss ? SHIELD_BOSS_MS : SHIELD_MS);
      this.invulnUntil = time + 1200;
      sfx('clack', 0.6);
      sfx('boom', 1.6);
      this.rider.hurtPose();
      this.host.scene.cameras.main.shake(120, 0.006);
      return true;
    }
    this.die(time);
    return true;
  }

  private die(time: number): void {
    const s = this.host.scene;
    this.alive = false;
    sfx('death');
    for (let i = 0; i < 5; i++) {
      s.time.delayedCall(i * 90, () => playFx(s, i === 0 ? 'fx_boom2' : 'fx_boom1', this.x + Phaser.Math.Between(-30, 30), this.y + Phaser.Math.Between(-50, 10), i === 0 ? 0.9 : 1.1));
    }
    s.cameras.main.shake(200, 0.01);
    this.rider.setVisible(false);
    if (this.host.died(this.x, this.y)) return;
    s.time.delayedCall(1400, () => {
      this.x = this.home;
      this.y = (this.host.top + this.host.bottom) / 2;
      this.rider.setVisible(true);
      this.alive = true;
      this.invulnUntil = s.time.now + 2200;
      if (this.mount.shield) {
        this.shieldUp = true;
        this.shieldAt = 0;
      }
      void time;
    });
  }

  pop(x: number, y: number): void {
    const s = this.host.scene;
    sfx('hit');
    playFx(s, 'fx_boom1', x, y, 0.9);
  }

  /** Dica no começo da fase, `wait` ms depois (quando a frase de abertura já saiu). */
  hint(wait: number): void {
    this.host.scene.time.delayedCall(wait, () => this.showHint());
  }

  private showHint(): void {
    const s = this.host.scene;
    const cam = s.cameras.main;
    const d = this.host.device;
    // Uma frase por controle, com os botões que a pessoa tem; a terceira só se a montaria grita.
    const fly = d === 'touch' ? 'Manche: voar' : d === 'gesture' ? 'Arraste: voar' : d === 'kb-left' ? 'W A S D: voar' : d === 'kb-right' ? 'Setas: voar' : d === 'pad0' || d === 'pad1' ? 'Direcional: voar' : 'Setas ou W A S D: voar';
    const shoot = settings().autoFire ? 'Tiro automático ligado' : d === 'touch' ? 'Segure TIRO: atirar' : d === 'gesture' ? 'Segundo dedo: atirar' : 'Segure ATACAR: atirar';
    const keys = d === 'gesture' ? [fly, shoot] : [fly, shoot, d === 'touch' ? 'GRITO: grito sônico' : 'PEGAR: grito sônico'];
    const text = keys.slice(0, this.mount.screech ? 3 : 2).map((k) => say(k)).join('\n');
    // Plaquinha escura num canto: não atravessa a tela por cima dos inimigos e some sozinha.
    const t = noTr(s.add.text(0, 0, '', { fontFamily: FONT, color: '#fff7dc', align: 'left', lineSpacing: 6, backgroundColor: '#10223acc', padding: { x: 14, y: 10 } }))
      .setOrigin(0, 0)
      .setDepth(DEPTH.hud - 1)
      .setText(text);
    // O lugar depende do aparelho (e muda se ele girar): em pé, no pé da faixa do mundo; deitado no toque, o
    // HUD fica no alto, então embaixo do retrato e das vidas; no computador, bem no alto. Os inimigos entram
    // pela direita. Com o chefe na tela, a dica sai: o lugar é da barra de vida.
    // Se a montaria voa para cima da plaquinha, ela desliza para o outro lugar livre.
    let size = 0;
    let slot = 0;
    let dx = 0;
    const place = () => {
      if (!t.active) return;
      const px = worldPx(18, cam.zoom);
      if (px !== size) t.setFontSize((size = px));
      const y = VIEW.portrait ? cam.scrollY + cam.height / 2 + cam.height / cam.zoom / 2 - t.height - 14 : d === 'touch' ? 156 : this.host.top - 56 + slot * 48;
      const left = this.camX - this.host.halfView() + 24;
      const far = Math.min(440, this.host.halfView() * 2 - t.width - 48);
      const x = left + slot * far;
      if (this.x > x - 80 && this.x < x + t.width + 80 && this.y > y - 85 && this.y < y + t.height + 85) slot = 1 - slot;
      dx = t.alpha < 0.05 ? slot * far : dx + (slot * far - dx) * 0.2;
      t.setVisible(!this.boss).setPosition(left + dx, y);
    };
    place();
    t.setAlpha(0);
    s.tweens.add({ targets: t, alpha: 1, duration: 250 });
    s.tweens.add({ targets: t, alpha: 0, delay: readMs(text, 4500), duration: 600, onComplete: () => t.destroy() });
    s.events.on('update', place);
    t.once('destroy', () => s.events.off('update', place));
  }
}
