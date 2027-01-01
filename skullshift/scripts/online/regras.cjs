/**
 * Testa as regras do banco (firebase/database.rules.json) no emulador do Firebase: o que tem de passar e o que tem
 * de ser recusado, pela API REST, com quatro jogadores anônimos (ana cria, bia entra, caio é de fora).
 *
 * Uso: suba os emuladores (docs/online/LIGAR.md, "Testar sem projeto") e rode
 *   node scripts/online/regras.cjs
 */
const DB = process.env.EMU_DB || 'http://127.0.0.1:9000';
const AUTH = process.env.EMU_AUTH || 'http://127.0.0.1:9099';
const NS = 'demo-skullshift-default-rtdb';
const H = 3600e3;
const results = [];

async function login() {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' });
  const j = await r.json();
  return { uid: j.localId, token: j.idToken };
}
/** quem: jogador, null (sem login) ou 'dono' (passa por cima das regras, para montar o cenário). */
async function req(quem, method, path, body) {
  const u = new URL(`${DB}/${path}.json`);
  u.searchParams.set('ns', NS);
  if (quem && quem !== 'dono') u.searchParams.set('auth', quem.token);
  const r = await fetch(u, { method, headers: quem === 'dono' ? { Authorization: 'Bearer owner' } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, value: await r.json().catch(() => null) };
}
async function pode(nome, ...a) { const r = await req(...a); results.push(r.ok); console.log(`${r.ok ? 'OK   ' : 'FALHA'} pode: ${nome}${r.ok ? '' : ' — ' + r.status}`); return r.value; }
async function naoPode(nome, ...a) { const r = await req(...a); const ok = r.status === 401 || r.status === 403; results.push(ok); console.log(`${ok ? 'OK   ' : 'FALHA'} não pode: ${nome}${ok ? '' : ' — ' + r.status}`); }

(async () => {
  const [ana, bia, caio] = [await login(), await login(), await login()];
  const C = 'AB3CD';
  const sala = `rooms/${C}`;
  const agora = { '.sv': 'timestamp' };
  const info = (o = {}) => ({ host: ana.uid, seed: 123, version: '2027-01-01T00:00', at: agora, ...o });
  await req('dono', 'DELETE', 'rooms');

  console.log('— criar');
  await naoPode('criar sem login', null, 'PUT', `${sala}/info`, info());
  await naoPode('criar em nome de outro', caio, 'PUT', `${sala}/info`, info());
  await naoPode('código fora do formato', ana, 'PUT', 'rooms/AB0CD/info', info());
  await naoPode('código comprido', ana, 'PUT', 'rooms/AB3CDE/info', info());
  await naoPode('hora inventada (velha)', ana, 'PUT', `${sala}/info`, info({ at: Date.now() - 3 * H }));
  await naoPode('hora inventada (futuro)', ana, 'PUT', `${sala}/info`, info({ at: Date.now() + 3 * H }));
  await naoPode('sem semente', ana, 'PUT', `${sala}/info`, info({ seed: null }));
  await naoPode('semente em texto', ana, 'PUT', `${sala}/info`, info({ seed: 'x' }));
  await naoPode('versão enorme', ana, 'PUT', `${sala}/info`, info({ version: 'v'.repeat(41) }));
  await naoPode('campo a mais', ana, 'PUT', `${sala}/info`, info({ lixo: 'x' }));
  await naoPode('sala só com sinalização', ana, 'PUT', `${sala}/sig/host/m1`, 'x');
  await naoPode('escrever fora de rooms', ana, 'PUT', 'outra/coisa', 1);
  await pode('criar a sala', ana, 'PUT', `${sala}/info`, info());

  console.log('— ler');
  await naoPode('listar as salas', ana, 'GET', 'rooms');
  await naoPode('ler a raiz', ana, 'GET', '');
  await naoPode('ler a sala inteira (com a sinalização)', caio, 'GET', sala);
  await naoPode('ler a info sem login', null, 'GET', `${sala}/info`);
  await pode('ler a info com o código', caio, 'GET', `${sala}/info`);
  const vazia = await pode('perguntar por uma sala que não existe', caio, 'GET', 'rooms/ZZZZZ/info');
  results.push(vazia === null);

  console.log('— entrar');
  await naoPode('sobrescrever a sala de outro', caio, 'PUT', `${sala}/info`, info({ host: caio.uid }));
  await naoPode('apagar a sala de outro (sem convidado)', caio, 'DELETE', sala);
  await naoPode('apagar só a info', caio, 'DELETE', `${sala}/info`);
  await naoPode('pôr outra pessoa de convidado', caio, 'PUT', `${sala}/info/guest`, bia.uid);
  await naoPode('sinalizar sem ter entrado', bia, 'POST', `${sala}/sig/guest`, 'x');
  await naoPode('entrar em sala que não existe', bia, 'PUT', 'rooms/ZZZZZ/info/guest', bia.uid);
  await pode('bia entra', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await pode('bia entra de novo (repetiu o pedido)', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await naoPode('caio toma o lugar da bia', caio, 'PUT', `${sala}/info/guest`, caio.uid);
  await naoPode('caio tira a bia', caio, 'DELETE', `${sala}/info/guest`);
  for (const [k, v] of [['seed', 7], ['version', 'x'], ['at', agora], ['host', bia.uid]]) await naoPode(`bia muda ${k}`, bia, 'PUT', `${sala}/info/${k}`, v);
  await naoPode('ana muda a semente depois de criar', ana, 'PUT', `${sala}/info/seed`, 7);
  await naoPode('ana muda a versão depois de criar', ana, 'PUT', `${sala}/info/version`, 'x');
  await naoPode('ana regrava a info inteira', ana, 'PUT', `${sala}/info`, info({ seed: 7, guest: bia.uid }));
  await pode('ana renova a hora da sala', ana, 'PUT', `${sala}/info/at`, agora);
  await naoPode('ana inventa a hora da sala', ana, 'PUT', `${sala}/info/at`, Date.now() + H);
  await naoPode('ana apaga a hora da sala', ana, 'DELETE', `${sala}/info/at`);
  await naoPode('bia apaga a sala da ana', bia, 'DELETE', sala);

  console.log('— sinalização (leva IPs)');
  const m = await pode('ana manda', ana, 'POST', `${sala}/sig/host`, '{"sdp":1}');
  await pode('bia manda', bia, 'POST', `${sala}/sig/guest`, '{"sdp":2}');
  await pode('ana lê a da bia', ana, 'GET', `${sala}/sig/guest`);
  await pode('bia lê a da ana', bia, 'GET', `${sala}/sig/host`);
  await naoPode('caio lê', caio, 'GET', `${sala}/sig`);
  await naoPode('caio lê uma mensagem', caio, 'GET', `${sala}/sig/host/${m.name}`);
  await naoPode('ler sem login', null, 'GET', `${sala}/sig/host`);
  await naoPode('caio escreve', caio, 'POST', `${sala}/sig/host`, 'x');
  await naoPode('bia escreve no lugar da ana', bia, 'POST', `${sala}/sig/host`, 'x');
  await naoPode('ana escreve no lugar da bia', ana, 'POST', `${sala}/sig/guest`, 'x');
  await naoPode('trocar mensagem já mandada', ana, 'PUT', `${sala}/sig/host/${m.name}`, 'y');
  await naoPode('apagar mensagem', bia, 'DELETE', `${sala}/sig/host/${m.name}`);
  await naoPode('mensagem de mais de 12 mil letras', ana, 'POST', `${sala}/sig/host`, 'x'.repeat(12001));
  await pode('mensagem de 12 mil letras', ana, 'POST', `${sala}/sig/host`, 'x'.repeat(12000));
  await naoPode('mensagem que não é texto', ana, 'POST', `${sala}/sig/host`, { a: 1 });
  await naoPode('chave comprida', ana, 'PUT', `${sala}/sig/host/${'k'.repeat(41)}`, 'x');
  await naoPode('canal inventado', ana, 'PUT', `${sala}/sig/outro/m`, 'x');

  console.log('— sair');
  await pode('bia sai', bia, 'DELETE', `${sala}/info/guest`);
  await naoPode('quem saiu não lê mais', bia, 'GET', `${sala}/sig/host`);
  await pode('ana fecha a sala', ana, 'DELETE', sala);
  results.push((await req('dono', 'GET', 'rooms')).value === null);
  await naoPode('ana refaz a sala e põe a bia dentro, sem a bia ter confirmado que esteve lá', ana, 'PUT', `${sala}/info`, info({ guest: bia.uid }));
  await pode('ana refaz vazia', ana, 'PUT', `${sala}/info`, info());
  await pode('bia entra', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await pode('bia registra que esteve com a ana', bia, 'PUT', `met/${bia.uid}/${ana.uid}/${C}`, agora);
  await pode('ana tira a bia (bloqueada)', ana, 'DELETE', `${sala}/info/guest`);
  await pode('ana fecha a sala', ana, 'DELETE', sala);
  await pode('ana refaz a sala com a bia dentro (a internet oscilou)', ana, 'PUT', `${sala}/info`, info({ guest: bia.uid }));
  await pode('bia volta a ler', bia, 'GET', `${sala}/sig/host`);

  console.log('— sala velha');
  await req('dono', 'PUT', `${sala}/info`, info({ at: Date.now() - 3 * H }));
  await naoPode('entrar com um convite de 3 h', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await pode('ana renova', ana, 'PUT', `${sala}/info/at`, agora);
  await pode('e o convite volta a valer', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await req('dono', 'PUT', `${sala}/info/at`, Date.now() - 11 * H);
  await naoPode('apagar sala de 11 h de outro', caio, 'DELETE', sala);
  await req('dono', 'PUT', sala, { info: info({ at: Date.now() - 13 * H }), sig: { host: { a: 'ip' } } });
  await naoPode('entrar numa sala de 13 h', caio, 'PUT', `${sala}/info/guest`, caio.uid);
  await pode('qualquer um limpa a sala de 13 h', caio, 'DELETE', sala);
  await pode('e o código volta a servir', caio, 'PUT', `${sala}/info`, info({ host: caio.uid }));
  await req('dono', 'DELETE', 'rooms');

  console.log('— denúncia');
  for (const n of ['met', 'keys', 'reports', 'reportRate', 'bans', 'appeals']) await req('dono', 'DELETE', n);
  const met = (de, para, c = C) => `met/${de.uid}/${para.uid}/${c}`;
  const den = (de, para, c = C) => `reports/${de.uid}/${para.uid}/${c}`;
  const corpo = (o = {}) => ({ v: 1, reason: 'cheat', at: agora, build: 'b1', mode: 'versus', ...o });
  const conta = (o = {}) => ({ at: agora, since: agora, n: 1, ...o });
  /** A denúncia e o contador vão juntos, numa escrita só. */
  const envia = (de, para, o = {}, c = C, k = conta()) => [de, 'PATCH', '', { [den(de, para, c)]: corpo(o), [`reportRate/${de.uid}`]: k }];
  await pode('sala nova', ana, 'PUT', `${sala}/info`, info());
  await naoPode('ana registra a bia antes de ela entrar', ana, 'PUT', met(ana, bia), agora);
  await pode('bia entra', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await naoPode('denunciar sem o registro da sala', ...envia(ana, bia));
  await pode('ana registra a bia', ana, 'PUT', met(ana, bia), agora);
  await pode('bia registra a ana', bia, 'PUT', met(bia, ana), agora);
  await naoPode('caio registra a ana sem ter entrado', caio, 'PUT', met(caio, ana), agora);
  await naoPode('ana registra em nome da bia', ana, 'PUT', met(bia, caio), agora);
  await naoPode('ana registra o caio, que não entrou', ana, 'PUT', met(ana, caio), agora);
  await naoPode('ana renova o registro para denunciar depois', ana, 'PUT', met(ana, bia), agora);
  await naoPode('ana apaga o registro', ana, 'DELETE', met(ana, bia));
  await naoPode('ler o registro de alguém', caio, 'GET', `met/${ana.uid}`);
  const K = 'B'.repeat(88);
  await pode('ana guarda a chave dela desta sala', ana, 'POST', `keys/${ana.uid}/${C}`, K);
  const kb = await pode('bia guarda a dela', bia, 'POST', `keys/${bia.uid}/${C}`, K);
  await naoPode('ana guarda uma chave em nome da bia', ana, 'POST', `keys/${bia.uid}/${C}`, K);
  await naoPode('caio guarda chave de sala em que não está', caio, 'POST', `keys/${caio.uid}/${C}`, K);
  await naoPode('bia troca a chave', bia, 'PUT', `keys/${bia.uid}/${C}/${kb.name}`, 'C'.repeat(88));
  await naoPode('bia apaga a chave', bia, 'DELETE', `keys/${bia.uid}/${C}/${kb.name}`);
  await naoPode('chave que não é chave', bia, 'POST', `keys/${bia.uid}/${C}`, 'x');
  await naoPode('ler a chave de alguém', ana, 'GET', `keys/${bia.uid}`);
  await pode('ana fecha a sala (a denúncia vale depois do fim)', ana, 'DELETE', sala);
  await naoPode('sem login', null, 'PATCH', '', { [den(ana, bia)]: corpo(), [`reportRate/${ana.uid}`]: conta() });
  await naoPode('caio, que não jogou com a bia', ...envia(caio, bia));
  await naoPode('caio em nome da ana', caio, 'PATCH', '', { [den(ana, bia)]: corpo(), [`reportRate/${ana.uid}`]: conta() });
  await naoPode('sem o contador (fura o limite)', ana, 'PUT', den(ana, bia), corpo());
  await naoPode('com o contador de outro', ana, 'PATCH', '', { [den(ana, bia)]: corpo(), [`reportRate/${bia.uid}`]: conta() });
  await naoPode('contra si mesma', ...envia(ana, ana));
  await naoPode('de outra sala', ...envia(ana, bia, {}, 'ZZZZZ'));
  for (const [nome, o] of [
    ['motivo inventado', { reason: 'feio' }],
    ['sem motivo', { reason: null }],
    ['comentário de 141 letras', { note: 'x'.repeat(141) }],
    ['comentário que não é texto', { note: { a: 1 } }],
    ['nome junto de outro motivo', { name: 'Bia' }],
    ['nome comprido', { reason: 'name', name: 'x'.repeat(61) }],
    ['prova enorme', { proof: 'x'.repeat(120001) }],
    ['hora inventada', { at: 5 }],
    ['campo a mais', { email: 'x' }],
    ['já com a decisão do dono', { review: { status: 'procedente' } }],
  ]) await naoPode(nome, ...envia(ana, bia, o));
  await naoPode('começar a conta do dia já negativa', ...envia(ana, bia, {}, C, conta({ n: -50 })));
  await pode('ana denuncia a bia', ...envia(ana, bia, { reason: 'name', name: 'Bia', note: 'nome feio', left: 'bye', proof: 'x'.repeat(120000) }));
  await naoPode('denunciar de novo a mesma sala', ...envia(ana, bia));
  await naoPode('ler a própria denúncia', ana, 'GET', den(ana, bia));
  await naoPode('o denunciado ler', bia, 'GET', den(ana, bia));
  await naoPode('listar as denúncias', caio, 'GET', 'reports');
  await naoPode('editar a denúncia', ana, 'PUT', `${den(ana, bia)}/note`, 'outra');
  await naoPode('apagar a denúncia', ana, 'DELETE', den(ana, bia));
  await naoPode('o denunciado apagar', bia, 'DELETE', `reports/${ana.uid}`);

  console.log('— limite de denúncias');
  const passado = async (min, k) => req('dono', 'PUT', `reportRate/${ana.uid}`, { at: Date.now() - min * 60e3, ...k });
  await req('dono', 'PUT', met(ana, caio, 'CCCCC'), Date.now());
  const desde = Date.now() - 2 * H;
  await naoPode('outra em menos de 1 minuto', ...envia(ana, caio, {}, 'CCCCC'));
  await passado(5, { since: desde, n: 3 });
  await naoPode('zerar a conta antes de 24 h', ...envia(ana, caio, {}, 'CCCCC'));
  await naoPode('não somar na conta', ...envia(ana, caio, {}, 'CCCCC', { at: agora, since: desde, n: 3 }));
  await naoPode('apagar o contador', ana, 'DELETE', `reportRate/${ana.uid}`);
  await naoPode('ler o contador de outro', bia, 'GET', `reportRate/${ana.uid}`);
  await pode('ler o próprio contador', ana, 'GET', `reportRate/${ana.uid}`);
  await passado(5, { since: desde, n: 10 });
  await naoPode('a 11ª do dia', ...envia(ana, caio, {}, 'CCCCC', { at: agora, since: desde, n: 11 }));
  await passado(5, { since: desde, n: 9 });
  await pode('a 10ª do dia', ...envia(ana, caio, {}, 'CCCCC', { at: agora, since: desde, n: 10 }));
  await req('dono', 'DELETE', den(ana, caio, 'CCCCC'));
  await passado(5, { since: Date.now() - 25 * H, n: 10 });
  await req('dono', 'PUT', met(ana, caio, 'CCCCC'), Date.now() - 25 * H);
  await naoPode('sala de ontem (mais de 24 h)', ...envia(ana, caio, {}, 'CCCCC'));
  await req('dono', 'PUT', met(ana, caio, 'CCCCC'), Date.now() - 23 * H);
  await pode('no outro dia a conta recomeça', ...envia(ana, caio, {}, 'CCCCC'));

  console.log('— suspensão');
  await naoPode('ana suspende a bia', ana, 'PUT', `bans/${bia.uid}`, { until: Date.now() + H, case: 'c1' });
  await naoPode('contestar sem estar suspensa', bia, 'PUT', `appeals/${bia.uid}/c1`, { text: 'oi', at: agora });
  await req('dono', 'PUT', `bans/${bia.uid}`, { until: Date.now() + H, reason: 'cheat', case: 'c1', at: Date.now() });
  await pode('bia lê a própria suspensão', bia, 'GET', `bans/${bia.uid}`);
  await naoPode('caio lê a suspensão da bia', caio, 'GET', `bans/${bia.uid}`);
  await naoPode('bia apaga a suspensão', bia, 'DELETE', `bans/${bia.uid}`);
  await naoPode('suspensa cria sala', bia, 'PUT', 'rooms/BBBBB/info', info({ host: bia.uid }));
  await pode('ana abre uma sala', ana, 'PUT', `${sala}/info`, info());
  await naoPode('suspensa entra numa sala', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  await naoPode('contestar outro caso', bia, 'PUT', `appeals/${bia.uid}/c2`, { text: 'oi', at: agora });
  await naoPode('contestação comprida', bia, 'PUT', `appeals/${bia.uid}/c1`, { text: 'x'.repeat(301), at: agora });
  await naoPode('caio contesta pela bia', caio, 'PUT', `appeals/${bia.uid}/c1`, { text: 'oi', at: agora });
  await pode('bia contesta', bia, 'PUT', `appeals/${bia.uid}/c1`, { text: 'não fui eu', at: agora });
  await naoPode('bia contesta de novo', bia, 'PUT', `appeals/${bia.uid}/c1`, { text: 'outra', at: agora });
  await naoPode('bia lê a contestação', bia, 'GET', `appeals/${bia.uid}`);
  await req('dono', 'PUT', `bans/${bia.uid}/until`, Date.now() - 1000);
  await pode('acabou o prazo: bia entra', bia, 'PUT', `${sala}/info/guest`, bia.uid);
  for (const n of ['rooms', 'met', 'keys', 'reports', 'reportRate', 'bans', 'appeals']) await req('dono', 'DELETE', n);

  const bad = results.filter((x) => !x).length;
  console.log(bad ? `\n${bad} de ${results.length} FALHARAM` : `\nOK: ${results.length} conferências`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('Os emuladores estão ligados?', e.message); process.exit(1); });
