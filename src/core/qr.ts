// A QR code as SVG, made on the server with no dependency (design/22 A14: the second-factor setup said "scan this" and showed text).
// Byte mode, error correction level M, the smallest version that fits, the mask with the lowest penalty: ISO/IEC 18004, after Project
// Nayuki's reference generator (MIT). Only what an otpauth:// address needs; nothing here is secret-specific.

const ECC_PER_BLOCK_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const BLOCKS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
const FORMAT_M = 0; // level M's two format bits

type Grid = { size: number; dark: boolean[][]; fixed: boolean[][] };

function rawModules(ver: number): number {
  let n = (16 * ver + 128) * ver + 64;
  if (ver >= 2) { const a = Math.floor(ver / 7) + 2; n -= (25 * a - 10) * a - 55; if (ver >= 7) n -= 36; }
  return n;
}
const dataCodewords = (ver: number) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK_M[ver]! * BLOCKS_M[ver]!;

function gfMul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
  return z & 0xff;
}
function rsDivisor(degree: number): number[] {
  const r = new Array<number>(degree).fill(0);
  r[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j]!, root); if (j + 1 < r.length) r[j]! ^= r[j + 1]!; }
    root = gfMul(root, 0x02);
  }
  return r;
}
function rsRemainder(data: number[], div: number[]): number[] {
  const r = new Array<number>(div.length).fill(0);
  for (const b of data) {
    const f = b ^ r.shift()!;
    r.push(0);
    div.forEach((c, i) => { r[i]! ^= gfMul(c, f); });
  }
  return r;
}

/** The codewords for `bytes` at version `ver`: mode, count, data, terminator, padding, then the error correction interleaved. */
function codewords(bytes: Uint8Array, ver: number): number[] {
  const bits: number[] = [];
  const put = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(0x4, 4);
  put(bytes.length, ver <= 9 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const cap = dataCodewords(ver) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  const blocks = BLOCKS_M[ver]!, eccLen = ECC_PER_BLOCK_M[ver]!, raw = Math.floor(rawModules(ver) / 8);
  const short = blocks - (raw % blocks), shortLen = Math.floor(raw / blocks);
  const div = rsDivisor(eccLen);
  const out: number[][] = [];
  for (let i = 0, k = 0; i < blocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < short ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, div);
    if (i < short) dat.push(0);
    out.push([...dat, ...ecc]);
  }
  const result: number[] = [];
  for (let i = 0; i < out[0]!.length; i++) out.forEach((b, j) => { if (i !== shortLen - eccLen || j >= short) result.push(b[i]!); });
  return result;
}

function alignmentPositions(ver: number, size: number): number[] {
  if (ver === 1) return [];
  const n = Math.floor(ver / 7) + 2;
  const step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
  const r = [6];
  for (let pos = size - 7; r.length < n; pos -= step) r.splice(1, 0, pos);
  return r;
}

function drawFormat(g: Grid, mask: number) {
  const data = (FORMAT_M << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const bit = (i: number) => ((bits >>> i) & 1) !== 0;
  const set = (x: number, y: number, d: boolean) => { g.dark[y]![x] = d; g.fixed[y]![x] = true; };
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(g.size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, g.size - 15 + i, bit(i));
  set(8, g.size - 8, true);
}

function functionPatterns(ver: number): Grid {
  const size = ver * 4 + 17;
  const g: Grid = { size, dark: Array.from({ length: size }, () => new Array<boolean>(size).fill(false)), fixed: Array.from({ length: size }, () => new Array<boolean>(size).fill(false)) };
  const set = (x: number, y: number, d: boolean) => { g.dark[y]![x] = d; g.fixed[y]![x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]] as const) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
    }
  }
  const al = alignmentPositions(ver, size);
  al.forEach((ay, i) => al.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  drawFormat(g, 0);
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) { const d = ((bits >>> i) & 1) !== 0, a = size - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, d); set(b, a, d); }
  }
  return g;
}

function drawData(g: Grid, data: number[]) {
  let i = 0;
  for (let right = g.size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < g.size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? g.size - 1 - v : v;
      if (!g.fixed[y]![x] && i < data.length * 8) { g.dark[y]![x] = ((data[i >>> 3]! >>> (7 - (i & 7))) & 1) !== 0; i++; }
    }
  }
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];
function applyMask(g: Grid, m: number) {
  for (let y = 0; y < g.size; y++) for (let x = 0; x < g.size; x++) if (!g.fixed[y]![x] && MASKS[m]!(x, y)) g.dark[y]![x] = !g.dark[y]![x];
}

function penalty(g: Grid): number {
  const n = g.size;
  let score = 0;
  const line = (at: (i: number) => boolean) => {
    let color = false, run = 0;
    const hist = [0, 0, 0, 0, 0, 0, 0];
    const add = (len: number) => { if (hist[0] === 0) len += n; hist.pop(); hist.unshift(len); };
    const count = () => {
      const k = hist[1]!, core = k > 0 && hist[2] === k && hist[3] === k * 3 && hist[4] === k && hist[5] === k;
      return (core && hist[0]! >= k * 4 && hist[6]! >= k ? 1 : 0) + (core && hist[6]! >= k * 4 && hist[0]! >= k ? 1 : 0);
    };
    for (let i = 0; i < n; i++) {
      if (at(i) === color) { run++; if (run === 5) score += 3; else if (run > 5) score++; }
      else { add(run); if (!color) score += count() * 40; color = at(i); run = 1; }
    }
    if (color) { add(run); run = 0; }
    run += n; add(run);
    score += count() * 40;
  };
  for (let y = 0; y < n; y++) line((x) => g.dark[y]![x]!);
  for (let x = 0; x < n; x++) line((y) => g.dark[y]![x]!);
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
    const c = g.dark[y]![x];
    if (c === g.dark[y]![x + 1] && c === g.dark[y + 1]![x] && c === g.dark[y + 1]![x + 1]) score += 3;
  }
  const dark = g.dark.reduce((a, row) => a + row.filter(Boolean).length, 0);
  score += (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
  return score;
}

/** The module grid for `text` (true is dark). `force` pins the version and mask, for checking against another encoder. */
export function qrModules(text: string, force?: { version: number; mask: number }): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let ver = force?.version ?? 1;
  if (!force) while (ver <= 40 && 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 > dataCodewords(ver) * 8) ver++;
  if (ver > 40) throw new Error("too long for a QR code");
  const g = functionPatterns(ver);
  drawData(g, codewords(bytes, ver));
  let best = force?.mask ?? 0;
  if (!force) {
    let low = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(g, m); drawFormat(g, m);
      const p = penalty(g);
      if (p < low) { low = p; best = m; }
      applyMask(g, m);
    }
  }
  applyMask(g, best); drawFormat(g, best);
  return g.dark;
}

/** An SVG of the code with the four-module quiet zone scanners need; dark on white whatever the page's theme. */
export function qrSvg(text: string): string {
  const m = qrModules(text);
  const size = m.length + 8;
  let d = "";
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
