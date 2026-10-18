// A small in-process cache for figures every viewer of a class shares (platform counts, typical prices): the value is kept for `ttl`
// ms per key, concurrent callers share one read, a failed read is never kept. Keys name the class of viewer the figure was read for,
// never a person or company, so nothing one viewer may see reaches another (25 F-6, F-7). Off under tests unless a test turns it on,
// so every test reads what it just wrote.
import { env } from "./env";

/** How long a shared figure is kept: a minute, the freshness the market's counts need. */
export const FIGURES_TTL = 60_000;
const MAX_KEYS = 500;
const store = new Map<string, { until: number; value: Promise<unknown> }>();
let forced: boolean | null = null;
const on = () => forced ?? env().APP_ENV !== "test";

export function ttlCache<T>(key: string, read: () => Promise<T>, ttl = FIGURES_TTL): Promise<T> {
  if (!on()) return read();
  const now = Date.now(); const hit = store.get(key);
  if (hit && hit.until > now) return hit.value as Promise<T>;
  const value = read();
  store.set(key, { until: now + ttl, value });
  value.catch(() => { if (store.get(key)?.value === value) store.delete(key); });
  if (store.size > MAX_KEYS) for (const [k, v] of store) { if (v.until <= now || store.size > MAX_KEYS) store.delete(k); if (store.size <= MAX_KEYS) break; }
  return value;
}

/** Test hook: turn the cache on (or back to its default with null) and forget what it holds. */
export function ttlCacheForTests(state: boolean | null) { forced = state; store.clear(); }

/** Forget one key now: a write that changes what the key holds (accepting terms) is read fresh on the next ask. */
export function ttlForget(key: string) { store.delete(key); }
