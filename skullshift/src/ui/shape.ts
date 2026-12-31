import Phaser from 'phaser';

/**
 * Caixa de cantos redondos assada em textura. Um Graphics refaz as curvas a cada quadro e pesa no
 * celular; aqui o desenho é feito uma vez e só o miolo estica, então a textura é pequena e serve a
 * qualquer tamanho. Sai igual ao Graphics, ponto a ponto, também na alta resolução do computador.
 */
export interface Layer {
  c: number;
  a?: number;
  /** Folga de cada lado até a borda da peça: esquerda, cima, direita, baixo. */
  in: [l: number, t: number, r: number, b: number];
  /** Raio de todos os cantos, ou de cada um: cima-esquerda, cima-direita, baixo-direita, baixo-esquerda. */
  r?: number | [number, number, number, number];
  /** Altura fixa a partir de cima (um fio de luz, uma tarja). Sem ela, vai até a folga de baixo. */
  h?: number;
}
export interface Shape extends Phaser.GameObjects.Image {
  /** Troca o desenho (outro estado) ou a medida. */
  draw(layers: Layer[], w?: number, h?: number): this;
}

/** Trechos de um eixo: onde fica na peça e na textura (px do jogo). O do meio estica. */
interface Axis {
  /** Beiras que não esticam. Com `size`, o eixo inteiro é assado nessa medida. */
  a: number;
  b: number;
  size?: number;
}
interface Baked {
  key: string;
  k: number;
  x: Axis;
  y: Axis;
}
interface State {
  layers: Layer[];
  w: number;
  h: number;
  tex?: Baked;
}

/** Miolo guardado na textura, só para esticar. */
const MID = 4;
/** Passou disto, as texturas que ninguém usa saem. */
const KEEP = 64;
const uses = new Map<string, number>();

const radii = (l: Layer): [number, number, number, number] => (Array.isArray(l.r) ? l.r : [l.r ?? 0, l.r ?? 0, l.r ?? 0, l.r ?? 0]);

/** Beiras de um eixo: tudo o que é curva ou folga fica fora do miolo. Múltiplas de 4: caem no pixel em qualquer escala. */
export function axis(near: number, far: number, size: number): Axis {
  const [a, b] = [Math.ceil(near / 4) * 4, Math.ceil(far / 4) * 4];
  return a + b >= size ? { a: size, b: 0, size } : { a, b };
}
/** Uma camada numa peça de vw x vh: por linha de pixel, de onde até onde pinta (ou null). */
export function rowSpan(l: Layer, vw: number, vh: number, k: number, j: number): [from: number, to: number] | null {
  const [x0, y0, x1] = [l.in[0], l.in[1], vw - l.in[2]];
  const y1 = l.h === undefined ? vh - l.in[3] : y0 + l.h;
  const y = (j + 0.5) / k;
  // Empate na vertical: a placa de vídeo conta de baixo para cima, por isso o lado se inverte.
  if (y <= y0 || y > y1) return null;
  const [tl, tr, br, bl] = radii(l);
  const cut = (r: number, d: number) => (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0);
  const from = x0 + Math.max(cut(tl, y - y0), cut(bl, y1 - y));
  const to = x1 - Math.max(cut(tr, y - y0), cut(br, y1 - y));
  // O pixel entra quando o centro dele está dentro, como na placa de vídeo.
  const [a, b] = [Math.ceil(from * k - 0.5) + 0, Math.ceil(to * k - 0.5) + 0];
  return b > a ? [a, b] : null;
}

/** Pontos de tela por px do jogo (acima de 1 só na alta resolução do computador). */
const screenScale = (g: Phaser.Game): number => Math.max(1, Math.round((g.canvas.width / g.scale.baseSize.width) * 4) / 4 || 1);

function bake(scene: Phaser.Scene, s: State, k: number): Baked {
  const edge = (i: number) => Math.max(...s.layers.map((l) => l.in[i] + Math.max(...radii(l))));
  const x = axis(edge(0), edge(2), s.w);
  const y = axis(Math.max(edge(1), ...s.layers.map((l) => (l.h === undefined ? 0 : l.in[1] + l.h))), edge(3), s.h);
  const [vw, vh] = [x.size ?? x.a + MID + x.b, y.size ?? y.a + MID + y.b];
  const key = `ui_sh_${k}_${x.size ?? ''}_${y.size ?? ''}_${s.layers.map((l) => [l.c.toString(16), l.a ?? 1, ...l.in, radii(l).join(), l.h ?? ''].join()).join(';')}`;
  if (!scene.textures.exists(key)) {
    if (uses.size >= KEEP)
      for (const [old, n] of uses)
        if (!n) {
          uses.delete(old);
          if (scene.textures.exists(old)) scene.textures.remove(old);
        }
    const [W, H] = [Math.max(1, Math.ceil(vw * k)), Math.max(1, Math.ceil(vh * k))];
    const tex = scene.textures.createCanvas(key, W, H)!;
    const c = tex.getContext();
    for (const l of s.layers) {
      c.fillStyle = `#${l.c.toString(16).padStart(6, '0')}`;
      c.globalAlpha = l.a ?? 1;
      for (let j = 0; j < H; j++) {
        const row = rowSpan(l, vw, vh, k, j);
        if (row) c.fillRect(row[0], j, row[1] - row[0], 1);
      }
    }
    tex.refresh();
  }
  return { key, k, x, y };
}

/** Cortes de um eixo: [na peça, na textura] do começo ao fim. O miolo lê o centro dele, longe das beiras. */
function cuts(a: Axis, size: number): Array<[p0: number, p1: number, t0: number, t1: number]> {
  if (a.size !== undefined) return [[0, size, 0, size]];
  const mid = a.a + MID / 2;
  return [
    [0, a.a, 0, a.a],
    [a.a, size - a.b, mid, mid],
    [size - a.b, size, a.a + MID, a.a + MID + a.b],
  ];
}

type Render = (this: unknown, renderer: unknown, src: Phaser.GameObjects.Image, camera: Phaser.Cameras.Scene2D.Camera, parent?: Phaser.GameObjects.Components.TransformMatrix) => void;
interface Pipe {
  setGameObject(o: unknown): number;
  batchQuad(...a: unknown[]): boolean;
}

/** Peça de `w` x `h` centrada em (x, y). Uma só por cartão ou placa: é um objeto, não nove. */
export function shape(scene: Phaser.Scene, x: number, y: number, w: number, h: number, layers: Layer[]): Shape {
  const s: State = { layers, w, h };
  const im = scene.add.image(x, y, '__DEFAULT') as Shape;
  const use = (next?: Baked) => {
    if (s.tex?.key === next?.key) return;
    if (next) uses.set(next.key, (uses.get(next.key) ?? 0) + 1);
    if (s.tex) uses.set(s.tex.key, Math.max(0, (uses.get(s.tex.key) ?? 1) - 1));
    s.tex = next;
    if (next) im.setTexture(next.key);
  };
  const ready = (): Baked => {
    const k = screenScale(scene.game);
    if (s.tex?.k !== k) use(bake(scene, s, k));
    return s.tex!;
  };
  im.draw = (next, nw = s.w, nh = s.h) => {
    [s.layers, s.w, s.h] = [next, nw, nh];
    use(bake(scene, s, screenScale(scene.game)));
    im.setSize(s.w, s.h);
    return im;
  };
  im.draw(layers);
  im.once('destroy', () => use());

  const glDraw: Render = (renderer, src, camera, parent) => {
    const t = ready();
    const pipes = (renderer as Phaser.Renderer.WebGL.WebGLRenderer).pipelines;
    camera.addToRenderList(src);
    const pipe = pipes.set(src.pipeline, src) as unknown as Pipe;
    const m = Phaser.GameObjects.GetCalcMatrix(src, camera, parent as Phaser.GameObjects.Components.TransformMatrix).calc;
    pipes.preBatch(src);
    const unit = pipe.setGameObject(src);
    const color = (((camera.alpha * src.alpha * 255) | 0) * 0x1000000 + 0xffffff) >>> 0;
    const { frame } = src;
    const [tw, th] = [frame.width / t.k, frame.height / t.k];
    // Sem giro nem escala, a borda cai no mesmo pixel em que o Graphics a poria.
    const still = m.b === 0 && m.c === 0 && Math.abs(m.a - 1) < 1e-4 && Math.abs(m.d - 1) < 1e-4;
    const atX = (v: number) => (still ? Math.ceil(v * t.k - 0.5 - 1e-3) / t.k : v);
    const atY = (v: number) => (still ? Math.floor(v * t.k + 0.5 + 1e-3) / t.k : v);
    for (const [y0, y1, v0, v1] of cuts(t.y, s.h))
      for (const [x0, x1, u0, u1] of cuts(t.x, s.w)) {
        const [X0, Y0, X1, Y1] = [x0 - s.w / 2, y0 - s.h / 2, x1 - s.w / 2, y1 - s.h / 2];
        const px = (a: number, b: number) => atX(m.getX(a, b));
        const py = (a: number, b: number) => atY(m.getY(a, b));
        pipe.batchQuad(src, px(X0, Y0), py(X0, Y0), px(X0, Y1), py(X0, Y1), px(X1, Y1), py(X1, Y1), px(X1, Y0), py(X1, Y0), u0 / tw, v0 / th, u1 / tw, v1 / th, color, color, color, color, src.tintFill, frame.glTexture, unit);
      }
    pipes.postBatch(src);
  };
  /** Aparelho sem WebGL. */
  const flatDraw: Render = (renderer, src, camera, parent) => {
    const t = ready();
    const r = renderer as Phaser.Renderer.Canvas.CanvasRenderer;
    const ctx = r.currentContext;
    camera.addToRenderList(src);
    if (!Phaser.Renderer.Canvas.SetTransform(r, ctx, src, camera, parent as Phaser.GameObjects.Components.TransformMatrix)) return;
    const img = src.frame.source.image as CanvasImageSource;
    for (const [y0, y1, v0, v1] of cuts(t.y, s.h))
      for (const [x0, x1, u0, u1] of cuts(t.x, s.w))
        ctx.drawImage(img, u0 * t.k, v0 * t.k, Math.max(1, (u1 - u0) * t.k), Math.max(1, (v1 - v0) * t.k), x0 - s.w / 2, y0 - s.h / 2, x1 - x0, y1 - y0);
    ctx.restore();
  };
  Object.assign(im, { renderWebGL: glDraw, renderCanvas: flatDraw });
  return im;
}

/** Placa lisa de cantos redondos (uma cor só). */
export function plate(scene: Phaser.Scene, x: number, y: number, w: number, h: number, c: number, r: number, a = 1): Shape {
  return shape(scene, x, y, w, h, [{ c, a, in: [0, 0, 0, 0], r }]);
}
