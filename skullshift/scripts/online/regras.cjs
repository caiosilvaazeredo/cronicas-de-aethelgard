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
  await pode('ana refaz a sala com a bia dentro (a internet oscilou)', ana, 'PUT', `${sala}/info`, info({ guest: bia.uid }));
  await pode('bia volta a ler', bia, 'GET', `${sala}/sig/host`);

  console.log('— sala velha');
  await req('dono', 'PUT', `${sala}/info/at`, Date.now() - 11 * H);
  await naoPode('apagar sala de 11 h de outro', caio, 'DELETE', sala);
  await req('dono', 'PUT', sala, { info: info({ at: Date.now() - 13 * H }), sig: { host: { a: 'ip' } } });
  await naoPode('entrar numa sala de 13 h', caio, 'PUT', `${sala}/info/guest`, caio.uid);
  await pode('qualquer um limpa a sala de 13 h', caio, 'DELETE', sala);
  await pode('e o código volta a servir', caio, 'PUT', `${sala}/info`, info({ host: caio.uid }));
  await req('dono', 'DELETE', 'rooms');

  const bad = results.filter((x) => !x).length;
  console.log(bad ? `\n${bad} de ${results.length} FALHARAM` : `\nOK: ${results.length} conferências`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('Os emuladores estão ligados?', e.message); process.exit(1); });
