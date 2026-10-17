// What a page reads from its address. Anybody can type a query string, so nothing in it reaches a query unread (G.md D2: `?q=%00`
// on /market threw "invalid byte sequence for encoding UTF8: 0x00" and paged an operator, on demand, for any guest).

/** Postgres text cannot hold a NUL byte and no control character means anything in an address, so they are dropped, as the act
 *  pipeline drops NUL from input (core/act.ts noNul). A repeated key (`?q=a&q=b`) arrives as an array: the first one counts. An
 *  empty value is no value, so `?field=%00` filters nothing rather than filtering on "". */
export function clean(v: unknown): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  if (typeof s !== "string") return undefined;
  const out = s.replace(/[\u0000-\u001f\u007f]/g, "");
  return out === "" ? undefined : out;
}

/** Every page with searchParams reads them through this: each value a clean string or absent. */
export async function readParams<T extends Record<string, string | undefined>>(sp: Promise<T> | T): Promise<T> {
  const raw = (await sp) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw ?? {})) { const c = clean(v); if (c !== undefined) out[k] = c; }
  return out as T;
}

/** A field code (`DS`, `CP`): anything else is ignored rather than sent to a query that cannot match it. */
export function fieldCode(v: string | undefined): string | undefined {
  return v && /^[A-Za-z0-9]{1,8}$/.test(v) ? v : undefined;
}

/** A finite number, or nothing: `?days=abc` would put an invalid date into SQL. */
export function num(v: string | undefined): number | undefined {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** A real date, or nothing: `new Date("junk")` is an Invalid Date that Postgres refuses. */
export function date(v: string | undefined): Date | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** A row id, or nothing: Postgres refuses anything else compared with a uuid column. */
export function uuid(v: string | undefined): string | undefined {
  return v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : undefined;
}
