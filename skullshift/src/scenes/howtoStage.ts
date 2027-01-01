import { dress } from '../game/ossianskin';
import type Phaser from 'phaser';

/**
 * As cenas de "Como jogar": a caveira faz a ação num pedacinho de ilha. Cada cena é uma conta do
 * tempo (`frame(t)`), sem física nem tweens: parar, repetir e desmontar não deixa nada para trás.
 * Parada (`rest`), mostra o antes, translúcido, e o depois no mesmo quadro: conta a história sozinha.
 */
export type StageId = 'walk' | 'jump' | 'attack' | 'pick' | 'guard' | 'counter' | 'crouch' | 'run' | 'reserve' | 'drop';

export interface Stage {
  obj: Phaser.GameObjects.Container;
  /** Duração de uma volta, em ms. */
  dur: number;
  /** Quando o botão afunda, e por quanto tempo. */
  cue: { at: number; taps?: 1 | 2; hold?: number };
  frame(t: number): void;
  rest(): void;
  destroy(): void;
}

const INK = '#1d1a2b';
/** Pés acima da borda de baixo da janela, e o meio do corpo acima dos pés (gira por ali). */
const FEET = 24;
const MID = 36;
/** Folhas usadas: tamanho do quadro e linha dos pés (as mesmas de characters.ts). */
const SHEET: Record<string, [frame: number, feet: number]> = { skull: [192, 126], gnoll: [192, 131] };
const EVIL = 0xff9c8c;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
/** 0 a 1 entre dois instantes. */
const span = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Quadro de um laço (fps) ou de uma ação que para no último. */
const loop = (t: number, fps: number, n: number): number => Math.floor((Math.max(0, t) * fps) / 1000) % n;
const once = (t: number, fps: number, n: number): number => Math.min(n - 1, Math.floor((Math.max(0, t) * fps) / 1000));

interface Put {
  flip?: boolean;
  alpha?: number;
  angle?: number;
  sx?: number;
  sy?: number;
  tint?: number;
}

/** Cenário assado uma vez: céu, grama do jogo, degrau (no pulo) e a moldura. */
function backdropTexture(scene: Phaser.Scene, key: string, w: number, h: number, ledge?: { x: number; up: number }): void {
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const c = tex.getContext();
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#8bd3f7';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#a9e1fb';
  c.fillRect(0, Math.round(h * 0.42), w, h);
  // Nuvens em degraus, como as do cenário.
  c.fillStyle = '#d6f3ff';
  for (const [x, y, s] of [[w * 0.14, h * 0.2, 1], [w * 0.66, h * 0.11, 0.8]]) {
    c.fillRect(Math.round(x), Math.round(y), Math.round(44 * s), 9);
    c.fillRect(Math.round(x + 9), Math.round(y - 6), Math.round(22 * s), 6);
  }
  const tile = (n: number, x: number, y: number) => {
    const f = scene.textures.getFrame('tilemap', n);
    if (f) c.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(x), Math.round(y), 64, 64);
  };
  const row = (x0: number, feet: number, first: number) => {
    for (let x = x0, i = 0; x < w; x += 64, i++) {
      tile(27 + (i ? 6 : first), x, feet - 40);
      for (let y = feet + 24; y < h; y += 64) tile(45 + (i ? 6 : first), x, y);
    }
  };
  const feet = h - FEET;
  row(-20, feet, 6);
  if (ledge) row(w / 2 + ledge.x, feet - ledge.up, 5);
  // Moldura escura de 3 px, com os cantos cortados.
  c.fillStyle = INK;
  for (const [x, y, ww, hh] of [[0, 0, w, 3], [0, h - 3, w, 3], [0, 0, 3, h], [w - 3, 0, 3, h], [3, 3, 3, 3], [w - 6, 3, 3, 3], [3, h - 6, 3, 3], [w - 6, h - 6, 3, 3]]) c.fillRect(x, y, ww, hh);
  for (const [x, y] of [[0, 0], [w - 3, 0], [0, h - 3], [w - 3, h - 3]]) c.clearRect(x, y, 3, 3);
  tex.refresh();
}

/** Monta a cena `id` numa janela de w x h (px do jogo), com os desenhos em escala `k`. */
export function howtoStage(scene: Phaser.Scene, x: number, y: number, w: number, h: number, k: number, id: StageId): Stage {
  const lw = Math.round(w / k);
  const lh = Math.round(h / k);
  /** Do meio ao pé, e quanto sobra acima da cabeça. */
  const floor = lh / 2 - FEET;
  const air = Math.max(30, lh - FEET - 80);
  const ledge = { x: 26, up: Math.round(air * 0.68) };
  const key = `howto_${id}_${lw}x${lh}`;
  if (!scene.textures.exists(key)) backdropTexture(scene, key, lw, lh, id === 'jump' ? ledge : undefined);
  const root = scene.add.container(x, y).setScale(k);
  root.add(scene.add.image(0, 0, key));
  const g = scene.add.graphics();
  root.add(g);

  // ---------- peças ----------
  const imgs = new Map<string, Phaser.GameObjects.Image>();
  let used = new Set<string>();
  /** Desenho pelo nome; o que não for pedido neste quadro some. Sem a textura, não aparece. */
  const pic = (name: string, tex: string, frame: number, px: number, py: number, o: Put = {}, oy = 0.5): void => {
    if (!scene.textures.exists(tex)) return;
    let im = imgs.get(name);
    if (!im) {
      im = scene.add.image(0, 0, tex, frame);
      if (name === 'hero') dress(im);
      imgs.set(name, im);
      root.add(im);
    } else if (im.texture.key !== tex || String(im.frame.name) !== String(frame)) im.setTexture(tex, frame);
    im.setOrigin(0.5, oy).setPosition(px, floor + py).setFlipX(!!o.flip).setAlpha(o.alpha ?? 1).setAngle(o.angle ?? 0).setScale(o.sx ?? 1, o.sy ?? o.sx ?? 1).setVisible(true);
    if (o.tint === undefined) im.clearTint();
    else im.setTint(o.tint);
    used.add(name);
  };
  /** Personagem com os pés em (px, py): py negativo é acima do chão. */
  const who = (name: string, char: string, pose: string, frame: number, px: number, py = 0, o: Put = {}): void => {
    const [size, feet] = SHEET[char];
    pic(name, `${char}_${pose}`, frame, px, py - MID, o, (feet - MID) / size);
  };
  const begin = (): void => {
    used = new Set();
    g.clear();
  };
  const end = (): void => imgs.forEach((im, name) => used.has(name) || im.setVisible(false));
  /** Poeira do jogo, que nasce em `t0`. */
  const puff = (name: string, t: number, t0: number, px: number, py: number, s = 1): void => {
    if (t < t0 || t > t0 + 440) return;
    pic(name, 'dust', once(t - t0, 18, 8), px, py - 8, { sx: s });
  };
  const spark = (t: number, t0: number, px: number, py: number): void => {
    const q = (t - t0) / 260;
    if (q < 0 || q > 1) return;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.4;
      pic(`spark${i}`, 'spark', 0, px + Math.cos(a) * (8 + q * 26), py + Math.sin(a) * (8 + q * 26), { alpha: 1 - q * 0.8, tint: 0xffe066 });
    }
  };
  /** Rastro pontilhado do caminho, só no quadro parado. */
  const dots = (pts: Array<[number, number]>): void => {
    for (const [dx, dy] of pts) {
      g.fillStyle(0x1d1a2b).fillRect(Math.round(dx) - 4, Math.round(floor + dy) - 4, 8, 8);
      g.fillStyle(0xfff7dc).fillRect(Math.round(dx) - 2, Math.round(floor + dy) - 2, 4, 4);
    }
  };
  const path = (n: number, at: (q: number) => [number, number]): Array<[number, number]> => Array.from({ length: n }, (_, i) => at((i + 0.5) / n));
  const stars = (t: number, px: number, py: number): void => {
    for (let i = 0; i < 3; i++) {
      const a = t / 160 + (i * Math.PI * 2) / 3;
      pic(`star${i}`, 'star', 0, px + Math.cos(a) * 22, py + Math.sin(a) * 6, { tint: 0xffe066, angle: t / 3 });
    }
  };
  /** Caixa RESERVA no canto. `lit`: acabou de receber o item. */
  const slotX = lw / 2 - 36;
  const slotY = -(lh - FEET) + 34;
  const slot = (lit: boolean): void => {
    const [sx, sy] = [slotX - 23, floor + slotY - 23];
    g.fillStyle(0x1d1a2b).fillRect(sx, sy, 46, 46);
    g.fillStyle(lit ? 0xffe066 : 0xfff7dc).fillRect(sx + 3, sy + 3, 40, 40);
    g.fillStyle(0x2c3350).fillRect(sx + 7, sy + 7, 32, 32);
  };
  const GHOST: Put = { alpha: 0.38 };
  const bone = (name: string, t: number, px: number, py: number, o: Put = {}): void => pic(name, 'bone', loop(t, 14, 4), px, py, o);

  // ---------- cenas ----------
  type Play = Pick<Stage, 'dur' | 'cue'> & { draw(t: number): void; still(): void };
  const edge = Math.min(lw / 2, 150);
  const make: Record<StageId, () => Play> = {
    walk: () => {
      const [a, b] = [-edge + 46, edge - 50];
      return {
        dur: 1700,
        cue: { at: 200, hold: 1100 },
        draw(t) {
          const go = t > 200 && t < 1300;
          who('hero', 'skull', go ? 'run' : 'idle', go ? loop(t, 12, 6) : loop(t, 10, 8), mix(a, b, span(t, 200, 1300)));
          for (let i = 0; i < 3; i++) puff(`d${i}`, t, 260 + i * 330, mix(a, b, span(260 + i * 330, 200, 1300)) - 16, 0, 0.7);
        },
        still() {
          who('was', 'skull', 'idle', 0, a, 0, GHOST);
          dots(path(3, (q) => [mix(a + 40, b - 38, q), -30]));
          who('hero', 'skull', 'run', 3, b);
        },
      };
    },
    jump: () => {
      const [a, b] = [-edge + 46, Math.min(edge - 42, 74)];
      const [one, two] = [air * 0.46, air * 0.98];
      const m = -26;
      // Dois arcos: o segundo começa no alto do primeiro e termina em cima do degrau.
      const arc = (t: number): [number, number] => {
        if (t < 250) return [a, 0];
        if (t < 530) return [mix(a, m, span(t, 250, 530)), -one * Math.sin((span(t, 250, 530) * Math.PI) / 2)];
        const q = span(t, 530, 1080);
        const [x0, y0, x1, y1] = [m, one, b, ledge.up];
        const top = 0.45;
        const yy = q < top ? mix(y0, two, Math.sin(((q / top) * Math.PI) / 2)) : mix(two, y1, ((q - top) / (1 - top)) ** 2);
        return [mix(x0, x1, q), -yy];
      };
      return {
        dur: 1900,
        cue: { at: 250, taps: 2 },
        draw(t) {
          const [px, py] = arc(t);
          const fly = t > 250 && t < 1080;
          const kick = (t0: number) => (t >= t0 ? 1 - span(t, t0, t0 + 180) : 0);
          const s = Math.max(kick(250), kick(530)) * 0.16;
          const land = t >= 1080 ? (1 - span(t, 1080, 1220)) * 0.14 : 0;
          who('hero', 'skull', fly ? 'run' : 'idle', fly ? 3 : loop(t, 10, 8), px, py, { angle: 360 * span(t, 540, 960), sx: 1 - s + land, sy: 1 + s - land });
          puff('d0', t, 250, a, 0);
          puff('d1', t, 530, m, -one, 0.9);
          puff('d2', t, 1080, b, -ledge.up, 0.8);
        },
        still() {
          who('was', 'skull', 'idle', 0, a, 0, GHOST);
          dots([...path(3, (q) => arc(mix(300, 530, q))), ...path(5, (q) => arc(mix(560, 960, q)))].map(([dx, dy]) => [dx, dy - 22]));
          pic('mid', 'dust', 1, m, -one - 8);
          who('hero', 'skull', 'idle', 0, b, -ledge.up);
        },
      };
    },
    // O Gnoll cai e deixa o osso: a cena seguinte, PEGAR, começa por ele.
    attack: () => {
      const [a, b] = [-56, 40];
      const hit = 540;
      const lift = Math.min(34, air * 0.34);
      return {
        dur: 1900,
        cue: { at: 420, taps: 1 },
        draw(t) {
          const cut = t > 420 && t < 810;
          who('hero', 'skull', cut ? 'attack' : 'idle', cut ? once(t - 420, 18, 7) : loop(t, 10, 8), a);
          const q = span(t, hit, hit + 460);
          if (q < 1) who('foe', 'gnoll', 'idle', loop(t, 10, 6), mix(b + 14, b, span(t, 0, 350)) + q * 26, -Math.sin(q * Math.PI * 0.8) * lift, { flip: true, angle: q * 80, alpha: q > 0.6 ? 1 - (q - 0.6) / 0.4 : 1, tint: t >= hit && t < hit + 110 ? 0xff8070 : undefined });
          spark(t, hit, 20, -32);
          puff('d0', t, hit + 340, b + 30, -8, 1.5);
          if (t > hit + 420) bone('item', 0, b + 26, -18 - Math.sin(span(t, hit + 420, hit + 700) * Math.PI) * 22);
        },
        still() {
          who('was', 'gnoll', 'idle', 0, b, 0, { alpha: 0.3, flip: true });
          who('foe', 'gnoll', 'idle', 0, b + 24, -lift, { flip: true, angle: 48 });
          who('hero', 'skull', 'attack', 3, a);
          spark(110, 0, 20, -34);
        },
      };
    },
    pick: () => {
      const at = 6;
      return {
        dur: 2300,
        cue: { at: 700, taps: 1 },
        draw(t) {
          const x0 = -edge + 44;
          if (t < 860) {
            bone('item', 0, at, -20 - Math.sin(t / 160) * 3, { alpha: t > 760 ? 0 : 1 });
            const go = t < 560;
            const s = span(t, 740, 860);
            who('hero', 'skull', go ? 'run' : 'idle', go ? loop(t, 12, 6) : loop(t, 10, 8), mix(x0, at - 8, span(t, 0, 560)), 0, { sx: 1 - s * 0.6, sy: 1 - s * 0.6 });
          } else {
            const s = Math.sin(span(t, 860, 1080) * Math.PI) * 0.18;
            who('hero', 'gnoll', 'idle', loop(t, 10, 6), at, 0, { sx: 1 + s, sy: 1 + s });
          }
          for (let i = 0; i < 5; i++) puff(`d${i}`, t, 740 + i * 40, at + [-26, 24, 0, -14, 18][i], [-8, -14, -34, -56, -52][i], 1.7);
          spark(t, 900, at, -44);
        },
        still() {
          const [a, b] = [-edge + 42, Math.min(edge - 58, 62)];
          who('was', 'skull', 'idle', 0, a, 0, { alpha: 0.55 });
          bone('item', 0, a + 58, -20);
          for (const [i, dx, dy] of [[1, 42, -6], [2, -30, -56]]) pic(`d${i}`, 'dust', 1, b + dx, dy - 6, { sx: 1.2 });
          who('hero', 'gnoll', 'idle', 0, b);
        },
      };
    },
    guard: () => {
      const a = -34;
      const hitX = a + 34;
      return {
        dur: 1700,
        cue: { at: 200, hold: 1150 },
        draw(t) {
          const up = t > 200 && t < 1350;
          const back = t > 760 ? Math.sin(span(t, 760, 960) * Math.PI) * 5 : 0;
          who('hero', 'skull', up ? 'guard' : 'idle', loop(t, 10, up ? 7 : 8), a - back);
          const q = span(t, 760, 1200);
          if (t < 760) bone('shot', t, mix(lw / 2 - 18, hitX, span(t, 260, 760)), -34, { alpha: t < 260 ? 0 : 1 });
          else if (q < 1) bone('shot', t, hitX + q * 46, -34 - Math.sin(q * Math.PI * 0.75) * 44, { alpha: 1 - q ** 3 });
          spark(t, 760, hitX, -34);
        },
        still() {
          bone('was', 0, lw / 2 - 26, -32, GHOST);
          dots(path(2, (q) => [mix(lw / 2 - 50, hitX + 22, q), -32]));
          who('hero', 'skull', 'guard', 0, a);
          spark(90, 0, hitX + 2, -34);
          bone('shot', 2, hitX + 24, -80);
        },
      };
    },
    counter: () => {
      const [a, b] = [-46, 46];
      return {
        dur: 2200,
        cue: { at: 760, taps: 1 },
        draw(t) {
          who('hero', 'skull', t > 760 && t < 1150 ? 'attack' : 'idle', t > 760 && t < 1150 ? once(t - 760, 18, 7) : loop(t, 10, 8), a);
          // O rival arma o golpe devagar, para dar para ver a hora; a espada dele encontra a nossa.
          const swing = t > 380 && t < 860;
          const push = span(t, 860, 1000) * 8;
          const f = t < 700 ? once(t - 380, 6, 2) : 2;
          if (swing) who('foe', 'skull', 'attack', f, b, 0, { flip: true, tint: EVIL });
          else who('foe', 'skull', 'idle', t > 860 ? 0 : loop(t, 10, 8), b + push, 0, { flip: true, tint: EVIL, angle: t > 860 ? 9 + Math.sin(t / 120) * 4 : 0 });
          if (t >= 840 && t < 1160) {
            const q = span(t, 840, 1160);
            pic('arc', 'guard_arc', 0, a + 34, -36, { tint: 0xffe066, sx: 0.6 + q * 0.35, alpha: 1 - q });
          }
          spark(t, 850, 2, -34);
          if (t > 880) stars(t, b + push, -82);
        },
        still() {
          who('was', 'skull', 'attack', 2, b, 0, { ...GHOST, flip: true, tint: EVIL });
          who('foe', 'skull', 'idle', 0, b + 8, 0, { flip: true, tint: EVIL, angle: 11 });
          who('hero', 'skull', 'attack', 3, a);
          pic('arc', 'guard_arc', 0, a + 40, -34, { tint: 0xffe066, sx: 0.6 });
          stars(260, b + 8, -82);
        },
      };
    },
    crouch: () => {
      const over = -72;
      return {
        dur: 1700,
        cue: { at: 260, hold: 1040 },
        draw(t) {
          const low = t > 260 && t < 1300;
          who('hero', 'skull', low ? 'c_idle' : 'idle', loop(t, 10, 8), 0);
          if (t > 420 && t < 1220) bone('shot', t, mix(lw / 2 - 18, -lw / 2 + 18, span(t, 420, 1220)), over, { sx: 0.9 });
        },
        still() {
          who('was', 'skull', 'idle', 0, 0, 0, { alpha: 0.3 });
          who('hero', 'skull', 'c_idle', 0, 0);
          dots(path(3, (q) => [mix(lw / 2 - 18, 6, q), over]));
          bone('shot', 0, -22, over, { sx: 0.9 });
        },
      };
    },
    run: () => {
      const [a, b] = [-edge + 40, edge - 42];
      const at = (t: number) => mix(a, b, span(t, 460, 1000));
      const trail = (name: string, px: number, f: number, alpha: number) => who(name, 'skull', 'run', f, px, 0, { alpha, tint: 0x9fe8ff });
      return {
        dur: 1700,
        cue: { at: 240, hold: 800 },
        draw(t) {
          const go = t > 460 && t < 1000;
          if (go || (t >= 1000 && t < 1140)) for (let i = 3; i > 0; i--) if (t - i * 55 > 460) trail(`g${i}`, at(t - i * 55), loop(t - i * 55, 19, 6), 0.42 - i * 0.1);
          who('hero', 'skull', go ? 'run' : 'idle', go ? loop(t, 19, 6) : loop(t, 10, 8), at(t), 0, { angle: go ? 7 : 0 });
          for (let i = 0; i < 4; i++) puff(`d${i}`, t, 470 + i * 130, at(470 + i * 130) - 18, 0);
        },
        still() {
          for (const [i, q] of [[3, 0.05], [2, 0.38], [1, 0.7]]) trail(`g${i}`, mix(a, b, q), i, 0.62 - i * 0.13);
          pic('d0', 'dust', 1, a - 4, -8);
          pic('d1', 'dust', 2, mix(a, b, 0.42), -6);
          who('hero', 'skull', 'run', 3, b, 0, { angle: 7 });
        },
      };
    },
    reserve: () => {
      const a = -Math.min(26, lw / 2 - 60);
      const fly = (q: number): [number, number] => [mix(a + 20, slotX, q), mix(-16, slotY, q) - Math.sin(q * Math.PI) * 14];
      return {
        dur: 2000,
        cue: { at: 300, hold: 1000 },
        draw(t) {
          slot(t > 900 && t < 1250);
          who('hero', 'skull', t > 300 && t < 1300 ? 'c_idle' : 'idle', loop(t, 10, 8), a);
          const q = span(t, 580, 900);
          const [px, py] = fly(q * q);
          bone('item', q > 0 && q < 1 ? t : 0, px, q ? py : -16, { sx: mix(1, 0.72, q) });
          spark(t, 900, slotX, slotY);
        },
        still() {
          slot(true);
          bone('was', 0, a + 24, -16, GHOST);
          who('hero', 'skull', 'c_idle', 0, a);
          dots(path(3, (q) => fly(mix(0.25, 0.8, q))));
          bone('item', 0, slotX, slotY, { sx: 0.72 });
        },
      };
    },
    drop: () => {
      const land = Math.min(lw / 2 - 30, 30);
      const fall = (q: number): [number, number] => [mix(slotX, land, q), mix(slotY, -18, q * q)];
      return {
        dur: 1900,
        cue: { at: 400, taps: 1 },
        draw(t) {
          slot(t > 400 && t < 640);
          who('hero', 'skull', 'idle', loop(t, 10, 8), -40);
          const q = span(t, 520, 1000);
          const [px, py] = fall(q);
          const hop = t > 1000 ? Math.abs(Math.sin(span(t, 1000, 1300) * Math.PI)) * 12 : 0;
          bone('item', q > 0 && q < 1 ? t : 0, px, py - hop, { sx: mix(0.72, 1, q) });
          puff('d0', t, 1000, land, 0, 0.9);
          spark(t, 420, slotX, slotY);
        },
        still() {
          slot(false);
          bone('was', 0, slotX, slotY, { sx: 0.72, alpha: 0.4 });
          who('hero', 'skull', 'idle', 0, -40);
          dots(path(3, (q) => fall(mix(0.35, 0.85, q))));
          bone('item', 0, land, -18);
        },
      };
    },
  };
  const play = make[id]();
  const paint = (fn: () => void) => {
    if (!root.scene) return;
    begin();
    fn();
    end();
  };
  const stage: Stage = {
    obj: root,
    dur: play.dur,
    cue: play.cue,
    frame: (t) => paint(() => play.draw(t)),
    rest: () => paint(play.still),
    destroy: () => {
      if (root.scene) root.destroy();
      if (scene.textures.exists(key)) scene.textures.remove(key);
    },
  };
  stage.rest();
  return stage;
}
