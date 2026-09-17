/* Deterministic. The record must render identically on server and client. */
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const chance = (r: () => number, p: number) => r() < p;
export function some<T>(r: () => number, xs: readonly T[], lo: number, hi: number): T[] {
  const n = int(r, lo, Math.min(hi, xs.length));
  const pool = [...xs];
  const out: T[] = [];
  for (let i = 0; i < n && pool.length; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

/* ⛔ ROUND THREE W2 · `pick` IS WHY HALF THE WIRE WAS THE SAME EIGHT SENTENCES.
   An independent draw from a pool of ten, made forty-two times, repeats — and it
   repeated hard: one offer line appeared five times on one screen, twice in
   adjacent rows. That is not a copy problem, it is the wrong function. A dealer
   hands out every line in the pool before it hands out any line twice, and
   shuffles again when the deck runs out, so the distance between two identical
   sentences is at least the size of the pool. Deterministic, like everything
   else in the record: same seed, same deal. */
export function deal<T>(r: () => number, xs: readonly T[]): () => T {
  let deck: T[] = [];
  const shuffle = () => {
    deck = [...xs];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  };
  return () => {
    if (!deck.length) shuffle();
    return deck.pop()!;
  };
}
