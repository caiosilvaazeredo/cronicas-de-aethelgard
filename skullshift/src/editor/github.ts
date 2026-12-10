import type { Editable } from './model';

/**
 * Edições de fase no GitHub.
 *
 * O arquivo src/data/leveledits.json no repositório é a lista das fases editadas "de verdade":
 * - entra no jogo em cada versão nova (é importado pelo código);
 * - o jogo publicado também o lê do GitHub ao abrir, então uma edição enviada aparece
 *   para todo mundo ao recarregar a página, sem esperar a próxima versão.
 *
 * O editor envia para lá com um token do GitHub de quem edita (só fica neste navegador).
 */

/** Edições por id de fase. null = "esta fase volta ao original". */
export type Drafts = Record<string, Editable | null>;
export type EditsFile = Record<string, Editable>;

export interface RepoTarget {
  /** dono/repositório */
  repo: string;
  /** ramo (branch) */
  branch: string;
  /** caminho do arquivo dentro do repositório */
  path: string;
}

declare const __EDITS_SRC__: RepoTarget | undefined;

/** De onde esta versão do jogo veio (preenchido no build a partir do git). */
export const DEFAULT_TARGET: RepoTarget =
  typeof __EDITS_SRC__ === 'object' && __EDITS_SRC__
    ? __EDITS_SRC__
    : { repo: 'caiosilvaazeredo/cronicas-de-aethelgard', branch: 'main', path: 'skullshift/src/data/leveledits.json' };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Junta camadas (a de cima vence). Um null numa camada apaga a fase das de baixo. */
export function layerEdits(...layers: Array<Drafts | undefined | null>): EditsFile {
  const out: EditsFile = {};
  for (const l of layers) {
    if (!isObj(l)) continue;
    for (const [id, e] of Object.entries(l)) {
      if (e === null) delete out[id];
      else if (isObj(e) && Array.isArray((e as { screens?: unknown }).screens)) out[id] = e as Editable;
    }
  }
  return out;
}

/** O arquivo novo para o GitHub e o que muda em relação ao que está lá. */
export function publishPlan(remote: EditsFile, drafts: Drafts): { file: EditsFile; changed: string[]; removed: string[] } {
  const file = layerEdits(remote, drafts);
  const changed: string[] = [];
  const removed: string[] = [];
  for (const [id, e] of Object.entries(drafts)) {
    if (e === null) {
      if (id in remote) removed.push(id);
    } else if (id in file && JSON.stringify(remote[id]) !== JSON.stringify(e)) changed.push(id);
  }
  return { file, changed, removed };
}

/** Base64 de texto com acentos (UTF-8). */
export function b64encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function b64decode(b: string): string {
  const bin = atob(b.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function rawUrl(t: RepoTarget): string {
  return `https://raw.githubusercontent.com/${t.repo}/${t.branch}/${t.path}`;
}
const apiUrl = (t: RepoTarget) => `https://api.github.com/repos/${t.repo}/contents/${t.path.split('/').map(encodeURIComponent).join('/')}`;

export function describeHttp(status: number): string {
  if (status === 401) return 'O GitHub recusou o token (vencido ou digitado errado).';
  if (status === 403) return 'O token não tem permissão de escrita neste repositório (precisa de "Contents: Read and write").';
  if (status === 404) return 'Repositório, ramo ou arquivo não encontrado (ou o token não enxerga este repositório).';
  if (status === 409 || status === 422) return 'O arquivo mudou no GitHub enquanto você enviava. Tente de novo.';
  if (status === 0) return 'Sem conexão com o GitHub (internet desligada ou bloqueada nesta página).';
  return `O GitHub respondeu com erro ${status}.`;
}

const parseFile = (text: string): EditsFile => {
  try {
    return layerEdits(JSON.parse(text) as Drafts);
  } catch {
    return {};
  }
};

/** Lê o arquivo publicado (sem token; o repositório é público). null = não deu. */
export async function fetchPublished(t: RepoTarget, timeoutMs = 3000): Promise<EditsFile | null> {
  const ctl = typeof AbortController === 'function' ? new AbortController() : undefined;
  const timer = setTimeout(() => ctl?.abort(), timeoutMs);
  try {
    const res = await fetch(`${rawUrl(t)}?t=${Date.now()}`, { cache: 'no-store', signal: ctl?.signal });
    if (!res.ok) return res.status === 404 ? {} : null;
    return parseFile(await res.text());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface PublishResult {
  ok: boolean;
  msg: string;
  file?: EditsFile;
  url?: string;
}

/** Envia os rascunhos: lê o arquivo atual (com o token), junta e grava um commit. */
export async function publishDrafts(t: RepoTarget, token: string, drafts: Drafts, message: string): Promise<PublishResult> {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    let sha: string | undefined;
    let remote: EditsFile = {};
    try {
      const res = await fetch(`${apiUrl(t)}?ref=${encodeURIComponent(t.branch)}`, { headers, cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { sha: string; content?: string; encoding?: string; size?: number };
        sha = j.sha;
        if (j.content && j.encoding !== 'none') remote = parseFile(b64decode(j.content));
        else if ((j.size ?? 0) > 0) {
          // Arquivo acima de 1 MB: a API não manda o conteúdo junto. Lê o arquivo cru; sem ele,
          // não envia (gravar só os rascunhos apagaria as fases dos outros).
          const raw = await fetch(`${apiUrl(t)}?ref=${encodeURIComponent(t.branch)}`, { headers: { ...headers, Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
          if (!raw.ok) return { ok: false, msg: describeHttp(raw.status) };
          const text = await raw.text();
          remote = parseFile(text);
          if (!Object.keys(remote).length && text.trim() !== '{}') return { ok: false, msg: 'Não deu para ler o arquivo de fases que está no GitHub. Nada foi enviado.' };
        }
      } else if (res.status !== 404) return { ok: false, msg: describeHttp(res.status) };
    } catch {
      return { ok: false, msg: describeHttp(0) };
    }
    const plan = publishPlan(remote, drafts);
    if (!plan.changed.length && !plan.removed.length) return { ok: true, msg: 'Nada novo: o GitHub já tem estas fases assim.', file: plan.file };
    const body = { message, content: b64encode(JSON.stringify(plan.file, null, 1) + '\n'), branch: t.branch, ...(sha ? { sha } : {}) };
    try {
      const res = await fetch(apiUrl(t), { method: 'PUT', headers, body: JSON.stringify(body) });
      if (res.ok) {
        const j = (await res.json()) as { commit?: { html_url?: string } };
        const n = plan.changed.length + plan.removed.length;
        return { ok: true, msg: `Enviado: ${n} fase(s) no GitHub.`, file: plan.file, url: j.commit?.html_url };
      }
      if ((res.status === 409 || res.status === 422) && attempt === 0) continue;
      return { ok: false, msg: describeHttp(res.status) };
    } catch {
      return { ok: false, msg: describeHttp(0) };
    }
  }
  return { ok: false, msg: describeHttp(409) };
}
