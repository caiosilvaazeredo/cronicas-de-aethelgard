import type Phaser from 'phaser';
import { DEFAULT_TARGET } from '../editor/github';
import { lang } from '../i18n';
import { GAME_BUILD } from '../net/version';
import { recentErrors } from './health';
import { LEVELS } from './level';

/**
 * O relato de uma falha: o que o jogo junta sozinho, em partes que a pessoa vê e pode tirar antes de
 * sair qualquer coisa do aparelho. Nada é enviado daqui: a saída é copiar, baixar ou abrir uma issue
 * já preenchida no GitHub (que é pública, e só vai quando a pessoa confirma lá).
 */
export type BugKind = 'crash' | 'level' | 'look' | 'secret';
/** Título de cada tipo no relato (o relato sai sempre em português: quem lê é o dev). */
export const KIND_TEXT: Record<BugKind, string> = { crash: 'Travou ou deu erro', level: 'Algo errado na fase', look: 'Visual, texto ou som', secret: 'Trapaça ou segurança' };

export interface ReportPart {
  id: 'versao' | 'fase' | 'posicao' | 'aparelho' | 'idioma' | 'erros' | 'jogador';
  label: string;
  text: string;
}
export interface BugReport {
  kind: BugKind;
  /** O que a pessoa escreveu. */
  story: string;
  parts: ReportPart[];
  /** Foto da tela (data: PNG), só se a pessoa quiser. */
  shot?: string;
}

interface GameLike extends Phaser.Scene {
  levelIndex?: number;
  mode?: string;
  screen?: number;
  players?: Array<{ x: number; feet: number; def: { id: string } }>;
}

/** Junta as partes (a fase e a posição só existem com uma fase aberta). */
export function collectParts(game: Phaser.Game, code: string): ReportPart[] {
  const out: ReportPart[] = [{ id: 'versao', label: 'Versão do jogo', text: `${GAME_BUILD} (${DEFAULT_TARGET.branch})` }];
  const g = game.scene.getScene('game') as GameLike | null;
  const open = !!g && (g.sys.isActive() || g.sys.isPaused());
  const lv = open ? LEVELS[g.levelIndex ?? -1] : undefined;
  if (open && lv) {
    // Fase feita na Oficina: o nome é de quem criou, então vai só a marca.
    const own = (g as { makerUid?: string }).makerUid;
    out.push({ id: 'fase', label: 'Fase', text: own ? `fase da Oficina, modo ${g.mode ?? '?'}` : `${lv.name} (${lv.id}), modo ${g.mode ?? '?'}` });
    const p = g.players?.[0];
    if (p) out.push({ id: 'posicao', label: 'Posição', text: `cenário ${(g.screen ?? 0) + 1}, x ${Math.round(p.x)}, y ${Math.round(p.feet)}, forma ${p.def.id}` });
  }
  const touch = navigator.maxTouchPoints > 0 ? 'com toque' : 'sem toque';
  out.push({ id: 'aparelho', label: 'Aparelho', text: `${navigator.userAgent} · janela ${window.innerWidth}x${window.innerHeight} @${Math.round((window.devicePixelRatio || 1) * 100) / 100} · ${touch}` });
  out.push({ id: 'idioma', label: 'Idioma', text: lang() });
  const errs = recentErrors();
  if (errs.length) out.push({ id: 'erros', label: 'Últimos erros do jogo', text: errs.join('\n') });
  if (code) out.push({ id: 'jogador', label: 'Código do jogador', text: code });
  return out;
}

/** O texto do relato, exatamente como sai. */
export function reportText(r: BugReport): string {
  const many = (t: string) => (t.includes('\n') ? `\n\`\`\`\n${t.replace(/```/g, "'''")}\n\`\`\`` : ` ${t}`);
  return [`**${KIND_TEXT[r.kind]}**`, '', r.story.trim() || '(sem descrição)', '', '---', ...r.parts.map((p) => `- ${p.label}:${many(p.text)}`)].join('\n');
}

const firstLine = (s: string): string => {
  const l = s.trim().split(/[\n.!?]/)[0].trim();
  return l.length > 70 ? `${l.slice(0, 67)}...` : l;
};

/** O GitHub recusa endereços muito longos; o que passar daqui fica para colar à mão. */
const URL_MAX = 7000;
export const repoUrl = (repo = DEFAULT_TARGET.repo): string => `https://github.com/${repo}`;

/**
 * Endereço da issue preenchida, no repositório de onde esta versão saiu. null para trapaça e segurança:
 * isso nunca vai para uma página pública. `cut`: o texto não coube inteiro.
 */
export function issueLink(r: BugReport, repo = DEFAULT_TARGET.repo): { url: string; cut: boolean } | null {
  if (r.kind === 'secret') return null;
  const head = `${repoUrl(repo)}/issues/new?title=${encodeURIComponent(`[Falha] ${firstLine(r.story) || KIND_TEXT[r.kind]}`.replace(/[\ud800-\udfff]/g, ''))}&body=`;
  const full = reportText(r);
  const note = '\n\n(cortado: cole aqui o relato copiado do jogo)';
  // Por letra inteira (emoji são duas unidades: cortar no meio faria o encodeURIComponent falhar).
  const chars = [...full].map((c) => (/^[\ud800-\udfff]$/.test(c) ? '?' : c));
  let n = chars.length;
  let body = encodeURIComponent(chars.join(''));
  while (head.length + body.length > URL_MAX && n > 0) {
    n = Math.floor(n * 0.9);
    body = encodeURIComponent(chars.slice(0, n).join('') + note);
  }
  return { url: head + body, cut: n < chars.length };
}
/** Aviso particular de segurança do GitHub (o dono precisa ligar: docs/bounty/BOUNTY.md). */
export const privateLink = (repo = DEFAULT_TARGET.repo): string => `${repoUrl(repo)}/security/advisories/new`;

/**
 * Envio direto ao dev (Firebase), para quando existir: o módulo de rede registra aqui e a tela passa a
 * mostrar ENVIAR AO DEV, inclusive para falhas de segurança. Devolve se chegou.
 */
export type ReportSender = (r: BugReport, text: string) => Promise<boolean>;
let sender: ReportSender | null = null;
export function setReportSender(s: ReportSender | null): void {
  sender = s;
}
export const reportSender = (): ReportSender | null => sender;

/** Foto da tela de agora. `hide`: cenas que tapam o jogo (a pausa) e somem só para a foto. */
export function takeShot(game: Phaser.Game, hide: string[] = []): Promise<string | undefined> {
  return new Promise((ok) => {
    const off = hide.filter((k) => game.scene.isVisible(k));
    for (const k of off) game.scene.getScene(k).sys.setVisible(false);
    const end = (src?: string) => {
      clearTimeout(late);
      for (const k of off) game.scene.getScene(k)?.sys.setVisible(true);
      ok(src);
    };
    // Jogo parado (aba escondida) não desenha: segue sem foto.
    const late = setTimeout(end, 700);
    try {
      game.renderer.snapshot((im) => end((im as HTMLImageElement).src));
    } catch {
      end();
    }
  });
}
