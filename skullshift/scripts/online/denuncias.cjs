/**
 * Denúncias do online, para o dono do jogo. Lê e decide; nada aqui é automático.
 *
 *   node scripts/online/denuncias.cjs listar [--todas]           as abertas, juntas por jogador denunciado
 *   node scripts/online/denuncias.cjs ver <denúncia>             tudo sobre uma
 *   node scripts/online/denuncias.cjs rever <denúncia> [--base URL]   refaz a partida da prova (rever-prova.cjs; o jogo tem
 *                                                                de estar no ar, na versão da partida)
 *   node scripts/online/denuncias.cjs procedente <denúncia> [--nota "..."]
 *   node scripts/online/denuncias.cjs improcedente <denúncia> [--nota "..."]
 *   node scripts/online/denuncias.cjs suspender <denúncia> --dias 7 [--motivo cheat|quit|name|level|other]
 *   node scripts/online/denuncias.cjs suspensos                  quem está suspenso e o que contestou
 *   node scripts/online/denuncias.cjs retirar <caso ou uid>      acaba com a suspensão
 *   node scripts/online/denuncias.cjs limpar [--dias 90] [--valer]   apaga o que venceu (sem --valer, só mostra)
 *   node scripts/online/denuncias.cjs apagar <código> --valer    apaga o que há de um jogador (pedido de privacidade)
 *
 * Acesso de administrador: baixe a chave da conta de serviço (Firebase → Configurações do projeto → Contas de
 * serviço) para FORA da pasta do projeto e aponte:  GOOGLE_APPLICATION_CREDENTIALS=/caminho/chave.json
 * Essa chave abre o banco inteiro: nunca ponha no repositório nem mande a ninguém.
 * O endereço do banco vem de src/net/firebase-config.ts (ou de SKULLSHIFT_DB).
 * --emulador: os emuladores desta máquina (testes), sem chave.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const ARGV = process.argv.slice(2);
const VALUED = ['--dias', '--motivo', '--nota', '--base'];
const has = (k) => ARGV.includes(k);
const val = (k) => (has(k) ? ARGV[ARGV.indexOf(k) + 1] : undefined);
const [CMD, ARG] = ARGV.filter((a, i) => !a.startsWith('--') && !VALUED.includes(ARGV[i - 1]));
const ROOT = path.resolve(__dirname, '../..');
const DAY = 24 * 3600e3;
const MOTIVO = { cheat: 'trapaça', quit: 'saiu de propósito', name: 'nome ofensivo', level: 'fase ofensiva', other: 'outro' };
/** Texto que veio de um jogador: sem códigos de controle (poderiam mexer no terminal). */
const safe = (v) => String(v ?? '').replace(/\p{C}+/gu, ' ');
const quando = (t) => new Date(Number(t) || 0).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const stop = (m) => {
  throw new Error(m);
};

// ---------- banco ----------

let base;
let auth = {};
async function open() {
  if (has('--emulador')) {
    base = new URL((process.env.EMU_DB || 'http://127.0.0.1:9000') + '/?ns=demo-skullshift-default-rtdb');
    auth = { Authorization: 'Bearer owner' };
    return;
  }
  const cfg = fs.readFileSync(path.join(ROOT, 'src/net/firebase-config.ts'), 'utf8');
  const url = process.env.SKULLSHIFT_DB || /databaseURL:\s*"(https:[^"]+)"/.exec(cfg)?.[1];
  if (!url) stop('o online ainda não foi ligado (docs/online/LIGAR.md): não há banco para ler.');
  base = new URL(url);
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!file) stop('falta a chave de administrador: GOOGLE_APPLICATION_CREDENTIALS=/caminho/chave.json (veja o começo deste arquivo).');
  const real = fs.realpathSync(file);
  if (!path.relative(path.resolve(ROOT, '..'), real).startsWith('..')) stop(`a chave está dentro do projeto (${real}). Tire-a daí antes que ela vá para o repositório, e gere outra se ela já foi.`);
  const k = JSON.parse(fs.readFileSync(real, 'utf8'));
  const b = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const aud = 'https://oauth2.googleapis.com/token';
  const head = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email', aud, iat: now, exp: now + 3600 })}`;
  const jwt = `${head}.${crypto.sign('RSA-SHA256', Buffer.from(head), k.private_key).toString('base64url')}`;
  const r = await fetch(aud, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) stop(`o Google não aceitou a chave (${j.error_description || r.status}).`);
  auth = { Authorization: `Bearer ${j.access_token}` };
}
async function db(method, p, body) {
  const u = new URL(base);
  u.pathname = `/${p}.json`;
  const r = await fetch(u, { method, headers: auth, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) stop(`o banco respondeu ${r.status} em ${p || '/'}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

// ---------- denúncias ----------

const idOf = (from, against, code) => crypto.createHash('sha256').update(`${from}/${against}/${code}`).digest('hex').slice(0, 8);
async function all() {
  const out = [];
  for (const [from, x] of Object.entries((await db('GET', 'reports')) ?? {}))
    for (const [against, y] of Object.entries(x)) for (const [code, r] of Object.entries(y)) out.push({ id: idOf(from, against, code), from, against, code, path: `reports/${from}/${against}/${code}`, ...r });
  return out.sort((a, b) => a.at - b.at);
}
async function one(list) {
  if (!ARG) stop('diga qual denúncia (o código de 8 letras do "listar").');
  const hit = list.filter((r) => r.id.startsWith(ARG.toLowerCase()));
  if (hit.length !== 1) stop(hit.length ? 'há mais de uma com esse começo: escreva o código inteiro.' : `não achei a denúncia ${ARG}.`);
  return hit[0];
}
const proofOf = (r) => {
  try {
    return r.proof ? JSON.parse(r.proof) : null;
  } catch {
    return null;
  }
};
/** As chaves que um jogador guardou no banco, daquela sala (por padrão, o denunciado). */
const keysOf = async (r, uid = r.against) => Object.values((await db('GET', `keys/${uid}/${r.code}`)) ?? {}).map(String);
/** A chave do denunciado que está na prova, se for uma das que ele guardou no banco. */
const trusted = (e, keys) => (e && Array.isArray(e.keys) && keys.includes(e.keys[1 - e.me]) ? e.keys[1 - e.me] : null);
const estado = (r) => r.review?.status ?? 'aberta';

const line = (r) => `  ${r.id}  ${quando(r.at)}  ${MOTIVO[r.reason] ?? safe(r.reason)}  ·  ${estado(r)}${r.review?.replay !== undefined ? ` · prova: ${['confirmada', 'não confirmada', 'inconclusiva'][r.review.replay]}` : ''}${r.proof ? '' : '  ·  sem prova'}${r.note ? `\n            "${safe(r.note)}"` : ''}`;

async function listar() {
  const list = (await all()).filter((r) => has('--todas') || !r.review?.status);
  if (!list.length) return console.log(has('--todas') ? 'Nenhuma denúncia.' : 'Nenhuma denúncia aberta.');
  const by = new Map();
  for (const r of list) by.set(r.against, [...(by.get(r.against) ?? []), r]);
  for (const [uid, rs] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`\nJogador ${safe(uid)}  (código curto ${safe(uid).slice(-6)})`);
    console.log(`  ${rs.length} denúncia(s), de ${new Set(rs.map((r) => r.from)).size} identidade(s)`);
    rs.forEach((r) => console.log(line(r)));
  }
  console.log('\nMuitas denúncias não provam nada: a mesma pessoa pode ter várias identidades (login anônimo). Veja cada uma.');
}

async function ver(r) {
  const e = proofOf(r);
  const keys = await keysOf(r);
  const metOther = await db('GET', `met/${r.against}/${r.from}/${r.code}`);
  const mine = (await all()).filter((x) => x.from === r.from);
  const ban = await db('GET', `bans/${r.against}`);
  console.log(`Denúncia ${r.id} · ${quando(r.at)} · ${estado(r)}`);
  console.log(`  motivo        ${MOTIVO[r.reason] ?? safe(r.reason)}`);
  if (r.name) console.log(`  nome mostrado "${safe(r.name)}"`);
  console.log(`  comentário    ${r.note ? `"${safe(r.note)}"` : '-'}`);
  console.log(`  denunciado    ${safe(r.against)}${ban?.until > Date.now() ? `  (suspenso até ${quando(ban.until)})` : ''}`);
  console.log(`  denunciante   ${safe(r.from)}  (${mine.length} denúncia(s) guardada(s), ${mine.filter((x) => estado(x) === 'improcedente').length} improcedente(s))`);
  console.log(`  partida       ${safe(r.mode)} · sala ${safe(r.code)} · versão ${safe(r.build)} · saída: ${safe(r.left ?? '-')}`);
  console.log(`  os dois confirmaram a sala: ${metOther ? 'sim' : 'só o denunciante'}`);
  if (!e) console.log('  prova         nenhuma');
  else {
    console.log(`  prova         ${Math.round(r.proof.length / 1024)} KB · fase ${safe(e.level)} · ${Math.round((Number(e.frames) || 0) / 60)} s${e.cut ? ' · cortada' : ''}`);
    for (const s of Array.isArray(e.suspicions) ? e.suspicions : []) console.log(`    sinal       ${safe(s.kind)} no quadro ${safe(s.frame)}${s.hard ? ' (forte)' : ' (fraco)'}${s.note ? ': ' + safe(s.note) : ''}`);
    console.log(`  assinatura    ${trusted(e, keys) ? 'a chave do denunciado na prova é a que ele mesmo guardou no banco' : 'NÃO confirmada: a prova pode ter sido inventada por quem denunciou'}`);
  }
  if (r.review?.note) console.log(`  sua nota      ${safe(r.review.note)}`);
  console.log(`\nPróximo passo: ${e ? `rever ${r.id}, depois ` : ''}procedente ${r.id} ou improcedente ${r.id}`);
}

async function rever(r, list) {
  const e = proofOf(r);
  if (!e) stop('esta denúncia não tem prova para rever.');
  const tool = process.env.REVER_PROVA || path.join(__dirname, 'rever-prova.cjs');
  if (!fs.existsSync(tool)) stop(`não achei ${tool}.`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prova-'));
  const file = path.join(dir, `${r.id}.json`);
  const key = trusted(e, await keysOf(r));
  // Na ordem da sala [quem criou, quem entrou]; só as que o banco confirma, as outras vão vazias.
  const own = (await keysOf(r, r.from)).find((k) => k === e.keys?.[e.me]) ?? '';
  const pair = (e.me === 0 ? [own, key ?? ''] : [key ?? '', own]).join(',');
  // O denunciado também denunciou nesta sala? A prova dele entra na conta.
  const back = list.find((x) => x.from === r.against && x.against === r.from && x.code === r.code && x.proof);
  const other = path.join(dir, 'outra.json');
  try {
    fs.writeFileSync(file, r.proof);
    if (back) fs.writeFileSync(other, back.proof);
    const p = spawnSync(process.execPath, [tool, file, ...(pair === ',' ? [] : ['--chaves', pair]), ...(back ? ['--outra', other] : []), ...(val('--base') ? ['--base', val('--base')] : [])], { stdio: 'inherit', cwd: ROOT });
    // 0 confirmado, 1 não confirmado, 2 inconclusivo; o resto é erro da ferramenta (jogo fora do ar) e não conta.
    if (![0, 1, 2].includes(p.status)) stop('a revisão não rodou.');
    await db('PATCH', `${r.path}/review`, { replay: p.status, replayAt: Date.now(), key: !!key });
    if (!key) console.log('\nATENÇÃO: a chave do denunciado não foi confirmada pelo banco. Quem denunciou pode ter inventado a prova.');
    console.log(`\nAnotado. Decida com: procedente ${r.id} ou improcedente ${r.id}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function decidir(r, status) {
  const note = val('--nota');
  await db('PATCH', `${r.path}/review`, { status, at: Date.now(), ...(note ? { note } : {}) });
  console.log(`${r.id}: ${status}. Ninguém foi avisado${status === 'procedente' ? ` nem suspenso. Para suspender: suspender ${r.id} --dias 7` : ''}.`);
  const ban = await db('GET', `bans/${r.against}`);
  if (status === 'improcedente' && ban?.report === r.id && ban.until > Date.now()) console.log(`O jogador está suspenso por causa dela. Para tirar: retirar ${ban.case}`);
}

/** Uma denúncia sozinha nunca suspende: é preciso a sua decisão e mais uma coisa que não venha só de quem denunciou. */
async function suspender(r, list) {
  const days = Number(val('--dias'));
  if (!(days > 0 && days <= 365)) stop('diga por quantos dias: --dias 7 (de 1 a 365).');
  if (estado(r) !== 'procedente') stop(`a denúncia ${r.id} está ${estado(r)}. Confira e marque como procedente primeiro.`);
  const reason = val('--motivo') ?? r.reason;
  if (!MOTIVO[reason]) stop(`motivo desconhecido. Use um destes: ${Object.keys(MOTIVO).join(', ')}.`);
  const good = list.filter((x) => x.against === r.against && estado(x) === 'procedente');
  const people = new Set(good.map((x) => x.from)).size;
  const checked = good.some((x) => x.review.replay === 0 && x.review.key);
  if (people < 2 && !checked)
    stop('uma denúncia sozinha não suspende ninguém. É preciso: procedentes de 2 identidades diferentes, ou uma prova assinada pelo denunciado e confirmada pelo "rever".');
  const old = await db('GET', `bans/${r.against}`);
  const id = crypto.randomBytes(4).toString('hex');
  const until = Date.now() + days * DAY;
  await db('PUT', `bans/${r.against}`, { until, reason, case: id, at: Date.now(), report: r.id });
  console.log(`Suspenso até ${quando(until)} · motivo mostrado: ${MOTIVO[reason]} · caso ${id}${old?.until > Date.now() ? ' (trocou a suspensão anterior)' : ''}`);
  console.log('Ele vê o motivo, o prazo e como contestar ao abrir o online. Uma partida já começada não é interrompida.');
  console.log('Limite: o login é anônimo. Se ele limpar os dados do navegador, vira outro jogador.');
}

async function suspensos() {
  const bans = Object.entries((await db('GET', 'bans')) ?? {}).filter(([, b]) => b.until > Date.now() || has('--todas'));
  const appeals = (await db('GET', 'appeals')) ?? {};
  if (!bans.length) return console.log('Ninguém suspenso.');
  for (const [uid, b] of bans) {
    console.log(`\nCaso ${safe(b.case)} · ${safe(uid)}\n  até ${quando(b.until)} · ${MOTIVO[b.reason] ?? safe(b.reason)} · denúncia ${safe(b.report ?? '-')}`);
    const a = appeals[uid]?.[b.case];
    console.log(a ? `  contestou em ${quando(a.at)}: "${safe(a.text)}"` : '  não contestou');
  }
}

async function retirar() {
  const bans = (await db('GET', 'bans')) ?? {};
  const uid = Object.keys(bans).find((u) => u === ARG || bans[u].case === ARG);
  if (!uid) stop('não achei esse caso. Veja em: suspensos');
  await db('DELETE', `bans/${uid}`);
  console.log(`Suspensão retirada (caso ${safe(bans[uid].case)}). Ele já pode jogar.`);
}

/** Prazos: registro de sala e chave, 2 dias sem denúncia; denúncia, --dias; o resto, quando não serve mais. */
async function limpar() {
  const days = Number(val('--dias') ?? 90);
  if (!(days >= 1)) stop('--dias tem de ser 1 ou mais.');
  const now = Date.now();
  const dead = {};
  const count = {};
  const kill = (what, p) => ((dead[p] = null), (count[what] = (count[what] ?? 0) + 1));
  const reports = await all();
  const kept = new Set();
  for (const r of reports) {
    if (r.at < now - days * DAY) kill('denúncias', r.path);
    else kept.add(`${r.against}/${r.code}`).add(`${r.from}/${r.code}`);
  }
  const met = (await db('GET', 'met')) ?? {};
  const live = new Set();
  for (const [u, x] of Object.entries(met)) for (const [p, y] of Object.entries(x)) for (const [c, at] of Object.entries(y)) (at < now - 2 * DAY && !kept.has(`${u}/${c}`) ? kill('registros de sala', `met/${u}/${p}/${c}`) : live.add(`${u}/${c}`));
  const rooms = (await db('GET', 'rooms')) ?? {};
  for (const [u, x] of Object.entries((await db('GET', 'keys')) ?? {})) for (const c of Object.keys(x)) if (!live.has(`${u}/${c}`) && !kept.has(`${u}/${c}`) && !rooms[c]) kill('chaves', `keys/${u}/${c}`);
  for (const [c, r] of Object.entries(rooms)) if (!(r.info?.at > now - DAY / 2)) kill('salas esquecidas', `rooms/${c}`);
  for (const [u, r] of Object.entries((await db('GET', 'reportRate')) ?? {})) if (r.at < now - 2 * DAY) kill('contadores', `reportRate/${u}`);
  const bans = (await db('GET', 'bans')) ?? {};
  for (const [u, b] of Object.entries(bans)) if (b.until < now - days * DAY) (kill('suspensões vencidas', `bans/${u}`), delete bans[u]);
  for (const [u, x] of Object.entries((await db('GET', 'appeals')) ?? {})) for (const [c, a] of Object.entries(x)) if (bans[u]?.case !== c && a.at < now - days * DAY) kill('contestações', `appeals/${u}/${c}`);
  const txt = Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', ') || 'nada';
  if (!has('--valer')) return console.log(`Venceu: ${txt}. Nada foi apagado; repita com --valer.`);
  const ps = Object.keys(dead);
  for (let i = 0; i < ps.length; i += 500) await db('PATCH', '', Object.fromEntries(ps.slice(i, i + 500).map((p) => [p, null])));
  console.log(`Apagado: ${txt}.`);
}

async function apagar() {
  if (!/^[\w-]{6,128}$/.test(ARG ?? '')) stop('diga o código do jogador (as 6 letras que ele vê na tela de denúncia) ou o uid inteiro.');
  const reports = await all();
  const met = (await db('GET', 'met')) ?? {};
  const uids = new Set([...Object.entries(met).flatMap(([u, x]) => [u, ...Object.keys(x)]), ...reports.flatMap((r) => [r.from, r.against])]);
  const hit = [...uids].filter((u) => u === ARG || u.slice(-6).toLowerCase() === ARG.toLowerCase());
  if (hit.length !== 1) stop(hit.length ? `mais de um jogador com esse código: ${hit.join(', ')}. Use o uid inteiro.` : 'não há nada guardado com esse código.');
  const [uid] = hit;
  const dead = Object.fromEntries(['met', 'keys', 'reports', 'reportRate', 'appeals'].map((n) => [`${n}/${uid}`, null]));
  for (const r of reports) if (r.against === uid && r.from !== uid) dead[r.path] = null;
  for (const [u, x] of Object.entries(met)) if (u !== uid && x[uid]) dead[`met/${u}/${uid}`] = null;
  if (!has('--valer')) return console.log(`${uid}: apagaria ${Object.keys(dead).length} lugares (menos a suspensão, que fica até o prazo). Repita com --valer.`);
  await db('PATCH', '', dead);
  console.log('Apagado. A suspensão, se houver, continua até o prazo (retirar tira).');
}

(async () => {
  const one1 = ['ver', 'rever', 'procedente', 'improcedente', 'suspender'];
  const other = { listar, suspensos, retirar, limpar, apagar };
  if (!one1.includes(CMD) && !other[CMD]) return console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^\/\*\*\n|^ \* ?/gm, ''));
  await open();
  if (other[CMD]) return other[CMD]();
  const list = await all();
  const r = await one(list);
  if (CMD === 'ver') return ver(r);
  if (CMD === 'rever') return rever(r, list);
  if (CMD === 'suspender') return suspender(r, list);
  return decidir(r, CMD);
})().catch((e) => {
  console.error('Erro: ' + e.message);
  process.exit(1);
});
