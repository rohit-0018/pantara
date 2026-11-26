// The empty Studio's suggestions follow what the member types (client call 2026-11-21, 01:07:21): the ones sharing the most words with it come first.
import type { Opening } from "./next";

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 1);

/** Pure: the pool with its best matches to `typed` first (a typed word counts when a suggestion's word starts with it); the rest keep their order. */
export function rankOpenings<T extends Pick<Opening, "label">>(pool: T[], typed: string): T[] {
  const want = words(typed);
  if (!want.length) return pool;
  const score = (o: T) => { const have = words(o.label); return want.reduce((n, w) => n + (have.some((h) => h.startsWith(w)) ? 1 : 0), 0); };
  return pool.map((o, i) => ({ o, i, s: score(o) })).sort((a, z) => z.s - a.s || a.i - z.i).map((x) => x.o);
}
