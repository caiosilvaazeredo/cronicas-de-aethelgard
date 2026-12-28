import type Phaser from 'phaser';
import { Px } from '../../ui/pixelart';

/**
 * Rei das Abelhas, desenhado por código (sem coroa: a realeza vem da massa e da armadura).
 *
 * Silhueta de zangão-general: quatro asas em leque, gola de pelo, placas de favo no ombro,
 * abdome grande de listras largas curvado por baixo e ferrão-lança apontado para a frente.
 * Nada de sombra de chão no quadro. O corpo é descrito por pontos (`Pose`); cada animação só
 * mistura poses, e o contorno e a luz são refeitos na posição nova (pixel sempre inteiro, sem
 * girar imagem pronta). Folhas de 192 px por quadro, bicho virado para a direita, na mesma
 * grade de pixel dos sprites originais.
 */

const Q = 192;
const INK = 0x1d1a2b;
type P = [number, number];
/** Luz, base, sombra. */
type Tons = [number, number, number];

const AMBAR: Tons = [0xffe27a, 0xffb52e, 0xc8701e];
const VINHO: Tons = [0x8a3464, 0x642450, 0x47203c];
const PELO: Tons = [0xfff6e0, 0xf0d4a0, 0xb8875c];
const OURO: Tons = [0xffe27a, 0xd8a530, 0x8a5a1a];
const OSSO: Tons = [0xfff4dc, 0xd8c4a4, 0x94786a];
const CARMIM: Tons = [0xf05a5a, 0xd42a3c, 0x7a1226];
const ASA: Tons = [0xfff1d8, 0xffcf94, 0xc87a3a];
const ASA_FUNDO: Tons = [0xf0c890, 0xd89a5c, 0x9a5a34];
/** Bolsa de mel, do repouso ao clarão do aviso. */
const MEL: Tons[] = [
  [0xffe27a, 0xffa62a, 0xb8601a],
  [0xfff1a8, 0xffc23a, 0xd8862a],
  [0xffffff, 0xfff1a8, 0xffc23a],
];

type Olho = 'bravo' | 'dor' | 'tonto';

interface Pose {
  /** Centro e inclinação (graus) da cabeça; a gola, os olhos e as antenas vão junto. */
  cab: P;
  ang: number;
  torax: P;
  /** Curva do abdome (cúbica) e grossura. */
  ab: [P, P, P, P];
  gordo: number;
  /** Ferrão: meio da curva e ponta. */
  fer: [P, P];
  /** Ângulo (graus) e comprimento das quatro asas: fundo/frente do par de cima, fundo/frente do de baixo. */
  asas: [number, number, number, number];
  asaL: number;
  /** Abertura das mandíbulas (px). */
  mand: number;
  /** Antenas: quanto caem (0 em pé, 1 murchas). */
  murcha: number;
  /** Pernas: quanto vão para trás (px). */
  perna: number;
}

const PARADO: Pose = {
  cab: [126, 80],
  ang: 0,
  torax: [80, 82],
  ab: [[70, 90], [26, 88], [16, 135], [66, 136]],
  gordo: 1,
  fer: [[96, 147], [134, 135]],
  asas: [-74, -112, -146, -176],
  asaL: 0.95,
  mand: 0,
  murcha: 0,
  perna: 0,
};
/** Aviso: recolhido como mola, peito para fora, asas armadas, mandíbulas abertas. */
const ARMADO: Pose = {
  cab: [114, 70],
  ang: -17,
  torax: [74, 80],
  ab: [[68, 90], [24, 96], [28, 145], [76, 138]],
  gordo: 1.06,
  fer: [[106, 146], [140, 121]],
  asas: [-60, -106, -142, -172],
  asaL: 0.92,
  mand: 9,
  murcha: 0,
  perna: 4,
};
/** Mergulho: corpo deitado para trás, abdome e lança na frente, asas varridas. */
const MERGULHO: Pose = {
  cab: [98, 58],
  ang: 10,
  torax: [58, 78],
  ab: [[62, 88], [58, 128], [98, 140], [126, 118]],
  gordo: 0.94,
  fer: [[154, 104], [183, 102]],
  asas: [-112, -134, -158, 178],
  asaL: 0.74,
  mand: 3,
  murcha: 0.35,
  perna: -6,
};
const TONTO: Pose = {
  cab: [122, 90],
  ang: 14,
  torax: [80, 84],
  ab: [[72, 92], [34, 96], [22, 140], [54, 152]],
  gordo: 0.98,
  fer: [[74, 166], [96, 168]],
  asas: [-96, -140, 172, 158],
  asaL: 0.86,
  mand: 3,
  murcha: 1,
  perna: 3,
};
const DOR: Pose = {
  cab: [114, 78],
  ang: -16,
  torax: [74, 86],
  ab: [[70, 94], [36, 104], [36, 146], [82, 146]],
  gordo: 0.96,
  fer: [[106, 150], [130, 134]],
  asas: [-58, -96, -130, -160],
  asaL: 0.92,
  mand: 7,
  murcha: 0.7,
  perna: 7,
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixP = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** Ângulos perto de ±180 giram pelo caminho curto. */
const mixA = (a: number, b: number, t: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;

function entre(a: Pose, b: Pose, t: number): Pose {
  return {
    cab: mixP(a.cab, b.cab, t),
    ang: mix(a.ang, b.ang, t),
    torax: mixP(a.torax, b.torax, t),
    ab: a.ab.map((p, i) => mixP(p, b.ab[i], t)) as Pose['ab'],
    gordo: mix(a.gordo, b.gordo, t),
    fer: [mixP(a.fer[0], b.fer[0], t), mixP(a.fer[1], b.fer[1], t)],
    asas: a.asas.map((x, i) => mixA(x, b.asas[i], t)) as Pose['asas'],
    asaL: mix(a.asaL, b.asaL, t),
    mand: mix(a.mand, b.mand, t),
    murcha: mix(a.murcha, b.murcha, t),
    perna: mix(a.perna, b.perna, t),
  };
}

/** Desloca o corpo inteiro; `cauda` atrasa o abdome e o ferrão (peso). */
function anda(p: Pose, dx: number, dy: number, cauda = 0): Pose {
  const m = (q: P, k = 0): P => [q[0] + dx, q[1] + dy + cauda * k];
  return { ...p, cab: m(p.cab), torax: m(p.torax), ab: [m(p.ab[0]), m(p.ab[1], 0.5), m(p.ab[2], 1), m(p.ab[3], 1)], fer: [m(p.fer[0], 1), m(p.fer[1], 1)] };
}

/** Bate as asas: `f` de -1 (embaixo) a 1 (em cima); os pares não batem juntos. */
function bate(p: Pose, f: number, amp = 11): Pose {
  const a = p.asas;
  return { ...p, asas: [a[0] + f * amp, a[1] + f * amp * 0.8, a[2] - f * amp * 0.8, a[3] - f * amp], asaL: p.asaL * (1 - 0.06 * (1 - f)) };
}

const cub = (c: [P, P, P, P], t: number): P => {
  const u = 1 - t;
  const f = (i: 0 | 1) => u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i];
  return [f(0), f(1)];
};
const quad = (a: P, b: P, c: P, t: number): P => mixP(mixP(a, b, t), mixP(b, c, t), t);

/** Sorteio fixo por posição (as falhas do pelo não tremem de um quadro para o outro). */
const ruido = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Tom pela direção da superfície: luz de cima à esquerda, em degraus. */
const tom = (nx: number, ny: number, t: Tons, vies = 0) => {
  const l = -(nx * 0.5 + ny * 0.86) + vies;
  return l > 0.42 ? t[0] : l > -0.34 ? t[1] : t[2];
};

/**
 * Peça a peça: desenha num rascunho, contorna e cola por cima do quadro. Só mexe na caixa
 * usada pela peça (no celular, varrer o quadro inteiro a cada peça pesaria).
 */
class Mesa {
  private readonly r = new Px(Q, Q);
  private x0 = Q;
  private y0 = Q;
  private x1 = -1;
  private y1 = -1;
  constructor(readonly out: Px) {}

  p(x: number, y: number, c: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= Q || y >= Q) return;
    this.r.data[y * Q + x] = c;
    if (x < this.x0) this.x0 = x;
    if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
  }
  tem(x: number, y: number): boolean {
    return this.r.get(Math.round(x), Math.round(y)) !== -1;
  }
  /** Pinta só por cima do que já existe no rascunho. */
  sobre(x: number, y: number, c: number): void {
    if (this.tem(x, y)) this.p(x, y, c);
  }

  elipse(cx: number, cy: number, rx: number, ry: number, cor: (nx: number, ny: number, x: number, y: number) => number): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.04) this.p(x, y, cor(nx, ny, x, y));
      }
  }

  poli(v: P[], cor: (x: number, y: number) => number): void {
    const ys = v.map((q) => q[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(Q - 1, Math.max(...ys)); y++) {
      const c: number[] = [];
      for (let i = 0; i < v.length; i++) {
        const a = v[i];
        const b = v[(i + 1) % v.length];
        if (a[1] <= y + 0.01 !== b[1] <= y + 0.01) c.push(a[0] + ((y + 0.01 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      c.sort((a, b) => a - b);
      for (let i = 0; i + 1 < c.length; i += 2) for (let x = Math.round(c[i]); x <= Math.round(c[i + 1]); x++) this.p(x, y, cor(x, y));
    }
  }

  /** Tubo que afina ao longo de uma curva (antenas, pernas, mandíbulas, ferrão). */
  tubo(f: (t: number) => P, r: (t: number) => number, cor: (t: number, lado: number) => number, passos = 28): void {
    for (let i = 0; i <= passos; i++) {
      const t = i / passos;
      const [cx, cy] = f(t);
      const k = r(t);
      // Ponta fina: bloco de 2 px (um disco menor que isso sai pontilhado).
      if (k < 1.3) for (let j = 0; j < 4; j++) this.p(Math.floor(cx) + (j & 1), Math.floor(cy) + (j >> 1), cor(t, j >> 1 ? 0.6 : -0.6));
      else this.elipse(cx, cy, k, k, (nx, ny) => cor(t, nx * 0.5 + ny * 0.86));
    }
  }

  /** Contorna (`borda` px) e cola no quadro. */
  cola(borda = 2): void {
    if (this.x1 < 0) return;
    const d = this.r.data;
    for (let k = 0; k < borda; k++) {
      this.x0 = Math.max(0, this.x0 - 1);
      this.y0 = Math.max(0, this.y0 - 1);
      this.x1 = Math.min(Q - 1, this.x1 + 1);
      this.y1 = Math.min(Q - 1, this.y1 + 1);
      const add: number[] = [];
      for (let y = this.y0; y <= this.y1; y++)
        for (let x = this.x0; x <= this.x1; x++) {
          const i = y * Q + x;
          if (d[i] !== -1) continue;
          if ((x > 0 && d[i - 1] !== -1) || (x < Q - 1 && d[i + 1] !== -1) || (y > 0 && d[i - Q] !== -1) || (y < Q - 1 && d[i + Q] !== -1)) add.push(i);
        }
      for (const i of add) d[i] = INK;
    }
    const o = this.out.data;
    for (let y = this.y0; y <= this.y1; y++)
      for (let x = this.x0; x <= this.x1; x++) {
        const i = y * Q + x;
        if (d[i] !== -1) o[i] = d[i];
        d[i] = -1;
      }
    this.x0 = this.y0 = Q;
    this.x1 = this.y1 = -1;
  }
}

/**
 * Asa de inseto: nervura grossa na beira da frente, duas nervuras compridas e travessas que
 * formam células; o lado de trás termina em poucos bicos.
 */
function asa(m: Mesa, raiz: P, graus: number, L: number, W: number, t: Tons): void {
  const a = (graus * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  // A frente da asa é o lado de cima; nas asas viradas para a esquerda isso é v > 0.
  const px = Math.abs(s) * W * 1.4 + 1;
  const py = Math.abs(c) * W * 1.4 + 1;
  const [ex, ey] = [raiz[0] + c * L, raiz[1] + s * L];
  for (let y = Math.floor(Math.min(raiz[1], ey) - py); y <= Math.max(raiz[1], ey) + py; y++)
    for (let x = Math.floor(Math.min(raiz[0], ex) - px); x <= Math.max(raiz[0], ex) + px; x++) {
      const dx = x - raiz[0];
      const dy = y - raiz[1];
      const u = (dx * c + dy * s) / L;
      if (u < 0 || u > 1) continue;
      const v = -dx * s + dy * c;
      // Fina na raiz, larga perto da ponta (remo), fechando em bico curvo para trás.
      const cheio = Math.min(1, 0.22 + u * 1.25) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 5)));
      const bico = u > 0.35 ? ((u * 3.4) % 1) * 5 * (1 - u * 0.4) : 0;
      const tras = W * 1.25 * cheio - bico;
      const frente = W * 0.55 * cheio;
      if (v < -tras || v > frente) continue;
      const k = v / W;
      // Duas nervuras compridas e duas travessas (poucas linhas: de longe tem de ler como asa).
      const nerv = (Math.abs(k + 0.05 + u * 0.55) < 0.06 && u > 0.12) || (k < -0.05 - u * 0.55 && Math.abs(u + k * 0.12 - 0.5) < 0.016) || (k > -0.05 - u * 0.55 && Math.abs(u - k * 0.1 - 0.7) < 0.016);
      const beira = v > frente - 3;
      m.p(x, y, beira ? (v > frente - 1.2 ? t[0] : t[2]) : nerv ? t[2] : v < -tras + 2.4 || u > 0.94 ? t[0] : u > 0.55 && k > -0.7 ? t[0] : t[1]);
    }
  m.cola(2);
}

/** Favo da armadura: aro de ouro chanfrado e furo hexagonal com mel no fundo. */
function favo(m: Mesa, cx: number, cy: number, r: number): void {
  const hex = (k: number): P[] => Array.from({ length: 6 }, (_, i): P => [cx + Math.cos((i * Math.PI) / 3) * k, cy + Math.sin((i * Math.PI) / 3) * k]);
  m.poli(hex(r), (x, y) => {
    const l = (y - cy) * 0.86 + (x - cx) * 0.5;
    return l < -r * 0.3 ? OURO[0] : l > r * 0.42 ? OURO[2] : OURO[1];
  });
  m.poli(hex(r * 0.5), (_, y) => (y < cy ? 0x4a2410 : 0xb8601a));
  m.cola(1);
}

export interface QuadroRei {
  pose: Pose;
  olho?: Olho;
  /** Brilho da bolsa de mel (0 a 2). */
  brilho?: 0 | 1 | 2;
  /** Fase das estrelas em volta da cabeça (tonto). */
  estrelas?: number;
}

/** Desenha um quadro inteiro do Rei (de trás para a frente). */
export function desenhaRei({ pose: p, olho = 'bravo', brilho = 0, estrelas }: QuadroRei): Px {
  const out = new Px(Q, Q);
  const m = new Mesa(out);
  const [tx, ty] = p.torax;
  const ra = (p.ang * Math.PI) / 180;
  /** Ponto preso à cabeça (gira com ela). */
  const cb = (x: number, y: number): P => [p.cab[0] + x * Math.cos(ra) - y * Math.sin(ra), p.cab[1] + x * Math.sin(ra) + y * Math.cos(ra)];

  const estrela = (i: number) => {
    const a = ((estrelas! + i / 3) % 1) * Math.PI * 2;
    const [ex, ey] = [p.cab[0] - 2 + Math.cos(a) * 38, p.cab[1] - 36 + Math.sin(a) * 9];
    m.poli([[ex, ey - 8], [ex + 2.5, ey - 2.5], [ex + 8, ey], [ex + 2.5, ey + 2.5], [ex, ey + 8], [ex - 2.5, ey + 2.5], [ex - 8, ey], [ex - 2.5, ey - 2.5]], (x, y) => (y - ey + x - ex < 1 ? 0xfff1a8 : 0xffc23a));
    m.cola(1);
  };
  const atras = (i: number) => Math.sin(((estrelas! + i / 3) % 1) * Math.PI * 2) < 0;
  if (estrelas !== undefined) for (let i = 0; i < 3; i++) if (atras(i)) estrela(i);

  // Asas: o par do fundo mais escuro.
  const raiz: P = [tx - 8, ty - 14];
  asa(m, [raiz[0] + 6, raiz[1]], p.asas[0], 62 * p.asaL, 13, ASA_FUNDO);
  asa(m, [raiz[0], raiz[1] + 2], p.asas[2], 66 * p.asaL, 13, ASA_FUNDO);
  asa(m, [raiz[0] + 2, raiz[1]], p.asas[1], 70 * p.asaL, 16, ASA);
  asa(m, [raiz[0] - 1, raiz[1] + 5], p.asas[3], 62 * p.asaL, 14, ASA);

  // Ferrão-lança: três farpas, ponta em brasa e anel de ouro na base.
  const base = p.ab[3];
  const fer = (t: number) => quad(base, p.fer[0], p.fer[1], t);
  m.tubo(fer, (t) => 7.6 * (1 - t) + 0.8, (t, l) => (t > 0.8 ? (l < 0 ? 0xff8a7a : 0xe0403c) : l < -0.3 ? OSSO[0] : l < 0.35 ? OSSO[1] : OSSO[2]), 40);
  for (const t of [0.38, 0.58, 0.76]) {
    const a = fer(t);
    const b = fer(t + 0.05);
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    const g = 7 * (1 - t) + 7;
    m.poli([[a[0] + ux * 4, a[1] + uy * 4], [a[0] - ux * 8 - uy * g, a[1] - uy * 8 + ux * g], [a[0] - ux * 4, a[1] - uy * 4]], () => OSSO[2]);
  }
  m.cola(2);

  // Abdome: listras largas de âmbar e vinho, com a beira de pelo falhada.
  const N = 26;
  const pts = Array.from({ length: N + 1 }, (_, i) => cub(p.ab, i / N));
  const raio = (t: number) => p.gordo * (t < 0.4 ? mix(19, 25, t / 0.4) : mix(25, 7, Math.pow((t - 0.4) / 0.6, 1.25)));
  const rs = pts.map((_, i) => raio(i / N));
  const bx = pts.map((q) => q[0]);
  const by = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...by) - 28); y <= Math.max(...by) + 28; y++)
    for (let x = Math.floor(Math.min(...bx) - 28); x <= Math.max(...bx) + 28; x++) {
      let melhor = 9;
      let k = 0;
      for (let i = 0; i <= N; i++) {
        const ex = x - pts[i][0];
        const ey = y - pts[i][1];
        const d = (ex * ex + ey * ey) / (rs[i] * rs[i]);
        if (d < melhor) {
          melhor = d;
          k = i;
        }
      }
      if (melhor > 1.02) continue;
      const r = rs[k];
      const nx = (x - pts[k][0]) / r;
      const ny = (y - pts[k][1]) / r;
      // Posição ao longo do corpo, arqueada (volume) e com dentes de pelo na divisa.
      const q = pts[Math.min(N, k + 1)];
      const o = pts[Math.max(0, k - 1)];
      const n = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
      const lado = (nx * -(q[1] - o[1]) + ny * (q[0] - o[0])) / n;
      const dente = Math.abs((((lado + 1) * 3.5) % 1) - 0.5) * 0.09;
      const passo = ((x - pts[k][0]) * (q[0] - o[0]) + (y - pts[k][1]) * (q[1] - o[1])) / (n * n * (N / (Math.min(N, k + 1) - Math.max(0, k - 1))));
      const t = k / N + Math.max(-1.5 / N, Math.min(1.5 / N, passo)) + 0.07 * (1 - lado * lado) + dente;
      const f = (t * 5.2) % 2;
      const ambar = f >= 1;
      const div = f % 1 < 0.13;
      m.p(x, y, div ? INK : tom(nx, ny, ambar ? AMBAR : VINHO, -0.02));
    }
  m.cola(2);
  // Anel de ouro que prende o ferrão (faixa atravessada).
  {
    const [a, b] = [cub(p.ab, 0.93), fer(0.12)];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    const g = 11;
    const c: P = [base[0] + ux, base[1] + uy];
    m.poli([[c[0] - ux * 4 - uy * g, c[1] - uy * 4 + ux * g], [c[0] + ux * 4 - uy * (g - 1), c[1] + uy * 4 + ux * (g - 1)], [c[0] + ux * 4 + uy * (g - 1), c[1] + uy * 4 - ux * (g - 1)], [c[0] - ux * 4 + uy * g, c[1] - uy * 4 - ux * g]], (x, y) => {
      const v = (-(x - c[0]) * uy + (y - c[1]) * ux) / g;
      return v < -0.35 ? OURO[0] : v < 0.4 ? OURO[1] : OURO[2];
    });
    m.cola(2);
  }

  // Pernas de trás (vinho, dobradas, com garra de osso).
  const perna = (x: number, y: number, k: number, t: Tons) => {
    const a: P = [tx + x, ty + y];
    const j: P = [tx + x + 13 - p.perna * 0.6, ty + y + 9 + k];
    const c: P = [tx + x + 6 - p.perna, ty + y + 23 + k];
    m.tubo((q) => (q < 0.5 ? mixP(a, j, q * 2) : mixP(j, c, q * 2 - 1)), (q) => mix(4, 2, q), (q, l) => (q > 0.86 ? OSSO[0] : l < -0.2 ? t[0] : t[1]), 22);
    m.cola(2);
  };
  perna(33, 13, 3, VINHO);

  // Tórax e ombreira de favos.
  m.elipse(tx, ty, 24, 22, (nx, ny, x) => tom(nx, ny, VINHO, ruido(x) * 0.16));
  m.cola(2);
  // Bolsa de mel no ventre: é ela que acende no aviso.
  const mel = MEL[brilho];
  const [mx, my] = [tx + 8, ty + 32];
  m.elipse(mx, my, 12 + brilho, 13 + brilho, (nx, ny) => tom(nx, ny, mel, 0.05));
  m.elipse(mx - 4, my + 1, 3, 3.5, () => (brilho ? 0xffffff : 0xfff7dc));
  m.elipse(mx + 5, my + 6, 1.5, 1.5, () => mel[0]);
  m.cola(2);
  perna(21, 17, 6, VINHO);
  for (const [hx, hy] of [[-31, 7], [-31, 22], [-19, -1], [-19, 14], [-7, -8], [-7, 7], [-7, 22]]) favo(m, tx + hx, ty + hy, 8.4);

  // Gola de pelo: duas voltas de tufos penteados para trás.
  const gola = cb(-13, 1);
  const volta = (r0: number, r1: number, n: number, giro: number, t: Tons, borda: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + giro) / n) * Math.PI * 2 + ra;
      const l = r1 + ruido(i + giro * 31) * 6 + (Math.cos(a) < 0 ? 4 : 0);
      const w = (Math.PI / n) * 1.5;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      m.poli(
        [
          [gola[0] + Math.cos(a - w) * r0, gola[1] + Math.sin(a - w) * r0],
          [gola[0] + c * l - 4, gola[1] + s * l + 2],
          [gola[0] + Math.cos(a + w) * r0, gola[1] + Math.sin(a + w) * r0],
        ],
        (x, y) => tom((x - gola[0]) / l, (y - gola[1]) / l, t, ruido(i * 7 + giro) * 0.3 - 0.1),
      );
    }
    m.elipse(gola[0], gola[1], r0 + 1, r0 + 1, (nx, ny) => tom(nx, ny, t));
    m.cola(borda);
  };
  volta(25, 34, 15, 0, [PELO[1], 0xd8b080, PELO[2]], 2);
  volta(21, 28, 13, 0.5, PELO, 1);

  // Antenas em lâmina.
  const antena = (x: number, ax: number, ay: number) => {
    const a = cb(x, -17);
    const f = p.murcha;
    const c = cb(x + ax * 0.2, -17 - ay * mix(1.1, 0.7, f));
    const e = cb(x + ax, -17 - ay * mix(0.8, -0.35, f));
    m.tubo((t) => quad(a, c, e, t), (t) => (t > 0.62 ? 1.4 + Math.sin(((t - 0.62) / 0.38) * Math.PI) * 3.4 : 1.4), (t, l) => (t > 0.62 ? (l < 0 ? 0xffb52e : 0xe06a2a) : VINHO[0]), 40);
    m.cola(2);
  };
  antena(12, 38, 22);
  antena(-2, 30, 42);

  // Mandíbula do fundo, cabeça, mandíbula da frente.
  const mandibula = (x: number, y: number, k: number) => {
    const g = p.mand * k;
    // Gancho: sai para a frente e fecha para baixo e para dentro, com um dente no meio.
    const [a, b, c, e] = [cb(x, y), cb(x + 14 + g, y - 2 + g * 0.3), cb(x + 17 + g * 1.2, y + 12 + g * 0.4), cb(x + 5 + g * 1.5, y + 15 + g * 0.5)];
    m.tubo((t) => cub([a, b, c, e], t), (t) => 4.4 * Math.pow(1 - t, 0.7) + 0.7, (t, l) => (t < 0.3 ? VINHO[l < 0 ? 0 : 1] : l < -0.1 ? OSSO[0] : l < 0.6 ? OSSO[1] : OSSO[2]), 30);
    const d = cub([a, b, c, e], 0.5);
    m.elipse(d[0] - 3, d[1] + 2, 1.6, 1.6, () => OSSO[1]);
    m.cola(2);
  };
  mandibula(20, 8, 0.7);
  const [cx, cy] = p.cab;
  m.elipse(cx, cy, 25, 21, (nx, ny, x, y) => tom(nx, ny, AMBAR, ruido(x + y * 3) * 0.12));
  // Focinho: cunha para a frente e para baixo.
  {
    const v = [cb(4, -8), cb(26, -4), cb(28, 9), cb(17, 22), cb(-4, 20)];
    m.poli(v, (x, y) => tom((x - cx) / 27, (y - cy) / 22, AMBAR));
  }
  m.cola(2);

  // Olhos.
  const vista = (ox: number, oy: number, rx: number, ry: number) => {
    const [ex, ey] = cb(ox, oy);
    if (olho === 'dor') {
      // Apertado: um ">" grosso.
      m.tubo((t) => (t < 0.5 ? mixP([ex - rx * 0.7, ey - ry * 0.6], [ex + rx * 0.6, ey], t * 2) : mixP([ex + rx * 0.6, ey], [ex - rx * 0.7, ey + ry * 0.6], t * 2 - 1)), () => 1.6, () => INK, 20);
      m.cola(0);
      return;
    }
    m.elipse(ex, ey, rx, ry, (nx, ny) => (nx * nx + ny * ny > 0.72 ? CARMIM[2] : tom(nx, ny, CARMIM, -0.12)));
    if (olho === 'tonto') {
      m.elipse(ex, ey, rx, ry, () => 0xfff4dc);
      for (let t = 0; t < 1; t += 0.012) {
        const a = t * Math.PI * 4.6 + (estrelas ?? 0) * Math.PI * 2;
        m.sobre(ex + Math.cos(a) * t * rx * 0.92, ey + Math.sin(a) * t * ry * 0.92, CARMIM[2]);
        m.sobre(ex + 1 + Math.cos(a) * t * rx * 0.92, ey + Math.sin(a) * t * ry * 0.92, CARMIM[2]);
      }
    } else {
      m.elipse(ex + rx * 0.25, ey + 1, Math.max(1.5, rx * 0.26), Math.max(1.5, ry * 0.26), () => 0xffd0c0);
      m.sobre(ex - rx * 0.4, ey + ry * 0.45, CARMIM[0]);
      m.sobre(ex - rx * 0.4 + 1, ey + ry * 0.45, CARMIM[0]);
    }
    m.cola(2);
  };
  vista(-3, 2, 12, 12);
  vista(21, -3, 6, 8);

  // Sobrancelha-carapaça: um V pesado sobre os dois olhos.
  if (olho !== 'tonto') {
    const cai = olho === 'dor' ? -3 : 0;
    const v = [cb(-20, -16), cb(-6, -20), cb(12, -14), cb(26, -17), cb(30, -11), cb(15, 4 + cai), cb(4, -4 + cai), cb(-15, -8)];
    m.poli(v, (x, y) => {
      const lx = (x - cx) * Math.cos(ra) + (y - cy) * Math.sin(ra);
      const ly = -(x - cx) * Math.sin(ra) + (y - cy) * Math.cos(ra);
      return ly < -14 + Math.abs(lx - 12) * 0.05 ? VINHO[0] : ly > -5 ? VINHO[2] : VINHO[1];
    });
    m.cola(2);
  }
  mandibula(7, 15, 1);

  if (estrelas !== undefined) for (let i = 0; i < 3; i++) if (!atras(i)) estrela(i);
  return out;
}

const onda = (i: number, n: number, voltas = 1) => Math.sin((i / n) * Math.PI * 2 * voltas);
const serie = (n: number, f: (i: number) => QuadroRei) => Array.from({ length: n }, (_, i) => f(i));

/** Respiração: gordura do abdome, cabeça e cauda fora de compasso. */
function respira(p: Pose, i: number, n: number, amp = 1): Pose {
  const o = onda(i, n);
  const q = anda({ ...p, gordo: p.gordo * (1 + 0.035 * amp * o) }, 0, o * 1.6 * amp, onda(i - 1.5, n) * 2 * amp);
  return { ...q, cab: [q.cab[0], q.cab[1] + onda(i - 1, n) * 1 * amp], perna: q.perna + onda(i - 2, n) * 1.5 };
}

export interface FolhaRei {
  n: number;
  fps: number;
  repete: number;
  quadros: () => QuadroRei[];
}

/** Investida do golpe no chão (aliado do final): arma, ferroa e volta. */
const GOLPE: Array<[Pose, number, number]> = [
  [entre(PARADO, ARMADO, 0.5), -2, 1],
  [ARMADO, -4, 0],
  [ARMADO, -5, 1],
  [entre(ARMADO, MERGULHO, 0.35), -3, 0],
  [entre(ARMADO, MERGULHO, 0.8), 0, 0],
  [MERGULHO, 2, 0],
  [MERGULHO, 3, 1],
  [MERGULHO, 2, 0],
  [entre(MERGULHO, PARADO, 0.3), 0, 0],
  [entre(MERGULHO, PARADO, 0.65), 0, 0],
  [entre(MERGULHO, PARADO, 0.9), 0, 0],
];

/**
 * As folhas do Rei. idle/run/attack têm os mesmos quadros e velocidade da abelha comum (o
 * aliado do final reaproveita as medidas dela); as outras são da luta no voo.
 */
export const FOLHAS_REI: Record<string, FolhaRei> = {
  idle: { n: 8, fps: 12, repete: -1, quadros: () => serie(8, (i) => ({ pose: bate(respira(PARADO, i, 8), onda(i, 8, 2)) })) },
  run: { n: 4, fps: 14, repete: -1, quadros: () => serie(4, (i) => ({ pose: bate(respira(entre(PARADO, MERGULHO, 0.22), i, 4, 0.7), onda(i + 0.5, 4)) })) },
  attack: { n: 11, fps: 18, repete: 0, quadros: () => serie(11, (i) => ({ pose: bate(anda(GOLPE[i][0], GOLPE[i][1], 0), i % 2 ? 0.7 : -0.7, 7), brilho: GOLPE[i][2] as 0 | 1 })) },
  aim: {
    n: 4,
    fps: 14,
    repete: -1,
    quadros: () => serie(4, (i) => ({ pose: bate({ ...anda(ARMADO, i % 2, 0), mand: ARMADO.mand + (i % 2) * 2 }, onda(i + 0.5, 4), 8), brilho: ([1, 2, 2, 1] as const)[i] })),
  },
  dive: { n: 4, fps: 18, repete: -1, quadros: () => serie(4, (i) => ({ pose: bate(anda(MERGULHO, 0, i % 2, i % 2), onda(i + 0.5, 4), 7) })) },
  dizzy: {
    n: 8,
    fps: 10,
    repete: -1,
    quadros: () =>
      serie(8, (i) => {
        const o = onda(i, 8);
        const p = anda(TONTO, o * 2, Math.abs(o) * 1.5, onda(i - 2, 8) * 2);
        return { pose: bate({ ...p, ang: TONTO.ang + o * 8, cab: [p.cab[0] + o * 3, p.cab[1]] }, onda(i, 8, 2), 6), olho: 'tonto' as const, estrelas: i / 8 / 1 };
      }),
  },
  hurt: {
    n: 3,
    fps: 14,
    repete: 0,
    quadros: () => [DOR, anda(DOR, -2, 1, 2), entre(DOR, PARADO, 0.45)].map((p, i) => ({ pose: bate(p, i === 1 ? -1 : 0.5, 8), olho: 'dor' as const })),
  },
};

/** Uma folha pronta para o jogo: quadros lado a lado, já com os números de quadro. */
export function folhaRei(scene: Phaser.Scene, parte: string): void {
  const f = FOLHAS_REI[parte];
  const key = `king_bee_${parte}`;
  const c = document.createElement('canvas');
  c.width = Q * f.n;
  c.height = Q;
  const ctx = c.getContext('2d')!;
  f.quadros().forEach((q, i) => {
    const d = desenhaRei(q).data;
    const img = ctx.createImageData(Q, Q);
    const o = new Uint32Array(img.data.buffer);
    for (let k = 0; k < d.length; k++) if (d[k] !== -1) o[k] = (0xff000000 | ((d[k] & 255) << 16) | (d[k] & 0xff00) | (d[k] >> 16)) >>> 0;
    ctx.putImageData(img, i * Q, 0);
  });
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addSpriteSheet(key, c as unknown as HTMLImageElement, { frameWidth: Q, frameHeight: Q });
}
