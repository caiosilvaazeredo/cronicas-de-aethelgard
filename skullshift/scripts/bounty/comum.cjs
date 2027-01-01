// O que os três scripts da caça às falhas dividem: onde ficam os arquivos, o registro e os formatos
// assinados (os mesmos de src/game/bounty.ts; src/game/bounty.test.ts confere que batem).
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

/** Pasta do jogo (BOUNTY_RAIZ: outra pasta, para os testes não mexerem nos arquivos de verdade). */
const RAIZ = path.resolve(process.env.BOUNTY_RAIZ || path.join(__dirname, '..', '..'));
const REGISTRO = path.join(RAIZ, 'docs', 'bounty', 'falhas.json');
const PUBLICA = path.join(RAIZ, 'src', 'data', 'bountykey.json');
const LISTA = path.join(RAIZ, 'src', 'data', 'premios.json');
const PRIVADA = process.env.SKULLSHIFT_BOUNTY_CHAVE || path.join(os.homedir(), '.skullshift', 'bounty-privada.pem');
const GRAVIDADES = ['baixa', 'media', 'alta', 'critica'];

class Erro extends Error {}
const falha = (m) => {
  throw new Erro(m);
};
/** Roda o script: erro esperado vira uma linha, sem pilha. */
function rodar(fn) {
  try {
    fn();
  } catch (e) {
    if (!(e instanceof Erro)) throw e;
    console.error(`Não feito: ${e.message}`);
    process.exit(1);
  }
}

/** Separa `--nome valor` (e `--nome` sozinho, só os de `soltos`) do resto. */
function argumentos(argv, soltos = []) {
  const op = {};
  const resto = [];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) resto.push(argv[i]);
    else if (soltos.includes(m[1])) op[m[1]] = true;
    else {
      const v = m[2] ?? argv[++i];
      if (v === undefined) falha(`falta o valor de --${m[1]}`);
      op[m[1]] = v;
    }
  }
  return { op, resto };
}

const lerJson = (p, padrao) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : padrao);
/** Grava inteiro ou nada (arquivo ao lado e troca de nome). */
function gravarJson(p, v) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(`${p}.novo`, `${JSON.stringify(v, null, 2)}\n`);
  fs.renameSync(`${p}.novo`, p);
}
const registro = () => lerJson(REGISTRO, { v: 1, falhas: [] });
function achar(reg, id) {
  const n = /^(?:F-)?(\d+)$/i.exec(id || '');
  const f = n && reg.falhas.find((x) => x.id === `F-${n[1].padStart(4, '0')}`);
  return f || falha(`não há falha ${id || '(sem número)'} no registro`);
}
function commitDe(ref) {
  try {
    return execFileSync('git', ['-C', RAIZ, 'rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return falha(`o commit ${ref} não existe neste repositório`);
  }
}

const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest();
const CODIGO = /^SK(-[0-9A-HJKMNP-TV-Z]{4}){4}$/;
function codigo(t) {
  const c = String(t || '').trim().toUpperCase();
  return CODIGO.test(c) ? c : falha('o código do jogador tem a forma SK-XXXX-XXXX-XXXX-XXXX');
}
/** O jogador naquele prêmio, sem dizer quem é (o mesmo de seatOf). */
const assento = (cod, id) => sha(`skullshift-premio|${cod}|${id}`).toString('base64url').slice(0, 22);

function assinar(chave, tipo, corpo) {
  const t = `${tipo}.${Buffer.from(JSON.stringify(corpo)).toString('base64url')}`;
  return `${t}.${crypto.sign('sha256', Buffer.from(t), { key: chave, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const publicaDe = (chave) => {
  const { kty, crv, x, y } = crypto.createPublicKey(chave).export({ format: 'jwk' });
  return { kty, crv, x, y };
};

/** Lê a chave privada e confere que ela é o par da pública que está no jogo. */
function lerPrivada(onde = PRIVADA) {
  if (!fs.existsSync(onde)) falha(`não achei a chave em ${onde} (crie com node scripts/bounty/chave.cjs)`);
  if (process.platform !== 'win32' && fs.statSync(onde).mode & 0o077) falha(`outras contas desta máquina conseguem ler ${onde}; rode: chmod 600 "${onde}"`);
  let chave;
  try {
    chave = crypto.createPrivateKey({ key: fs.readFileSync(onde), passphrase: process.env.SKULLSHIFT_BOUNTY_SENHA });
  } catch {
    falha('a chave não abriu (se ela tem senha, ponha em SKULLSHIFT_BOUNTY_SENHA)');
  }
  const jogo = lerJson(PUBLICA, null);
  const par = publicaDe(chave);
  if (!jogo || jogo.x !== par.x || jogo.y !== par.y) falha('esta chave não é o par da pública que está em src/data/bountykey.json');
  return chave;
}

module.exports = { RAIZ, REGISTRO, PUBLICA, LISTA, PRIVADA, GRAVIDADES, rodar, falha, argumentos, lerJson, gravarJson, registro, achar, commitDe, codigo, assento, assinar, publicaDe, lerPrivada };
