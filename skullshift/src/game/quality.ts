import type Phaser from 'phaser';
import { onSettings, settings, type Settings } from './settings';

/**
 * Qualidade gráfica: as opções da aba GRÁFICOS, as predefinições, o limite de quadros e a automática.
 *
 * Regra de ouro: nada aqui muda a partida. As opções só escondem ou param ENFEITE (o que o cenário
 * criou sem corpo físico), mudam quantas partículas nascem e quantos quadros são DESENHADOS. A
 * simulação anda do mesmo jeito em BAIXA, em ULTRA e com limite de 30 quadros. O que é regra da
 * fase (escuridão, sombra de aviso, faixa de vento, raio) nunca passa por aqui.
 */
export const GFX_KEYS = ['renderScale', 'hires', 'particles', 'shadows', 'layers', 'weather', 'glow', 'trails', 'decoAnim', 'smooth', 'textRes'] as const;
export type Gfx = Pick<Settings, (typeof GFX_KEYS)[number]>;

/** 0 BAIXA · 1 MÉDIA · 2 ALTA (o jogo de sempre) · 3 ULTRA. */
export const PRESETS: readonly Gfx[] = [
  { renderScale: 1, hires: false, particles: 0, shadows: 0, layers: 0, weather: 0, glow: false, trails: false, decoAnim: false, smooth: true, textRes: 0 },
  { renderScale: 2, hires: false, particles: 1, shadows: 1, layers: 1, weather: 1, glow: true, trails: true, decoAnim: true, smooth: false, textRes: 1 },
  { renderScale: 2, hires: true, particles: 2, shadows: 1, layers: 2, weather: 2, glow: true, trails: true, decoAnim: true, smooth: false, textRes: 1 },
  { renderScale: 3, hires: true, particles: 3, shadows: 2, layers: 2, weather: 2, glow: true, trails: true, decoAnim: true, smooth: true, textRes: 2 },
];
export const CUSTOM = 4;
export const AUTO = 5;
export const PRESET_NAMES = ['BAIXA', 'MÉDIA', 'ALTA', 'ULTRA', 'PERSONALIZADA', 'AUTOMÁTICA'];

export const SCALES = [0.5, 0.75, 1, 1.5];
export const CAPS = [0, 30, 60, 120];
/** Quantas partículas nascem de cada pedido. */
const PARTICLE_RATE = [0.25, 0.5, 1, 1.5];

/** A predefinição que os valores formam (PERSONALIZADA se nenhuma). Sem `pc`, a alta resolução não conta: só existe no computador. */
export function presetOf(s: Settings, pc = true): number {
  if (s.gfxAuto) return AUTO;
  const i = PRESETS.findIndex((p) => GFX_KEYS.every((k) => p[k] === s[k] || (k === 'hires' && !pc)));
  return i < 0 ? CUSTOM : i;
}

/** O que gravar ao escolher uma predefinição. A automática não apaga os valores escolhidos à mão. */
export function presetValues(i: number): Partial<Settings> {
  if (i === AUTO) return { gfxAuto: true };
  return { gfxAuto: false, ...(PRESETS[i] ?? {}) };
}

// ------------------------------------------------------------------
// Automática
// ------------------------------------------------------------------

/** Janela de medida: 2 s de jogo a 60 quadros. */
const WINDOW = 120;
/** Quadros cheios de folga antes de tentar subir. */
const UP_WAIT = 5;
const UP_MAX = 320;

/**
 * Escolhe a predefinição pelo tempo de quadro, em degraus. Desce depois de 2 janelas ruins seguidas
 * (um tranco não conta) e só sobe com folga por um bom tempo. Subiu e não aguentou: volta, e a
 * próxima tentativa espera o dobro. Assim ela para no degrau certo em vez de ficar indo e vindo.
 */
export class AutoQuality {
  private sum = 0;
  private work = 0;
  private n = 0;
  private bad = 0;
  private good = 0;
  private wait = UP_WAIT;
  /** Janelas desde a última subida (para saber se ela deu errado). */
  private sinceUp = Infinity;

  constructor(
    public level = 2,
    /** Tempo de quadro que se quer, em ms (60 por segundo). */
    private readonly target = 1000 / 60,
  ) {}

  /** Um quadro: `ms` desde o anterior e `work` ms gastos pelo jogo nele. Devolve true se o degrau mudou. */
  feed(ms: number, work: number): boolean {
    // Aba escondida, carregamento: não é lentidão.
    if (!(ms > 0) || ms > 400) return false;
    this.sum += ms;
    this.work += work;
    if (++this.n < WINDOW) return false;
    const avg = this.sum / this.n;
    const busy = this.work / this.n;
    this.sum = this.work = this.n = 0;
    this.sinceUp++;
    if (avg > this.target * 1.2) {
      this.good = 0;
      // Muito abaixo do alvo (menos de 30 quadros): uma janela basta.
      this.bad += avg > this.target * 2.1 ? 2 : 1;
      if (this.bad < 2 || this.level <= 0) return false;
      if (this.sinceUp <= 4) this.wait = Math.min(UP_MAX, this.wait * 2);
      return this.move(-1);
    }
    this.bad = 0;
    // Folga: no ritmo do alvo e com mais da metade do quadro livre.
    this.good = avg < this.target * 1.06 && busy < this.target * 0.5 ? this.good + 1 : 0;
    if (this.good < this.wait || this.level >= PRESETS.length - 1) return false;
    this.sinceUp = 0;
    return this.move(1);
  }

  private move(d: number): boolean {
    this.level += d;
    this.bad = this.good = 0;
    return true;
  }
}

export const auto = new AutoQuality();

/** Opções gráficas que valem agora. */
export function gfx(): Gfx {
  const s = settings();
  return s.gfxAuto ? PRESETS[auto.level] : s;
}

// ------------------------------------------------------------------
// Limite de quadros: a simulação anda em todo quadro do monitor; só o desenho é pulado.
// ------------------------------------------------------------------

/** Diz se este instante deve ser desenhado para não passar de `fps` (0 = sempre). */
export class DrawGate {
  private next = 0;
  due(now: number, fps: number): boolean {
    if (!fps) return true;
    const step = 1000 / fps;
    // Meio milissegundo de folga: o relógio do monitor treme.
    if (now < this.next - 0.5) return false;
    this.next = now - this.next > step ? now + step : this.next + step;
    return true;
  }
}

/** Medidas do último segundo (o medidor da tela e os testes leem daqui). */
export const meter = { fps: 0, frameMs: 0, worstMs: 0, workMs: 0, steps: 0, draws: 0 };

// ------------------------------------------------------------------
// Aplicar no jogo
// ------------------------------------------------------------------

type Obj = Phaser.GameObjects.GameObject & {
  scrollFactorX?: number;
  blendMode?: number;
  depth?: number;
  anims?: Phaser.Animations.AnimationState;
  __still?: boolean;
};
type Emitter = Phaser.GameObjects.Particles.ParticleEmitter & { __solid?: boolean; __acc?: number; __freq?: number; __off?: boolean };

/** Partículas que avisam algo ao jogador (faixa de vento, fuga): nunca diminuem. */
export function solid<T extends Phaser.GameObjects.Particles.ParticleEmitter>(e: T): T {
  (e as unknown as Emitter).__solid = true;
  return e;
}

/** Quantas faíscas ou baforadas soltar de um efeito que pede `n` (no mínimo uma: o golpe continua visível). */
export const burst = (n: number): number => Math.max(1, Math.round(n * (PARTICLE_RATE[gfx().particles] ?? 1)));

const hide = (o: object, off: boolean): void => {
  const x = o as { willRender?: unknown };
  if (off) x.willRender = () => false;
  else if (Object.prototype.hasOwnProperty.call(x, 'willRender')) delete x.willRender;
};

interface Scenery {
  parallax: Obj[];
  shade: Obj[];
  air: Emitter[];
  mist: Obj[];
  deco: Obj[];
  sway: Phaser.Tweens.Tween[];
}

/** O que já existia na cena antes da fase (em regra, nada). */
export const sceneryMark = (sc: Phaser.Scene): Set<unknown> => new Set(sc.children.list);

const scenes = new Map<Phaser.Scene, Scenery>();

/**
 * Chamar logo depois de montar a fase (`new Level`): guarda o que é enfeite dela, separado pelo que
 * cada opção controla, e aplica. Nada com corpo físico entra.
 */
export function trackScenery(sc: Phaser.Scene, before: Set<unknown>): void {
  const v: Scenery = { parallax: [], shade: [], air: [], mist: [], deco: [], sway: [] };
  const mine = new Set<unknown>();
  for (const raw of sc.children.list) {
    const o = raw as Obj;
    if (before.has(o) || o.body) continue;
    mine.add(o);
    const f = o.scrollFactorX ?? 1;
    if (o.type === 'ParticleEmitter') v.air.push(o as unknown as Emitter);
    // Atrás da água (profundidade 2): o que está dali para a frente pode ser regra (mar, névoa onde se cai).
    else if (f > 0 && f < 1 && (o.depth ?? 0) < 2) v.parallax.push(o);
    else if (o.type === 'Ellipse' && f === 1) v.shade.push(o);
    else if (o.type === 'Graphics' && f === 0 && (o.depth ?? 0) > 1.5 && (o.depth ?? 0) < 2) v.mist.push(o);
    if (o.anims?.currentAnim) v.deco.push(o);
  }
  // Balanços sem fim do enfeite (ilhas, cristais, pás do moinho, brilhos na água).
  for (const t of sc.tweens.getTweens()) if (t.targets.length && t.targets.every((x) => mine.has(x))) v.sway.push(t);
  scenes.set(sc, v);
  sc.events.once('shutdown', () => scenes.delete(sc));
  applyScenery(v);
}

function applyScenery(v: Scenery): void {
  const q = gfx();
  const gone = new Set<unknown>();
  v.parallax.forEach((o, i) => {
    const off = q.layers === 0 || (q.layers === 1 && i % 2 === 1);
    hide(o, off);
    if (off) gone.add(o);
  });
  v.shade.forEach((o) => hide(o, q.shadows === 0));
  v.mist.forEach((o) => hide(o, q.weather === 0));
  for (const e of v.air) {
    e.__freq ??= e.frequency;
    const off = q.weather === 0;
    e.frequency = q.weather === 1 ? e.__freq * 2.5 : e.__freq;
    if (off !== !!e.__off) {
      e.__off = off;
      hide(e, off);
      if (off) e.killAll();
      e.emitting = !off;
    }
  }
  for (const o of v.deco) {
    const a = o.anims;
    if (!a) continue;
    const still = !q.decoAnim || gone.has(o);
    if (still && !o.__still && a.isPlaying && !a.isPaused) (a.pause(), (o.__still = true));
    // (Fora da tela quem manda na pausa é o cull.ts: ele retoma ao chegar perto.)
    else if (!still && o.__still) (a.resume(), (o.__still = false));
  }
  for (const t of v.sway) {
    if (!t.isPlaying() && !t.isPaused()) continue;
    if (q.decoAnim) t.resume();
    else t.pause();
  }
}

/** Sombra no chão sob cada personagem, só com os pés nele: no ar não há sombra (não ajuda a mirar o pouso). */
export function castShadows(sc: Phaser.Scene, who: () => Array<{ x: number; feet: number; alive: boolean; onGround: boolean; def: { head: number } }>, depth: number): void {
  const pool: Phaser.GameObjects.Ellipse[] = [];
  const draw = () => {
    const list = gfx().shadows === 2 ? who().filter((f) => f.alive && f.onGround) : [];
    list.forEach((f, i) => {
      const e = (pool[i] ??= sc.add.ellipse(0, 0, 10, 10, 0x10223a, 0.3).setDepth(depth));
      e.setVisible(true).setPosition(f.x, f.feet + 1).setDisplaySize(Math.min(150, 26 + f.def.head * 0.45), 11);
    });
    for (let i = list.length; i < pool.length; i++) pool[i].setVisible(false);
  };
  sc.events.on('postupdate', draw);
  sc.events.once('shutdown', () => sc.events.off('postupdate', draw));
}

let booted = false;

/**
 * Liga tudo no jogo (uma vez, em main.ts). `rescale` refaz o tamanho da tela de desenho (ui/hires.ts) e
 * `retext` troca a resolução das letras já na tela.
 */
export function installQuality(game: Phaser.Game, P: typeof Phaser, hooks: { rescale: () => void; retext: () => void }): void {
  if (booted) return;
  booted = true;
  // Brilhos: a imagem `aura` somada à tela. Com a opção desligada ela não chega à placa de vídeo.
  const img = P.GameObjects.Image.prototype as unknown as { willRender: (c: unknown) => boolean };
  const will = img.willRender;
  img.willRender = function (this: Phaser.GameObjects.Image, c: unknown) {
    if (this.blendMode === P.BlendModes.ADD && this.texture.key === 'aura' && !gfx().glow) return false;
    return will.call(this, c);
  } as typeof img.willRender;
  // Partículas: cada pedido vira uma fração (o resto fica guardado para o próximo, sem sorteio).
  const em = P.GameObjects.Particles.ParticleEmitter.prototype as unknown as { emitParticle: (n?: number, x?: number, y?: number) => unknown };
  const emit = em.emitParticle;
  em.emitParticle = function (this: Emitter & { quantity: number }, n?: number, x?: number, y?: number) {
    const k = PARTICLE_RATE[gfx().particles] ?? 1;
    // O clima tem a opção dele; aviso nunca muda.
    if (k === 1 || this.__solid || this.__freq !== undefined) return emit.call(this, n, x, y);
    this.__acc = (this.__acc ?? 0.5) + (n ?? this.quantity) * k;
    const c = Math.floor(this.__acc);
    this.__acc -= c;
    return c > 0 ? emit.call(this, c, x, y) : undefined;
  } as typeof em.emitParticle;

  let last = '';
  const apply = () => {
    const q = gfx();
    const key = JSON.stringify(GFX_KEYS.map((k) => q[k]));
    if (key === last) return;
    last = key;
    game.canvas.style.imageRendering = q.smooth ? 'auto' : 'pixelated';
    hooks.rescale();
    hooks.retext();
    scenes.forEach(applyScenery);
  };
  onSettings(apply);
  apply();
  frames(game, apply);
}

/** Troca o passo do Phaser pelo nosso: mede, decide se desenha e alimenta a automática. */
function frames(game: Phaser.Game, apply: () => void): void {
  const g = game as unknown as { step: (t: number, d: number) => void; headlessStep: (t: number, d: number) => void };
  const full = g.step.bind(game);
  const blind = g.headlessStep.bind(game);
  const gate = new DrawGate();
  let prev = 0;
  let prevDraw = 0;
  let from = 0;
  let acc = { steps: 0, draws: 0, work: 0, worst: 0 };
  g.step = (time, delta) => {
    const t0 = performance.now();
    const draw = gate.due(t0, CAPS[settings().fpsCap] ?? 0);
    (draw ? full : blind)(time, delta);
    const work = performance.now() - t0;
    const gap = prev ? t0 - prev : 0;
    prev = t0;
    acc.steps++;
    acc.work += work;
    if (draw) {
      acc.draws++;
      if (prevDraw) acc.worst = Math.max(acc.worst, t0 - prevDraw);
      prevDraw = t0;
    }
    if (t0 - from >= 1000) {
      const k = (t0 - from) / 1000;
      if (from) Object.assign(meter, { fps: acc.draws / k, frameMs: acc.draws ? (1000 * k) / acc.draws : 0, worstMs: acc.worst, workMs: acc.work / acc.steps, steps: acc.steps / k, draws: acc.draws / k });
      from = t0;
      acc = { steps: 0, draws: 0, work: 0, worst: 0 };
    }
    // Só na fase: os menus são leves e fariam a qualidade subir à toa.
    if (settings().gfxAuto && game.scene.isActive('game') && !game.scene.isActive('loading') && auto.feed(gap, work)) apply();
  };
}
