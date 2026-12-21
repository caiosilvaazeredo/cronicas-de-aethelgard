import Phaser from 'phaser';
import { tr, trf } from '../i18n';
import { soloDevices } from '../game/controls';
import { setFreePlay } from '../game/progress';
import { backdrop } from '../ui/backdrop';
import { encodeLevel, decodeLevel } from '../editor/tools';
import { mountMaker, setMakerReturn } from '../maker/slot';
import { MAKER_MAX, MAKER_STYLES, blankLevel, filterByTag, filterFav, getMaker, importCheck, importMaker, makerDesc, makerGoal, makerLevels, makerStats, makerTags, putMaker, removeMaker, replaceMaker, setMakerFav, setMakerInfo, setMakerStars, shareEd, sortMakers, type ImportCheck, type MakerLevel, type MakerSort } from '../maker/store';
import { ENDLESS_BONUS_EVERY, ENDLESS_LIVES, ENDLESS_MIN, endlessBegin, endlessBest, endlessCurrent, endlessEnd, endlessPool, endlessRun, endlessTakeResult, type EndlessResult } from '../maker/endless';
import type { Editable } from '../editor/model';
import { DESC_MAX, goalKey, MAKER_TAGS, TAGS_MAX, tagText } from '../editor/goals';
import { steamPresence } from '../game/platform';

/**
 * Oficina de fases: criar, editar, vencer (prova de conclusão) e compartilhar fases por código,
 * e jogar as fases que os amigos mandarem. A tela é um painel por cima do fundo de menu.
 */
const CSS = `
.mk{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;overflow:auto;padding:18px 16px 28px;color:#10223a;font:16px/1.35 'Matcha Style',system-ui,sans-serif;background:radial-gradient(ellipse at 50% 0%,rgba(16,34,58,.15),rgba(16,34,58,.65))}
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
.mk-modal{position:fixed;inset:0;z-index:9001;background:rgba(8,16,30,.7);display:flex;align-items:center;justify-content:center;padding:16px}
.mk-modal>div{background:#fff7dc;border:5px solid #10223a;border-radius:22px;box-shadow:0 6px 0 #10223a;padding:18px;width:min(640px,100%);max-height:92vh;overflow:auto;color:#10223a}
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
@media (max-width:560px){.mk h1{font-size:34px}.mk-styles{grid-template-columns:repeat(2,1fr)}}
`;

export class MakerScene extends Phaser.Scene {
  private root?: HTMLDivElement;
  private tab: 'me' | 'code' = 'me';
  /** Filtro por etiqueta (id de MAKER_TAGS) nas duas abas; null = todas. */
  private tag: string | null = null;
  /** Aba Baixadas: ordem e filtro de favoritas (só na memória da cena). */
  private sort: MakerSort = 'recent';
  private favOnly = false;

  constructor() {
    super('maker');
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
    this.render();
    if (res) this.endlessSummary(res);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !this.root || this.scene.isPaused()) return;
      const m = document.querySelector('.mk-modal');
      if (m) m.remove();
      else this.toMenu();
    };
    window.addEventListener('keydown', esc);
    // Editor aberto por cima (pausa a cena): o painel some; ao voltar, reaparece.
    this.events.on('pause', () => this.root && (this.root.style.display = 'none'));
    this.events.on('resume', () => {
      if (!this.root) return;
      this.root.style.display = '';
      this.render();
    });
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', esc);
      document.querySelector('.mk-modal')?.remove();
      this.root?.remove();
      this.root = undefined;
    });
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
    const bar = document.createElement('div');
    bar.className = 'mk-bar';
    this.btn(bar, `＋ ${tr('CRIAR FASE')}`, () => this.createDialog(), 'go');
    this.btn(bar, `⌨ ${tr('JOGAR CÓDIGO')}`, () => this.codeDialog(), 'blue');
    this.btn(bar, `◀ ${tr('MENU')}`, () => this.toMenu());
    r.appendChild(bar);
    const all = makerLevels();
    const tabs = document.createElement('div');
    tabs.className = 'mk-tabs';
    for (const [k, n] of [['me', tr('Minhas fases')], ['code', tr('Baixadas')]] as const) {
      const t = document.createElement('button');
      t.className = `mk-tab${this.tab === k ? ' on' : ''}`;
      t.textContent = `${n} (${all.filter((l) => l.from === k).length})`;
      t.addEventListener('click', () => {
        this.tab = k;
        this.render();
      });
      tabs.appendChild(t);
    }
    r.appendChild(tabs);
    const mine = all.filter((l) => l.from === this.tab);
    if (this.tab === 'code') {
      const eb = document.createElement('div');
      eb.className = 'mk-bar';
      this.btn(eb, `∞ ${tr('DESAFIO SEM FIM')}`, () => this.endlessDialog(), 'go').dataset.k = 'endless';
      r.appendChild(eb);
    }
    if (!mine.length) {
      const e = document.createElement('div');
      e.className = 'mk-empty';
      e.textContent = this.tab === 'me' ? tr('Nenhuma fase ainda. Crie a primeira!') : tr('Nenhuma fase baixada. Peça um código a um amigo.');
      r.appendChild(e);
      return;
    }
    const filter = document.createElement('div');
    filter.className = 'mk-filter';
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
    const refocus = () => {
      const k = keep ? r.querySelector<HTMLElement>(`[data-k="${window.CSS.escape(keep)}"]`) : null;
      (k ?? (bar.firstElementChild as HTMLButtonElement | null))?.focus();
    };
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
    const pool = endlessPool(this.codeList());
    const b = this.modal(`∞ ${tr('DESAFIO SEM FIM')}`);
    const p = document.createElement('p');
    p.textContent = trf('Fases baixadas em sequência, sorteadas. Você tem {0} vidas: morrer, perder o desafio da fase ou pular custa uma. Vida extra a cada {1} fases.', ENDLESS_LIVES, ENDLESS_BONUS_EVERY);
    const best = document.createElement('div');
    best.className = 'mk-lbl';
    best.textContent = (endlessBest() === 1 ? tr('Recorde: 1 fase') : trf('Recorde: {0} fases', endlessBest()));
    const cnt = document.createElement('div');
    cnt.className = 'mk-note';
    cnt.textContent = (pool.length === 1 ? tr('1 fase no sorteio') : trf('{0} fases no sorteio', pool.length));
    b.append(p, best, cnt);
    const few = pool.length < ENDLESS_MIN;
    if (few) {
      const w = document.createElement('div');
      w.className = 'mk-note';
      w.style.fontWeight = '700';
      w.textContent = trf('Baixe pelo menos {0} fases para jogar o desafio sem fim.', ENDLESS_MIN);
      b.appendChild(w);
    }
    const row = document.createElement('div');
    row.className = 'mk-row';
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
    if (lv.from === 'code') chip(tr('Baixada'), 'dl');
    else if (lv.cleared) chip(`✓ ${tr('Concluída')}`, 'ok');
    else chip(`⚠ ${tr('Falta vencer')}`, 'no');
    const ver = lv.from === 'me' ? lv.rev ?? 0 : lv.ed.props?.share?.r ?? 0;
    if (ver > 1) chip(trf('v{0}', ver));
    for (const id of makerTags(lv)) chip(`# ${tr(tagText(id) ?? id)}`, 'tg');
    c.appendChild(chips);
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
    if (ss.deadliest) stat(`☠ ${trf('Mais mortes: cenário {0} ({1})', ss.deadliest.screen + 1, ss.deadliest.deaths)}`);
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

  private modal(title: string): HTMLDivElement {
    document.querySelector('.mk-modal')?.remove();
    const m = document.createElement('div');
    m.className = 'mk-modal';
    const box = document.createElement('div');
    const h = document.createElement('h2');
    h.textContent = title;
    box.appendChild(h);
    m.appendChild(box);
    m.addEventListener('pointerdown', (e) => e.target === m && m.remove());
    document.body.appendChild(m);
    return box;
  }

  private createDialog(): void {
    if (makerLevels().length >= MAKER_MAX) {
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
        note.textContent = tr('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
        return;
      }
      b.parentElement?.remove();
      void this.edit(lv);
    }, 'go sm');
    b.appendChild(row);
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

  private codeDialog(): void {
    const b = this.modal(tr('Jogar código'));
    const note = document.createElement('div');
    note.className = 'mk-note';
    note.textContent = tr('Cole o código que um amigo mandou (começa com SKS1-).');
    const ta = document.createElement('textarea');
    ta.placeholder = 'SKS1-…';
    b.append(note, ta);
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Cancelar'), () => b.parentElement?.remove(), 'sm');
    this.btn(row, `▶ ${tr('GUARDAR E JOGAR')}`, async () => {
      const got = await decodeLevel(ta.value);
      const chk = got ? importCheck(got.ed) : null;
      if (got && chk && chk.kind !== 'new') {
        this.versionDialog(chk, got.ed);
        return;
      }
      const lv = got && chk ? importMaker(got.ed) : null;
      if (!lv) {
        note.textContent = tr('Código inválido. Confira se copiou tudo.');
        return;
      }
      b.parentElement?.remove();
      this.tab = 'code';
      this.play(lv);
    }, 'go sm');
    b.appendChild(row);
    ta.focus();
  }

  /** O código é de uma fase que já está aqui (item 15): avisar antes de substituir. */
  private versionDialog(chk: Exclude<ImportCheck, { kind: 'new' }>, ed: Editable): void {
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
        const nl = replaceMaker(lv.uid, ed);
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
    const p = document.createElement('div');
    p.className = 'mk-note';
    p.textContent = tr('Mande este código para um amigo. Ele cola em "Jogar código".');
    const ta = document.createElement('textarea');
    ta.value = code;
    ta.readOnly = true;
    b.append(p, ta);
    const rev = getMaker(lv.uid)?.rev ?? 0;
    if (lv.from === 'me' && rev > 1) {
      const v = document.createElement('div');
      v.className = 'mk-note';
      v.textContent = trf('Versão {0}: quem já tem esta fase recebe o aviso para trocar pela nova.', rev);
      b.appendChild(v);
    }
    // Rótulo "v{n}" no cartão pode ter mudado.
    if (lv.from === 'me') this.render();
    const row = document.createElement('div');
    row.className = 'mk-row';
    this.btn(row, tr('Fechar'), () => b.parentElement?.remove(), 'sm');
    const cp = this.btn(row, `⎘ ${tr('COPIAR')}`, () => {
      ta.select();
      void navigator.clipboard?.writeText(code).then(() => (cp.textContent = `✓ ${tr('COPIADO')}`)).catch(() => document.execCommand('copy'));
    }, 'go sm');
    b.appendChild(row);
    ta.select();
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
