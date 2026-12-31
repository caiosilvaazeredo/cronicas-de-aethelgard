/**
 * Roteiros do voo: o que entra, quando e em que desenho. Só dados e contas (sem Phaser), para dar
 * para testar. Quem põe a tropa na tela e a move é waves.ts.
 */

/** V = voador, D = diabrete, A = atirador, C = capitão. */
export type Troop = 'V' | 'D' | 'A' | 'C';

export type Formation =
  | 'cortejo' // fila ondulante
  | 'lanca' // V deitado, ponta à frente
  | 'pipa' // cabeça e cauda no mesmo caminho
  | 'portao' // coluna com um vão
  | 'tesoura' // duas filas que se cruzam
  | 'roda' // giro (em volta do anfitrião, se houver)
  | 'mergulho' // para, avisa e desce no jogador
  | 'atirador' // para na borda, 3 salvas e vai embora
  | 'debandada' // três trilhos retos e rápidos
  | 'guarda' // duas alas retas, corredor livre no meio
  | 'revoada' // quatro diagonais retas
  | 'pipao'; // capitão com cauda

export interface Wave {
  /** Segundo da fase com a tela deitada (em pé estica junto com a rolagem). */
  t: number;
  f: Formation;
  who: Troop;
  /** Quantos vêm na rota do morcego e na da abelha. */
  n: [number, number];
  /** Altura do centro; no portão, o centro do vão. */
  y: number;
  /** Quem fica no centro da roda. */
  host?: 'A' | 'C';
  /** Vida própria e quanto o capitão fica (s; sem isto, 12). */
  hp?: [number, number];
  stay?: number;
  /** Raio da roda. */
  r?: number;
}

/** Velocidade da rolagem com que as velocidades abaixo foram pensadas (px/s). */
const SCROLL = 150;
/** Meio da faixa de voo e as alturas da coluna do portão. */
export const MID = 315;
export const GATE_ROWS = [110, 192, 274, 356, 438, 520];

/** Entre um passo e outro da música: plane 6,8 e 18,8 s; sem chefe 6,1, 13,6 e 22,5 s; flight 8,5 e 23,5 s. */
export const SCRIPTS: Record<string, Wave[]> = {
  // "A Debandada": uma ideia por vez. Os diabretes fogem de algo maior, que cruza o fundo.
  plane: [
    { t: 5.5, f: 'cortejo', who: 'D', n: [3, 4], y: MID },
    { t: 8.5, f: 'lanca', who: 'V', n: [5, 5], y: MID },
    { t: 11, f: 'atirador', who: 'A', n: [1, 1], y: 200 },
    { t: 12.6, f: 'cortejo', who: 'D', n: [3, 4], y: 180 },
    { t: 13.4, f: 'cortejo', who: 'D', n: [3, 4], y: 450 },
    // Fogem na frente da sombra do Diabrete (scenery.ts, de 13,7 a 18,7 s).
    { t: 15.4, f: 'debandada', who: 'D', n: [8, 10], y: MID },
    { t: 19.5, f: 'portao', who: 'V', n: [4, 4], y: MID },
    { t: 22.5, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 22.8, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 26.2, f: 'cortejo', who: 'V', n: [3, 3], y: MID },
  ],
  // "As Pipas": o papagaio de papel, do pequeno ao grande.
  skyroute: [
    { t: 5.5, f: 'pipa', who: 'V', n: [4, 5], y: MID },
    { t: 8.5, f: 'cortejo', who: 'V', n: [4, 5], y: 400 },
    { t: 10.8, f: 'lanca', who: 'D', n: [5, 5], y: 220 },
    { t: 12, f: 'atirador', who: 'A', n: [1, 1], y: 440 },
    // O vão de cima chega ao jogador na hora da corrente que sobe.
    { t: 13.4, f: 'portao', who: 'V', n: [4, 4], y: 233 },
    { t: 16.2, f: 'pipa', who: 'V', n: [4, 5], y: 200 },
    { t: 16.9, f: 'pipa', who: 'V', n: [4, 5], y: 430 },
    { t: 19.4, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 19.7, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 23.3, f: 'pipa', who: 'V', n: [5, 6], y: MID },
    { t: 26.5, f: 'pipao', who: 'V', n: [6, 8], y: MID, host: 'C', stay: 8 },
  ],
  // "O Olho da Tempestade": raios em 7,1 · 11,2 · 15 · 19,1 · 22,8 · 29,7 s (scenery.ts).
  stormflight: [
    // A lança passa onde cai o primeiro raio: ele também derruba a tropa.
    { t: 6.5, f: 'lanca', who: 'V', n: [5, 5], y: MID },
    { t: 8.2, f: 'mergulho', who: 'V', n: [2, 3], y: 110 },
    { t: 10, f: 'cortejo', who: 'D', n: [4, 5], y: 200 },
    { t: 12, f: 'atirador', who: 'A', n: [1, 1], y: 400 },
    { t: 13.8, f: 'tesoura', who: 'V', n: [6, 8], y: MID },
    { t: 17, f: 'mergulho', who: 'V', n: [3, 4], y: 110 },
    { t: 19.6, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 19.9, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 23.5, f: 'lanca', who: 'V', n: [5, 6], y: 200 },
    { t: 24.3, f: 'lanca', who: 'V', n: [5, 6], y: 430 },
    { t: 27, f: 'roda', who: 'V', n: [6, 8], y: MID, host: 'C' },
  ],
  // "A Revoada": a mais cheia.
  duskflight: [
    { t: 5, f: 'cortejo', who: 'V', n: [4, 4], y: 200 },
    { t: 5.6, f: 'cortejo', who: 'V', n: [4, 4], y: 430 },
    { t: 8, f: 'roda', who: 'D', n: [5, 6], y: MID },
    { t: 10.2, f: 'tesoura', who: 'V', n: [8, 8], y: MID },
    { t: 12.6, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 12.9, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 15, f: 'roda', who: 'V', n: [4, 4], y: 210, r: 75 },
    { t: 15.9, f: 'roda', who: 'V', n: [4, 4], y: 430, r: 75 },
    { t: 17.6, f: 'portao', who: 'V', n: [4, 4], y: 233 },
    { t: 19.5, f: 'tesoura', who: 'D', n: [6, 6], y: MID },
    // A revoada chega com atiradores na borda: aqui "a mais cheia" também é a que mais atira.
    { t: 20.5, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 20.8, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 23.2, f: 'revoada', who: 'V', n: [10, 10], y: MID },
    { t: 27.7, f: 'roda', who: 'V', n: [4, 4], y: MID, host: 'C' },
  ],
  // "A Corte do Rei": cerimônia, depois duelo.
  flight: [
    { t: 5, f: 'guarda', who: 'V', n: [6, 8], y: MID },
    { t: 8.5, f: 'roda', who: 'V', n: [5, 6], y: MID, host: 'A' },
    { t: 12, f: 'mergulho', who: 'V', n: [3, 4], y: 110 },
    { t: 14.5, f: 'tesoura', who: 'V', n: [8, 8], y: MID },
    { t: 17.5, f: 'atirador', who: 'A', n: [1, 1], y: 160 },
    { t: 17.8, f: 'atirador', who: 'A', n: [1, 1], y: 470 },
    { t: 18.6, f: 'cortejo', who: 'D', n: [3, 4], y: MID },
    { t: 21, f: 'portao', who: 'V', n: [4, 4], y: 233 },
    { t: 22.6, f: 'portao', who: 'V', n: [4, 4], y: 397 },
    { t: 25.2, f: 'roda', who: 'V', n: [4, 4], y: MID, host: 'C', stay: 9 },
    { t: 29.5, f: 'lanca', who: 'V', n: [5, 5], y: 180 },
    { t: 30.6, f: 'lanca', who: 'V', n: [5, 5], y: 450 },
    { t: 31.7, f: 'lanca', who: 'V', n: [5, 5], y: MID },
    { t: 35, f: 'atirador', who: 'C', n: [1, 1], y: 170, hp: [16, 6], stay: 8 },
    { t: 35.3, f: 'atirador', who: 'C', n: [1, 1], y: 460, hp: [16, 6], stay: 8 },
  ],
};

export const side = (pact: 'bat' | 'bee'): 0 | 1 => (pact === 'bat' ? 0 : 1);

/**
 * Vida: com o ferrão, um acerto derruba o voador; o "mais numerosos" vem da quantidade. O tiro triplo
 * do morcego limpava a tela na entrada: lá é o dobro (o grito ainda derruba os
 * pequenos), menos no 1º voo.
 */
export function troopHp(who: Troop, pact: 'bat' | 'bee', level = '', own?: [number, number]): number {
  if (own) return own[side(pact)];
  if (who === 'C') return [24, 8][side(pact)];
  return (who === 'A' ? 3 : 1) * (pact === 'bat' && level !== 'plane' ? 2 : 1);
}

/** Vida somada de uma onda (com o anfitrião). */
export function waveHp(w: Wave, pact: 'bat' | 'bee'): number {
  return w.n[side(pact)] * troopHp(w.who, pact, '', w.hp) + (w.host ? troopHp(w.host, pact) : 0);
}

/** Ponto do mundo (borda direita da tela) em que a onda entra: acompanha a rolagem e a música. */
export function waveAt(t: number, width: number, half: number): number {
  const flat = (width - 1280) / SCROLL; // duração com a tela deitada (s)
  return 2 * half + (width - 2 * half) * (t / flat);
}

/** Onde atiradores e capitães param, contado da borda direita (deitado, longe da lua). */
export const stopAt = (half: number): number => Math.min(360, half * 0.5625);
/** A que distância do jogador o mergulho para e avisa. */
export const diveAt = (half: number): number => Math.min(320, half * 0.6);

/** Em pé a tela mostra metade: a tropa vem mais devagar, para dar um tempo de leitura parecido. */
export const pace = (half: number): number => Math.max(0.6, Math.min(1, half / 640));

export type Path =
  | { k: 'reto'; vy?: number }
  | { k: 'seno'; amp: number; w: number }
  | { k: 'zigue' }
  | { k: 'cruza'; s: 1 | -1 }
  | { k: 'giro'; r: number; a: number }
  | { k: 'cauda'; i: number; gap: number }
  | { k: 'mergulho' }
  | { k: 'para'; amp: number; w: number; stay?: number };

export interface Member {
  who: Troop;
  /** Atraso (s) e ponto de entrada: x além da borda direita e altura. */
  delay: number;
  x: number;
  y: number;
  /** Velocidade horizontal na tela (px/s). */
  vx: number;
  path: Path;
  /** Acompanha o primeiro da lista (roda e cauda) enquanto ele viver. */
  hosted?: boolean;
}

/** Desvio em volta do ponto-guia no segundo t. */
export function sway(p: Path, t: number): { x: number; y: number } {
  if (p.k === 'reto') return { x: 0, y: (p.vy ?? 0) * t };
  if (p.k === 'seno' || p.k === 'para') return { x: 0, y: p.amp * Math.sin(p.w * t) };
  if (p.k === 'zigue') return { x: 0, y: 60 * (2 * Math.abs(((t * 1.2) % 2) - 1) - 1) };
  if (p.k === 'cruza') return { x: 0, y: p.s * 180 * Math.cos(2 * t) };
  if (p.k === 'giro') return { x: p.r * Math.cos(p.a + 2.4 * t), y: p.r * Math.sin(p.a + 2.4 * t) };
  if (p.k === 'cauda') return { x: 60 + p.i * p.gap, y: KITE.amp * Math.sin(KITE.w * (t - 0.16 * (p.i + 1))) };
  return { x: 0, y: 0 };
}
/** Balanço da Pipa Grande (a cauda repete o caminho da cabeça com atraso). */
const KITE = { amp: 110, w: 1.7 };

const EDGE = 60;
const list = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

/** Monta a formação: quem entra, quando, onde e por que caminho. */
export function members(w: Wave, pact: 'bat' | 'bee', half: number): Member[] {
  const n = w.n[side(pact)];
  const { who, y } = w;
  const v = pace(half);
  // O atraso cresce junto, para a fila manter o espaço entre um e outro.
  const one = (delay: number, x: number, y1: number, vx: number, path: Path): Member => ({ who, delay: delay / v, x: EDGE + x, y: y1, vx: (vx - SCROLL) * v, path });
  const host = (x: number, path: Path): Member[] => (w.host ? [{ who: w.host, delay: 0, x, y, vx: -370, path }] : []);
  switch (w.f) {
    case 'cortejo':
      return list(n, (i) => one(i * 0.28, 0, y, -200, who === 'D' ? { k: 'zigue' } : { k: 'seno', amp: 70, w: 3 }));
    case 'lanca': {
      // Ponta, depois um de cada lado; o sexto fica do lado do meio da tela.
      const s = y <= MID ? 1 : -1;
      return list(n, (i) => {
        const k = Math.ceil(i / 2);
        return one(0, k * 60, y + (i % 2 ? s : -s) * k * 60, -220, { k: 'reto' });
      });
    }
    case 'pipa':
      return list(n, (i) => one(i * 0.16, 0, y, -170, { k: 'seno', amp: 110, w: 2.2 }));
    case 'portao': {
      const rows = GATE_ROWS.filter((r) => Math.abs(r - y) > 60);
      return rows.map((r) => one(0, 0, r, -120, { k: 'reto' }));
    }
    case 'tesoura':
      return list(n, (i) => one(Math.floor(i / 2) * (90 / 340), 0, y, -190, { k: 'cruza', s: i % 2 ? 1 : -1 }));
    case 'roda': {
      const r = w.r ?? 95;
      return [...host(EDGE + r, { k: 'para', amp: 30, w: 2, stay: w.stay }), ...list(n, (i) => ({ ...one(0, r, y, -110, { k: 'giro', r, a: (i / n) * Math.PI * 2 }), hosted: !!w.host }))];
    }
    case 'pipao': {
      const gap = Math.max(26, Math.min(38, (stopAt(half) - 90) / n));
      return [...host(EDGE, { k: 'para', ...KITE }), ...list(n, (i) => ({ ...one(0, 0, y, -170, { k: 'cauda', i, gap }), hosted: true }))];
    }
    case 'mergulho':
      return list(n, (i) => one(i * 0.5, 0, y, -200, { k: 'mergulho' }));
    case 'atirador':
      return list(n, () => one(0, 0, y, -220, { k: 'para', amp: 30, w: 2, stay: w.stay }));
    case 'debandada':
      return list(n, (i) => one(i * 0.22, 0, y + ((i % 3) - 1) * 135, -300, { k: 'reto' }));
    case 'guarda':
      return list(n, (i) => one(Math.floor(i / 2) * 0.34, 0, i % 2 ? 500 : 130, -120, { k: 'reto' }));
    case 'revoada': {
      // Quatro linhas, uma por vez: desce, sobe, desce, sobe. A inclinação cabe na largura visível.
      const lines = [[110, 430], [520, 200], [200, 520], [430, 110]];
      return list(n, (i) => {
        const [a, b] = lines[Math.min(3, Math.floor(i / Math.ceil(n / 4)))];
        return one(i * 0.2, 0, a, -230, { k: 'reto', vy: ((b - a) * 380) / (2 * half) });
      });
    }
  }
}

/** Tiro: aviso, intervalo, salvas e leque de cada atirador. */
export function gunOf(who: Troop, pact: 'bat' | 'bee', level: string): { first: number; every: number; warn: number; fan: number[]; stay: number } | undefined {
  if (who === 'C') return { first: 1.8, every: 1.5, warn: 0.5, fan: [-0.25, 0, 0.25], stay: 12 };
  // 3 salvas (1,5 · 2,8 · 4,1 s) e vai embora: nunca se acumulam na borda.
  if (who === 'A') return { first: 1.5, every: 1.3, warn: 0.45, fan: level === 'plane' ? [0] : pact === 'bee' ? [-0.22, 0, 0.22] : [-0.18, 0, 0.18], stay: 4.4 };
  return undefined;
}
