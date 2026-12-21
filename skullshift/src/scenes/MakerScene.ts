import Phaser from 'phaser';
import { tr, trf } from '../i18n';
import { soloDevices } from '../game/controls';
import { setFreePlay } from '../game/progress';
import { backdrop } from '../ui/backdrop';
import { encodeLevel, decodeLevel } from '../editor/tools';
import { mountMaker, setMakerReturn } from '../maker/slot';
import { MAKER_MAX, MAKER_STYLES, blankLevel, getMaker, importMaker, makerLevels, putMaker, removeMaker, type MakerLevel } from '../maker/store';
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
@media (max-width:560px){.mk h1{font-size:34px}.mk-styles{grid-template-columns:repeat(2,1fr)}}
`;

export class MakerScene extends Phaser.Scene {
  private root?: HTMLDivElement;
  private tab: 'me' | 'code' = 'me';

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
    this.render();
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
    const list = all.filter((l) => l.from === this.tab);
    if (!list.length) {
      const e = document.createElement('div');
      e.className = 'mk-empty';
      e.textContent = this.tab === 'me' ? tr('Nenhuma fase ainda. Crie a primeira!') : tr('Nenhuma fase baixada. Peça um código a um amigo.');
      r.appendChild(e);
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'mk-grid';
    for (const lv of list) grid.appendChild(this.card(lv));
    r.appendChild(grid);
    (bar.firstElementChild as HTMLButtonElement)?.focus();
  }

  private card(lv: MakerLevel): HTMLElement {
    const c = document.createElement('div');
    c.className = 'mk-card';
    c.appendChild(thumb(lv));
    const nm = document.createElement('div');
    nm.className = 'nm';
    nm.textContent = lv.name;
    c.appendChild(nm);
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
    if (lv.bestMs !== undefined) chip(`⏱ ${(lv.bestMs / 1000).toFixed(1)}s`);
    chip(trf('Jogadas: {0}', lv.plays));
    c.appendChild(chips);
    const acts = document.createElement('div');
    acts.className = 'mk-acts';
    this.btn(acts, `▶ ${tr('JOGAR')}`, () => this.play(lv), 'go sm');
    if (lv.from === 'me') this.btn(acts, `✎ ${tr('EDITAR')}`, () => void this.edit(lv), 'blue sm');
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
      const lv = got ? importMaker(got.ed) : null;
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

  private async share(lv: MakerLevel): Promise<void> {
    const b = this.modal(tr('Compartilhar'));
    if (!lv.cleared) {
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
    const ed = { ...lv.ed, props: { ...(lv.ed.props ?? {}), name: lv.name } };
    const code = await encodeLevel('maker', ed);
    const p = document.createElement('div');
    p.className = 'mk-note';
    p.textContent = tr('Mande este código para um amigo. Ele cola em "Jogar código".');
    const ta = document.createElement('textarea');
    ta.value = code;
    ta.readOnly = true;
    b.append(p, ta);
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
