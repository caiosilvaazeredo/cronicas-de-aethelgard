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
export function textResolution(level = quality()): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const base = Math.min(3, Math.max(2, Math.ceil(dpr * 2) / 2));
  // Opção "Nitidez do texto": simples (1×), nítida (a de sempre) ou máxima.
  return level === 0 ? 1 : level === 2 ? Math.min(4, base + 1) : base;
}

let quality: () => number = () => 1;
let inUse = 0;

/** A opção mudou: refaz as letras que já estão na tela. */
export function retext(game: Phaser.Game): void {
  const res = textResolution();
  if (!inUse || res === inUse) return;
  const was = inUse;
  inUse = res;
  const walk = (list: Phaser.GameObjects.GameObject[]) => {
    for (const o of list) {
      if (o instanceof Phaser.GameObjects.Text) {
        // Só as que usam a nossa resolução (quem pediu a sua própria fica como está).
        if (o.style.resolution === was) o.setResolution(res);
      } else if (o instanceof Phaser.GameObjects.Container) walk(o.list);
    }
  };
  for (const s of game.scene.getScenes(false)) if (s.sys.displayList) walk(s.children.list);
}

export function sharpenText(level: () => number = () => 1): void {
  quality = level;
  const styleProto = Phaser.GameObjects.TextStyle.prototype as unknown as {
    setStyle: (style: unknown, updateText?: boolean, setDefaults?: boolean) => unknown;
    resolution: number;
    __sharp?: boolean;
  };
  if (styleProto.__sharp) return;
  styleProto.__sharp = true;
  inUse = textResolution();
  const origStyle = styleProto.setStyle;
  styleProto.setStyle = function (this: typeof styleProto, style, updateText, setDefaults) {
    // Sem resolução pedida (0 = padrão do Phaser, que vira 1): usa a nossa.
    const s = style as { resolution?: number } | undefined;
    const out = origStyle.call(this, style, false, setDefaults);
    if (!s?.resolution && (setDefaults || this.resolution <= 1)) this.resolution = inUse;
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
