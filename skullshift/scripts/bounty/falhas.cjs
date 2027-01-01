// Registro das falhas relatadas (docs/bounty/falhas.json). Um prêmio só sai de falha reconhecida E corrigida.
//   node scripts/bounty/falhas.cjs                                   lista tudo
//   node scripts/bounty/falhas.cjs nova "o que é" --gravidade media [--issue 12] [--jogador SK-...] [--segredo]
//   node scripts/bounty/falhas.cjs reconhecer F-0001 [--gravidade alta]
//   node scripts/bounty/falhas.cjs corrigir F-0001 --commit <hash>
//   node scripts/bounty/falhas.cjs recusar F-0001 --motivo "funciona como planejado"
//   node scripts/bounty/falhas.cjs repetida F-0002 --de F-0001
//   node scripts/bounty/falhas.cjs reabrir F-0001                    o conserto não resolveu (antes do prêmio)
// O arquivo é público: o código do jogador NÃO fica nele (só um resumo sem volta), e --segredo esconde o
// assunto de uma falha de segurança até o conserto (`corrigir ... --titulo "o que era"`).
const c = require('./comum.cjs');

/** De que estado cada passo pode sair. */
const PASSOS = { reconhecida: ['recebida'], corrigida: ['reconhecida'], recusada: ['recebida', 'reconhecida'], repetida: ['recebida', 'reconhecida'] };

c.rodar(() => {
  const { op, resto } = c.argumentos(process.argv.slice(2), ['segredo']);
  const [acao, alvo] = resto;
  const reg = c.registro();
  const hoje = new Date().toISOString().slice(0, 10);
  const grav = () => {
    if (op.gravidade === undefined) return undefined;
    return c.GRAVIDADES.includes(op.gravidade) ? op.gravidade : c.falha(`gravidade é uma destas: ${c.GRAVIDADES.join(', ')}`);
  };
  const passar = (f, estado, mais = {}) => {
    if (!PASSOS[estado].includes(f.estado)) c.falha(`${f.id} está "${f.estado}"; para virar "${estado}" precisa estar "${PASSOS[estado].join('" ou "')}"`);
    Object.assign(f, mais, { estado });
    f.historico.push([hoje, estado]);
  };
  const linha = (f) => `${f.id}  ${f.estado.padEnd(11)} ${f.gravidade.padEnd(7)} ${f.titulo}${f.issue ? `  (issue ${f.issue})` : ''}${f.commit ? `  ${f.commit.slice(0, 9)}` : ''}${f.premio ? (f.premio.revogado ? '  prêmio desfeito' : '  premiada') : ''}`;

  if (!acao || acao === 'lista') {
    console.log(reg.falhas.length ? reg.falhas.map(linha).join('\n') : 'Nenhuma falha registrada.');
    return;
  }
  let f;
  if (acao === 'nova') {
    if (!alvo && !op.segredo) c.falha('diga o que é a falha: falhas.cjs nova "..." --gravidade media');
    const n = reg.falhas.reduce((m, x) => Math.max(m, Number(x.id.slice(2))), 0) + 1;
    const id = `F-${String(n).padStart(4, '0')}`;
    f = { id, titulo: op.segredo ? 'Falha de segurança (assunto guardado até o conserto)' : alvo, gravidade: grav() || 'media', estado: 'recebida', historico: [[hoje, 'recebida']] };
    if (op.issue) f.issue = Number(op.issue) || c.falha('--issue é o número da issue');
    if (op.jogador) f.de = c.assento(c.codigo(op.jogador), id);
    reg.falhas.push(f);
  } else {
    f = c.achar(reg, alvo);
    if (acao === 'reconhecer') passar(f, 'reconhecida', grav() ? { gravidade: grav() } : {});
    else if (acao === 'corrigir') passar(f, 'corrigida', { commit: c.commitDe(op.commit || c.falha('diga o conserto: --commit <hash>')), ...(op.titulo ? { titulo: op.titulo } : {}) });
    else if (acao === 'recusar') passar(f, 'recusada', { motivo: op.motivo || c.falha('diga o motivo: --motivo "..."') });
    else if (acao === 'repetida') {
      const de = c.achar(reg, op.de);
      if (de === f || de.estado === 'repetida') c.falha('aponte a primeira falha igual, que não pode ser ela mesma nem outra repetida');
      passar(f, 'repetida', { repete: de.id });
    } else if (acao === 'reabrir') {
      if (f.estado !== 'corrigida' || (f.premio && !f.premio.revogado)) c.falha(`${f.id} só reabre se estiver corrigida e sem prêmio valendo (desfaça antes: premiar.cjs --revogar ${f.id})`);
      delete f.commit;
      f.estado = 'reconhecida';
      f.historico.push([hoje, 'reaberta']);
    } else c.falha(`não conheço "${acao}" (nova, reconhecer, corrigir, recusar, repetida, reabrir, lista)`);
  }
  c.gravarJson(c.REGISTRO, reg);
  console.log(linha(f));
});
