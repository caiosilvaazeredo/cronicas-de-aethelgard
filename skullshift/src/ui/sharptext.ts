import Phaser from 'phaser';

/**
 * Textos mais nítidos.
 *
 * O jogo usa pixelArt: true (sprites sem suavizar). Com isso, os textos eram desenhados em
 * resolução 1 e filtrados sem suavização. Nos botões encolhidos (0,85×) e nos textos que crescem
 * (1,08×), sobravam letras serrilhadas e manchadas.
 *
 * Agora todo texto é desenhado em resolução maior (2× a 3×, conforme a tela) e com filtro suave
 * só no texto, que fica liso em qualquer escala. Sprites e cenário continuam em pixel art.
 */
export function textResolution(): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.min(3, Math.max(2, Math.ceil(dpr * 2) / 2));
}

export function sharpenText(): void {
  const styleProto = Phaser.GameObjects.TextStyle.prototype as unknown as {
    setStyle: (style: unknown, updateText?: boolean, setDefaults?: boolean) => unknown;
    resolution: number;
    __sharp?: boolean;
  };
  if (styleProto.__sharp) return;
  styleProto.__sharp = true;
  const res = textResolution();
  const origStyle = styleProto.setStyle;
  styleProto.setStyle = function (this: typeof styleProto, style, updateText, setDefaults) {
    // Sem resolução pedida (0 = padrão do Phaser, que vira 1): usa a nossa.
    const s = style as { resolution?: number } | undefined;
    const out = origStyle.call(this, style, false, setDefaults);
    if (!s?.resolution && (setDefaults || this.resolution <= 1)) this.resolution = res;
    if (updateText !== false) (this as unknown as { update(b: boolean): void }).update(true);
    return out;
  };

  const textProto = Phaser.GameObjects.Text.prototype as unknown as { updateText: () => unknown };
  const origUpdate = textProto.updateText;
  textProto.updateText = function (this: Phaser.GameObjects.Text) {
    const out = origUpdate.call(this);
    // Filtro suave só na textura do texto (o jogo todo fica em pixel art).
    const r = this.scene?.sys.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined;
    const gt = this.frame?.source?.glTexture;
    if (r && gt && 'setTextureFilter' in r) r.setTextureFilter(gt, 0);
    return out;
  };
}
