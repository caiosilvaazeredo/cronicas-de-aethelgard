import Phaser from 'phaser';

/**
 * Corta o que está longe da câmera (otimização para celular). Uma fase tem 400 a 500 objetos e
 * mais de 100 animações (árvores, moitas, espuma do mar em cada bloco...), quase tudo fora da
 * tela (a fase tem 5 telas de largura). A cada poucos quadros, o que está fora de todas as
 * câmeras do mundo deixa de ser desenhado (bit da câmera no `cameraFilter`, sem mexer no
 * `visible`, que o jogo usa para outras coisas) e a animação dele pausa; volta ao chegar perto.
 *
 * Só objetos de cenário: sem corpo físico (jogadores, inimigos e itens ficam de fora), presos ao
 * mundo (scrollFactor 1) e de tamanho conhecido (imagens, sprites, retângulos, textos...). Desenhos
 * vetoriais (Graphics) não têm tamanho: entram quando quem os cria informa a área (`cullRect`), como
 * as nuvens-chão do céu (refazer cada uma a cada quadro, mesmo fora da tela, pesava muito).
 * Emissores de partículas também entram quando têm a área informada: fora da tela eles pausam.
 */
export function cullArea(o: Phaser.GameObjects.GameObject, x: number, y: number, w: number, h: number): void {
  (o as unknown as { cullRect: [number, number, number, number] }).cullRect = [x, y, w, h];
}

type Obj = Phaser.GameObjects.GameObject &
  Phaser.GameObjects.Components.Transform &
  Phaser.GameObjects.Components.Origin &
  Phaser.GameObjects.Components.ScrollFactor & {
    displayWidth: number;
    displayHeight: number;
    cameraFilter: number;
    anims?: Phaser.Animations.AnimationState;
    __cullBits?: number;
    __cullPaused?: boolean;
    noCull?: boolean;
    /** Desenho vetorial (Graphics): área ocupada [x, y, largura, altura], relativa à posição dele. */
    cullRect?: [number, number, number, number];
  };

const TYPES = new Set(['Image', 'Sprite', 'TileSprite', 'Rectangle', 'Ellipse', 'Text', 'Arc']);
/** Folga além da borda da tela (para nada "aparecer do nada" ao andar). */
const MARGIN = 320;

export class Culler {
  private frame = 0;

  constructor(
    private scene: Phaser.Scene,
    private cams: () => Phaser.Cameras.Scene2D.Camera[],
  ) {}

  update(): void {
    if (++this.frame % 6) return;
    // (Teste: `window.__noCull = true` desliga, para comparar o desempenho.)
    if ((window as unknown as { __noCull?: boolean }).__noCull) return;
    const cams = this.cams().filter((c) => c.visible);
    if (!cams.length) return;
    const views = cams.map((c) => c.worldView);
    for (const raw of this.scene.children.list) {
      const o = raw as Obj;
      const r = o.cullRect;
      if (!(r || TYPES.has(o.type)) || o.body || o.noCull || o.scrollFactorX !== 1 || o.scrollFactorY !== 1) continue;
      const w = r ? r[2] : o.displayWidth;
      const h = r ? r[3] : o.displayHeight;
      // Enormes (fundos, água corrida): sempre aparecem. (Desenhos com área informada: sempre cortáveis.)
      if (!(w > 0) || (!r && w > 2000)) continue;
      const x0 = r ? o.x + r[0] : o.x - w * o.originX;
      const y0 = r ? o.y + r[1] : o.y - h * o.originY;
      let offAll = true;
      cams.forEach((c, i) => {
        const v = views[i];
        const off = x0 + w < v.x - MARGIN || x0 > v.right + MARGIN || y0 + h < v.y - MARGIN || y0 > v.bottom + MARGIN;
        const bit = c.id;
        const mine = ((o.__cullBits ?? 0) & bit) !== 0;
        if (off) {
          if (!mine && !(o.cameraFilter & bit)) {
            o.cameraFilter |= bit;
            o.__cullBits = (o.__cullBits ?? 0) | bit;
          }
        } else {
          offAll = false;
          if (mine) {
            o.cameraFilter &= ~bit;
            o.__cullBits = (o.__cullBits ?? 0) & ~bit;
          }
        }
      });
      if (o.type === 'ParticleEmitter') {
        const e = o as unknown as Phaser.GameObjects.Particles.ParticleEmitter;
        if (offAll && e.active) {
          e.pause();
          o.__cullPaused = true;
        } else if (!offAll && o.__cullPaused) {
          o.__cullPaused = false;
          e.resume();
        }
        continue;
      }
      const a = o.anims;
      if (!a) continue;
      if (offAll && a.isPlaying && !a.isPaused) {
        a.pause();
        o.__cullPaused = true;
      } else if (!offAll && o.__cullPaused) {
        o.__cullPaused = false;
        a.resume();
      }
    }
  }
}
