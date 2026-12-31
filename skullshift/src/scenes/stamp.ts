import type Phaser from 'phaser';

/**
 * Desenho que fica parado na tela: feito uma vez com `Graphics`, guardado em textura e usado como imagem.
 * Um `Graphics` na tela refaz os cantos redondos a cada quadro, e isso pesa no celular.
 *
 * `draw` desenha a partir do canto (0, 0). A textura sai no tamanho real da tela (computador: até 2x),
 * para a borda continuar nítida, e é solta quando a cena fecha.
 */
export function stamp(
  scene: Phaser.Scene,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  draw: (g: Phaser.GameObjects.Graphics, w: number, h: number) => void,
): Phaser.GameObjects.Image {
  const [W, H] = [Math.round(w), Math.round(h)];
  const k = scene.sys.canvas.width / scene.scale.width || 1;
  const key = `stamp_${scene.sys.settings.key}_${name}_${W}x${H}@${k.toFixed(2)}`;
  if (!scene.textures.exists(key)) {
    const g = scene.make.graphics({}, false).setScale(k);
    draw(g, W, H);
    g.generateTexture(key, Math.ceil(W * k), Math.ceil(H * k));
    g.destroy();
    scene.events.once('shutdown', () => scene.textures.remove(key));
  }
  // Canto em número inteiro: meio pixel borraria a borda.
  return scene.add.image(Math.round(x - W / 2) + W / 2, Math.round(y - H / 2) + H / 2, key).setDisplaySize(W, H);
}
