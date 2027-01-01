// Assina o prêmio de uma falha reconhecida e corrigida, e refaz a lista que o jogo busca sozinho.
//   node scripts/bounty/premiar.cjs F-0001 --jogador SK-XXXX-XXXX-XXXX-XXXX
//   node scripts/bounty/premiar.cjs --revogar F-0001      desfaz o prêmio
//   node scripts/bounty/premiar.cjs --restaurar F-0001    volta atrás no --revogar
//   node scripts/bounty/premiar.cjs --lista               assina a lista de novo (depois de trocar a chave)
// A privada é lida de ~/.skullshift/bounty-privada.pem (ou --chave / SKULLSHIFT_BOUNTY_CHAVE).
const c = require('./comum.cjs');

c.rodar(() => {
  const { op, resto } = c.argumentos(process.argv.slice(2), ['lista']);
  const reg = c.registro();
  let feito = '';
  let f;
  if (op.revogar || op.restaurar) {
    f = c.achar(reg, op.revogar || op.restaurar);
    if (!f.premio) c.falha(`${f.id} não tem prêmio`);
    if (!!f.premio.revogado === !!op.revogar) c.falha(`o prêmio de ${f.id} já está ${op.revogar ? 'desfeito' : 'valendo'}`);
    if (op.revogar) f.premio.revogado = true;
    else delete f.premio.revogado;
    feito = `Prêmio de ${f.id} ${op.revogar ? 'desfeito: some do jogo de quem tinha assim que a lista nova chegar' : 'valendo de novo'}.`;
  } else if (!op.lista) {
    f = c.achar(reg, resto[0]);
    if (f.estado !== 'corrigida' || !f.commit) c.falha(`${f.id} está "${f.estado}". O prêmio só sai de falha reconhecida e corrigida.`);
    c.commitDe(f.commit);
    const p = c.assento(c.codigo(op.jogador), f.id);
    if (f.de && f.de !== p) c.falha(`${f.id} foi relatada com outro código de jogador`);
    if (f.premio && f.premio.p !== p) c.falha(`${f.id} já foi premiada para outro jogador (uma falha, um prêmio)`);
    if (f.premio?.revogado) c.falha(`o prêmio de ${f.id} foi desfeito; use --restaurar ${f.id}`);
    f.premio = { p };
  }
  const chave = c.lerPrivada(op.chave);
  const assina = (x) => c.assinar(chave, 'SKB1', { f: x.id, g: x.gravidade, p: x.premio.p });
  const com = reg.falhas.filter((x) => x.premio);
  const velha = c.lerJson(c.LISTA, {});
  const n = (Number(velha.n) || 0) + 1;
  const lista = { n, premios: com.filter((x) => !x.premio.revogado).map(assina), revogados: com.filter((x) => x.premio.revogado).map((x) => `${x.id}:${x.premio.p}`) };
  c.gravarJson(c.REGISTRO, reg);
  c.gravarJson(c.LISTA, { v: 1, n, lista: c.assinar(chave, 'SKL1', lista) });
  if (feito) console.log(feito);
  else if (!op.lista) console.log(`Prêmio de ${f.id}. Mande este texto para quem achou (só funciona no jogo dessa pessoa):\n\n${assina(f)}\n`);
  console.log(`Lista ${n} assinada: ${lista.premios.length} valendo, ${lista.revogados.length} desfeitos.`);
  console.log('Faça o commit de docs/bounty/falhas.json e src/data/premios.json e envie: o jogo busca a lista sozinho.');
});
