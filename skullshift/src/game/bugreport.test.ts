import { expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
const { issueLink, privateLink, reportText } = await import('./bugreport');
const { noteError, recentErrors } = await import('./health');
import type { BugReport } from './bugreport';

const rep = (o: Partial<BugReport> = {}): BugReport => ({ kind: 'level', story: 'A porta não abre.\nTentei duas vezes.', parts: [{ id: 'versao', label: 'Versão do jogo', text: '2027-01-01' }, { id: 'erros', label: 'Últimos erros do jogo', text: 'há 1 s: a\nhá 2 s: b' }], ...o });

it('o link leva exatamente o texto mostrado, para o repositório certo', () => {
  const l = issueLink(rep(), 'dono/jogo')!;
  const u = new URL(l.url);
  expect(u.origin + u.pathname).toBe('https://github.com/dono/jogo/issues/new');
  expect(u.searchParams.get('title')).toBe('[Falha] A porta não abre');
  expect(u.searchParams.get('body')).toBe(reportText(rep()));
  expect(l.cut).toBe(false);
});

it('parte tirada não aparece em lugar nenhum', () => {
  const r = rep({ parts: [] });
  expect(reportText(r)).not.toMatch(/Versão|erros/);
  expect(decodeURIComponent(issueLink(r)!.url)).not.toMatch(/2027-01-01/);
});

it('trapaça e segurança nunca viram issue pública', () => {
  expect(issueLink(rep({ kind: 'secret' }))).toBeNull();
  expect(privateLink('dono/jogo')).toBe('https://github.com/dono/jogo/security/advisories/new');
});

it('relato comprido é cortado com aviso e cabe no endereço (emoji e letra solta inclusive)', () => {
  const l = issueLink(rep({ story: '💀ção & #? '.repeat(600) + '\ud83d' }))!;
  expect(l.cut).toBe(true);
  expect(l.url.length).toBeLessThan(7200);
  expect(new URL(l.url).searchParams.get('body')).toContain('cortado');
});

it('erros: junta os iguais, tira o que vem depois do ? e guarda só os últimos', () => {
  for (let i = 0; i < 12; i++) noteError(`erro ${i}`);
  noteError('falhou https://x.y/z.js?chave=segredo', 'a.js:3');
  noteError('falhou https://x.y/z.js?chave=outra', 'a.js:3');
  const e = recentErrors();
  expect(e).toHaveLength(8);
  expect(e.join('\n')).toContain('falhou https://x.y/z.js (a.js:3) ×2');
  expect(e.join('\n')).not.toMatch(/segredo|erro 0/);
});
