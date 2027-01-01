// Cria a chave que assina os prêmios, NESTA máquina. Rode uma vez só:
//   node scripts/bounty/chave.cjs [--em <arquivo>]
// A privada fica fora do repositório (padrão: ~/.skullshift/bounty-privada.pem), só para a sua conta.
// A pública vai para src/data/bountykey.json: essa é para publicar. Com SKULLSHIFT_BOUNTY_SENHA
// definida, a privada é gravada cifrada com essa senha.
// Trocar de chave (a antiga vazou ou se perdeu): --trocar, e depois node scripts/bounty/premiar.cjs --lista.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const c = require('./comum.cjs');

/** O endereço de verdade, mesmo com atalhos e com pastas que ainda não existem. */
function real(p) {
  let base = path.resolve(p);
  const resto = [];
  while (!fs.existsSync(base)) {
    resto.unshift(path.basename(base));
    base = path.dirname(base);
  }
  return path.join(fs.realpathSync(base), ...resto);
}
/** Está dentro de algum repositório git (este ou outro)? */
function noGit(p) {
  for (let d = path.dirname(p); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    if (path.dirname(d) === d) return null;
  }
}

c.rodar(() => {
  const { op } = c.argumentos(process.argv.slice(2), ['trocar']);
  const onde = real(op.em || c.PRIVADA);
  const dentro = !path.relative(real(c.RAIZ), onde).startsWith('..') && !path.isAbsolute(path.relative(real(c.RAIZ), onde));
  const git = noGit(onde);
  if (dentro || git) c.falha(`${onde} fica dentro de um repositório (${git || c.RAIZ}). A chave privada tem de ficar fora.`);
  if (fs.existsSync(onde)) c.falha(`já existe uma chave em ${onde}, e ela não é trocada. Guarde-a ou escolha outro arquivo com --em.`);
  if (c.lerJson(c.PUBLICA, null) && !op.trocar) c.falha('o jogo já tem uma chave pública. Trocar invalida os prêmios até a lista ser assinada de novo; se é isso mesmo, use --trocar.');

  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const senha = process.env.SKULLSHIFT_BOUNTY_SENHA;
  fs.mkdirSync(path.dirname(onde), { recursive: true, mode: 0o700 });
  // 'wx': nunca por cima de um arquivo, nem se ele apareceu agora.
  fs.writeFileSync(onde, privateKey.export({ type: 'pkcs8', format: 'pem', ...(senha ? { cipher: 'aes-256-cbc', passphrase: senha } : {}) }), { mode: 0o600, flag: 'wx' });
  c.gravarJson(c.PUBLICA, c.publicaDe(privateKey));

  console.log(`Chave privada: ${onde}`);
  console.log(`  Só a sua conta lê.${senha ? ' Cifrada com a sua senha.' : ''} Faça uma cópia num lugar seguro (pendrive, gerenciador de senhas).`);
  if (process.platform === 'win32') console.log('  No Windows, confira em Propriedades > Segurança que só você tem acesso.');
  console.log(`Chave pública: ${c.PUBLICA}`);
  console.log('  Faça o commit dela e publique o jogo: os prêmios abrem na versão seguinte.');
});
