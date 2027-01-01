import Phaser from 'phaser';
import { tr, trf } from '../i18n';
import { soloDevices } from '../game/controls';
import { setFreePlay } from '../game/progress';
import { backdrop } from '../ui/backdrop';
import { encodeLevel, decodeLevelWhy, type DecodeWhy } from '../editor/tools';
import { mountMaker, setMakerReturn } from '../maker/slot';
import { MAKER_MAX, MAKER_STYLES, SHARE_TEXT, authorProven, blankLevel, filterByTag, filterFav, getMaker, codeProven, importCheck, importMakerWhy, makerCount, officeStyle, makerDesc, makerHeldCount, makerGhost, makerGoal, makerLevels, makerStats, makerName, makerOverBudget, makerTags, makerUids, putMaker, removeMaker, replaceMaker, setMakerFav, setMakerInfo, setMakerStars, shareEd, shareKept, sortMakers, type ImportCheck, type MakerLevel, type MakerSort } from '../maker/store';
import { ENDLESS_BONUS_EVERY, ENDLESS_LIVES, ENDLESS_MIN, endlessBegin, endlessBest, endlessCurrent, endlessEnd, endlessPoolInfo, endlessRun, endlessTakeResult, endlessUnhideAll, type EndlessResult } from '../maker/endless';
import { levelLink } from '../maker/link';
import type { Editable } from '../editor/model';
import { saneEditable } from '../editor/sane';
import { DESC_MAX, goalKey, MAKER_TAGS, TAGS_MAX, tagText } from '../editor/goals';
import { steamPresence } from '../game/platform';
import { COOP_LEVEL_IDS } from '../data/coop';
import { formatShort, looksShort, resolveShort, shortFor } from '../maker/shortcode';
import { WORLDS_MAX, WORLD_LEVELS_MAX, WORLD_NAME_MAX, readWorlds, worldAdd, worldBegin, worldCurrent, worldDone, worldEnd, worldOpen, worldRemove, worldRename, worldRun, worldSetLevels, worldTakeResult, writeWorlds, type MakerWorld } from '../maker/worlds';

/** O1: frase do ENVIAR/COPIAR quando vai o link (o link vem depois, no fim). */
const SHARE_LINK_TEXT = 'Joga minha fase "{0}" no Skullshift! Toque no link para abrir:';
/** OR3-03: acima disto (a frase com o código), muitos mensageiros cortam ou recusam. */
const SHARE_BIG = 1900;

/**
 * Oficina de fases: criar, editar, vencer (prova de conclusão) e compartilhar fases por código,
 * e jogar as fases que os amigos mandarem. A tela é um painel por cima do fundo de menu.
 */
const CSS = `
.mk{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;overflow:auto;padding:max(18px,var(--st)) max(16px,var(--sr)) max(28px,var(--sb)) max(16px,var(--sl));color:#10223a;font:16px/1.35 'Matcha Style',system-ui,sans-serif;background:radial-gradient(ellipse at 50% 0%,rgba(16,34,58,.15),rgba(16,34,58,.65))}
.mk *{box-sizing:border-box}
.mk h1{margin:0;font:400 46px/1 'Anak Manja PT',system-ui,sans-serif;color:#fff7dc;-webkit-text-stroke:2px #10223a;paint-order:stroke;text-shadow:0 4px 0 #10223a;letter-spacing:.02em;text-align:center}
.mk .sub{color:#fff7dc;text-shadow:0 2px 0 #10223a;margin:6px 0 14px;text-align:center}
.mk-bar{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-bottom:12px}
.mk-b{font:400 19px/1 'Anak Manja PT',system-ui,sans-serif;letter-spacing:.03em;padding:11px 18px 9px;border-radius:999px;border:4px solid #10223a;background:#fff7dc;color:#10223a;cursor:pointer;box-shadow:0 4px 0 #10223a;transition:transform .08s}
.mk-b:hover,.mk-b:focus-visible{transform:translateY(-2px);outline:none;background:#ffffff}
.mk-b:active{transform:translateY(2px);box-shadow:0 1px 0 #10223a}
.mk-b.go{background:#ffe066}.mk-b.blue{background:#9fe8ff}.mk-b.red{background:#ff9a8a}
.mk-b.sm{font-size:15px;padding:7px 12px 5px;border-width:3px;box-shadow:0 3px 0 #10223a}
.mk-b:disabled{opacity:.45;cursor:default;transform:none}
.mk-tabs{display:flex;gap:6px;margin-bottom:12px}
.mk-tab{font:400 16px/1 'Anak Manja PT',system-ui,sans-serif;padding:8px 14px 6px;border-radius:12px;border:3px solid #10223a;background:rgba(255,247,220,.55);cursor:pointer;color:#10223a}
.mk-tab.on{background:#fff7dc}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;width:min(1120px,100%)}
.mk-card{background:#fff7dc;border:4px solid #10223a;border-radius:18px;box-shadow:0 5px 0 #10223a;padding:10px;display:flex;flex-direction:column;gap:7px}
.mk-card canvas{width:100%;height:auto;border-radius:10px;border:3px solid #10223a;image-rendering:pixelated;background:#8fd0ff}
.mk-card .nm{font:400 20px/1.1 'Anak Manja PT',system-ui,sans-serif;word-break:break-word}
.mk-chips{display:flex;flex-wrap:wrap;gap:6px;font-size:13px}
.mk-chip{border:2px solid #10223a;border-radius:999px;padding:1px 9px;background:#fff}
.mk-chip.ok{background:#b8f0a0}.mk-chip.no{background:#ffd08a}.mk-chip.dl{background:#c8d8ff}
.mk-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.mk-empty{color:#fff7dc;text-shadow:0 2px 0 #10223a;font-size:20px;margin:30px;text-align:center}
.mk-modal{position:fixed;inset:0;z-index:9001;background:rgba(8,16,30,.7);display:flex;align-items:center;justify-content:center;padding:max(16px,var(--st)) max(16px,var(--sr)) max(16px,var(--sb)) max(16px,var(--sl));font:16px/1.35 'Matcha Style',system-ui,sans-serif}
.mk-modal,.mk-modal *{box-sizing:border-box}
.mk-modal>div{background:#fff7dc;border:5px solid #10223a;border-radius:22px;box-shadow:0 6px 0 #10223a;padding:18px;width:min(640px,100%);max-height:92vh;max-height:min(92dvh,calc(var(--vvh,100dvh) - 12px));overflow:auto;color:#10223a}
.mk-modal>div>.mk-row:last-child{position:sticky;bottom:-18px;z-index:1;background:#fff7dc;margin:6px 0 -18px;padding:8px 0 18px}
.mk-modal h2{margin:0 0 10px;font:400 30px/1.1 'Anak Manja PT',system-ui,sans-serif}
.mk-modal input,.mk-modal textarea{width:100%;font:16px 'Matcha Style',system-ui,sans-serif;border:3px solid #10223a;border-radius:12px;padding:9px 11px;background:#fff;color:#10223a}
.mk-modal textarea{font:12px monospace;min-height:110px}
.mk-styles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.mk-st{border:3px solid #10223a;border-radius:14px;padding:0;cursor:pointer;overflow:hidden;background:#fff;font:400 15px/1 'Anak Manja PT',system-ui,sans-serif;color:#10223a}
.mk-st .sw{height:46px;display:block}
.mk-st span{display:block;padding:7px 4px 5px}
.mk-st.on{outline:4px solid #ffb020;outline-offset:1px}
.mk-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:14px}
.mk-note{font-size:14px;color:#3a4a60;margin:6px 0}
.mk-filter{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:12px;width:min(1120px,100%)}
.mk-ft{font:14px/1 'Matcha Style',system-ui,sans-serif;padding:5px 11px;border-radius:999px;border:2px solid #10223a;background:rgba(255,247,220,.6);color:#10223a;cursor:pointer}
.mk-ft.on{background:#ffe066;box-shadow:0 2px 0 #10223a}
.mk-ft:focus-visible{outline:3px solid #ffb020;outline-offset:1px}
.mk-ft:disabled{opacity:.4;cursor:default}
.mk-card .goal{font-size:14px;font-weight:700;color:#7a3a00}
.mk-card .ds{font-size:14px;color:#3a4a60;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.mk-chip.tg{background:#ffe6f2}
.mk-stats{font-size:13px;color:#3a4a60;display:flex;flex-wrap:wrap;gap:4px 10px}
.mk-modal textarea.mk-desc{font:16px/1.35 'Matcha Style',system-ui,sans-serif;min-height:80px;resize:vertical}
.mk-lbl{font:400 18px/1.1 'Anak Manja PT',system-ui,sans-serif;margin:12px 0 6px}
.mk-rate{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-height:30px}
.mk-ic{font:18px/1 system-ui,sans-serif;width:30px;height:30px;padding:0;border-radius:9px;border:2px solid transparent;background:transparent;cursor:pointer;color:#10223a;flex:none}
.mk-ic:hover,.mk-ic:focus-visible{border-color:#10223a;background:#fff;outline:none}
.mk-ic.fav{color:#d08a00;font-size:22px}
.mk-ic.sk{filter:grayscale(1);opacity:.3}.mk-ic.sk.on{filter:none;opacity:1}
.mk-ic:disabled{cursor:default;border-color:transparent;background:transparent}
.mk-rate .sep{flex:1}
.mk-sortlbl{color:#fff7dc;text-shadow:0 2px 0 #10223a;font-size:14px;align-self:center}
.mk-big{font:400 26px/1.1 'Anak Manja PT',system-ui,sans-serif;margin:8px 0}
.mk-cnt{font-size:13px;color:#3a4a60;text-align:right;margin-top:3px}
.mk-short{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.mk-short .mk-big{font-family:monospace;font-weight:700;letter-spacing:.12em;user-select:all}
.mk-wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:14px;width:min(1120px,100%)}
.mk-map{display:flex;align-items:center;justify-content:center;padding:10px 4px;background:#cfe8ff;border:3px solid #10223a;border-radius:12px;min-height:76px}
.mk-path{flex:1 1 14px;min-width:6px;max-width:34px;border-top:4px dotted #10223a;opacity:.6}
.mk-path.ok{opacity:1;border-top-color:#2a8a3a}
.mk-mk{position:relative;flex:none;width:50px;height:50px;border-radius:50%;border:4px solid #10223a;background:#fff;font:400 22px/1 'Anak Manja PT',system-ui,sans-serif;color:#10223a;cursor:pointer;padding:0;box-shadow:0 3px 0 #10223a}
.mk-mk.won{background:#b8f0a0}.mk-mk.open{background:#ffe066}.mk-mk.lock{background:#d8dce4;cursor:default;box-shadow:none}
.mk-mk:focus-visible,.mk-mk:not(:disabled):hover{outline:3px solid #ffb020;outline-offset:2px}
.mk-mk i{position:absolute;right:-8px;bottom:-6px;font:14px/1 system-ui,sans-serif;font-style:normal;background:#fff7dc;border:2px solid #10223a;border-radius:999px;padding:2px 3px}
.mk-pick{display:flex;align-items:center;gap:6px;padding:5px 7px;border:2px solid #10223a;border-radius:10px;background:#fff;margin:4px 0}
.mk-pick .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mk-pick .n{font:400 18px/1 'Anak Manja PT',system-ui,sans-serif;width:22px;text-align:center}
.mk-warn{font-size:14px;font-weight:700;color:#a03a00;margin:6px 0}
.mk-ftog{display:none}
.mk-actc{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;width:min(720px,100%);margin-top:6px}
.mk-actc .mk-card{flex:1 1 240px;cursor:pointer;align-items:center;text-align:center;font:400 20px/1.2 'Anak Manja PT',system-ui,sans-serif;color:#10223a;padding:18px 12px}
.mk-actc .mk-card:hover,.mk-actc .mk-card:focus-visible{background:#fff;outline:3px solid #ffb020;outline-offset:1px}
.mk-actc .mk-card small{font:14px/1.3 'Matcha Style',system-ui,sans-serif;color:#3a4a60}
.mk-row.share{flex-direction:row-reverse;justify-content:flex-start}
.mk-modal details{margin:10px 0 4px;border:2px dashed #10223a;border-radius:12px;padding:6px 10px;background:rgba(255,255,255,.5)}
.mk-modal summary{cursor:pointer;font:400 17px/1.2 'Anak Manja PT',system-ui,sans-serif}
@media (max-aspect-ratio:8/5),(min-aspect-ratio:2/1){.mk{background:radial-gradient(ellipse at 50% 0%,rgba(16,34,58,.15),rgba(16,34,58,.65)),linear-gradient(#46a088,#2f6283 45%,#17243f 85%) #17243f}}
@media (max-width:560px){.mk h1{font-size:34px}.mk-styles{grid-template-columns:repeat(2,1fr)}
.mk{padding:max(10px,var(--st)) max(16px,var(--sr)) max(20px,var(--sb)) max(16px,var(--sl))}.mk h1{font-size:28px}.mk .sub{font-size:13px;margin:4px 0 8px}
.mk-bar,.mk-tabs{gap:6px;margin-bottom:8px;width:100%;flex-wrap:wrap;justify-content:center}.mk-bar .mk-b{flex:1 1 40%;font-size:15px;padding:7px 9px 5px;border-width:3px;box-shadow:0 3px 0 #10223a}.mk-bar .mk-b.go{flex-basis:100%}
.mk-tab{flex:1 1 26%;font-size:13px;padding:6px 4px 4px;min-width:min-content}
.mk-filter{margin-bottom:8px;gap:4px}.mk-ft{font-size:13px;padding:4px 9px}
.mk-ftog{display:inline-block}.mk-tags:not(.open) .mk-ft:not(.mk-ftog){display:none}
.mk-row.share{flex-direction:column;align-items:stretch}}
@media (pointer:coarse){.mk-b,.mk-b.sm,.mk-tab,.mk-ft{min-height:40px}.mk-ft{padding-left:13px;padding-right:13px}.mk-filter{gap:8px}
.mk-ic{width:40px;height:40px}.mk-rate{flex-wrap:wrap}.mk-acts{gap:8px}.mk-modal summary{padding:9px 0}}
@media (max-height:480px) and (min-aspect-ratio:1/1){.mk-modal{padding-top:max(8px,var(--st));padding-bottom:max(8px,var(--sb))}.mk-modal>div{padding-top:12px}.mk-modal h2{font-size:22px;margin-bottom:6px}.mk-note{margin:5px 0}
.mk-styles{grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0}.mk-st{font-size:13px}.mk-st .sw{height:28px}.mk h1{font-size:34px}.mk .sub{margin:4px 0 8px}}
`;

/** No toque, focar um campo abre o teclado por cima da janela que acabou de aparecer. */
const coarse = (): boolean => window.matchMedia?.('(pointer: coarse)').matches ?? false;

/** Põe a janela aberta na área visível (o teclado do celular cobre a página sem encolhê-la). */
function fitModal(): void {
  const m = document.querySelector<HTMLElement>('.mk-modal');
  const vv = window.visualViewport;
  if (!m || !vv) return;
  const covered = window.innerHeight - vv.height > 60;
  m.style.top = covered ? `${vv.offsetTop}px` : '';
  m.style.bottom = covered ? 'auto' : '';
  m.style.height = covered ? `${vv.height}px` : '';
  if (covered) m.style.setProperty('--vvh', `${vv.height}px`);
  else m.style.removeProperty('--vvh');
}

export class MakerScene extends Phaser.Scene {
  private root?: HTMLDivElement;
  private tab: 'me' | 'code' | 'worlds' = 'me';
  /** Filtro por etiqueta (id de MAKER_TAGS) nas duas abas; null = todas. */
  private tag: string | null = null;
  /** Aba Baixadas: ordem e filtro de favoritas (só na memória da cena). */
  private sort: MakerSort = 'recent';
  private favOnly = false;

  /** O1: código que chegou pelo link (`#fase=`) ou por outra tela: abre o "Jogar código" preenchido. */
  private pending: string | null = null;
  /** Celular: etiquetas abertas no chip "# Filtrar ▾". */
  private tagsOpen = false;

  constructor() {
    super('maker');
  }

  init(data?: { code?: unknown }): void {
    this.pending = typeof data?.code === 'string' && data.code ? data.code : null;
  }

  create(): void {
    backdrop(this, '');
    steamPresence(tr('Na Oficina de fases'));
    if (!document.getElementById('mk-css')) {
      const st = document.createElement('style');
      st.id = 'mk-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    setMakerReturn(null);
    this.root = document.createElement('div');
    this.root.className = 'mk';
    document.body.appendChild(this.root);
    // Desafio sem fim que saiu por outro caminho: encerra (o recorde fica) e mostra o resumo.
    if (endlessRun()) endlessEnd();
    const res = endlessTakeResult();
    if (res) this.tab = 'code';
    // Mundo que saiu (pausa, fim ou outro caminho): encerra e mostra até onde chegou.
    if (worldRun()) worldEnd();
    const wres = worldTakeResult();
    if (wres) this.tab = 'worlds';
    const code = this.pending;
    this.pending = null;
    if (code) this.tab = 'code';
    this.render();
    if (code) this.codeDialog(code);
    else if (res) this.endlessSummary(res);
    else if (wres) this.worldSummary(wres);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !this.root || this.scene.isPaused()) return;
      const m = document.querySelector('.mk-modal');
      if (m) m.remove();
      else this.toMenu();
    };
    window.addEventListener('keydown', esc);
    // Teclado do celular aberto: a janela fica na parte que sobra da tela.
    const vv = window.visualViewport;
    vv?.addEventListener('resize', fitModal);
    vv?.addEventListener('scroll', fitModal);
    // Editor aberto por cima (pausa a cena): o painel some; ao voltar, reaparece.
    const hide = () => void (this.root && (this.root.style.display = 'none'));
    const show = () => {
      if (!this.root) return;
      this.root.style.display = '';
      this.render();
    };
    this.events.on('pause', hide);
    this.events.on('resume', show);
    this.events.once('shutdown', () => {
      // TEC-06: sem tirar os dois, cada visita à Oficina somava um render() ao voltar do editor.
      this.events.off('pause', hide);
      this.events.off('resume', show);
      window.removeEventListener('keydown', esc);
      vv?.removeEventListener('resize', fitModal);
      vv?.removeEventListener('scroll', fitModal);
      document.querySelector('.mk-modal')?.remove();
      this.root?.remove();
      this.root = undefined;
    });
  }

  /** Girou ou mudou a janela: só o fundo se refaz. O painel é HTML e se ajeita sozinho, sem perder o que foi digitado. */
  relayout(): void {
    this.children.removeAll(true);
    backdrop(this, '');
  }

  private toMenu(): void {
    this.scene.start('menu', { stage: 'modes' });
  }

  private btn(parent: HTMLElement, text: string, fn: () => void, cls = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `mk-b ${cls}`;
    b.textContent = text;
    b.addEventListener('click', fn);
    parent.appendChild(b);
    return b;
  }

  private render(): void {
    const r = this.root;
    if (!r) return;
    // Mantém o foco no mesmo botão depois de redesenhar (estrela, caveiras, filtros).
    const keep = (document.activeElement as HTMLElement | null)?.dataset?.k;
    r.innerHTML = '';
    const h = document.createElement('h1');
    h.textContent = tr('OFICINA DE FASES');
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = tr('Crie, vença e compartilhe suas fases. Para compartilhar, vença a fase antes.');
    r.append(h, sub);
    // O1: fases que esta versão não abre continuam guardadas (não somem); o jogador fica sabendo.
    const held = makerHeldCount();
    if (held > 0) {
      const w = document.createElement('div');
      w.className = 'mk-note';
      w.textContent = held === 1 ? tr('1 fase guardada não abre nesta versão do jogo. Ela continua guardada.') : trf('{0} fases guardadas não abrem nesta versão do jogo. Elas continuam guardadas.', held);
      r.appendChild(w);
    }
    const bar = document.createElement('div');
    bar.className = 'mk-bar';
    this.btn(bar, `＋ ${tr('CRIAR FASE')}`, () => this.createDialog(), 'go');
    this.btn(bar, `⌨ ${tr('JOGAR CÓDIGO')}`, () => this.codeDialog(), 'blue');
    this.btn(bar, `◀ ${tr('MENU')}`, () => this.toMenu());
    r.appendChild(bar);
    const all = makerLevels();
    const tabs = document.createElement('div');
    tabs.className = 'mk-tabs';
    const worlds = this.worlds();
    for (const [k, n] of [['me', tr('Minhas fases')], ['code', tr('Baixadas')], ['worlds', tr('Mundos')]] as const) {
      const t = document.createElement('button');
      t.className = `mk-tab${this.tab === k ? ' on' : ''}`;
      t.textContent = `${n} (${k === 'worlds' ? worlds.length : all.filter((l) => l.from === k).length})`;
      t.addEventListener('click', () => {
        this.tab = k;
        this.render();
      });
      tabs.appendChild(t);
    }
    r.appendChild(tabs);
    if (this.tab === 'worlds') {
      this.renderWorlds(r, worlds);
      const k = keep ? r.querySelector<HTMLElement>(`[data-k="${window.CSS.escape(keep)}"]`) : null;
      (k ?? (bar.firstElementChild as HTMLButtonElement | null))?.focus();
      return;
    }
    const mine = all.filter((l) => l.from === this.tab);
    const refocus = () => {
      const k = keep ? r.querySelector<HTMLElement>(`[data-k="${window.CSS.escape(keep)}"]`) : null;
      (k ?? (bar.firstElementChild as HTMLButtonElement | null))?.focus();
    };
    // MOJ3-07: a aba Baixadas vazia não mostra o sem fim (um modo que ainda não dá para entender).
    if (this.tab === 'code' && mine.length) {
      const eb = document.createElement('div');
      eb.className = 'mk-bar';
      // Abaixo do mínimo, o botão já diz quanto falta: "(2/3)".
      const n = endlessPoolInfo(all, this.codeList()).pool.length;
      const label = `∞ ${tr('DESAFIO SEM FIM')}${n < ENDLESS_MIN ? ` (${n}/${ENDLESS_MIN})` : ''}`;
      this.btn(eb, label, () => this.endlessDialog(), 'go').dataset.k = 'endless';
      r.appendChild(eb);
    }
    if (!mine.length) {
      const e = document.createElement('div');
      e.className = 'mk-empty';
      e.textContent = this.tab === 'me' ? tr('Nenhuma fase ainda. Crie a primeira!') : tr('Nenhuma fase baixada. Peça um código a um amigo.');
      r.appendChild(e);
      // MOJ3-07: dois cartões de ação no vazio (criar; colar o código de um amigo).
      const acts = document.createElement('div');
      acts.className = 'mk-actc';
      const act = (k: string, title: string, hint: string, fn: () => void) => {
        const c = document.createElement('button');
        c.className = 'mk-card';
        c.dataset.k = k;
        const t = document.createElement('span');
        t.textContent = title;
        const h2 = document.createElement('small');
        h2.textContent = hint;
        c.append(t, h2);
        c.addEventListener('click', fn);
        acts.appendChild(c);
      };
      if (this.tab === 'me') act('empty-create', `＋ ${tr('Criar a primeira fase (3 min)')}`, tr('Escolha um estilo e desenhe no editor.'), () => this.createDialog());
      act('empty-code', `⌨ ${tr('Recebeu um código? Cole aqui')}`, tr('O código de um amigo começa com SKS1-.'), () => this.codeDialog());
      r.appendChild(acts);
      refocus();
      return;
    }
    const filter = document.createElement('div');
    // MOJ3-04: no celular as etiquetas ficam num chip "# Filtrar ▾" (abre e fecha); no computador, abertas.
    filter.className = `mk-filter mk-tags${this.tagsOpen ? ' open' : ''}`;
    const tog = document.createElement('button');
    tog.className = `mk-ft mk-ftog${this.tag ? ' on' : ''}`;
    const cur = this.tag ? MAKER_TAGS.find((t) => t.id === this.tag) : undefined;
    tog.textContent = `# ${cur ? tr(cur.text) : tr('Filtrar')} ${this.tagsOpen ? '▴' : '▾'}`;
    tog.setAttribute('aria-expanded', String(this.tagsOpen));
    tog.dataset.k = 'tags-toggle';
    tog.addEventListener('click', () => {
      this.tagsOpen = !this.tagsOpen;
      this.render();
    });
    filter.appendChild(tog);
    for (const t of [{ id: null as string | null, text: 'Todas' }, ...MAKER_TAGS]) {
      const f = document.createElement('button');
      f.className = `mk-ft${this.tag === t.id ? ' on' : ''}`;
      f.textContent = tr(t.text);
      f.setAttribute('aria-pressed', String(this.tag === t.id));
      f.dataset.k = `tag-${t.id ?? ''}`;
      f.addEventListener('click', () => {
        this.tag = t.id;
        this.render();
      });
      filter.appendChild(f);
    }
    r.appendChild(filter);
    if (this.tab === 'code') r.appendChild(this.sortBar());
    const byTag = filterByTag(mine, this.tag);
    const list = this.tab === 'code' ? this.codeList() : byTag;
    if (!list.length) {
      const e = document.createElement('div');
      e.className = 'mk-empty';
      e.textContent = this.tab === 'code' && this.favOnly && byTag.length ? tr('Nenhuma fase favorita.') : tr('Nenhuma fase com esta etiqueta.');
      r.appendChild(e);
      refocus();
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'mk-grid';
    for (const lv of list) grid.appendChild(this.card(lv));
    r.appendChild(grid);
    refocus();
  }

  /** Baixadas com os filtros atuais (etiqueta e favoritas), na ordem escolhida. */
  private codeList(): MakerLevel[] {
    const mine = makerLevels().filter((l) => l.from === 'code');
    return sortMakers(filterFav(filterByTag(mine, this.tag), this.favOnly), this.sort);
  }

  /** "Ordenar: Recentes | Nota" e o filtro "★ Favoritas" (aba Baixadas). */
  private sortBar(): HTMLElement {
    const row = document.createElement('div');
    row.className = 'mk-filter';
    const lbl = document.createElement('span');
    lbl.className = 'mk-sortlbl';
    lbl.textContent = tr('Ordenar:');
    row.appendChild(lbl);
    const mk = (text: string, on: boolean, k: string, fn: () => void) => {
      const f = document.createElement('button');
      f.className = `mk-ft${on ? ' on' : ''}`;
      f.textContent = text;
      f.setAttribute('aria-pressed', String(on));
      f.dataset.k = k;
      f.addEventListener('click', () => {
        fn();
        this.render();
      });
      row.appendChild(f);
    };
    mk(tr('Recentes'), this.sort === 'recent', 'sort-recent', () => (this.sort = 'recent'));
    mk(tr('Nota'), this.sort === 'stars', 'sort-stars', () => (this.sort = 'stars'));
    const gap = document.createElement('span');
    gap.style.width = '12px';
    row.appendChild(gap);
    mk(`★ ${tr('Favoritas')}`, this.favOnly, 'fav-only', () => (this.favOnly = !this.favOnly));
    return row;
  }

  /** Estrela de favorita e nota de 1 a 3 caveiras (só nas baixadas). */
  private rating(lv: MakerLevel): HTMLElement {
    const row = document.createElement('div');
    row.className = 'mk-rate';
    const fav = document.createElement('button');
    fav.className = 'mk-ic fav';
    fav.textContent = lv.fav ? '★' : '☆';
    fav.title = lv.fav ? tr('Favorita') : tr('Favoritar');
    fav.setAttribute('aria-label', fav.title);
    fav.setAttribute('aria-pressed', String(!!lv.fav));
    fav.dataset.k = `fav-${lv.uid}`;
    fav.addEventListener('click', () => {
      setMakerFav(lv.uid, !lv.fav);
      this.render();
    });
    const sep = document.createElement('span');
    sep.className = 'sep';
    row.append(fav, sep);
    const played = lv.plays > 0;
    // Botão desligado não mostra dica em todo navegador: a dica fica também na linha.
    if (!played) row.title = tr('Jogue a fase para dar nota.');
    for (let i = 1; i <= 3; i++) {
      const s = document.createElement('button');
      s.className = `mk-ic sk${played && (lv.stars ?? 0) >= i ? ' on' : ''}`;
      s.textContent = '💀';
      s.title = played ? trf('Sua nota: {0} de 3', i) : tr('Jogue a fase para dar nota.');
      s.setAttribute('aria-label', s.title);
      s.setAttribute('aria-pressed', String(played && lv.stars === i));
      s.dataset.k = `sk${i}-${lv.uid}`;
      s.disabled = !played;
      s.addEventListener('click', () => {
        setMakerStars(lv.uid, lv.stars === i ? 0 : i);
        this.render();
      });
      row.appendChild(s);
    }
    return row;
  }

  private endlessDialog(): void {
    const info = endlessPoolInfo(makerLevels(), this.codeList());
    const { pool } = info;
    const b = this.modal(`∞ ${tr('DESAFIO SEM FIM')}`);
    const p = document.createElement('p');
    // MOP3-01: pular é de graça antes de morrer na fase ou depois de 3 mortes nela.
    p.textContent = trf('Fases baixadas em sequência, sorteadas. Você tem {0} vidas: morrer ou perder o desafio da fase custa uma. Pular é grátis antes da 1ª morte na fase ou depois de 3. Vida extra a cada {1} fases.', ENDLESS_LIVES, ENDLESS_BONUS_EVERY);
    const best = document.createElement('div');
    best.className = 'mk-lbl';
    best.textContent = (endlessBest() === 1 ? tr('Recorde: 1 fase') : trf('Recorde: {0} fases', endlessBest()));
    const cnt = document.createElement('div');
    cnt.className = 'mk-note';
    // MOJ2-03/MOP2-06: de onde vem o número do sorteio ("3 baixadas · 1 ⚠ sem prova não entra · 2 no sorteio").
    const parts = [info.total === 1 ? tr('1 baixada') : trf('{0} baixadas', info.total)];
    if (info.semProva) parts.push(info.semProva === 1 ? tr('1 ⚠ sem prova não entra') : trf('{0} ⚠ sem prova não entram', info.semProva));
    if (info.tiradas) parts.push(info.tiradas === 1 ? tr('1 tirada') : trf('{0} tiradas', info.tiradas));
    if (info.filtradas) parts.push(info.filtradas === 1 ? tr('1 fora do filtro') : trf('{0} fora do filtro', info.filtradas));
    parts.push(pool.length === 1 ? tr('1 fase no sorteio') : trf('{0} fases no sorteio', pool.length));
    cnt.textContent = parts.join(' · ');
    b.append(p, best, cnt);
    const few = info.falta > 0;
    const row = document.createElement('div');
    row.className = 'mk-row';
    if (few) {
      const w = document.createElement('div');
      w.className = 'mk-note';
      w.style.fontWeight = '700';
      // O filtro tirou fases que bastariam: o conserto é tirar o filtro, não baixar mais.
      const unfilter = info.filtradas >= info.falta;
      w.textContent = unfilter ? tr('Tire o filtro para jogar com todas as baixadas.') : info.falta === 1 ? tr('Falta 1 fase com prova.') : trf('Faltam {0} fases com prova.', info.falta);
      b.appendChild(w);
      if (!unfilter && info.semProva) {
        const h = document.createElement('div');
        h.className = 'mk-note';
        h.textContent = tr('Vença aqui uma fase "Sem prova" e ela entra no sorteio.');
        b.appendChild(h);
      }
      if (info.filtradas) {
        this.btn(row, tr('Usar todas as baixadas'), () => {
          this.tag = null;
          this.favOnly = false;
          this.render();
          this.endlessDialog();
        }, 'blue sm');
      }
    }
    // MOP3-01 (b): as fases tiradas do sorteio na pausa voltam com um toque.
    if (info.tiradas) {
      this.btn(row, tr('Devolver as tiradas'), () => {
        endlessUnhideAll();
        this.render();
        this.endlessDialog();
      }, 'blue sm').dataset.k = 'unhide';
    }
    const cancel = this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    const go = this.btn(row, `▶ ${tr('COMEÇAR')}`, () => {
      if (!endlessBegin(pool)) return;
      const lv = getMaker(endlessCurrent() ?? '');
      if (!lv) {
        endlessEnd();
        endlessTakeResult();
        return;
      }
      b.parentElement?.remove();
      this.play(lv);
    }, 'go sm');
    go.disabled = few;
    b.appendChild(row);
    (few ? cancel : go).focus();
  }

  private endlessSummary(res: EndlessResult): void {
    const b = this.modal(tr('Fim do desafio'));
    const c = document.createElement('div');
    c.className = 'mk-big';
    c.textContent = trf('Fases vencidas: {0}', res.cleared);
    const r = document.createElement('div');
    r.className = 'mk-lbl';
    r.textContent = res.record ? tr('NOVO RECORDE!') : (res.best === 1 ? tr('Recorde: 1 fase') : trf('Recorde: {0} fases', res.best));
    b.append(c, r);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, `∞ ${tr('DESAFIO SEM FIM')}`, () => this.endlessDialog(), 'sm');
    this.btn(row, tr('Fechar'), () => b.parentElement?.remove(), 'go sm').focus();
    b.appendChild(row);
  }

  private card(lv: MakerLevel): HTMLElement {
    const c = document.createElement('div');
    c.className = 'mk-card';
    c.appendChild(thumb(lv));
    const nm = document.createElement('div');
    nm.className = 'nm';
    nm.textContent = lv.name;
    c.appendChild(nm);
    const goal = makerGoal(lv);
    if (goal) {
      const g = document.createElement('div');
      g.className = 'goal';
      g.textContent = `★ ${trf(goalKey(goal.k, goal.n ?? 0), goal.n ?? 0)}`;
      c.appendChild(g);
    }
    const desc = makerDesc(lv);
    if (desc) {
      const d = document.createElement('div');
      d.className = 'ds';
      d.textContent = desc;
      d.title = desc;
      c.appendChild(d);
    }
    const chips = document.createElement('div');
    chips.className = 'mk-chips';
    const chip = (t: string, cls = '') => {
      const s = document.createElement('span');
      s.className = `mk-chip ${cls}`;
      s.textContent = t;
      chips.appendChild(s);
    };
    const st = MAKER_STYLES.find((s) => s.id === lv.style);
    if (st) chip(tr(st.name));
    if (lv.from === 'code') {
      chip(tr('Baixada'), 'dl');
      // MOP3-01 (c): de quem é o ✓ (o autor venceu, veio no código; ou você venceu aqui).
      if (authorProven(lv)) chip(`✓ ${tr('O autor venceu')}`, 'ok');
      if (lv.clears > 0) chip(`✓ ${tr('Você venceu')}`, 'ok');
      // O5: código sem a prova da Oficina (editor da campanha, montado à mão): pode ser impossível.
      if (!lv.cleared) chip(`⚠ ${tr('Sem prova')}`, 'no');
    } else if (lv.cleared) chip(`✓ ${tr('Concluída')}`, 'ok');
    else chip(`⚠ ${tr('Falta vencer')}`, 'no');
    const ver = lv.from === 'me' ? lv.rev ?? 0 : lv.ed.props?.share?.r ?? 0;
    if (ver > 1) chip(trf('v{0}', ver));
    for (const id of makerTags(lv)) chip(`# ${tr(tagText(id) ?? id)}`, 'tg');
    c.appendChild(chips);
    if (lv.from === 'code' && lv.pruned) {
      // OR3-04: o saneamento tirou algo que este jogo não conhece.
      const w = document.createElement('div');
      w.className = 'mk-warn';
      w.textContent = `⚠ ${tr('Parte desta fase é de uma versão mais nova do jogo e ficou de fora. Atualize o jogo para jogá-la como o autor fez.')}`;
      c.appendChild(w);
    }
    if (lv.from === 'code') c.appendChild(this.rating(lv));
    const ss = makerStats(lv);
    const stats = document.createElement('div');
    stats.className = 'mk-stats';
    const stat = (t: string) => {
      const s = document.createElement('span');
      s.textContent = t;
      stats.appendChild(s);
    };
    if (ss.rate === null) stat(tr('Sem jogadas'));
    else {
      stat(trf('Jogadas: {0}', ss.plays));
      stat(trf('Vitórias: {0}%', Math.round(ss.rate * 100)));
    }
    if (ss.bestMs !== undefined) stat(`⏱ ${trf('Recorde: {0}s', (ss.bestMs / 1000).toFixed(1))}`);
    if (makerGhost(lv)) {
      // Item 13: selo do fantasma do recorde (só o emoji; o texto vai no title/aria-label).
      const g = document.createElement('span');
      g.textContent = '👻';
      g.title = tr('Fantasma do recorde');
      g.setAttribute('aria-label', g.title);
      stats.appendChild(g);
    }
    if (ss.deadliest) stat(`☠ ${trf('Mais mortes: cenário {0} ({1})', ss.deadliest.screen + 1, ss.deadliest.deaths)}`);
    // MOJ3-01: o código curto (só deste navegador) saiu do cartão; fica no compartilhar, recolhido.
    c.appendChild(stats);
    const acts = document.createElement('div');
    acts.className = 'mk-acts';
    this.btn(acts, `▶ ${tr('JOGAR')}`, () => this.play(lv), 'go sm');
    if (lv.from === 'me') this.btn(acts, `✎ ${tr('EDITAR')}`, () => void this.edit(lv), 'blue sm');
    if (lv.from === 'me') this.btn(acts, `ℹ ${tr('Detalhes')}`, () => this.infoDialog(lv), 'sm');
    this.btn(acts, `🔗 ${tr('CÓDIGO')}`, () => void this.share(lv), 'sm');
    this.btn(acts, '🗑', () => this.confirmDelete(lv), 'red sm').title = tr('Apagar');
    c.appendChild(acts);
    return c;
  }

  // ---------- item 6: mundos do criador ----------

  /** Mundos guardados (fases apagadas já saem pelo saneamento). */
  private worlds(): MakerWorld[] {
    // Fase guardada à parte (esta versão não abre) continua no mundo: some só a fase apagada.
    // OR3-01: uma leitura só (antes, uma leitura completa por fase de mundo).
    const uids = makerUids();
    return readWorlds((u) => uids.has(u));
  }

  private saveWorlds(list: MakerWorld[], note?: HTMLElement): boolean {
    if (writeWorlds(list)) return true;
    if (note) note.textContent = tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
    return false;
  }

  private renderWorlds(r: HTMLElement, list: MakerWorld[]): void {
    const bar = document.createElement('div');
    bar.className = 'mk-bar';
    const add = this.btn(bar, `＋ ${tr('NOVO MUNDO')}`, () => {
      const cur = this.worlds();
      const got = worldAdd(cur, trf('Mundo {0}', cur.length + 1));
      if (!got || !this.saveWorlds(got.list)) return;
      this.render();
      this.worldLevelsDialog(got.world.id);
    }, 'go');
    add.dataset.k = 'world-new';
    add.disabled = list.length >= WORLDS_MAX;
    r.appendChild(bar);
    const note = document.createElement('div');
    note.className = 'mk-sortlbl';
    note.style.marginBottom = '12px';
    note.textContent = tr('Mundos ficam só neste navegador.');
    r.appendChild(note);
    if (!list.length) {
      const e = document.createElement('div');
      e.className = 'mk-empty';
      e.textContent = tr('Nenhum mundo ainda. Junte até 5 fases numa campanha.');
      r.appendChild(e);
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'mk-wgrid';
    for (const w of list) grid.appendChild(this.worldCard(w));
    r.appendChild(grid);
  }

  private worldCard(w: MakerWorld): HTMLElement {
    const c = document.createElement('div');
    c.className = 'mk-card';
    const nm = document.createElement('div');
    nm.className = 'nm';
    nm.textContent = w.name;
    c.appendChild(nm);
    const n = w.levels.length;
    if (n) {
      // Mapa: marcos ligados por trilha pontilhada (✓ vencida, ▶ aberta, 🔒 fechada).
      const map = document.createElement('div');
      map.className = 'mk-map';
      w.levels.forEach((uid, i) => {
        if (i > 0) {
          const path = document.createElement('span');
          path.className = `mk-path${i <= w.won ? ' ok' : ''}`;
          map.appendChild(path);
        }
        const lv = getMaker(uid);
        const won = i < w.won;
        const open = worldOpen(w, i);
        const m = document.createElement('button');
        m.className = `mk-mk ${won ? 'won' : open ? 'open' : 'lock'}`;
        m.textContent = String(i + 1);
        const ic = document.createElement('i');
        ic.textContent = won ? '✓' : open ? '▶' : '🔒';
        m.appendChild(ic);
        m.title = `${trf('Fase {0} de {1}', i + 1, n)}: ${lv?.name ?? ''}`;
        m.setAttribute('aria-label', m.title);
        m.dataset.k = `wm-${w.id}-${i}`;
        m.disabled = !open || !lv;
        m.addEventListener('click', () => this.playWorld(w.id, i));
        map.appendChild(m);
      });
      c.appendChild(map);
    } else {
      const e = document.createElement('div');
      e.className = 'ds';
      e.textContent = tr('Este mundo ainda não tem fases.');
      c.appendChild(e);
    }
    const chips = document.createElement('div');
    chips.className = 'mk-chips';
    const chip = document.createElement('span');
    chip.className = `mk-chip${worldDone(w) ? ' ok' : ''}`;
    chip.textContent = worldDone(w) ? `✓ ${tr('MUNDO COMPLETO!')}` : trf('{0}/{1} vencidas', w.won, n);
    chips.appendChild(chip);
    c.appendChild(chips);
    const acts = document.createElement('div');
    acts.className = 'mk-acts';
    const go = this.btn(acts, `▶ ${tr('JOGAR')}`, () => this.playWorld(w.id, worldDone(w) ? 0 : Math.min(w.won, n - 1)), 'go sm');
    go.disabled = !n;
    go.dataset.k = `wp-${w.id}`;
    this.btn(acts, `☰ ${tr('Fases')}`, () => this.worldLevelsDialog(w.id), 'blue sm').dataset.k = `wl-${w.id}`;
    this.btn(acts, `✎ ${tr('Renomear')}`, () => this.worldRenameDialog(w), 'sm').dataset.k = `wr-${w.id}`;
    const del = this.btn(acts, '🗑', () => this.worldDeleteDialog(w), 'red sm');
    del.title = tr('Apagar');
    del.setAttribute('aria-label', del.title);
    c.appendChild(acts);
    return c;
  }

  /** Começa o mundo na fase `i` (precisa estar aberta). */
  private playWorld(id: string, i: number): void {
    const w = this.worlds().find((x) => x.id === id);
    if (!w || !worldBegin(w, i)) return;
    const lv = getMaker(worldCurrent() ?? '');
    if (!lv) {
      worldEnd();
      worldTakeResult();
      this.render();
      return;
    }
    this.play(lv);
  }

  /** Escolher até 5 fases (minhas e baixadas) e a ordem delas. */
  private worldLevelsDialog(id: string): void {
    const w = this.worlds().find((x) => x.id === id);
    if (!w) return;
    const all = makerLevels();
    const pick = [...w.levels];
    const b = this.modal(`${tr('Fases do mundo')}: ${w.name}`);
    const p = document.createElement('div');
    p.className = 'mk-note';
    p.textContent = trf('Escolha até {0} fases, na ordem em que serão jogadas.', WORLD_LEVELS_MAX);
    const sel = document.createElement('div');
    const warn = document.createElement('div');
    warn.className = 'mk-warn';
    const l2 = document.createElement('div');
    l2.className = 'mk-lbl';
    l2.textContent = tr('Fases');
    const pool = document.createElement('div');
    const note = document.createElement('div');
    note.className = 'mk-note';
    b.append(p, sel, warn, l2, pool, note);
    const styleOf = (lv: MakerLevel) => {
      const st = MAKER_STYLES.find((s) => s.id === lv.style);
      return `${st ? tr(st.name) : ''}${lv.from === 'code' ? ` · ${tr('Baixada')}` : ''}`;
    };
    const iconBtn = (parent: HTMLElement, text: string, label: string, k: string, fn: () => void, off = false) => {
      const x = document.createElement('button');
      x.className = 'mk-ic';
      x.textContent = text;
      x.title = label;
      x.setAttribute('aria-label', label);
      x.dataset.k = k;
      x.disabled = off;
      x.addEventListener('click', () => {
        fn();
        draw(k);
      });
      parent.appendChild(x);
    };
    const draw = (focus?: string) => {
      sel.innerHTML = '';
      pool.innerHTML = '';
      pick.forEach((uid, i) => {
        const lv = all.find((l) => l.uid === uid);
        const row = document.createElement('div');
        row.className = 'mk-pick';
        const n = document.createElement('span');
        n.className = 'n';
        n.textContent = String(i + 1);
        const t = document.createElement('span');
        t.className = 't';
        t.textContent = lv ? `${lv.name} — ${styleOf(lv)}` : '?';
        row.append(n, t);
        iconBtn(row, '↑', tr('Subir'), `up-${uid}`, () => pick.splice(i - 1, 0, ...pick.splice(i, 1)), i === 0);
        iconBtn(row, '↓', tr('Descer'), `dn-${uid}`, () => pick.splice(i + 1, 0, ...pick.splice(i, 1)), i === pick.length - 1);
        iconBtn(row, '✕', tr('Tirar'), `rm-${uid}`, () => pick.splice(i, 1));
        sel.appendChild(row);
      });
      if (!pick.length) {
        const e = document.createElement('div');
        e.className = 'mk-note';
        e.textContent = tr('Este mundo ainda não tem fases.');
        sel.appendChild(e);
      }
      const full = pick.length >= WORLD_LEVELS_MAX;
      for (const lv of all) {
        if (pick.includes(lv.uid)) continue;
        const row = document.createElement('div');
        row.className = 'mk-pick';
        const t = document.createElement('span');
        t.className = 't';
        // MOP3-06: fase sem prova trancaria o resto do mundo; o ＋ fica desligado até vencer.
        t.textContent = `${lv.cleared ? '✓' : '⚠'} ${lv.name} — ${styleOf(lv)}`;
        row.appendChild(t);
        if (!lv.cleared) row.title = tr('Vença a fase antes de pôr no mundo.');
        iconBtn(row, '＋', lv.cleared ? tr('Pôr no mundo') : tr('Vença a fase antes de pôr no mundo.'), `add-${lv.uid}`, () => pick.push(lv.uid), full || !lv.cleared);
        pool.appendChild(row);
      }
      if (!all.length) {
        const e = document.createElement('div');
        e.className = 'mk-note';
        e.textContent = tr('Nenhuma fase ainda. Crie a primeira!');
        pool.appendChild(e);
      }
      // Mesmo critério de worldSetLevels: mudou a ordem das já vencidas → progresso zera.
      const lose = w.won > 0 && !w.levels.slice(0, w.won).every((u, i) => pick[i] === u);
      warn.textContent = lose ? tr('Mudar a ordem das fases já vencidas apaga o progresso do mundo.') : '';
      const f = focus ? b.querySelector<HTMLElement>(`[data-k="${window.CSS.escape(focus)}"]:not(:disabled)`) : null;
      (f ?? save).focus();
    };
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    const save = this.btn(row, `✓ ${tr('Salvar')}`, () => {
      if (!this.saveWorlds(worldSetLevels(this.worlds(), id, pick), note)) return;
      b.parentElement?.remove();
      this.render();
    }, 'go sm');
    b.appendChild(row);
    draw();
  }

  private worldRenameDialog(w: MakerWorld): void {
    const b = this.modal(tr('Renomear'));
    const name = document.createElement('input');
    name.maxLength = WORLD_NAME_MAX;
    name.value = w.name;
    const note = document.createElement('div');
    note.className = 'mk-note';
    b.append(name, note);
    const row = document.createElement('div');
    row.className = 'mk-row';
    const ok = () => {
      if (!this.saveWorlds(worldRename(this.worlds(), w.id, name.value), note)) return;
      b.parentElement?.remove();
      this.render();
    };
    name.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      e.stopPropagation();
      ok();
    });
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `✓ ${tr('Salvar')}`, ok, 'go sm');
    b.appendChild(row);
    name.focus();
    name.select();
  }

  private worldDeleteDialog(w: MakerWorld): void {
    const b = this.modal(tr('Apagar mundo?'));
    const p = document.createElement('p');
    p.textContent = trf('"{0}" some deste navegador. As fases continuam guardadas.', w.name);
    const note = document.createElement('div');
    note.className = 'mk-note';
    b.append(p, note);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm').focus();
    this.btn(row, `🗑 ${tr('APAGAR')}`, () => {
      if (!this.saveWorlds(worldRemove(this.worlds(), w.id), note)) return;
      b.parentElement?.remove();
      this.render();
    }, 'red sm');
    b.appendChild(row);
  }

  /** Volta de um mundo: completo ou até onde chegou. */
  private worldSummary(res: { id: string; name: string; done: boolean; reached: number }): void {
    const b = this.modal(res.name);
    const c = document.createElement('div');
    c.className = 'mk-big';
    if (res.done) c.textContent = tr('MUNDO COMPLETO!');
    else {
      const n = this.worlds().find((x) => x.id === res.id)?.levels.length ?? 0;
      const at = res.reached + 1;
      c.textContent = trf('Você chegou à fase {0} de {1}.', at, Math.max(n, at));
    }
    b.appendChild(c);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Fechar'), () => b.parentElement?.remove(), 'go sm').focus();
    b.appendChild(row);
  }

  private modal(title: string): HTMLDivElement {
    document.querySelector('.mk-modal')?.remove();
    const m = document.createElement('div');
    m.className = 'mk-modal';
    const box = document.createElement('div');
    const h = document.createElement('h2');
    h.textContent = title;
    box.appendChild(h);
    m.appendChild(box);
    // MOJ2-04: um toque fora do diálogo não apaga o que foi digitado ou colado (Esc e Cancelar fecham).
    let typed = false;
    box.addEventListener('input', () => (typed = true));
    m.addEventListener('pointerdown', (e) => e.target === m && !typed && m.remove());
    document.body.appendChild(m);
    fitModal();
    return box;
  }

  private createDialog(): void {
    if (makerCount() >= MAKER_MAX) {
      const b = this.modal(tr('Oficina cheia'));
      const p = document.createElement('p');
      p.textContent = trf('Cabem {0} fases. Apague alguma para criar outra.', MAKER_MAX);
      b.appendChild(p);
      return;
    }
    const b = this.modal(tr('Nova fase'));
    const name = document.createElement('input');
    name.maxLength = 40;
    name.value = trf('Minha fase {0}', makerLevels().filter((l) => l.from === 'me').length + 1);
    b.appendChild(name);
    const note = document.createElement('div');
    note.className = 'mk-note';
    note.textContent = tr('Escolha o estilo (dá para trocar depois, nas propriedades da fase):');
    b.appendChild(note);
    const grid = document.createElement('div');
    grid.className = 'mk-styles';
    let pick = MAKER_STYLES[0].id;
    for (const st of MAKER_STYLES) {
      const s = document.createElement('button');
      s.className = `mk-st${st.id === pick ? ' on' : ''}`;
      const sw = document.createElement('i');
      sw.className = 'sw';
      sw.style.background = `linear-gradient(${st.sky} 0 62%, ${st.ground} 62% 74%, color-mix(in srgb, ${st.ground} 55%, #3a2410) 74%)`;
      const t = document.createElement('span');
      t.textContent = tr(st.name);
      s.append(sw, t);
      s.addEventListener('click', () => {
        pick = st.id;
        grid.querySelectorAll('.mk-st').forEach((x) => x.classList.remove('on'));
        s.classList.add('on');
      });
      grid.appendChild(s);
    }
    b.appendChild(grid);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `✎ ${tr('CRIAR E EDITAR')}`, () => {
      const lv = blankLevel(pick, name.value.trim() || tr('Fase sem nome'));
      if (!putMaker(lv)) {
        note.textContent = makerOverBudget() ? tr('Oficina cheia (espaço): apague alguma baixada.') : tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
        return;
      }
      b.parentElement?.remove();
      void this.edit(lv);
    }, 'go sm');
    b.appendChild(row);
    if (coarse()) return;
    name.focus();
    name.select();
  }

  /** Descrição (até 140 letras) e etiquetas (até 2). Não pede nova prova de conclusão. */
  private infoDialog(lv: MakerLevel): void {
    const fresh = getMaker(lv.uid) ?? lv;
    const b = this.modal(`${tr('Detalhes')}: ${fresh.name}`);
    const l1 = document.createElement('div');
    l1.className = 'mk-lbl';
    l1.textContent = tr('Descrição');
    const ta = document.createElement('textarea');
    ta.className = 'mk-desc';
    ta.maxLength = DESC_MAX;
    ta.value = makerDesc(fresh);
    const cnt = document.createElement('div');
    cnt.className = 'mk-cnt';
    const count = () => {
      // Conta como o saneamento (emoji = 1 letra) e corta o que passar.
      const ch = Array.from(ta.value);
      if (ch.length > DESC_MAX) ta.value = ch.slice(0, DESC_MAX).join('');
      cnt.textContent = trf('{0}/140', Math.min(ch.length, DESC_MAX));
    };
    ta.addEventListener('input', count);
    count();
    const l2 = document.createElement('div');
    l2.className = 'mk-lbl';
    l2.textContent = tr('Etiquetas (até 2)');
    const tags = document.createElement('div');
    tags.className = 'mk-filter';
    const picked = new Set(makerTags(fresh));
    const btns: Array<[string, HTMLButtonElement]> = [];
    const sync = () => {
      for (const [id, x] of btns) {
        const on = picked.has(id);
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', String(on));
        x.disabled = !on && picked.size >= TAGS_MAX;
      }
    };
    for (const t of MAKER_TAGS) {
      const x = document.createElement('button');
      x.className = 'mk-ft';
      x.textContent = tr(t.text);
      x.addEventListener('click', () => {
        if (picked.has(t.id)) picked.delete(t.id);
        else if (picked.size < TAGS_MAX) picked.add(t.id);
        sync();
      });
      btns.push([t.id, x]);
      tags.appendChild(x);
    }
    sync();
    const note = document.createElement('div');
    note.className = 'mk-note';
    b.append(l1, ta, cnt, l2, tags, note);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `✓ ${tr('Salvar')}`, () => {
      const order = MAKER_TAGS.map((t) => t.id).filter((id) => picked.has(id));
      if (!setMakerInfo(fresh.uid, { desc: ta.value, tags: order })) {
        note.textContent = tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
        return;
      }
      b.parentElement?.remove();
      this.render();
    }, 'go sm');
    b.appendChild(row);
    ta.focus();
  }

  private codeDialog(prefill = ''): void {
    const b = this.modal(tr('Jogar código'));
    const note = document.createElement('div');
    note.className = 'mk-note';
    note.textContent = tr('Cole o código de um amigo (SKS1-…) ou digite um código curto deste navegador.');
    const ta = document.createElement('textarea');
    ta.placeholder = tr('SKS1-… ou ABC-DEF-GHJ');
    ta.value = prefill;
    b.append(note, ta);
    const row = document.createElement('div');
    row.className = 'mk-row';
    // Colar com um toque (o celular esconde o "colar" da caixa): só pede a área de transferência no clique.
    if (typeof navigator.clipboard?.readText === 'function') {
      this.btn(row, `📋 ${tr('COLAR')}`, () => {
        navigator.clipboard.readText().then((t) => {
          ta.value = t;
          ta.dispatchEvent(new Event('input', { bubbles: true }));
          ta.focus();
        }).catch(() => {
          ta.focus();
          note.textContent = tr('Não deu para colar por aqui. Clique no campo e aperte Ctrl+V.');
        });
      }, 'blue sm');
    }
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `▶ ${tr('GUARDAR E JOGAR')}`, async () => {
      if (looksShort(ta.value)) {
        // Código curto: só um apelido local para uma fase já guardada aqui.
        const uid = resolveShort(ta.value, (u) => !!getMaker(u));
        const lv = uid ? getMaker(uid) : undefined;
        if (!lv) {
          note.textContent = tr('Código curto não encontrado neste navegador. Ele só vale onde foi criado; de outro computador, use o código longo (SKS1-).');
          return;
        }
        b.parentElement?.remove();
        this.tab = lv.from;
        this.play(lv);
        return;
      }
      const got = await decodeLevelWhy(ta.value);
      if (!got.ok) {
        note.textContent = codeWhy(got.why);
        return;
      }
      // OR2-08: fase do coop (código feito no editor) não é uma fase de um jogador.
      if ((COOP_LEVEL_IDS as string[]).includes(got.id)) {
        note.textContent = tr('Este é um código de fase do coop: abra pelo editor.');
        return;
      }
      const chk = importCheck(got.ed);
      if (!chk) {
        note.textContent = tr('Código de fase com defeito: a fase não abre. Peça o código de novo ao amigo.');
        return;
      }
      if (chk.kind !== 'new') {
        this.versionDialog(chk, got.ed, got.id);
        return;
      }
      const res = importMakerWhy(got.ed, got.id);
      if ('err' in res) {
        if (res.err === 'invalid') note.textContent = tr('Código de fase com defeito: a fase não abre. Peça o código de novo ao amigo.');
        else {
          // O3: cheia ou sem espaço: a fase é boa, só não dá para guardar; dá para jogar mesmo assim.
          // OR3-02: cheia por espaço (orçamento) ou por quantidade.
          note.textContent = res.err !== 'full' ? tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).') : makerCount() >= MAKER_MAX ? trf('Oficina cheia ({0} fases). Apague alguma para guardar esta.', MAKER_MAX) : tr('Oficina cheia (espaço): apague alguma baixada.');
          if (!row.querySelector('[data-k="play-unsaved"]')) {
            this.btn(row, `▶ ${tr('Jogar sem guardar')}`, () => {
              b.parentElement?.remove();
              this.playUnsaved(got.ed, got.id);
            }, 'blue sm').dataset.k = 'play-unsaved';
          }
        }
        return;
      }
      b.parentElement?.remove();
      this.tab = 'code';
      this.play(res.lv);
    }, 'go sm');
    b.appendChild(row);
    ta.focus();
  }

  /** Joga um código sem guardar na Oficina (cheia ou sem espaço): nada é contado nem gravado. */
  private playUnsaved(raw: Editable, id: string): void {
    const clean = saneEditable(raw);
    if (!clean) return;
    const ed = officeStyle(clean);
    const now = Date.now();
    const name = makerName(ed.props?.name, tr('Fase compartilhada'));
    this.play({ uid: `tmp${now.toString(36)}`, name, ed, style: 'campo', from: 'code', cleared: codeProven(id, ed), plays: 0, clears: 0, created: now, updated: now });
  }

  /** O código é de uma fase que já está aqui (item 15): avisar antes de substituir. */
  private versionDialog(chk: Exclude<ImportCheck, { kind: 'new' }>, ed: Editable, id?: string): void {
    const lv = chk.lv;
    const row = document.createElement('div');
    row.className = 'mk-row';
    const text = (t: string) => {
      const p = document.createElement('p');
      p.textContent = t;
      return p;
    };
    const play = (x: MakerLevel) => {
      document.querySelector('.mk-modal')?.remove();
      this.tab = x.from;
      this.play(x);
    };
    let b: HTMLDivElement;
    let main: HTMLButtonElement;
    if (chk.kind === 'mine') {
      b = this.modal(tr('Jogar código'));
      b.appendChild(text(tr('Esta fase é sua: ela está em Minhas fases.')));
      main = this.btn(row, tr('Fechar'), () => b.parentElement?.remove(), 'go sm');
    } else if (chk.kind === 'update') {
      b = this.modal(tr('Versão nova'));
      const oldR = lv.ed.props?.share?.r ?? 1;
      const newR = ed.props?.share?.r ?? oldR + 1;
      b.appendChild(text(trf('Você já tem "{0}" (versão {1}). Este código traz a versão {2}.', lv.name, oldR, newR)));
      b.appendChild(text(tr('A antiga será substituída: o recorde sai; a nota e a favorita ficam.')));
      const note = document.createElement('div');
      note.className = 'mk-note';
      b.appendChild(note);
      this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
      main = this.btn(row, `▶ ${tr('SUBSTITUIR E JOGAR')}`, () => {
        const nl = replaceMaker(lv.uid, ed, id);
        if (!nl) {
          note.textContent = tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
          return;
        }
        play(nl);
      }, 'go sm');
    } else {
      b = this.modal(tr('Jogar código'));
      b.appendChild(text(chk.kind === 'same' ? trf('Você já tem esta versão de "{0}".', lv.name) : trf('Este código é de uma versão mais antiga de "{0}" do que a que você tem.', lv.name)));
      this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
      main = this.btn(row, `▶ ${chk.kind === 'same' ? tr('JOGAR') : tr('JOGAR A MINHA')}`, () => play(lv), 'go sm');
    }
    b.appendChild(row);
    main.focus();
  }

  private async share(lv: MakerLevel): Promise<void> {
    const b = this.modal(tr('Compartilhar'));
    const ed = shareEd(lv.uid);
    if (!ed) {
      // Prova de conclusão: só vai para os amigos uma fase que dá para vencer.
      const p = document.createElement('p');
      p.textContent = tr('Antes de compartilhar, vença a fase uma vez (prova de conclusão). Assim todo mundo sabe que dá para chegar ao fim.');
      b.appendChild(p);
      const row = document.createElement('div');
      row.className = 'mk-row';
      this.btn(row, tr('Agora não'), () => b.parentElement?.remove(), 'sm');
      this.btn(row, `▶ ${tr('FAZER A PROVA')}`, () => {
        b.parentElement?.remove();
        this.play(lv);
      }, 'go sm');
      b.appendChild(row);
      return;
    }
    const code = await encodeLevel('maker', ed);
    // O1: o link abre a Oficina do amigo com o código colado (fase grande demais para link: só o texto).
    const url = levelLink(code);
    const msg = trf(SHARE_TEXT, lv.name, code);
    const sendText = url ? `${trf(SHARE_LINK_TEXT, lv.name)} ${url}` : msg;
    const p = document.createElement('div');
    p.className = 'mk-note';
    p.textContent = url ? tr('Mande o link para um amigo: ele abre o jogo com a fase pronta. Ou mande o código, que ele cola em "Jogar código".') : tr('Mande este código para um amigo. Ele cola em "Jogar código".');
    const ta = document.createElement('textarea');
    ta.value = code;
    ta.readOnly = true;
    // OR3-03: o tamanho e o aviso para mensageiros com limite (a frase também conta).
    const size = document.createElement('div');
    size.className = 'mk-cnt';
    size.textContent = trf('{0} letras', code.length);
    b.append(p, ta, size);
    if (msg.length > SHARE_BIG) {
      const w = document.createElement('div');
      w.className = 'mk-warn';
      w.textContent = `⚠ ${tr('Grande para o Discord: use Copiar só o código, mande pelo WhatsApp ou como arquivo.')}`;
      b.appendChild(w);
    }
    // MOJ2-09 / MOP3-02: quem receber vê "Sem prova" sempre que a cópia não leva a prova do autor
    // (mesmo depois de você vencer aqui).
    if (lv.from === 'code' && !(lv.ed.props?.share && shareKept(lv))) {
      const w = document.createElement('div');
      w.className = 'mk-warn';
      w.textContent = `⚠ ${lv.clears > 0 ? tr('Você venceu, mas a prova é do autor: quem receber vai ver "Sem prova".') : tr('Esta fase está sem prova: quem receber também vai ver "Sem prova", e ela fica fora do desafio sem fim.')}`;
      b.appendChild(w);
    }
    const rev = getMaker(lv.uid)?.rev ?? 0;
    if (lv.from === 'me' && rev > 1) {
      const v = document.createElement('div');
      v.className = 'mk-note';
      v.textContent = trf('Versão {0}: quem já tem esta fase recebe o aviso para trocar pela nova.', rev);
      b.appendChild(v);
    }
    // Rótulo "v{n}" no cartão pode ter mudado.
    if (lv.from === 'me') this.render();
    // MOJ3-01: botões na ordem de importância (o principal primeiro; no celular, Fechar por último).
    const row = document.createElement('div');
    row.className = 'mk-row share';
    const copyMsg = (btn: HTMLButtonElement, text: string) => {
      void navigator.clipboard?.writeText(text).then(() => (btn.textContent = `✓ ${tr('COPIADO')}`)).catch(() => {
        ta.value = text;
        ta.select();
        document.execCommand('copy');
      });
    };
    const canShare = typeof navigator.share === 'function';
    if (canShare) {
      const send = this.btn(row, `${tr('ENVIAR')} ↗`, () => {
        navigator.share({ title: lv.name, text: url ? trf(SHARE_LINK_TEXT, lv.name) : msg, ...(url ? { url } : {}) }).catch((e: unknown) => {
          // Fechou a janela de enviar: nada a fazer. Outro erro: copia.
          if ((e as { name?: string })?.name !== 'AbortError') copyMsg(send, sendText);
        });
      }, 'go sm');
      send.dataset.k = 'share-send';
    }
    const cp = this.btn(row, `⎘ ${tr('COPIAR')}`, () => copyMsg(cp, sendText), canShare ? 'blue sm' : 'go sm');
    cp.dataset.k = 'share-copy';
    const only = this.btn(row, tr('Copiar só o código'), () => {
      ta.value = code;
      ta.select();
      void navigator.clipboard?.writeText(code).then(() => (only.textContent = `✓ ${tr('COPIADO')}`)).catch(() => document.execCommand('copy'));
    }, 'sm');
    this.btn(row, tr('Fechar'), () => b.parentElement?.remove(), 'sm');
    b.appendChild(row);
    // MOJ3-01: o código curto não viaja: fica recolhido, depois dos botões que levam a fase ao amigo.
    const sc = shortFor(lv.uid, code);
    if (sc) {
      const shown = formatShort(sc);
      const det = document.createElement('details');
      const sum = document.createElement('summary');
      sum.textContent = `${tr('Só neste navegador')} ▸`;
      const line = document.createElement('div');
      line.className = 'mk-short';
      const big = document.createElement('div');
      big.className = 'mk-big';
      big.textContent = shown;
      line.appendChild(big);
      const cs = this.btn(line, tr('Copiar código curto'), () => {
        void navigator.clipboard?.writeText(shown).then(() => (cs.textContent = `✓ ${tr('COPIADO')}`)).catch(() => undefined);
      }, 'sm');
      const w = document.createElement('div');
      w.className = 'mk-note';
      w.textContent = tr('Este código curto só funciona neste navegador. Para levar a fase a outro computador, use o código longo.');
      det.append(sum, line, w);
      b.appendChild(det);
    }
    (row.firstElementChild as HTMLButtonElement | null)?.focus();
  }

  private confirmDelete(lv: MakerLevel): void {
    const b = this.modal(tr('Apagar fase?'));
    const p = document.createElement('p');
    p.textContent = trf('"{0}" some deste navegador. Não dá para desfazer.', lv.name);
    b.appendChild(p);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `🗑 ${tr('APAGAR')}`, () => {
      removeMaker(lv.uid);
      b.parentElement?.remove();
      this.render();
    }, 'red sm');
    b.appendChild(row);
  }

  private play(lv: MakerLevel): void {
    const fresh = getMaker(lv.uid) ?? lv;
    const idx = mountMaker(fresh.uid, fresh.ed, fresh.name);
    setMakerReturn(null);
    setFreePlay(true);
    this.scene.start('loading', { next: 'game', data: { mode: 'story', devices: soloDevices(this), level: idx } });
  }

  private async edit(lv: MakerLevel): Promise<void> {
    const fresh = getMaker(lv.uid) ?? lv;
    const idx = mountMaker(fresh.uid, fresh.ed, fresh.name);
    const m = await import('../editor/editor');
    m.openEditor(this.game, idx, { maker: fresh.uid });
  }
}

/** Miniatura da fase (chão, plataformas, inimigos), nas cores do estilo. */
function thumb(lv: MakerLevel): HTMLCanvasElement {
  const st = MAKER_STYLES.find((s) => s.id === lv.style) ?? MAKER_STYLES[0];
  const screens = lv.ed.screens;
  const tiles = screens.length * 20;
  const c = document.createElement('canvas');
  const H = 13;
  const k = 3;
  c.width = Math.min(tiles, 160) * k;
  c.height = H * k;
  const g = c.getContext('2d')!;
  const sx = c.width / tiles;
  g.fillStyle = st.sky;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#39b5fd';
  g.fillRect(0, (H - 2) * k, c.width, 2 * k);
  const y = (h: number) => (H - 3 - h) * k;
  screens.forEach((scr, i) => {
    const x0 = i * 20;
    for (const seg of (scr.segments ?? []) as number[][]) {
      const [a, n, h = 0] = seg;
      g.fillStyle = st.ground;
      g.fillRect((x0 + a) * sx, y(h), n * sx, k);
      g.fillStyle = 'rgba(70,40,20,.85)';
      g.fillRect((x0 + a) * sx, y(h) + k, n * sx, c.height - y(h) - k);
    }
    for (const f of (scr.floats ?? []) as number[][]) {
      const [a, n, h = 0] = f;
      g.fillStyle = '#b88044';
      g.fillRect((x0 + a) * sx, y(h), n * sx, k * 0.7);
    }
    for (const e of (scr.enemies ?? []) as Array<[number, string]>) {
      g.fillStyle = '#e0403a';
      g.fillRect((x0 + e[0]) * sx, y(0) - k * 1.4, Math.max(2, sx * 0.8), k * 1.2);
    }
  });
  return c;
}

/** Mensagem para cada motivo de um código colado não abrir (O4). */
function codeWhy(why: DecodeWhy): string {
  switch (why) {
    case 'prefix':
      return tr('Não achei um código SKS1- no texto. Confira se colou a mensagem do amigo.');
    case 'cut':
      return tr('O código parece cortado: faltou o fim. Peça para o amigo mandar de novo, inteiro.');
    case 'newer':
      return tr('Código de uma versão mais nova do jogo. Atualize o jogo para abrir esta fase.');
    case 'big':
      return tr('Esta fase é grande demais para a Oficina.');
    case 'typo':
      return tr('Uma letra do código mudou no caminho. Peça para copiar de novo.');
    default:
      return tr('Não é um código de fase.');
  }
}
