/**
 * Liga o online: recebe o trecho de configuração copiado do console do Firebase, confere no servidor de verdade se o
 * login anônimo, o banco e as regras respondem, e só então grava em src/net/firebase-config.ts.
 *
 * Uso (na pasta skullshift):
 *   node scripts/online/ligar.cjs trecho.txt        (ou cole no terminal: node scripts/online/ligar.cjs  … Ctrl+D)
 *   node scripts/online/ligar.cjs --conferir        confere a configuração já gravada, sem mudar nada
 *   node scripts/online/ligar.cjs --desligar        volta a configuração para null
 * Opções: --dominio https://endereco-do-jogo   a chave já está restrita a esse endereço
 *         --gravar-mesmo-assim                 grava mesmo com a conferência falhando
 *         --destino arquivo.ts                 grava noutro arquivo (testes)
 *         --emulador                           confere nos emuladores desta máquina (testes; exige --destino p/ gravar)
 * O passo a passo está em docs/online/LIGAR.md.
 */
const fs = require('node:fs');
const path = require('node:path');

const ARGV = process.argv.slice(2);
const VALUED = ['--dominio', '--destino'];
const has = (k) => ARGV.includes(k);
const val = (k) => (has(k) ? ARGV[ARGV.indexOf(k) + 1] : undefined);
const files = ARGV.filter((a, i) => !a.startsWith('--') && !VALUED.includes(ARGV[i - 1]));
const TARGET = path.resolve(val('--destino') || path.join(__dirname, '../../src/net/firebase-config.ts'));
const EMU = has('--emulador');
const KEYS = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'appId'];
/** A declaração inteira, de 'export const FIREBASE_CONFIG' ao ';' que a fecha (null ou o objeto gravado por este script). */
const DECL = /export const FIREBASE_CONFIG: null \| FirebaseConfig = (?:null|\{[^{}]*\});/;
const RULES = 'firebase/database.rules.json';
const ok = (s) => console.log('  OK     ' + s);
const bad = (s) => console.log('  FALTA  ' + s);

/** Lê os campos do trecho (JS com chaves sem aspas, ou JSON) sem executar nada. */
function parse(text) {
  const clean = text.replace(/^\uFEFF/, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const cfg = {};
  for (const k of KEYS) {
    const m = new RegExp(`(?:^|[{,\\s])["']?${k}["']?\\s*:\\s*(["'\`])([^"'\`\\r\\n]*)\\1`).exec(clean);
    if (m) cfg[k] = m[2].trim();
  }
  return cfg;
}

/** O que está errado nos campos (lista vazia: tudo certo). */
function problems(cfg, text) {
  const out = [];
  if (/private_key|BEGIN PRIVATE KEY|service_account/.test(text))
    return ['Isto é uma chave de servidor (conta de serviço), que é SECRETA. Não use no jogo e não mande a ninguém. O trecho certo está em Configurações do projeto → Seus apps → app Web.'];
  if (!Object.keys(cfg).length) return ['Não achei a configuração. Copie o trecho inteiro que começa em "const firebaseConfig = {" e termina em "};".'];
  const shape = {
    apiKey: [/^AIza[\w-]{35}$/, 'começa com AIza e tem 39 letras'],
    authDomain: [/^[a-z0-9.-]+\.[a-z]{2,}$/i, 'é algo como meu-projeto.firebaseapp.com'],
    databaseURL: [/^https:\/\/[a-z0-9-]+\.(firebaseio\.com|[a-z0-9-]+\.firebasedatabase\.app)\/?$/, 'é algo como https://meu-projeto-default-rtdb.firebaseio.com'],
    projectId: [/^[a-z][a-z0-9-]{4,29}$/, 'é o nome do projeto em minúsculas'],
    appId: [/^\d+:\d+:web:[0-9a-f]+$/, 'é algo como 1:123456789:web:abc123 (tem de ser um app Web)'],
  };
  for (const k of KEYS) {
    if (!cfg[k])
      out.push(k === 'databaseURL'
        ? 'databaseURL não está no trecho. Ele só aparece depois de criar o Realtime Database: crie o banco, volte em Configurações do projeto → Seus apps e copie o trecho de novo.'
        : `${k} não está no trecho.`);
    else if (!EMU && !shape[k][0].test(cfg[k])) out.push(`${k} está estranho ("${cfg[k]}"): ele ${shape[k][1]}.`);
  }
  return out;
}

// ---------- conferência no servidor ----------

const HEAD = val('--dominio') ? { Referer: val('--dominio').replace(/\/?$/, '/') } : {};
async function http(method, url, body) {
  let r;
  try {
    r = await fetch(url, { method, headers: { ...HEAD, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  } catch (e) {
    throw new Error(`não consegui falar com ${new URL(url).host} (${e.cause?.code || e.name}). Veja a internet; se ela está boa, o endereço está errado.`);
  }
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* resposta sem JSON */
  }
  return { status: r.status, json, text };
}

const idUrl = (what, key) => `${EMU ? 'http://127.0.0.1:9099/identitytoolkit.googleapis.com' : 'https://identitytoolkit.googleapis.com'}/v1/accounts:${what}?key=${encodeURIComponent(key)}`;
function dbUrl(cfg, p, token) {
  const u = new URL(cfg.databaseURL);
  u.pathname = `/${p}.json`;
  if (token) u.searchParams.set('auth', token);
  return u.toString();
}

/** Por que o login anônimo falhou, em português. */
function loginProblem(r) {
  const m = String(r.json?.error?.message ?? r.text).slice(0, 300);
  if (/API_KEY_INVALID|API key not valid/i.test(m)) return 'A apiKey não existe. Copie o trecho de novo (Configurações do projeto → Seus apps).';
  if (/referer|referrer/i.test(m)) return 'A chave está restrita a um endereço. Rode de novo com --dominio https://endereco-do-jogo (o mesmo que está na restrição).';
  if (/CONFIGURATION_NOT_FOUND/.test(m)) return 'O Authentication não foi iniciado. No console: Authentication → Vamos começar → Método de login → Anônimo → Ativar.';
  if (/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED/.test(m)) return 'O login anônimo está desligado. No console: Authentication → Método de login → Anônimo → Ativar → Salvar.';
  if (/SERVICE_DISABLED|has not been used|are blocked/i.test(m)) return 'A chave não pode usar o login (Identity Toolkit API). No Google Cloud → Credenciais, libere essa API na chave.';
  if (/TOO_MANY/.test(m)) return 'O Google pediu para esperar (muitos logins seguidos deste endereço). Tente daqui a uma hora.';
  return `O login anônimo falhou: ${m}`;
}

async function check(cfg) {
  const denied = (r) => r.status === 401 || r.status === 403;
  const users = [];
  const code = Array.from({ length: 5 }, () => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[require('node:crypto').randomInt(31)]).join('');
  const room = `rooms/${code}`;
  let made = false;
  let good = true;
  const fail = (s) => ((good = false), bad(s));
  try {
    for (let i = 0; i < 3; i++) {
      const r = await http('POST', idUrl('signUp', cfg.apiKey), { returnSecureToken: true });
      if (r.status !== 200 || !r.json?.idToken) return fail(loginProblem(r)), false;
      users.push({ uid: r.json.localId, token: r.json.idToken });
    }
    ok('login anônimo');
    const [ana, bia, caio] = users;
    const info = { host: ana.uid, seed: 1, version: 'ligar', at: { '.sv': 'timestamp' } };
    const w = await http('PUT', dbUrl(cfg, `${room}/info`, ana.token), info);
    if (w.json?.correctUrl) return fail(`O banco fica noutra região. Troque databaseURL por ${w.json.correctUrl}`), false;
    if (w.status === 404) return fail('O Realtime Database não existe nesse endereço. No console: Criação → Realtime Database → Criar banco de dados (não é o Firestore).'), false;
    if (/disabled|deactivated/i.test(w.text) && w.status !== 200) return fail('O banco está desativado. Reative no console, em Realtime Database.'), false;
    if (denied(w)) {
      if (/project|audience|token|expired/i.test(w.json?.error ?? '')) return fail(`O banco não aceitou o login: o databaseURL é de outro projeto? (${w.json.error})`), false;
      return fail(`As regras do banco ainda não são as do jogo. Cole o conteúdo de ${RULES} em Realtime Database → Regras e aperte Publicar.`), false;
    }
    if (w.status !== 200) return fail(`O banco respondeu ${w.status}: ${w.text.slice(0, 200)}`), false;
    made = true;
    ok('banco de dados responde e aceita criar sala');

    // As regras certas: o amigo entra, os dois sinalizam, e quem é de fora não lê nem mexe.
    const can = [
      await http('PUT', dbUrl(cfg, `${room}/info/guest`, bia.token), bia.uid),
      await http('POST', dbUrl(cfg, `${room}/sig/host`, ana.token), 'teste'),
      await http('GET', dbUrl(cfg, `${room}/sig/host`, bia.token)),
      // Denúncias e suspensão (DENUNCIAS.md): cada um lê só a própria suspensão.
      await http('GET', dbUrl(cfg, `bans/${ana.uid}`, ana.token)),
    ];
    const cannot = [
      await http('GET', dbUrl(cfg, 'rooms', caio.token)),
      await http('GET', dbUrl(cfg, `${room}/info`)),
      await http('GET', dbUrl(cfg, `${room}/sig`, caio.token)),
      await http('PUT', dbUrl(cfg, `${room}/info/guest`, caio.token), caio.uid),
      await http('PUT', dbUrl(cfg, `${room}/info/seed`, bia.token), 2),
      await http('DELETE', dbUrl(cfg, room, caio.token)),
      await http('GET', dbUrl(cfg, 'reports', caio.token)),
      await http('GET', dbUrl(cfg, `bans/${ana.uid}`, caio.token)),
    ];
    if (can.some((r) => r.status !== 200) || cannot.some((r) => !denied(r)))
      fail(`As regras do banco não são as do jogo${cannot.some((r) => r.status === 200) ? ' e estão abertas demais (modo de teste?)' : ''}. Cole o conteúdo de ${RULES} em Realtime Database → Regras e aperte Publicar.`);
    else ok('regras do banco: os dois da sala conversam, quem é de fora não lê nem mexe');
  } catch (e) {
    fail(e.message);
  } finally {
    // Não deixa rastro: apaga a sala e os três jogadores de teste.
    if (made) await http('DELETE', dbUrl(cfg, room, users[0].token)).catch(() => {});
    for (const u of users) await http('POST', idUrl('delete', cfg.apiKey), { idToken: u.token }).catch(() => {});
  }
  return good;
}

// ---------- gravação ----------

function write(cfg) {
  const src = fs.readFileSync(TARGET, 'utf8');
  if (!DECL.test(src)) throw new Error(`não achei "export const FIREBASE_CONFIG" em ${TARGET}. O arquivo foi mexido à mão?`);
  const body = cfg ? `{\n${KEYS.map((k) => `  ${k}: ${JSON.stringify(cfg[k])},`).join('\n')}\n}` : 'null';
  fs.writeFileSync(TARGET, src.replace(DECL, () => `export const FIREBASE_CONFIG: null | FirebaseConfig = ${body};`));
}

(async () => {
  if (has('--desligar')) {
    write(null);
    return console.log('Online desligado (FIREBASE_CONFIG = null). Gere e publique o jogo de novo para valer.');
  }
  if (EMU && !has('--destino') && !has('--conferir')) throw new Error('--emulador é só para testes: use junto com --destino arquivo.ts');
  let text;
  if (has('--conferir')) text = DECL.exec(fs.readFileSync(TARGET, 'utf8'))?.[0] ?? '';
  else if (files[0]) {
    if (!fs.existsSync(files[0])) throw new Error(`não achei o arquivo ${files[0]}`);
    text = fs.readFileSync(files[0], 'utf8');
  } else {
    if (process.stdin.isTTY) console.log('Cole aqui o trecho do Firebase, aperte Enter e depois Ctrl+D (no Windows, Ctrl+Z e Enter):');
    text = fs.readFileSync(0, 'utf8');
  }
  if (has('--conferir') && /= null;$/.test(text)) throw new Error('o online ainda não foi ligado (FIREBASE_CONFIG é null).');

  const cfg = parse(text);
  const wrong = problems(cfg, text);
  console.log('Configuração:');
  if (wrong.length) {
    wrong.forEach(bad);
    console.log('\nNada foi gravado.');
    process.exit(1);
  }
  ok(`os ${KEYS.length} campos estão lá (projeto ${cfg.projectId})`);
  console.log(EMU ? 'Conferindo nos emuladores:' : 'Conferindo no Firebase:');
  const good = await check(cfg);
  if (has('--conferir')) {
    console.log(good ? '\nTudo certo.' : '\nFalta o que está marcado acima.');
    process.exit(good ? 0 : 1);
  }
  if (!good && !has('--gravar-mesmo-assim')) {
    console.log('\nNada foi gravado. Resolva o que falta e rode de novo.');
    process.exit(1);
  }
  write(cfg);
  console.log(`\nGravado em ${path.relative(process.cwd(), TARGET)}.${good ? '' : ' ATENÇÃO: a conferência falhou, o online ainda não funciona.'}`);
  console.log('Agora gere e publique o jogo: npm run build. Quem joga junto precisa da MESMA versão publicada.');
  if (!good) process.exit(1);
})().catch((e) => {
  console.error('Erro: ' + e.message);
  process.exit(1);
});
