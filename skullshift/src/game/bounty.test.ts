import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) };
vi.stubGlobal('window', { localStorage, addEventListener: () => undefined });
vi.stubGlobal('fetch', async () => ({ ok: false }));

const B = await import('./bounty');
const { skinOn } = await import('./ossianskin');

/** Chave efêmera: nasce e some com o teste. */
const pair = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;
const b64u = (b: Uint8Array | string) => Buffer.from(b as Uint8Array).toString('base64url');
async function sign(k: CryptoKey, kind: string, body: unknown): Promise<string> {
  const t = `${kind}.${b64u(JSON.stringify(body))}`;
  return `${t}.${b64u(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(t))))}`;
}
let dev: CryptoKeyPair;
const prize = async (bug: string, g = 'media', code?: string, k = dev.privateKey) => sign(k, 'SKB1', { f: bug, g, p: await B.seatOf(code ?? (await B.playerCode()), bug) });
const saved = () => JSON.parse(store.get('skullshift.bounty.v1')!) as { secret: string; prizes: string[]; list: string | null; wear: boolean };
/** A lista que o "GitHub" devolve. */
const online = (lista: string | null) => vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ v: 1, lista }) }));

beforeAll(async () => {
  dev = await pair();
  B.setKeyForTest(await crypto.subtle.exportKey('jwk', dev.publicKey));
});
beforeEach(async () => {
  store.clear();
  vi.stubGlobal('fetch', async () => ({ ok: false }));
  await B.reopenForTest();
  await B.playerCode(true);
});

describe('código do jogador', () => {
  it('é sorteado, não muda ao abrir de novo e não entrega o segredo', async () => {
    const code = await B.playerCode();
    expect(code).toMatch(/^SK(-[0-9A-HJKMNP-TV-Z]{4}){4}$/);
    expect(code).not.toContain(saved().secret);
    await B.reopenForTest();
    expect(await B.playerCode()).toBe(code);
  });

  it('save estragado ou apagado volta da cópia', async () => {
    const code = await B.playerCode();
    for (const bad of ['{"v":1,"sec', '{}', null]) {
      if (bad === null) store.delete('skullshift.bounty.v1');
      else store.set('skullshift.bounty.v1', bad);
      await B.reopenForTest();
      expect(await B.playerCode()).toBe(code);
      expect(saved().secret).toHaveLength(22);
    }
  });

  it('a chave de recuperação leva os prêmios a outro aparelho; o código público, não', async () => {
    const code = await B.playerCode();
    const t = await prize('F-0001');
    const key = B.recoveryKey();
    store.clear();
    await B.reopenForTest();
    await B.playerCode(true);
    expect(await B.restore(code)).toBe(false);
    expect(await B.claim(t)).toBe('other');
    expect(await B.restore(key)).toBe(true);
    expect(await B.claim(t)).toBe('ok');
  });
});

describe('prêmio colado', () => {
  it('certo: vale, veste e continua valendo ao abrir de novo', async () => {
    expect(skinOn()).toBe(false);
    expect(await B.claim(`  ${await prize('F-0001')}\n`)).toBe('ok');
    expect(skinOn()).toBe(true);
    await B.reopenForTest();
    expect(B.prizes().map((z) => z.f)).toEqual(['F-0001']);
    expect(skinOn()).toBe(true);
    B.wearSkin(false);
    await B.reopenForTest();
    expect(skinOn()).toBe(false);
    expect(B.prizes()).toHaveLength(1);
  });

  it('repetido não conta duas vezes, nem com outra assinatura da mesma falha', async () => {
    await B.claim(await prize('F-0001'));
    expect(await B.claim(await prize('F-0001', 'alta'))).toBe('repeat');
    expect(B.prizes()).toHaveLength(1);
    expect(B.hasBigPrize()).toBe(false);
  });

  it('recusa assinatura de outra chave, de outro jogador e de outro tipo de texto', async () => {
    expect(await B.claim(await prize('F-0001', 'media', undefined, (await pair()).privateKey))).toBe('bad');
    expect(await B.claim(await prize('F-0001', 'media', 'SK-0000-0000-0000-0000'))).toBe('other');
    const body = { f: 'F-0001', g: 'media', p: await B.seatOf(await B.playerCode(), 'F-0001') };
    expect(await B.claim(await sign(dev.privateKey, 'SKL1', body))).toBe('bad');
    expect(await B.claim((await sign(dev.privateKey, 'SKL1', body)).replace('SKL1', 'SKB1'))).toBe('bad');
    expect(skinOn()).toBe(false);
  });

  it('recusa qualquer letra trocada, corte ou emenda', async () => {
    const t = await prize('F-0001', 'baixa');
    const [k, body, sig] = t.split('.');
    const other = { ...(JSON.parse(Buffer.from(body, 'base64url').toString()) as object), g: 'critica' };
    for (const bad of [`${k}.${b64u(JSON.stringify(other))}.${sig}`, t.slice(0, -4), `${t}AAAA`, `${k}.${body}.`, `${k}.${body}`, '', 'SKB1..', '{}', `${k}.${body}.${'A'.repeat(86)}`]) expect(await B.claim(bad)).toBe('bad');
    // Uma letra por vez, no corpo e na assinatura (a última de cada base64 tem bits que não contam).
    for (let i = 5; i < t.length - 1; i += 7) {
      if (t[i] === '.' || t[i + 1] === '.') continue;
      expect(await B.claim(t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1))).toBe('bad');
    }
    expect(B.prizes()).toHaveLength(0);
  });

  it('assinado certo mas com conteúdo fora do formato não vale', async () => {
    const p = await B.seatOf(await B.playerCode(), 'F-0001');
    for (const body of [{ f: 'X', g: 'media', p }, { f: 'F-0001', g: 'enorme', p }, { f: 'F-0001', g: 'media' }, null, 3]) expect(await B.claim(await sign(dev.privateKey, 'SKB1', body))).toBe('bad');
  });

  it('sem a chave do dev, nada abre', async () => {
    const t = await prize('F-0001');
    B.setKeyForTest(null);
    expect(B.bountyOpen()).toBe(false);
    expect(await B.claim(t)).toBe('closed');
    await B.reopenForTest();
    expect(skinOn()).toBe(false);
    B.setKeyForTest(await crypto.subtle.exportKey('jwk', dev.publicKey));
  });
});

describe('save editado à mão', () => {
  it('não libera a roupa', async () => {
    const good = saved();
    const mine = await prize('F-0001');
    const stolen = await prize('F-0002', 'critica', 'SK-0000-0000-0000-0000');
    const forged = await prize('F-0003', 'critica', undefined, (await pair()).privateKey);
    const fake = { ...good, wear: true, unlocked: true, valid: [{ f: 'F-0001', g: 'critica', p: 'x' }], prizes: [stolen, forged, mine.slice(0, -6), 'SKB1.e30.AAAA', 7] };
    store.set('skullshift.bounty.v1', JSON.stringify(fake));
    await B.reopenForTest();
    expect(B.prizes()).toHaveLength(0);
    expect(skinOn()).toBe(false);
    B.wearSkin(true);
    expect(skinOn()).toBe(false);
  });
});

describe('lista publicada', () => {
  const list = async (n: number, premios: string[], revogados: string[] = [], k = dev.privateKey) => sign(k, 'SKL1', { n, premios, revogados });

  it('chega sozinha e entrega só o que é deste jogador', async () => {
    online(await list(1, [await prize('F-0001', 'alta', 'SK-0000-0000-0000-0000'), await prize('F-0002', 'alta')]));
    expect(await B.refreshPrizes()).toBe(true);
    expect(B.prizes().map((z) => z.f)).toEqual(['F-0002']);
    expect(B.hasBigPrize()).toBe(true);
    // Sem internet depois: continua valendo.
    vi.stubGlobal('fetch', async () => ({ ok: false }));
    await B.reopenForTest();
    expect(skinOn()).toBe(true);
  });

  it('revogar tira o prêmio, mesmo colado antes, e ele não entra de novo', async () => {
    const t = await prize('F-0001');
    await B.claim(t);
    const id = `F-0001:${await B.seatOf(await B.playerCode(), 'F-0001')}`;
    online(await list(5, [], [id]));
    await B.refreshPrizes();
    expect(skinOn()).toBe(false);
    expect(await B.claim(t)).toBe('revoked');
    // Uma lista mais velha, sem a revogação, não a desfaz.
    online(await list(4, [t]));
    expect(await B.refreshPrizes()).toBe(false);
    expect(B.prizes()).toHaveLength(0);
  });

  it('recusa lista de outra chave, alterada ou que não é lista', async () => {
    const mine = await prize('F-0001');
    const ok = await list(9, [mine]);
    for (const bad of [await list(9, [mine], [], (await pair()).privateKey), ok.replace(/.\./, 'x.'), mine, null, 'oi', await sign(dev.privateKey, 'SKL1', { n: 'x', premios: [mine], revogados: [] })]) {
      online(bad);
      expect(await B.refreshPrizes()).toBe(false);
    }
    expect(skinOn()).toBe(false);
  });

  it('quem nunca abriu a tela não faz consulta nenhuma', async () => {
    store.clear();
    const f = vi.fn(async () => ({ ok: false }));
    vi.stubGlobal('fetch', f);
    await B.reopenForTest();
    await Promise.resolve();
    expect(f).not.toHaveBeenCalled();
    expect(store.size).toBe(0);
  });

  it('a lista mora ao lado das fases editadas', () => {
    expect(B.prizesTarget({ repo: 'a/b', branch: 'c', path: 'x/src/data/leveledits.json' })).toEqual({ repo: 'a/b', branch: 'c', path: 'x/src/data/premios.json' });
  });
});

describe('scripts do dev', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bounty-'));
  const raiz = join(dir, 'repo');
  const chave = join(dir, 'fora', 'chave.pem');
  const scripts = new URL('../../scripts/bounty/', import.meta.url).pathname;
  const run = (s: string, args: string[], env: Record<string, string> = {}) => {
    const r = spawnSync(process.execPath, [join(scripts, s), ...args], { env: { PATH: process.env.PATH ?? '', HOME: dir, BOUNTY_RAIZ: raiz, SKULLSHIFT_BOUNTY_CHAVE: chave, ...env }, encoding: 'utf8' });
    return { ok: r.status === 0, out: r.stdout + r.stderr };
  };
  const git = (...a: string[]) => execFileSync('git', ['-C', raiz, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { encoding: 'utf8' }).trim();
  let commit = '';
  beforeAll(() => {
    mkdirSync(raiz, { recursive: true });
    git('init', '-q');
    writeFileSync(join(raiz, 'a'), '1');
    git('add', 'a');
    git('commit', '-qm', 'conserto');
    commit = git('rev-parse', 'HEAD');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('chave: recusa dentro do repositório (também por atalho), cria restrita e não sobrescreve', () => {
    symlinkSync(raiz, join(dir, 'atalho'));
    for (const em of [join(raiz, 'k.pem'), join(raiz, 'novo', 'k.pem'), join(dir, 'atalho', 'k.pem')]) {
      expect(run('chave.cjs', ['--em', em])).toMatchObject({ ok: false });
      expect(existsSync(em)).toBe(false);
    }
    expect(existsSync(join(raiz, 'src/data/bountykey.json'))).toBe(false);
    const r = run('chave.cjs', []);
    expect(r.ok).toBe(true);
    expect(r.out).not.toMatch(/PRIVATE KEY/);
    if (process.platform !== 'win32') expect(statSync(chave).mode & 0o777).toBe(0o600);
    const pub = readFileSync(join(raiz, 'src/data/bountykey.json'), 'utf8');
    expect(JSON.parse(pub)).not.toHaveProperty('d');
    const before = readFileSync(chave, 'utf8');
    expect(run('chave.cjs', ['--trocar']).ok).toBe(false);
    expect(run('chave.cjs', ['--em', join(dir, 'outra.pem')]).ok).toBe(false);
    expect(readFileSync(chave, 'utf8')).toBe(before);
    expect(readFileSync(join(raiz, 'src/data/bountykey.json'), 'utf8')).toBe(pub);
  });

  it('do registro ao jogo: só premia reconhecida E corrigida, e o jogo aceita o texto e a lista', async () => {
    B.setKeyForTest(JSON.parse(readFileSync(join(raiz, 'src/data/bountykey.json'), 'utf8')) as JsonWebKey);
    await B.reopenForTest();
    const code = await B.playerCode(true);
    const premiar = (...a: string[]) => run('premiar.cjs', a);
    expect(run('falhas.cjs', ['nova', 'Cai no chão', '--gravidade', 'alta', '--jogador', code]).ok).toBe(true);
    expect(premiar('F-0001', '--jogador', code).ok).toBe(false);
    expect(run('falhas.cjs', ['corrigir', 'F-0001', '--commit', commit]).ok).toBe(false);
    expect(run('falhas.cjs', ['reconhecer', 'F-0001']).ok).toBe(true);
    expect(premiar('F-0001', '--jogador', code).ok).toBe(false);
    expect(run('falhas.cjs', ['corrigir', 'F-0001', '--commit', 'deadbeef']).ok).toBe(false);
    expect(run('falhas.cjs', ['corrigir', 'F-0001', '--commit', commit.slice(0, 8)]).ok).toBe(true);
    expect(premiar('F-0001', '--jogador', 'SK-0000-0000-0000-0000').ok).toBe(false);
    const r = premiar('F-0001', '--jogador', code.toLowerCase());
    expect(r.ok).toBe(true);
    const token = /SKB1\.\S+/.exec(r.out)![0];
    expect(await B.claim(token)).toBe('ok');
    expect(B.hasBigPrize()).toBe(true);
    // O registro e a lista não guardam o código.
    const files = ['docs/bounty/falhas.json', 'src/data/premios.json'].map((f) => readFileSync(join(raiz, f), 'utf8'));
    for (const t of files) expect(t).not.toContain(code);
    // Recusada e repetida não premiam.
    run('falhas.cjs', ['nova', 'Igual']);
    expect(run('falhas.cjs', ['repetida', 'F-0002', '--de', 'F-0001']).ok).toBe(true);
    expect(premiar('F-0002', '--jogador', code).ok).toBe(false);
    run('falhas.cjs', ['nova', 'Não é falha']);
    expect(run('falhas.cjs', ['recusar', 'F-0003', '--motivo', 'é assim']).ok).toBe(true);
    expect(premiar('F-0003', '--jogador', code).ok).toBe(false);
    expect(run('falhas.cjs', ['reconhecer', 'F-0003']).ok).toBe(false);

    // Outro aparelho com a mesma pessoa: a lista entrega sozinha; revogar desfaz; restaurar devolve.
    const lista = () => (JSON.parse(readFileSync(join(raiz, 'src/data/premios.json'), 'utf8')) as { lista: string }).lista;
    const s = saved();
    store.set('skullshift.bounty.v1', JSON.stringify({ ...s, prizes: [] }));
    await B.reopenForTest();
    online(lista());
    expect(await B.refreshPrizes()).toBe(true);
    expect(skinOn()).toBe(true);
    expect(premiar('--revogar', 'F-0001').ok).toBe(true);
    online(lista());
    await B.refreshPrizes();
    expect(skinOn()).toBe(false);
    expect(await B.claim(token)).toBe('revoked');
    expect(premiar('--restaurar', 'F-0001').ok).toBe(true);
    online(lista());
    await B.refreshPrizes();
    expect(skinOn()).toBe(true);
  }, 30000);

  it('falha de segurança entra sem o assunto', () => {
    run('falhas.cjs', ['nova', 'dá para voar sem asas', '--segredo', '--gravidade', 'critica']);
    expect(readFileSync(join(raiz, 'docs/bounty/falhas.json'), 'utf8')).not.toContain('voar');
  });

  it('não assina com chave que outros leem nem com a chave errada', () => {
    if (process.platform === 'win32') return;
    chmodSync(chave, 0o644);
    expect(run('premiar.cjs', ['--lista']).ok).toBe(false);
    chmodSync(chave, 0o600);
    expect(run('premiar.cjs', ['--lista']).ok).toBe(true);
    const pub = join(raiz, 'src/data/bountykey.json');
    writeFileSync(pub, JSON.stringify({ ...(JSON.parse(readFileSync(pub, 'utf8')) as object), x: 'A'.repeat(43) }));
    expect(run('premiar.cjs', ['--lista']).ok).toBe(false);
  });
});

it('no repositório: chave pública nula até o dono criar a dele, e nenhuma privada', () => {
  const pub = JSON.parse(readFileSync(new URL('../data/bountykey.json', import.meta.url), 'utf8')) as { d?: unknown } | null;
  expect(pub?.d).toBeUndefined();
});
