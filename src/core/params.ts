// What a page reads from its address. Anybody can type a query string, so nothing in it reaches a query unread (G.md D2: `?q=%00`
// on /market threw "invalid byte sequence for encoding UTF8: 0x00" and paged an operator, on demand, for any guest).
import { wallToInstant } from "./when";
import { CURRENCIES } from "./money";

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

/** A calendar day typed into a filter ("2026-10-17"), as an instant in the member's zone: its first moment ("start"), or its last
 *  ("end") so a "to" day takes in all of it (C.md C14: `to=2026-10-17` meant midnight at its start and dropped that day's jobs).
 *  Anything that is not a plain day is read as `date()` reads it. */
export function dayEdge(v: string | undefined, timeZone: string, edge: "start" | "end"): Date | undefined {
  if (!v) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (!m) return date(v);
  if (new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toISOString().slice(0, 10) !== m[0]) return undefined; // 2026-02-31 is no filter, never 3 March (QA row 48)
  if (edge === "start") return wallToInstant(`${m[1]}-${m[2]}-${m[3]}T00:00`, timeZone) ?? undefined;
  const next = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1)); // the day after, so a month's end rolls over
  const start = wallToInstant(`${next.toISOString().slice(0, 10)}T00:00`, timeZone);
  return start ? new Date(start.getTime() - 1) : undefined;
}

/** A row id, or nothing: Postgres refuses anything else compared with a uuid column. */
export function uuid(v: string | undefined): string | undefined {
  return v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : undefined;
}

/** A currency the post form takes (`?currency=USD` from a carried price, 27 S-12), or nothing. */
export function postCurrency(v: string | undefined): (typeof CURRENCIES)[number] | undefined {
  const c = v?.toUpperCase();
  return (CURRENCIES as readonly string[]).includes(c ?? "") ? (c as (typeof CURRENCIES)[number]) : undefined;
}
