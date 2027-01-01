/**
 * SHA-256 síncrono e pequeno. O resumo do estado usa o FNV (hash.ts), que é rápido mas fácil de forjar; a corrente dos
 * comandos e o compromisso da semente precisam de um que ninguém consiga inverter nem repetir de propósito. O
 * do navegador (crypto.subtle) é assíncrono e não serve no meio do passo do jogo.
 */
const K = new Uint32Array(64);
const H0 = new Uint32Array(8);
{
  // As constantes são as partes fracionárias das raízes dos primeiros primos.
  const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) >>> 0;
  let n = 0;
  for (let p = 2; n < 64; p++) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    if (!prime) continue;
    if (n < 8) H0[n] = frac(Math.sqrt(p));
    K[n++] = frac(Math.cbrt(p));
  }
}
const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256Bytes(data: Uint8Array): string {
  const len = data.length;
  const buf = new Uint8Array((((len + 8) >> 6) + 1) << 6);
  buf.set(data);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(len / 536870912));
  dv.setUint32(buf.length - 4, (len << 3) >>> 0);
  const h = Uint32Array.from(H0);
  const w = new Uint32Array(64);
  for (let o = 0; o < buf.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      w[i] = w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10));
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => (h[i] += v));
  }
  return Array.from(h, (v) => v.toString(16).padStart(8, '0')).join('');
}

export const sha256 = (text: string): string => sha256Bytes(new TextEncoder().encode(text));
