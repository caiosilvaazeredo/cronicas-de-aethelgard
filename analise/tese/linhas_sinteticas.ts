/**
 * Aplica a deteccao de linhas do simulador (services/arcos.ts e linhagem.ts)
 * a sessoes sinteticas geradas pelo modelo de coalescencia.
 *
 * Entrada (arquivo JSON): [{ dias, eventos: [{id, dia, autorId, local, causadoPor}] }, ...]
 * Saida (stdout, JSON): por sessao, o dia da linha unica (dias+1 se nunca),
 * o numero de linhas nascidas, fechadas antes de fundir e fundidas, e os ids
 * dos eventos que causaram fusoes.
 *
 * Uso: npx tsx analise/tese/linhas_sinteticas.ts sessoes.json > linhas.json
 */
import { readFileSync } from 'node:fs';
import { detectarArcos } from '../../services/arcos';
import { atualizarLinhagem, linhagemVazia, mapaDeTramas } from '../../services/linhagem';

const sessoes = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out: unknown[] = [];
for (const s of sessoes) {
  const limpos = s.eventos.map((e: any) => ({
    ...e, turno: e.dia, conteudo: '', tensao: 1, tramaId: null, ehKernel: false, testemunhas: [],
  }));
  let tramas: any[] = [];
  let lin = linhagemVazia();
  let anot: any[] = [];
  for (let d = 1; d <= s.dias; d++) {
    const antes = mapaDeTramas(anot);
    const r = detectarArcos(limpos.filter((e: any) => e.turno <= d), d, tramas, 3);
    lin = atualizarLinhagem(lin, d, antes, r.eventos, r.tramas);
    anot = r.eventos;
    tramas = r.tramas.map((t: any) => (t.status === 'estavel' ? { ...t, status: 'fechada' } : t));
  }
  const nasc = Object.values(lin.tramas as Record<string, any>).filter((t: any) => t.origem === 'nascimento');
  const vivas = (d: number) => nasc.filter((t: any) => t.nasceuEm <= d && (t.fundiuEm === null || t.fundiuEm > d)).length;
  let unica = s.dias + 1;
  for (let d = 2; d <= s.dias; d++) if (vivas(d) === 1) { unica = d; break; }
  const fechadas = nasc.filter((t: any) => t.fechouEm !== null && (t.fundiuEm === null || t.fechouEm < t.fundiuEm)).length;
  const fundidas = nasc.filter((t: any) => t.fundiuEm !== null && (t.fechouEm === null || t.fundiuEm <= t.fechouEm)).length;
  const fusoes = [...new Set(Object.values(lin.tramas as Record<string, any>).flatMap((t: any) => t.fundidaPorEventos ?? []))];
  out.push({ unica, nascidas: nasc.length, fechadas, fundidas, fusoes });
}
process.stdout.write(JSON.stringify(out));
