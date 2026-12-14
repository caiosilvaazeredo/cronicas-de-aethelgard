/**
 * Refaz a detecção de linhas dia a dia (services/arcos.ts) e a linhagem
 * (services/linhagem.ts) das sessões de uma ou mais pastas de campanha, e
 * escreve JSON na saída padrão: condição, eventos, relatos, mapa evento ->
 * linha de cada dia e linhagem. É o mesmo procedimento de
 * analise/atratores.py:carregar, sem o modelo nulo e sem filtro de método.
 *
 * Uso: npx tsx analise/tese/reanalisar.ts <pasta> [<pasta> ...] > sessoes.json
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectarArcos } from '../../services/arcos';
import { atualizarLinhagem, linhagemVazia, mapaDeTramas } from '../../services/linhagem';

const jsonl = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const saida: unknown[] = [];
for (const dir of process.argv.slice(2)) {
  if (!existsSync(dir)) continue;
  for (const s of readdirSync(dir).sort()) {
    const p = join(dir, s);
    if (!existsSync(join(p, 'resumo.json')) || !existsSync(join(p, 'condicao.json'))) continue;
    const c = JSON.parse(readFileSync(join(p, 'condicao.json'), 'utf8'));
    if (c.controle) continue;
    const ev = jsonl(join(p, 'eventos.jsonl'));
    const limpos = ev.map((e: any) => ({ ...e, tramaId: null, ehKernel: false }));
    let tramas: any[] = [];
    let lin = linhagemVazia();
    let anot: any[] = [];
    const mapas: Record<string, string>[] = [];
    for (let d = 1; d <= c.dias; d++) {
      const antes = mapaDeTramas(anot);
      const r = detectarArcos(limpos.filter((e: any) => e.turno <= d), d, tramas, c.limiarEstabilidade ?? 3);
      lin = atualizarLinhagem(lin, d, antes, r.eventos, r.tramas);
      anot = r.eventos;
      mapas.push(Object.fromEntries(mapaDeTramas(anot)));
      tramas = r.tramas.map((t: any) => (t.status === 'estavel' ? { ...t, status: 'fechada' } : t));
    }
    saida.push({
      sessao: `${dir.split('/').filter(Boolean).pop()}/${s}`,
      metodo: dir.split('/').filter(Boolean).pop(),
      mundo: c.mundo,
      modelo: c.modelos.agentes.modelo,
      dias: c.dias,
      condicao: c,
      eventos: ev,
      relatos: jsonl(join(p, 'relatos.jsonl')),
      mapas,
      linhagem: lin,
    });
  }
}
process.stdout.write(JSON.stringify(saida));
