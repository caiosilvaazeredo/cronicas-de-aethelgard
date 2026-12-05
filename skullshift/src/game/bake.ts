import Phaser from 'phaser';

let bakeN = 0;
/** Largura máxima de cada pedaço (texturas muito largas não cabem em todo celular). */
const PIECE = 2048;
/**
 * Desenho vetorial que não muda vira imagem: o Phaser refaz os triângulos de um Graphics a cada
 * quadro (a fase do céu tem dezenas de nuvens com centenas de formas cada; o mapa do mundo,
 * milhares de elos de corrente). A imagem é desenhada pela própria placa de vídeo a partir do
 * Graphics, então fica igual. (x, y, w, h): área ocupada, relativa à posição do Graphics. Área
 * larga vira um Container com pedaços lado a lado (na mesma posição do Graphics). As texturas
 * somem junto com a cena.
 */
export function bakeGfx(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.Container {
  const s = g.scene;
  // (Teste: `window.__noBake = true` deixa o desenho vetorial, para comparar a aparência.)
  if ((window as unknown as { __noBake?: boolean }).__noBake) return g as unknown as Phaser.GameObjects.Image;
  const pieces: Phaser.GameObjects.Image[] = [];
  const W = Math.ceil(w);
  const H = Math.ceil(h);
  const split = W > PIECE;
  for (let px = 0; px < W; px += PIECE) {
    const key = `__baked${bakeN++}`;
    const dt = s.textures.addDynamicTexture(key, Math.min(PIECE, W - px), H);
    if (!dt) break;
    dt.draw(g, -x - px, -y);
    s.events.once('shutdown', () => s.textures.remove(key));
    pieces.push(split ? s.make.image({ x: x + px, y, key }, false).setOrigin(0) : s.add.image(g.x + x, g.y + y, key).setOrigin(0));
  }
  if (!pieces.length) return g as unknown as Phaser.GameObjects.Image;
  const out = split ? s.add.container(g.x, g.y, pieces) : pieces[0];
  out.setDepth(g.depth).setScrollFactor(g.scrollFactorX, g.scrollFactorY);
  g.destroy();
  return out;
}

/**
 * Elipse cheia (cor sólida) como imagem centrada em (x, y), com a textura compartilhada entre
 * elipses iguais. Com `alpha` na imagem fica igual a fillStyle(cor, alpha).fillEllipse: cada
 * forma de um Graphics já é misturada sozinha com o que está atrás, e a transparência de quem
 * a contém (um Container) multiplica a dela, como acontecia com a do Graphics.
 */
export function ellipseImage(s: Phaser.Scene, x: number, y: number, w: number, h: number, color: number, alpha: number): Phaser.GameObjects.Image {
  const tw = 2 * Math.ceil(w / 2) + 2;
  const th = 2 * Math.ceil(h / 2) + 2;
  const key = `__ell_${color.toString(16)}_${w}_${h}`;
  if (!s.textures.exists(key)) {
    const dt = s.textures.addDynamicTexture(key, tw, th);
    const g = s.make.graphics({}, false).fillStyle(color, 1).fillEllipse(tw / 2, th / 2, w, h);
    dt?.draw(g);
    g.destroy();
    s.events.once('shutdown', () => s.textures.remove(key));
  }
  return s.add.image(x, y, key).setAlpha(alpha);
}
