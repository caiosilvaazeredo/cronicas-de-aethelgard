import type Phaser from 'phaser';

/**
 * Pé de verdade das imagens de cenário: muitas figuras têm uma faixa transparente embaixo
 * (a estaca de caveira tem 32 px), e com a origem na borda da imagem elas pareciam voar.
 */

/** Última linha com pixel visível (alfa > limiar) em RGBA w×h; -1 se não há nenhum. */
export function opaqueBottom(rgba: ArrayLike<number>, w: number, h: number, thr = 40): number {
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > thr) return y;
  return -1;
}

/** y do objeto para que a base visível fique em `ground + sink` (afunda um pouco na grama). */
export function seatY(o: { row: number; frameH: number; originY: number; scaleY: number }, ground: number, sink: number): number {
  if (o.row < 0) return ground + sink;
  return ground + sink - (o.row + 1 - o.originY * o.frameH) * o.scaleY;
}

const cache = new Map<string, number>();

/** Linha do pé de um quadro de textura (lida uma vez e guardada). */
export function frameBottom(frame: Phaser.Textures.Frame): number {
  const id = `${frame.texture.key}:${frame.name}`;
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  let row = frame.cutHeight - 1;
  const src = frame.source.image as CanvasImageSource | undefined;
  if (src && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = frame.cutWidth;
    c.height = frame.cutHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(src, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.cutWidth, frame.cutHeight);
      row = opaqueBottom(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    }
  }
  cache.set(id, row);
  return row;
}

/** Assenta a imagem no chão pela base visível (não pela borda da imagem). */
export function seat<T extends Phaser.GameObjects.Image | Phaser.GameObjects.Sprite>(o: T, ground: number, sink = 4): T {
  o.y = seatY({ row: frameBottom(o.frame), frameH: o.frame.cutHeight, originY: o.originY, scaleY: o.scaleY }, ground, sink);
  return o;
}
