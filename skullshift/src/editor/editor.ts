/**
 * Editor de fases (manual, com arrastar e soltar). Abre por cima do jogo (HTML, não Phaser):
 * - à esquerda, a paleta: arraste um elemento para o mapa para criar;
 * - no meio, a fase inteira (todos os cenários, mais a arena do chefe): arraste para mover, puxe
 *   as pontas de um trecho (chão, plataforma, vento...) para mudar o tamanho;
 * - à direita, o elemento escolhido: posição, tipo, texto, apagar, duplicar.
 * As mudanças são salvas neste navegador na hora e o jogo passa a usar a fase editada
 * ("Testar" abre a fase). "Exportar" baixa um arquivo com todas as edições (para pôr em
 * src/data/leveledits.json e valer para todo mundo).
 */
import { LEVELS } from '../game/level';
import { CHARS, type ItemId } from '../game/characters';
import { VARIANTS } from '../game/variants';
import { setFreePlay } from '../game/progress';
import { soloDevices } from '../game/controls';
import {
  SCREEN_TILES, addElement, applyEditable, creatable, editableOf, groundAtEl, hasHeight, hasLength, listElements, moveElement, pristineOf, removeElement, resizeElement, screenCount, setField, writeElements, type El, type Kind,
} from './model';
import { loadEdits, saveEdits } from './store';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Def = (typeof LEVELS)[number];

// ------------------------------------------------------------------
// Nomes, ícones e cores
// ------------------------------------------------------------------

const KIND_NAME: Record<Kind, string> = {
  seg: 'Chão', float: 'Plataforma', deco: 'Enfeite', enemy: 'Inimigo', story: 'Item (história)', versus: 'Item (versus)', hanger: 'Aranha pendurada', sign: 'Placa',
  start: 'Início da história', vstart: 'Início do versus', secret: 'Item secreto', wind: 'Vento',
  key: 'Chave', door: 'Porta', gift: 'Presente', ladder: 'Escada', spring: 'Mola', switch: 'Alavanca de cor', block: 'Bloco colorido', stone: 'Pedra de ouro', tree: 'Árvore (machado)', sheep: 'Ovelha', crab: 'Caranguejo',
  hdoor: 'Porta (casa assombrada)', hkey: 'Chave (casa assombrada)', lever: 'Alavanca', ghost: 'Piso-fantasma', crumble: 'Piso falso', candle: 'Vela',
};
const KIND_ICON: Partial<Record<Kind, string>> = {
  hanger: '🕷️', sign: '🪧', start: '🚩', vstart: '🎮', secret: '🎞️', key: '🔑', door: '🚪', gift: '🎁', ladder: '🪜', spring: '🌀', switch: '🔀', block: '🟥', stone: '🪨', tree: '🌲', sheep: '🐑', crab: '🦀',
  hdoor: '🚪', hkey: '🗝️', lever: '🎚️', candle: '🕯️', wind: '💨',
};
const ITEMS: ItemId[] = ['bone', 'harpoon', 'spear', 'crest', 'web', 'wing', 'torch', 'honey', 'ember', 'acorn', 'horn'];
const ITEM_ICON: Record<ItemId, string> = { bone: '🦴', harpoon: '🔱', spear: '🗡️', crest: '🛡️', web: '🕸️', wing: '🪽', torch: '🔥', honey: '🍯', ember: '✨', acorn: '🌰', horn: '📯' };
const ITEM_NAME: Record<ItemId, string> = { bone: 'Osso', harpoon: 'Arpão', spear: 'Lança', crest: 'Crista', web: 'Teia', wing: 'Asa', torch: 'Tocha', honey: 'Mel', ember: 'Brasa', acorn: 'Bolota', horn: 'Chifre' };
const DECO: Record<string, [string, string]> = {
  tree: ['🌳', 'Árvore'], dead_tree: ['🪾', 'Árvore morta'], bush: ['🌿', 'Arbusto'], rock1: ['🪨', 'Rocha'], rock2: ['🪨', 'Rocha 2'], stone: ['🪨', 'Pedra'], stump: ['🪵', 'Toco'],
  bones: ['🦴', 'Ossos'], skull_spike: ['💀', 'Caveira na estaca'], crystal: ['💎', 'Cristal'], gold: ['🪙', 'Ouro'],
  house: ['🏠', 'Casa'], hut: ['🛖', 'Cabana'], tower: ['🗼', 'Torre'], castle: ['🏰', 'Castelo'], monastery: ['⛪', 'Mosteiro'], barracks: ['🏯', 'Quartel'], archery: ['🎯', 'Arqueiros'],
  fish_hut: ['🎣', 'Cabana de pesca'], pirate_tower: ['🏴‍☠️', 'Torre pirata'], goblin_hut: ['🛖', 'Cabana goblin'], gnome_hut: ['🍄', 'Casa de gnomo'], gnome_tower: ['🍄', 'Torre de gnomo'], cave_mouth: ['🕳️', 'Boca da caverna'],
};
const AVATAR = new Set(['bat', 'bear', 'bee', 'bombfish', 'gnoll', 'gnome', 'goblin', 'imp', 'lizard', 'minotaur', 'panda', 'pig', 'pigrider', 'pshark', 'sgnome', 'shark', 'skull', 'snake', 'spider', 'thief', 'torchgob', 'troll', 'turtle']);
const ENEMIES: string[] = [...Object.keys(CHARS).filter((c) => c !== 'skull' && c !== 'villager'), ...VARIANTS.map((v) => v.id), 'wing', 'wing_fast', 'wing_elite'];
function enemyBase(id: string): string {
  if (id.startsWith('wing')) return 'bat';
  const b = id.split('_')[0];
  return AVATAR.has(b) ? b : AVATAR.has(id) ? id : '';
}
const enemyName = (id: string) => (CHARS as any)[id]?.name ?? id.replace(/_/g, ' ');

/** Cor do chão por conjunto de tiles. */
const GROUND: Record<string, [string, string]> = {
  tilemap: ['#7cc456', '#8a5a3a'], tiles_sand: ['#f0d68a', '#c29a5a'], tiles_ship: ['#b07a4a', '#6e4428'], tiles_prairie: ['#c8d860', '#9a7a3a'], tiles_forest: ['#4f9a4a', '#5a3d2a'],
  tiles_swamp: ['#7a8a3a', '#4a4024'], tiles_mine: ['#9a8a7a', '#5a4a3a'], tiles_volcano: ['#c0503a', '#4a2a24'], tiles_sky: ['#f4f0ff', '#c8c0e8'], tiles_cave: ['#7a8aa0', '#3a4252'],
};

// ------------------------------------------------------------------
// Estilo
// ------------------------------------------------------------------

const CSS = `
.ed{position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:230px 1fr 260px;grid-template-rows:auto 1fr auto;background:#141a24;color:#e8eef6;font:13px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;user-select:none;-webkit-user-select:none}
.ed *{box-sizing:border-box}
.ed button,.ed select,.ed input,.ed textarea{font:inherit;color:inherit}
.ed-top{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:#1d2533;border-bottom:1px solid #2c3748}
.ed-top .t{font-weight:700;letter-spacing:.02em;margin-right:6px}
.ed-top select{max-width:340px}
.ed-btn{background:#2a3546;border:1px solid #3a4860;border-radius:7px;padding:5px 10px;cursor:pointer;white-space:nowrap}
.ed-btn:hover{background:#34425a}.ed-btn:disabled{opacity:.4;cursor:default}
.ed-btn.go{background:#2f7d4f;border-color:#3f9a64}.ed-btn.go:hover{background:#38925c}
.ed-btn.warn{background:#6b2f2f;border-color:#8a3c3c}
.ed select,.ed input[type=text],.ed input[type=number],.ed textarea{background:#0f141c;border:1px solid #3a4860;border-radius:6px;padding:4px 6px}
.ed-sp{flex:1}
.ed-pal{overflow:auto;background:#18202c;border-right:1px solid #2c3748;padding:8px}
.ed-pal input{width:100%;margin-bottom:6px}
.ed-grp{margin:8px 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9fb0c8;cursor:pointer}
.ed-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.ed-pi{background:#222c3c;border:1px solid #33405a;border-radius:7px;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;touch-action:none;overflow:hidden;font-size:9px;text-align:center;color:#b9c6d8;padding:2px}
.ed-pi:hover{border-color:#6c8cc0;background:#28354a}
.ed-pi .ic{font-size:20px;line-height:22px;height:24px;display:flex;align-items:center}
.ed-pi img{height:24px;image-rendering:pixelated}
.ed-pi.wide{grid-column:span 2}
.ed-map{position:relative;overflow:auto;background:#0c1118;touch-action:none}
.ed-world{position:relative;transform-origin:0 0}
.ed-sky{position:absolute;inset:0;background:linear-gradient(#2a4a6a,#5a86b0 70%,#7aa6c8)}
.ed-gridlines{position:absolute;inset:0;pointer-events:none;opacity:.18}
.ed-scr{position:absolute;top:0;bottom:0;border-left:2px dashed rgba(255,255,255,.35);pointer-events:none}
.ed-scr span{position:absolute;top:4px;left:6px;font-weight:700;font-size:12px;color:#fff;text-shadow:0 1px 2px #000;white-space:nowrap}
.ed-scr.arena{background:rgba(160,40,40,.12)}
.ed-floor{position:absolute;left:0;right:0;border-top:1px solid rgba(255,255,255,.25);pointer-events:none}
.ed-water{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(rgba(57,181,253,.35),rgba(20,80,160,.55));pointer-events:none}
.ed-el{position:absolute;cursor:grab;touch-action:none}
.ed-el.sel{outline:3px solid #ffd54a;outline-offset:1px;z-index:5}
.ed-el.drag{opacity:.8;cursor:grabbing;z-index:6}
.ed-seg{border-top:6px solid var(--g);background:linear-gradient(var(--d),color-mix(in srgb,var(--d) 70%,#000));box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}
.ed-float{border-radius:4px;background:linear-gradient(var(--g),var(--d));box-shadow:0 2px 0 rgba(0,0,0,.4),inset 0 0 0 1px rgba(0,0,0,.35)}
.ed-range{border-radius:4px;border:2px dashed rgba(255,255,255,.7)}
.ed-wind{background:repeating-linear-gradient(0deg,rgba(200,240,255,.18) 0 6px,rgba(200,240,255,.05) 6px 12px);border:1px dashed rgba(220,245,255,.6)}
.ed-hd{position:absolute;top:0;bottom:0;width:12px;cursor:ew-resize;background:rgba(255,213,74,.0)}
.ed-hd:hover,.ed-el.sel .ed-hd{background:rgba(255,213,74,.55)}
.ed-hd.l{left:-4px}.ed-hd.r{right:-4px}
.ed-pt{display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.ed-pt .ic{font-size:var(--fs);line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.ed-pt img{width:100%;image-rendering:pixelated;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.ed-pt .lb{position:absolute;top:100%;left:50%;transform:translateX(-50%);font-size:10px;white-space:nowrap;background:rgba(0,0,0,.55);padding:0 4px;border-radius:3px;pointer-events:none;max-width:160px;overflow:hidden;text-overflow:ellipsis}
.ed-thread{position:absolute;width:1px;background:rgba(255,255,255,.6);pointer-events:none}
.ed-props{overflow:auto;background:#18202c;border-left:1px solid #2c3748;padding:10px}
.ed-props h3{margin:0 0 8px;font-size:14px}
.ed-props label{display:block;margin:8px 0 2px;color:#9fb0c8;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.ed-props input[type=text],.ed-props input[type=number],.ed-props select,.ed-props textarea{width:100%}
.ed-props .row{display:flex;gap:6px}.ed-props .row>*{flex:1}
.ed-props .acts{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}
.ed-layers label{cursor:pointer;display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0;font-size:12px;color:#d6dfeb;margin:3px 0}
.ed-hint{color:#8fa2bc;font-size:12px}
.ed-bot{grid-column:1/-1;padding:5px 10px;background:#1d2533;border-top:1px solid #2c3748;color:#9fb0c8;font-size:12px;display:flex;gap:12px}
.ed-ghost{position:fixed;z-index:100000;pointer-events:none;opacity:.85;transform:translate(-50%,-100%)}
@media (max-width:820px){
 .ed{grid-template-columns:1fr;grid-template-rows:auto 1fr 150px auto}
 .ed-pal{grid-row:3;border-right:0;border-top:1px solid #2c3748}
 .ed-grid{grid-template-columns:repeat(auto-fill,minmax(52px,1fr))}
 .ed-props{position:fixed;right:0;bottom:0;left:0;max-height:45vh;z-index:7;border-left:0;border-top:2px solid #3a4860;display:none}
 .ed-props.open{display:block}
 .ed-map{grid-row:2}
 .ed-top{gap:4px;padding:6px}
 .ed-top .t{display:none}
 .ed-btn{padding:3px 7px;font-size:12px}
}`;

// ------------------------------------------------------------------
// Editor
// ------------------------------------------------------------------

const H_TOP = 10;
const H_BOT = -3;
const LAST = 'skullshift.editor.last';

interface DragState {
  id?: number;
  mode: 'move' | 'left' | 'right' | 'new';
  kind?: Kind;
  variant?: string;
  startX: number;
  startY: number;
  /** Onde o ponteiro pegou o elemento (em tiles, relativo ao canto de baixo à esquerda). */
  offG: number;
  offH: number;
  orig?: El;
  ghost?: HTMLElement;
  moved: boolean;
}

class Editor {
  private root: HTMLDivElement;
  private map!: HTMLDivElement;
  private world!: HTMLDivElement;
  private props!: HTMLDivElement;
  private status!: HTMLDivElement;
  private levelSel!: HTMLSelectElement;
  private pal!: HTMLDivElement;
  private idx: number;
  private def!: Def;
  private els: El[] = [];
  private sel: number | null = null;
  private undo: El[][] = [];
  private redo: El[][] = [];
  private zoom = 0.5;
  private drag: DragState | null = null;
  private edits = loadEdits();
  private filter = '';
  private hidden = new Set<string>();
  private closed = false;

  constructor(
    private game: Phaser.Game,
    level?: number,
  ) {
    let last = 0;
    try {
      last = Number(window.localStorage.getItem(LAST) ?? 0) || 0;
    } catch {
      /* sem armazenamento */
    }
    this.idx = Math.max(0, Math.min(LEVELS.length - 1, level ?? last));
    if (!document.getElementById('ed-css')) {
      const st = document.createElement('style');
      st.id = 'ed-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.root = document.createElement('div');
    this.root.className = 'ed';
    document.body.appendChild(this.root);
    this.build();
    this.load(this.idx);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.pauseGame(true);
  }

  // ---------- jogo por baixo ----------

  private paused: string[] = [];
  private pauseGame(on: boolean): void {
    const mgr = this.game.scene;
    if (on) {
      // A cortina das transições ('fade') continua rodando.
      this.paused = mgr.getScenes(true).map((s) => s.scene.key).filter((k) => k !== 'fade');
      for (const k of this.paused) mgr.pause(k);
      if (this.game.input.keyboard) this.game.input.keyboard.enabled = false;
    } else {
      for (const k of this.paused) if (mgr.isPaused(k)) mgr.resume(k);
      if (this.game.input.keyboard) this.game.input.keyboard.enabled = true;
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.root.remove();
    this.pauseGame(false);
    current = null;
  }

  // ---------- montagem ----------

  private btn(parent: HTMLElement, text: string, fn: () => void, cls = '', title = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `ed-btn ${cls}`;
    b.textContent = text;
    if (title) b.title = title;
    b.addEventListener('click', fn);
    parent.appendChild(b);
    return b;
  }

  private undoBtn!: HTMLButtonElement;
  private redoBtn!: HTMLButtonElement;

  private build(): void {
    const top = document.createElement('div');
    top.className = 'ed-top';
    const t = document.createElement('span');
    t.className = 't';
    t.textContent = '✎ Editor de fases';
    top.appendChild(t);
    this.levelSel = document.createElement('select');
    this.levelSel.addEventListener('change', () => this.load(Number(this.levelSel.value)));
    top.appendChild(this.levelSel);
    this.btn(top, '◀', () => this.load(Math.max(0, this.idx - 1)), '', 'Fase anterior');
    this.btn(top, '▶', () => this.load(Math.min(LEVELS.length - 1, this.idx + 1)), '', 'Próxima fase');
    this.btn(top, '－', () => this.setZoom(this.zoom / 1.25), '', 'Diminuir');
    this.btn(top, '＋', () => this.setZoom(this.zoom * 1.25), '', 'Aumentar');
    this.undoBtn = this.btn(top, '↶ Desfazer', () => this.doUndo(), '', 'Ctrl+Z');
    this.redoBtn = this.btn(top, '↷ Refazer', () => this.doRedo(), '', 'Ctrl+Y');
    const sp = document.createElement('div');
    sp.className = 'ed-sp';
    top.appendChild(sp);
    this.btn(top, '▶ Testar fase', () => this.test(), 'go', 'Abre esta fase no modo história (livre)');
    this.btn(top, '⟲ Restaurar fase', () => this.restore(), 'warn', 'Volta esta fase ao original');
    this.btn(top, '⇩ Exportar', () => this.exportAll(), '', 'Baixa um arquivo com todas as fases editadas');
    this.btn(top, '⇧ Importar', () => this.importFile(), '', 'Carrega um arquivo exportado');
    this.btn(top, '✕ Fechar', () => this.close(), '', 'Esc');
    this.root.appendChild(top);

    this.pal = document.createElement('div');
    this.pal.className = 'ed-pal';
    this.root.appendChild(this.pal);

    this.map = document.createElement('div');
    this.map.className = 'ed-map';
    this.world = document.createElement('div');
    this.world.className = 'ed-world';
    this.map.appendChild(this.world);
    this.map.addEventListener('pointerdown', (e) => {
      if (e.target === this.map || (e.target as HTMLElement).classList.contains('ed-sky') || (e.target as HTMLElement).classList.contains('ed-world')) this.select(null);
    });
    this.map.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) {
          e.preventDefault();
          this.setZoom(this.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
        } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          // Roda do mouse anda para os lados (a fase é comprida).
          this.map.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      },
      { passive: false },
    );
    this.root.appendChild(this.map);

    this.props = document.createElement('div');
    this.props.className = 'ed-props';
    this.root.appendChild(this.props);

    this.status = document.createElement('div');
    this.status.className = 'ed-bot';
    this.root.appendChild(this.status);
  }

  private fillLevels(): void {
    this.levelSel.innerHTML = '';
    LEVELS.forEach((d, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = `${this.edits[d.id] ? '● ' : ''}${i + 1}. ${d.name} (${d.id})`;
      this.levelSel.appendChild(o);
    });
    this.levelSel.value = String(this.idx);
  }

  private load(i: number): void {
    this.idx = i;
    this.def = LEVELS[i];
    try {
      window.localStorage.setItem(LAST, String(i));
    } catch {
      /* sem armazenamento */
    }
    this.els = listElements(this.def as any);
    this.sel = null;
    this.undo = [];
    this.redo = [];
    this.fillLevels();
    this.buildPalette();
    // Zoom que mostra a altura toda da fase na tela.
    if (this.map.clientHeight > 0) this.zoom = Math.max(0.3, Math.min(1.2, (this.map.clientHeight - 16) / ((H_TOP - H_BOT) * 64)));
    this.render();
    this.renderProps();
    this.map.scrollLeft = 0;
    // Começa mostrando o chão.
    this.map.scrollTop = Math.max(0, (H_TOP - 6) * this.tp() - 40);
  }

  // ---------- paleta ----------

  private buildPalette(): void {
    const p = this.pal;
    p.innerHTML = '';
    const search = document.createElement('input');
    search.type = 'text';
    search.placeholder = 'Procurar…';
    search.value = this.filter;
    search.addEventListener('input', () => {
      this.filter = search.value.toLowerCase();
      this.buildPalette();
      const s = this.pal.querySelector('input');
      s?.focus();
      (s as HTMLInputElement).setSelectionRange(this.filter.length, this.filter.length);
    });
    p.appendChild(search);
    const can = new Set(creatable(this.def as any));
    const group = (title: string, items: Array<{ kind: Kind; variant?: string; icon?: string; img?: string; name: string; wide?: boolean }>) => {
      const list = items.filter((x) => can.has(x.kind) && (!this.filter || x.name.toLowerCase().includes(this.filter) || (x.variant ?? '').includes(this.filter)));
      if (!list.length) return;
      const h = document.createElement('div');
      h.className = 'ed-grp';
      h.textContent = `${title} (${list.length})`;
      p.appendChild(h);
      const g = document.createElement('div');
      g.className = 'ed-grid';
      for (const it of list) {
        const d = document.createElement('div');
        d.className = `ed-pi${it.wide ? ' wide' : ''}`;
        d.title = `${it.name} — arraste para o mapa`;
        if (it.img) {
          const im = document.createElement('img');
          im.src = it.img;
          im.draggable = false;
          d.appendChild(im);
        } else {
          const ic = document.createElement('div');
          ic.className = 'ic';
          ic.textContent = it.icon ?? '◻';
          d.appendChild(ic);
        }
        const n = document.createElement('div');
        n.textContent = it.name;
        d.appendChild(n);
        d.addEventListener('pointerdown', (e) => this.startNew(e, it.kind, it.variant, d));
        g.appendChild(d);
      }
      p.appendChild(g);
    };
    group('Terreno', [
      { kind: 'seg', icon: '▬', name: 'Chão', wide: true },
      { kind: 'float', icon: '▭', name: 'Plataforma', wide: true },
      { kind: 'wind', icon: '💨', name: 'Vento' },
      { kind: 'hanger', icon: '🕷️', name: 'Aranha pendurada' },
      { kind: 'sign', icon: '🪧', name: 'Placa' },
      { kind: 'secret', icon: '🎞️', name: 'Item secreto' },
    ]);
    group(
      'Inimigos',
      ENEMIES.map((id) => {
        const b = enemyBase(id);
        return { kind: 'enemy' as Kind, variant: id, img: b ? `./assets/chars/${b}_avatar.png` : undefined, icon: '👾', name: enemyName(id) };
      }),
    );
    group('Itens (história)', ITEMS.map((id) => ({ kind: 'story' as Kind, variant: id, icon: ITEM_ICON[id], name: ITEM_NAME[id] })));
    group('Itens (versus)', ITEMS.map((id) => ({ kind: 'versus' as Kind, variant: id, icon: ITEM_ICON[id], name: `${ITEM_NAME[id]} VS` })));
    group('Enfeites', Object.entries(DECO).map(([k, [ic, n]]) => ({ kind: 'deco' as Kind, variant: k, icon: ic, name: n })));
    group('Quebra-cabeça', [
      { kind: 'gift', icon: '🎁', name: 'Presente' }, { kind: 'ladder', icon: '🪜', name: 'Escada' }, { kind: 'spring', icon: '🌀', name: 'Mola' },
      { kind: 'switch', icon: '🔀', name: 'Alavanca de cor' }, { kind: 'block', variant: 'red', icon: '🟥', name: 'Bloco vermelho' }, { kind: 'block', variant: 'blue', icon: '🟦', name: 'Bloco azul' },
      { kind: 'stone', icon: '🪨', name: 'Pedra de ouro' }, { kind: 'tree', icon: '🌲', name: 'Árvore' }, { kind: 'sheep', icon: '🐑', name: 'Ovelha' }, { kind: 'crab', icon: '🦀', name: 'Caranguejo' },
    ]);
    group('Casa assombrada', [
      { kind: 'hdoor', icon: '🚪', name: 'Porta' }, { kind: 'lever', icon: '🎚️', name: 'Alavanca' }, { kind: 'ghost', icon: '👻', name: 'Piso-fantasma' },
      { kind: 'crumble', icon: '🧱', name: 'Piso falso' }, { kind: 'candle', icon: '🕯️', name: 'Vela' },
    ]);
    // Camadas (mostrar/esconder).
    const h = document.createElement('div');
    h.className = 'ed-grp';
    h.textContent = 'Camadas';
    p.appendChild(h);
    const lay = document.createElement('div');
    lay.className = 'ed-layers';
    for (const [k, n] of [['terrain', 'Terreno'], ['enemy', 'Inimigos'], ['story', 'Itens (história)'], ['versus', 'Itens (versus)'], ['deco', 'Enfeites'], ['other', 'Outros']] as const) {
      const l = document.createElement('label');
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = !this.hidden.has(k);
      c.addEventListener('change', () => {
        if (c.checked) this.hidden.delete(k);
        else this.hidden.add(k);
        this.render();
      });
      l.append(c, document.createTextNode(n));
      lay.appendChild(l);
    }
    p.appendChild(lay);
  }

  // ---------- desenho ----------

  private tp(): number {
    return 64 * this.zoom;
  }
  private yOf(h: number): number {
    return (H_TOP - h) * this.tp();
  }
  private layerOf(k: Kind): string {
    return k === 'seg' || k === 'float' || k === 'wind' ? 'terrain' : k === 'enemy' ? 'enemy' : k === 'story' ? 'story' : k === 'versus' ? 'versus' : k === 'deco' ? 'deco' : 'other';
  }

  private setZoom(z: number): void {
    const cx = (this.map.scrollLeft + this.map.clientWidth / 2) / this.tp();
    this.zoom = Math.max(0.2, Math.min(1.6, z));
    this.render();
    this.map.scrollLeft = cx * this.tp() - this.map.clientWidth / 2;
  }

  private render(): void {
    const tp = this.tp();
    const n = screenCount(this.def as any);
    const W = n * SCREEN_TILES * tp;
    const H = (H_TOP - H_BOT) * tp;
    const w = this.world;
    w.innerHTML = '';
    w.style.width = `${W}px`;
    w.style.height = `${H}px`;
    const sky = document.createElement('div');
    sky.className = 'ed-sky';
    const th = (this.def as any).theme;
    if (th === 'cave' || th === 'haunted') sky.style.background = 'linear-gradient(#1a1626,#2c2a40)';
    else if (th === 'volcano') sky.style.background = 'linear-gradient(#3a1a1a,#8a3a2a)';
    else if (th === 'sky') sky.style.background = 'linear-gradient(#8ac8ff,#e0f0ff)';
    w.appendChild(sky);
    const water = document.createElement('div');
    water.className = 'ed-water';
    water.style.top = `${this.yOf(-1.2)}px`;
    w.appendChild(water);
    const grid = document.createElement('div');
    grid.className = 'ed-gridlines';
    grid.style.backgroundImage = `linear-gradient(90deg,#fff 1px,transparent 1px),linear-gradient(#fff 1px,transparent 1px)`;
    grid.style.backgroundSize = `${tp}px ${tp}px`;
    w.appendChild(grid);
    const floor = document.createElement('div');
    floor.className = 'ed-floor';
    floor.style.top = `${this.yOf(0)}px`;
    w.appendChild(floor);
    for (let s = 0; s < n; s++) {
      const d = document.createElement('div');
      const arena = s >= this.def.screens.length;
      d.className = `ed-scr${arena ? ' arena' : ''}`;
      d.style.left = `${s * SCREEN_TILES * tp}px`;
      d.style.width = `${SCREEN_TILES * tp}px`;
      const sp = document.createElement('span');
      sp.textContent = arena ? `Arena do chefe (substitui o cenário ${s} na história)` : `Cenário ${s + 1}${s === 2 ? ' · centro (versus)' : ''}`;
      d.appendChild(sp);
      w.appendChild(d);
    }
    const [gc, dc] = GROUND[(this.def as any).tiles] ?? GROUND.tilemap;
    for (const e of this.els) {
      if (this.hidden.has(this.layerOf(e.kind))) continue;
      w.appendChild(this.elNode(e, gc, dc));
    }
    this.updateStatus();
  }

  private gOf(e: Pos2): number {
    return e.screen * SCREEN_TILES + e.tile;
  }

  /** Altura em que o elemento aparece (os sem altura ficam em cima do chão). */
  private shownH(e: El): number {
    if (hasHeight(e.kind)) return e.h;
    return groundAtEl(this.els, e.screen, e.tile) ?? 0;
  }

  private elNode(e: El, gc: string, dc: string): HTMLElement {
    const tp = this.tp();
    const d = document.createElement('div');
    d.className = `ed-el${this.sel === e.id ? ' sel' : ''}`;
    d.dataset.id = String(e.id);
    const x = this.gOf(e) * tp;
    const place = (left: number, top: number, wd: number, ht: number) => {
      d.style.left = `${left}px`;
      d.style.top = `${top}px`;
      d.style.width = `${wd}px`;
      d.style.height = `${ht}px`;
    };
    const handles = () => {
      for (const side of ['l', 'r'] as const) {
        const hd = document.createElement('div');
        hd.className = `ed-hd ${side}`;
        hd.title = 'Arraste para mudar o tamanho';
        hd.addEventListener('pointerdown', (ev) => this.startDrag(ev, e, side === 'l' ? 'left' : 'right'));
        d.appendChild(hd);
      }
    };
    if (e.kind === 'seg') {
      d.classList.add('ed-seg');
      d.style.setProperty('--g', gc);
      d.style.setProperty('--d', dc);
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, this.yOf(H_BOT) - this.yOf(e.h));
      handles();
    } else if (e.kind === 'float') {
      d.classList.add('ed-float');
      d.style.setProperty('--g', gc);
      d.style.setProperty('--d', dc);
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, tp * 0.55);
      handles();
    } else if (e.kind === 'wind') {
      d.classList.add('ed-wind');
      const g = groundAtEl(this.els, e.screen, e.tile) ?? 0;
      place(x, this.yOf(H_TOP - 0.5), (e.len ?? 1) * tp, this.yOf(g) - this.yOf(H_TOP - 0.5));
      handles();
      const ic = document.createElement('div');
      ic.textContent = '💨 vento';
      ic.style.cssText = 'text-align:center;margin-top:30%;font-size:12px';
      d.appendChild(ic);
    } else if (e.kind === 'ghost' || e.kind === 'crumble') {
      d.classList.add('ed-range');
      d.style.background = e.kind === 'ghost' ? 'rgba(170,140,255,.45)' : 'rgba(200,120,80,.55)';
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, tp * 0.5);
      handles();
    } else if (e.kind === 'ladder') {
      const toH = (e.data as number[])[3] ?? e.h + 3;
      d.classList.add('ed-pt');
      place(x + tp * 0.2, this.yOf(toH), tp * 0.6, this.yOf(e.h) - this.yOf(toH));
      d.style.background = 'repeating-linear-gradient(0deg,#c07d45 0 4px,transparent 4px 14px),linear-gradient(90deg,#8f5532 0 18%,transparent 18% 82%,#8f5532 82%)';
      this.label(d, `Escada ${e.h}→${toH}`);
    } else if (e.kind === 'hanger') {
      const sz = tp * 0.9;
      const top = this.yOf(H_TOP - 2.2);
      const th = document.createElement('div');
      th.className = 'ed-thread';
      th.style.left = `${x + tp / 2}px`;
      th.style.top = '0px';
      th.style.height = `${top}px`;
      this.world.appendChild(th);
      d.classList.add('ed-pt');
      place(x + (tp - sz) / 2, top, sz, sz);
      this.icon(d, '🕷️', sz);
      this.label(d, 'Aranha pendurada');
    } else {
      // Pontos: ícone em pé em cima da altura.
      const h = this.shownH(e);
      let sz = tp * 0.95;
      let icon = KIND_ICON[e.kind] ?? '◆';
      let img: string | undefined;
      let name = KIND_NAME[e.kind];
      const data = e.data as any;
      if (e.kind === 'enemy') {
        const b = enemyBase(data[1]);
        img = b ? `./assets/chars/${b}_avatar.png` : undefined;
        icon = '👾';
        name = enemyName(data[1]);
        sz = tp * 1.1;
      } else if (e.kind === 'story' || e.kind === 'versus') {
        icon = ITEM_ICON[data[1] as ItemId] ?? '❔';
        name = `${ITEM_NAME[data[1] as ItemId] ?? data[1]}${e.kind === 'versus' ? ' (versus)' : ''}`;
        sz = tp * 0.7;
      } else if (e.kind === 'deco') {
        const dd = DECO[data[1]];
        icon = dd?.[0] ?? '◆';
        name = dd?.[1] ?? data[1];
        const big = ['house', 'hut', 'tower', 'castle', 'monastery', 'barracks', 'archery', 'fish_hut', 'pirate_tower', 'goblin_hut', 'gnome_tower', 'cave_mouth', 'tree', 'dead_tree'].includes(data[1]);
        sz = tp * (big ? 1.6 : 0.85);
        d.style.opacity = '0.92';
      } else if (e.kind === 'sign') {
        name = `“${data[1]}”`;
      } else if (e.kind === 'vstart') {
        icon = data === 0 ? '①' : '②';
        name = `Início versus P${data + 1}`;
      } else if (e.kind === 'block') {
        icon = data[3] === 'blue' ? '🟦' : '🟥';
      } else if (e.kind === 'hdoor') {
        name = `Porta ${data.id}${data.exit ? ' (saída)' : data.to ? ` → ${data.to}` : ''}`;
      } else if (e.kind === 'candle' && data.big) {
        name = 'Vela grande';
      }
      d.classList.add('ed-pt');
      d.style.setProperty('--fs', `${sz * 0.85}px`);
      place(x + (tp - sz) / 2, this.yOf(h) - sz, sz, sz);
      if (img) {
        const im = document.createElement('img');
        im.src = img;
        im.draggable = false;
        d.appendChild(im);
      } else this.icon(d, icon, sz);
      this.label(d, name);
    }
    d.addEventListener('pointerdown', (ev) => {
      if ((ev.target as HTMLElement).classList.contains('ed-hd')) return;
      this.startDrag(ev, e, 'move');
    });
    return d;
  }

  private icon(d: HTMLElement, icon: string, sz: number): void {
    const ic = document.createElement('div');
    ic.className = 'ic';
    ic.style.setProperty('--fs', `${sz * 0.85}px`);
    ic.textContent = icon;
    d.appendChild(ic);
  }
  private label(d: HTMLElement, text: string): void {
    if (this.zoom < 0.35) return;
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.textContent = text;
    d.appendChild(lb);
  }

  // ---------- arrastar ----------

  /** Ponteiro -> posição no mapa (tiles, com fração). */
  private at(ev: PointerEvent): { g: number; h: number; inside: boolean } {
    const r = this.map.getBoundingClientRect();
    const x = ev.clientX - r.left + this.map.scrollLeft;
    const y = ev.clientY - r.top + this.map.scrollTop;
    const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    return { g: x / this.tp(), h: H_TOP - y / this.tp(), inside };
  }

  private startDrag(ev: PointerEvent, e: El, mode: 'move' | 'left' | 'right'): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.select(e.id);
    const p = this.at(ev);
    const sh = this.shownH(e);
    this.drag = { id: e.id, mode, startX: ev.clientX, startY: ev.clientY, offG: p.g - this.gOf(e), offH: p.h - sh, orig: e, moved: false };
  }

  private startNew(ev: PointerEvent, kind: Kind, variant: string | undefined, src: HTMLElement): void {
    ev.preventDefault();
    const ghost = src.cloneNode(true) as HTMLElement;
    ghost.classList.add('ed-ghost');
    ghost.style.width = `${src.offsetWidth}px`;
    ghost.style.left = `${ev.clientX}px`;
    ghost.style.top = `${ev.clientY}px`;
    document.body.appendChild(ghost);
    this.drag = { mode: 'new', kind, variant, startX: ev.clientX, startY: ev.clientY, offG: 0.5, offH: 0, ghost, moved: false };
  }

  private onMove = (ev: PointerEvent): void => {
    const dr = this.drag;
    if (!dr) return;
    if (Math.abs(ev.clientX - dr.startX) + Math.abs(ev.clientY - dr.startY) > 3) dr.moved = true;
    if (dr.mode === 'new') {
      dr.ghost!.style.left = `${ev.clientX}px`;
      dr.ghost!.style.top = `${ev.clientY}px`;
      return;
    }
    if (!dr.moved) return;
    // Prévia: aplica numa cópia e redesenha só o elemento.
    const next = this.dragResult(ev);
    const e = next.find((x) => x.id === dr.id);
    const node = this.world.querySelector(`[data-id="${dr.id}"]`);
    if (!e || !node) return;
    const [gc, dc] = GROUND[(this.def as any).tiles] ?? GROUND.tilemap;
    const saved = this.els;
    this.els = next;
    const nn = this.elNode(e, gc, dc);
    this.els = saved;
    nn.classList.add('drag');
    node.replaceWith(nn);
    this.status.textContent = `Cenário ${e.screen + 1} · tile ${e.tile}${hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float' ? ` · altura ${e.h}` : ''}${e.len !== undefined ? ` · tamanho ${e.len}` : ''}`;
  };

  private dragResult(ev: PointerEvent, dr: DragState = this.drag!): El[] {
    const p = this.at(ev);
    const o = dr.orig!;
    if (dr.mode === 'move') return moveElement(this.def as any, this.els, o.id, p.g - dr.offG, p.h - dr.offH);
    const g0 = this.gOf(o);
    const end = g0 + (o.len ?? 1);
    if (dr.mode === 'left') {
      const ng = Math.min(end - 1, Math.max(o.screen * SCREEN_TILES, Math.round(p.g)));
      return resizeElement(this.els, o.id, ng - o.screen * SCREEN_TILES, end - ng);
    }
    const ne = Math.max(g0 + 1, Math.min((o.screen + 1) * SCREEN_TILES, Math.round(p.g)));
    return resizeElement(this.els, o.id, o.tile, ne - g0);
  }

  private onUp = (ev: PointerEvent): void => {
    const dr = this.drag;
    if (!dr) return;
    this.drag = null;
    if (dr.mode === 'new') {
      dr.ghost?.remove();
      const p = this.at(ev);
      if (!p.inside || !dr.moved) {
        if (!dr.moved) this.flash('Arraste o elemento até o lugar no mapa.');
        return;
      }
      const g = p.g - 0.5;
      // Sem altura própria: cai no chão. Plataformas e itens: na altura onde soltou.
      const h = Math.round(p.h);
      const r = addElement(this.def as any, this.els, dr.kind!, g, dr.kind === 'seg' ? 0 : h, dr.variant);
      if (r.id < 0) {
        this.flash(dr.kind === 'sign' ? 'Esse cenário já tem uma placa.' : 'Não dá para pôr isso aqui.');
        return;
      }
      this.commit(r.els);
      this.select(r.id);
      return;
    }
    if (!dr.moved) {
      this.render();
      return;
    }
    this.commit(this.dragResult(ev, dr));
  };

  // ---------- teclado ----------

  private onKey = (ev: KeyboardEvent): void => {
    const tag = (ev.target as HTMLElement)?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    // O jogo por baixo não recebe nada enquanto o editor está aberto.
    ev.stopPropagation();
    if (typing) {
      if (ev.key === 'Escape') (ev.target as HTMLElement).blur();
      return;
    }
    const k = ev.key;
    if ((ev.ctrlKey || ev.metaKey) && k.toLowerCase() === 'z') {
      ev.preventDefault();
      if (ev.shiftKey) this.doRedo();
      else this.doUndo();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && k.toLowerCase() === 'y') {
      ev.preventDefault();
      this.doRedo();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && k.toLowerCase() === 'd' && this.sel !== null) {
      ev.preventDefault();
      this.duplicate();
      return;
    }
    if (k === 'Escape') {
      if (this.sel !== null) this.select(null);
      else this.close();
      return;
    }
    if (this.sel === null) return;
    if (k === 'Delete' || k === 'Backspace') {
      ev.preventDefault();
      this.remove();
      return;
    }
    const e = this.els.find((x) => x.id === this.sel);
    if (!e) return;
    const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
    const dh = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
    if (dx || dh) {
      ev.preventDefault();
      this.commit(moveElement(this.def as any, this.els, e.id, this.gOf(e) + dx, e.h + dh));
    }
  };

  // ---------- ações ----------

  private commit(next: El[]): void {
    if (next === this.els) {
      this.render();
      return;
    }
    this.undo.push(this.els);
    if (this.undo.length > 200) this.undo.shift();
    this.redo = [];
    this.els = next;
    this.save();
    this.render();
    this.renderProps();
  }

  private save(): void {
    const out = writeElements(this.def as any, this.els);
    const ed = editableOf(out);
    applyEditable(this.def as any, ed);
    this.edits[this.def.id] = ed;
    const ok = saveEdits(this.edits);
    this.fillLevels();
    if (!ok) this.flash('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado). Use Exportar.');
  }

  private doUndo(): void {
    const prev = this.undo.pop();
    if (!prev) return;
    this.redo.push(this.els);
    this.els = prev;
    if (this.sel !== null && !this.els.some((e) => e.id === this.sel)) this.sel = null;
    this.save();
    this.render();
    this.renderProps();
  }
  private doRedo(): void {
    const nx = this.redo.pop();
    if (!nx) return;
    this.undo.push(this.els);
    this.els = nx;
    if (this.sel !== null && !this.els.some((e) => e.id === this.sel)) this.sel = null;
    this.save();
    this.render();
    this.renderProps();
  }

  private remove(): void {
    if (this.sel === null) return;
    const next = removeElement(this.els, this.sel);
    if (next === this.els) {
      this.flash('O início da fase não pode ser apagado (só movido).');
      return;
    }
    this.sel = null;
    this.commit(next);
  }

  private duplicate(): void {
    const e = this.els.find((x) => x.id === this.sel);
    if (!e || e.kind === 'start' || e.kind === 'vstart' || e.kind === 'sign' || e.kind === 'secret') return;
    const id = this.els.reduce((m, x) => Math.max(m, x.id), -1) + 1;
    const copy: El = { ...e, id, data: JSON.parse(JSON.stringify(e.data)) };
    if (e.kind === 'hdoor') (copy.data as any).id = `${(e.data as any).id}b`;
    const next = moveElement(this.def as any, [...this.els, copy], id, this.gOf(e) + (e.len ?? 1), e.h);
    this.commit(next);
    this.select(id);
  }

  private select(id: number | null): void {
    this.sel = id;
    this.world.querySelectorAll('.ed-el.sel').forEach((n) => n.classList.remove('sel'));
    if (id !== null) this.world.querySelector(`[data-id="${id}"]`)?.classList.add('sel');
    this.renderProps();
  }

  private restore(): void {
    const p = pristineOf(this.def.id);
    if (!p) return;
    if (!window.confirm(`Voltar "${this.def.name}" ao original? (as edições desta fase somem)`)) return;
    applyEditable(this.def as any, p);
    delete this.edits[this.def.id];
    saveEdits(this.edits);
    this.load(this.idx);
    this.flash('Fase restaurada.');
  }

  private exportAll(): void {
    const ids = Object.keys(this.edits);
    if (!ids.length) {
      this.flash('Nenhuma fase editada ainda.');
      return;
    }
    const text = JSON.stringify(this.edits, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'leveledits.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    navigator.clipboard?.writeText(text).catch(() => undefined);
    this.flash(`Exportado: ${ids.length} fase(s) editada(s) (arquivo baixado e copiado).`);
    // Se o navegador bloquear o download, o texto fica à mão para copiar.
    this.sel = null;
    this.renderProps();
    const l = document.createElement('label');
    l.textContent = 'Edições exportadas (copie e guarde)';
    const ta = document.createElement('textarea');
    ta.rows = 12;
    ta.readOnly = true;
    ta.value = text;
    ta.style.cssText = 'width:100%;font:11px monospace';
    this.props.append(l, ta);
    this.props.classList.add('open');
    ta.select();
  }

  private importFile(): void {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.addEventListener('change', async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text()) as Record<string, any>;
        let n = 0;
        for (const d of LEVELS) {
          const e = data[d.id];
          if (e && Array.isArray(e.screens)) {
            this.edits[d.id] = e;
            applyEditable(d as any, e);
            n++;
          }
        }
        saveEdits(this.edits);
        this.load(this.idx);
        this.flash(`Importado: ${n} fase(s).`);
      } catch {
        this.flash('Arquivo inválido.');
      }
    });
    inp.click();
  }

  private test(): void {
    const keys = this.paused.filter((k) => k !== 'fade');
    const i = this.idx;
    this.close();
    const menu = this.game.scene.getScene(keys[0] ?? 'menu');
    setFreePlay(true);
    // Outras telas abertas por cima (raro) fecham; a tela de baixo abre a fase com a cortina.
    for (const k of keys.slice(1)) this.game.scene.stop(k);
    menu.scene.start('loading', { next: 'game', data: { mode: 'story', devices: soloDevices(menu), level: i } });
  }

  // ---------- propriedades ----------

  private renderProps(): void {
    const p = this.props;
    p.innerHTML = '';
    p.classList.toggle('open', this.sel !== null);
    const e = this.els.find((x) => x.id === this.sel);
    if (!e) {
      const h = document.createElement('h3');
      h.textContent = this.def.name;
      p.appendChild(h);
      const info = document.createElement('div');
      info.className = 'ed-hint';
      const count = (k: Kind) => this.els.filter((x) => x.kind === k).length;
      info.innerHTML = `
        <p>${screenCount(this.def as any)} cenários · ${count('enemy')} inimigos · ${count('story')} itens · ${count('float')} plataformas · ${count('deco')} enfeites</p>
        <p><b>Arraste</b> da paleta para criar. <b>Arraste</b> no mapa para mover; as pontas amarelas de chão/plataforma mudam o tamanho.</p>
        <p><b>Setas</b> movem o escolhido · <b>Delete</b> apaga · <b>Ctrl+D</b> duplica · <b>Ctrl+Z / Ctrl+Y</b> desfaz/refaz · <b>Ctrl+roda</b> zoom · <b>Esc</b> fecha.</p>
        <p>Tudo é salvo neste navegador na hora; <b>Testar fase</b> abre a fase editada. <b>Exportar</b> gera o arquivo para valer em todas as cópias do jogo.</p>`;
      p.appendChild(info);
      return;
    }
    const h = document.createElement('h3');
    h.textContent = KIND_NAME[e.kind];
    p.appendChild(h);
    const num = (label: string, v: number, min: number, max: number, set: (n: number) => void) => {
      const l = document.createElement('label');
      l.textContent = label;
      const i = document.createElement('input');
      i.type = 'number';
      i.value = String(v);
      i.min = String(min);
      i.max = String(max);
      i.addEventListener('change', () => {
        const n = Number(i.value);
        if (Number.isFinite(n)) set(Math.max(min, Math.min(max, Math.round(n))));
      });
      p.append(l, i);
    };
    const sel = (label: string, v: string, opts: Array<[string, string]>, set: (s: string) => void) => {
      const l = document.createElement('label');
      l.textContent = label;
      const s = document.createElement('select');
      for (const [val, txt] of opts) {
        const o = document.createElement('option');
        o.value = val;
        o.textContent = txt;
        s.appendChild(o);
      }
      if (!opts.some(([val]) => val === v)) {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        s.appendChild(o);
      }
      s.value = v;
      s.addEventListener('change', () => set(s.value));
      p.append(l, s);
    };
    const text = (label: string, v: string, set: (s: string) => void, area = false) => {
      const l = document.createElement('label');
      l.textContent = label;
      const i = area ? document.createElement('textarea') : document.createElement('input');
      if (!area) (i as HTMLInputElement).type = 'text';
      else (i as HTMLTextAreaElement).rows = 3;
      i.value = v;
      i.addEventListener('change', () => set(i.value));
      p.append(l, i);
    };
    const check = (label: string, v: boolean, set: (b: boolean) => void) => {
      const l = document.createElement('label');
      l.style.cssText = 'display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0;font-size:12px;color:#d6dfeb';
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = v;
      c.addEventListener('change', () => set(c.checked));
      l.append(c, document.createTextNode(label));
      p.appendChild(l);
    };
    const field = (key: number | string, v: unknown) => this.commit(setField(this.els, e.id, key, v));
    const n = screenCount(this.def as any);
    const fixed = e.kind === 'vstart';
    if (!fixed) num('Cenário', e.screen + 1, 1, n, (s) => this.commit(moveElement(this.def as any, this.els, e.id, (s - 1) * SCREEN_TILES + e.tile, e.h)));
    num('Tile (0–19)', e.tile, 0, SCREEN_TILES - 1, (t) => this.commit(moveElement(this.def as any, this.els, e.id, e.screen * SCREEN_TILES + t, e.h)));
    if (hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float') num('Altura', e.h, -2, 9, (hh) => this.commit(moveElement(this.def as any, this.els, e.id, this.gOf(e), hh)));
    if (hasLength(e.kind)) num('Tamanho (tiles)', e.len ?? 1, 1, SCREEN_TILES, (l) => this.commit(resizeElement(this.els, e.id, e.tile, l)));
    const d = e.data as any;
    switch (e.kind) {
      case 'enemy':
        sel('Inimigo', d[1], ENEMIES.map((id) => [id, `${enemyName(id)} (${id})`]), (v) => field(1, v));
        break;
      case 'story':
      case 'versus':
        sel('Item', d[1], ITEMS.map((id) => [id, ITEM_NAME[id]]), (v) => field(1, v));
        break;
      case 'deco':
        sel('Enfeite', d[1], Object.entries(DECO).map(([k, [, nm]]) => [k, nm]), (v) => field(1, v));
        break;
      case 'sign':
        text('Texto da placa', d[1], (v) => field(1, v), true);
        break;
      case 'ladder':
        num('Altura de cima', d[3], 0, 9, (v) => field(3, v));
        break;
      case 'block':
        sel('Cor', d[3], [['red', 'Vermelho'], ['blue', 'Azul']], (v) => field(3, v));
        break;
      case 'tree':
        num('Tamanho da ponte', d[3], 1, 10, (v) => field(3, v));
        break;
      case 'crab':
        num('Distância que anda', d[3], 1, 10, (v) => field(3, v));
        break;
      case 'secret':
        text('Id do item secreto', d.id, (v) => field('id', v));
        break;
      case 'hdoor': {
        text('Id da porta', d.id, (v) => field('id', v));
        const others = this.els.filter((x) => x.kind === 'hdoor' && x.id !== e.id).map((x) => (x.data as any).id as string);
        sel('Leva até', d.to ?? '', [['', '(nenhuma)'], ...others.map((o) => [o, o] as [string, string])], (v) => field('to', v || undefined));
        sel('Símbolo', d.symbol ?? '', [['', '(nenhum)'], ['moon', 'Lua'], ['redmoon', 'Lua vermelha'], ['sun', 'Sol'], ['star', 'Estrela'], ['skull', 'Caveira']], (v) => field('symbol', v || undefined));
        check('Saída', !!d.exit, (b) => field('exit', b || undefined));
        check('Porta errada (volta ao começo)', !!d.trick, (b) => field('trick', b || undefined));
        break;
      }
      case 'lever':
        text('Grupo', d.group, (v) => field('group', v));
        num('Tempo ligado (ms)', d.ms, 500, 30000, (v) => field('ms', v));
        break;
      case 'ghost':
        text('Grupo (alavanca)', d.group, (v) => field('group', v));
        break;
      case 'candle':
        check('Vela grande (abre a saída)', !!d.big, (b) => field('big', b || undefined));
        break;
      default:
        break;
    }
    const acts = document.createElement('div');
    acts.className = 'acts';
    if (e.kind !== 'start' && e.kind !== 'vstart') {
      this.btn(acts, '🗑 Apagar', () => this.remove(), 'warn', 'Delete');
      if (e.kind !== 'sign' && e.kind !== 'secret') this.btn(acts, '⧉ Duplicar', () => this.duplicate(), '', 'Ctrl+D');
    }
    this.btn(acts, 'OK', () => this.select(null));
    p.appendChild(acts);
  }

  // ---------- rodapé ----------

  private flashTimer?: number;
  private flash(msg: string): void {
    this.status.textContent = msg;
    window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => this.updateStatus(), 3500);
  }
  private updateStatus(): void {
    if (this.drag) return;
    const edited = Object.keys(this.edits).length;
    this.status.textContent = `${this.def.name} · ${this.els.length} elementos · ${this.edits[this.def.id] ? 'editada (salva neste navegador)' : 'original'} · ${edited} fase(s) editada(s) no total`;
  }
}

type Pos2 = { screen: number; tile: number };

let current: Editor | null = null;

/** Abre o editor por cima do jogo (na fase `level`, ou na última aberta). */
export function openEditor(game: Phaser.Game, level?: number): void {
  if (current) return;
  current = new Editor(game, level);
}

