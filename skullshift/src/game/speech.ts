import Phaser from 'phaser';
import { say } from './buttons';
import { noTr, tr } from '../i18n';
import { BODY_FONT, DEPTH, FONT, VIEW } from '../config';
import { textPx } from './settings';
import { worldPx } from '../ui/fit';

const INK = 0x1d1a2b;
/** Altura (px de tela) da faixa do alto do HUD que o balão não cobre. */
const HUD_TOP = 44;
/**
 * Canto de cima do HUD de quem joga sozinho (avatar, vidas e RESERVA), em px de tela: o `Hud` preenche e o
 * balão desvia. Zerado quando não há esse bloco (2 jogadores, sem RESERVA).
 */
export const hudCorner = { right: 0, bottom: 0 };

/**
 * Tira o balão de cima do canto do HUD: desliza para a direita dele ou, sem lugar, desce abaixo dele.
 * Recebe e devolve o lado esquerdo e o topo do balão, em px do mundo contados do canto da câmera.
 */
export function dodgeCorner(left: number, top: number, w: number, viewW: number, right: number, bottom: number): { left: number; top: number } {
  if (left >= right || top >= bottom) return { left, top };
  if (right + w <= viewW) return { left: right, top };
  return { left, top: bottom };
}

/** Placa clara: o nome vai em tinta escura (branco sobre creme não se lia). */
const light = (c: number): boolean => 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255) > 150;

/**
 * Balão de fala em pixel art que segue alguém no mundo: borda escura, fundo creme,
 * rabicho em degraus apontando para quem fala e plaquinha com o nome.
 */
export class SpeechBubble {
  /** Altura mínima do topo do balão (px do mundo): na luta com barra de chefe, abaixo dela. */
  floorTop?: () => number;
  readonly box: Phaser.GameObjects.Container;
  private follow: () => void;

  constructor(
    private scene: Phaser.Scene,
    private anchor: () => { x: number; y: number },
    text: string,
    name: string,
    color: number,
    /** Fala "de longe" (o Xamã fora de cena): balão no canto de cima, sem rabicho. */
    private far = false,
  ) {
    // Tamanho do texto (aba AJUDA): com 100% no computador, 17 px e largura 300. Em tela pequena a letra
    // cresce até 12 px reais (escala e zoom contados) e o balão alarga junto, até 90% do que a câmera mostra.
    const cam = scene.cameras.main;
    const size = Math.max(parseFloat(textPx(17)), worldPx(17, cam.zoom));
    const wrap = Math.round(Math.min((300 * size) / 17, (cam.width / cam.zoom) * 0.9 - 28));
    const body = noTr(
      scene.add.text(0, 0, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color: '#1d1a2b', lineSpacing: 4, wordWrap: { width: wrap } }),
    )
      .setText(say(text))
      .setOrigin(0.5, 1);
    const w = Math.max(160, body.width + 28);
    const h = body.height + 26;
    const g = scene.add.graphics();
    const tail = scene.add.graphics();
    const x0 = -w / 2;
    const y0 = -h - 14;
    g.fillStyle(INK, 1).fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
    g.fillStyle(0xfff7dc, 1).fillRect(x0, y0, w, h);
    g.fillStyle(0xe8d9a8, 1).fillRect(x0, y0 + h - 4, w, 4);
    // Rabicho em degraus.
    for (let i = 0; i < 4; i++) {
      tail.fillStyle(INK, 1).fillRect(-8 + i * 2 - 3, y0 + h + i * 4, 16 - i * 4 + 6, 4);
      tail.fillStyle(0xe8d9a8, 1).fillRect(-8 + i * 2, y0 + h + i * 4 - (i === 0 ? 4 : 0), 16 - i * 4, i === 0 ? 8 : 4);
    }
    body.setPosition(0, y0 + h - 12);
    // Traduz o nome antes de pôr em maiúsculas (em maiúsculas a chave de tradução não bate).
    const tag = noTr(scene.add.text(x0 + 12, y0 - 2, tr(name).toUpperCase(), { fontFamily: FONT, fontSize: `${Math.max(parseFloat(textPx(15)), worldPx(15, cam.zoom, 11.3))}px`, color: light(color) ? '#1d1a2b' : '#ffffff' })).setOrigin(0, 0.5);
    const plate = scene.add.graphics();
    // A plaquinha acompanha a altura do nome (26/22 px com o texto em 100%).
    const ph = Math.max(26, Math.round(tag.height) + 8);
    plate.fillStyle(INK, 1).fillRect(tag.x - 8, tag.y - ph / 2, tag.width + 16, ph);
    plate.fillStyle(color, 1).fillRect(tag.x - 6, tag.y - ph / 2 + 2, tag.width + 12, ph - 4);
    const panel = scene.add.container(0, 0, [g, body, plate, tag]);
    this.box = scene.add.container(0, 0, [tail, panel]).setDepth(DEPTH.fx + 3).setScale(0.6).setAlpha(0);
    scene.tweens.add({ targets: this.box, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });
    const place = () => {
      const a = this.anchor();
      this.box.setPosition(Math.round(a.x), Math.round(a.y));
      // O balão não sai da tela: desliza para dentro e o rabicho continua apontando para quem fala.
      const view = scene.cameras.main.worldView;
      const half = w / 2 + 12;
      const cx = Phaser.Math.Clamp(a.x, view.x + half, view.right - half);
      panel.x = Math.round(Phaser.Math.Clamp(cx - a.x, -w / 2 + 20, w / 2 - 20));
      // Nem por cima da faixa do alto do HUD (bolinhas das áreas, contador): quando quem fala pula
      // alto, o balão desce o que precisar e o rabicho some, porque já não aponta para ninguém.
      // (Só quando a câmera começa no alto da tela; em retrato e tela dividida o HUD fica fora dela.)
      const cam = scene.cameras.main;
      const minTop = Math.max(view.y + (cam.y === 0 ? HUD_TOP / cam.zoom : 0), this.floorTop?.() ?? -Infinity);
      if (this.far) {
        // Canto de cima, logo abaixo do HUD: longe do chão, onde estão o herói e os inimigos.
        // Inteiro dentro da tela (sem o limite do rabicho) e abaixo de onde pedirem (barra do chefe).
        panel.x = Math.round(view.right - half - 8 - a.x);
        panel.y = Math.round(Math.max(minTop + 22, a.y) - (a.y + y0));
        tail.setVisible(false);
        return;
      }
      const push = minTop - (a.y + y0 - 15);
      if (push <= 0) {
        panel.y = 0;
        tail.setVisible(true);
        return;
      }
      // Sem espaço acima de quem fala: o balão vai para o lado dele, nunca por cima do próprio falante.
      tail.setVisible(false);
      panel.y = Math.round(push);
      const side = w / 2 + 46;
      const right = a.x + side + w / 2 + 12 <= view.right;
      const px = right ? side : -side;
      panel.x = Math.round(Phaser.Math.Clamp(a.x + px, view.x + half, view.right - half) - a.x);
    };
    this.follow = () => {
      place();
      const cam = scene.cameras.main;
      if (!hudCorner.right || cam.y !== 0) return;
      const view = cam.worldView;
      const k = view.width / VIEW.w;
      const x = this.box.x + panel.x;
      const y = this.box.y + panel.y;
      // 12 px de folga; o topo do balão conta a plaquinha do nome.
      const lead = ph / 2 + 2;
      const l = x + x0 - 12 - view.x;
      const t = y + y0 - lead - view.y;
      const to = dodgeCorner(l, t, w + 24, view.width, hudCorner.right * k, hudCorner.bottom * k);
      if (to.left === l && to.top === t) return;
      panel.x = Math.round(panel.x + to.left - l);
      panel.y = Math.round(panel.y + to.top - t);
      // O rabicho só fica enquanto ainda nasce do balão.
      if (to.top !== t || Math.abs(panel.x) > w / 2 - 20) tail.setVisible(false);
    };
    this.follow();
    scene.events.on('update', this.follow);
    // Se a cena sair ou reiniciar com o balão aberto, ele para de seguir quem já não existe.
    scene.events.once('shutdown', () => scene.events.off('update', this.follow));
  }

  private closed = false;

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.scene.events.off('update', this.follow);
    this.scene.tweens.add({ targets: this.box, alpha: 0, scale: 0.8, duration: 160, onComplete: () => this.box.destroy() });
  }
}
