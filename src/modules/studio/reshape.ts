// Split one row of a plan into two, or merge two into one, before anything is posted (SPEC §The Studio · 4). Pure: the editor's
// rows in, the reshaped rows out, and savePlan validates the result like any other edit (numbers, dependencies, loops).
import { LIMITS } from "@/core/engine/cut";

/** The parts of a plan row a reshape reads and writes; anything else on the row travels untouched. */
export type ShapeRow = { seq: number; title: string; price?: bigint | string | null; currency: string; criteria: string[]; scope?: string | null; dependsOn: number[]; postedJobId?: string | null };
export type Reshaped<R> = { ok: true; rows: R[]; says: string } | { ok: false; says: string };

const MAX_SEQ = 60; // the plan schema's ceiling for a row number
const big = (v: bigint | string | null | undefined) => (v === null || v === undefined || v === "" ? null : BigInt(v));

/** Every row's dependencies, followed: true when they never come back to where they started. */
export function acyclic(rows: { seq: number; dependsOn: number[] }[]): boolean {
  const deps = new Map(rows.map((r) => [r.seq, r.dependsOn]));
  const state = new Map<number, 1 | 2>();
  const visit = (s: number): boolean => {
    if (state.get(s) === 2) return true;
    if (state.get(s) === 1) return false;
    state.set(s, 1);
    for (const d of deps.get(s) ?? []) if (deps.has(d) && !visit(d)) return false;
    state.set(s, 2); return true;
  };
  return rows.every((r) => visit(r.seq));
}

/** One row becomes two: the first half keeps what it waits on, the second waits on the first and takes over everything that waited
 *  on the original. The price is halved (the odd penny stays with the first), the checks are shared out in order. */
export function splitRow<R extends ShapeRow>(rows: R[], seq: number): Reshaped<R> {
  const row = rows.find((r) => r.seq === seq);
  if (!row) return { ok: false, says: `There is no row ${seq} to split.` };
  if (row.postedJobId) return { ok: false, says: `Row ${seq} is posted already; split the job itself, not the plan.` };
  const next = Math.max(...rows.map((r) => r.seq)) + 1;
  if (next > MAX_SEQ) return { ok: false, says: `A plan holds rows numbered up to ${MAX_SEQ}; take one out before splitting another.` };
  const price = big(row.price);
  const firstPrice = price === null ? null : price - price / 2n;
  const secondPrice = price === null ? null : price / 2n;
  // the checks are shared out; a row with one check (or none) gives both halves the same, so neither is left with nothing to tick
  const cut = Math.ceil(row.criteria.length / 2);
  const firstChecks = row.criteria.length > 1 ? row.criteria.slice(0, cut) : row.criteria;
  const secondChecks = row.criteria.length > 1 ? row.criteria.slice(cut) : row.criteria;
  const base = row.title.replace(/ \(part [12]\)$/, "");
  const name = (n: 1 | 2) => `${base.slice(0, 160 - 9)} (part ${n})`;
  const out = rows.map((r) => {
    if (r.seq === seq) return { ...r, title: name(1), price: firstPrice, criteria: firstChecks };
    // what waited on the whole now waits on its second half
    return r.dependsOn.includes(seq) ? { ...r, dependsOn: [...new Set(r.dependsOn.map((d) => (d === seq ? next : d)))] } : r;
  });
  const second = { ...row, seq: next, title: name(2), price: secondPrice, criteria: secondChecks, dependsOn: [seq], postedJobId: null } as R;
  const at = out.findIndex((r) => r.seq === seq);
  out.splice(at + 1, 0, second);
  return { ok: true, rows: out, says: `Row ${seq} is split in two: #${seq} and #${next}, which waits on it.` };
}

/** Two rows become one, kept under the lower number: it waits on everything either waited on (but not on itself), everything that
 *  waited on either waits on it, prices add up, checks are joined (at most five) and so are the scopes. */
export function mergeRows<R extends ShapeRow>(rows: R[], a: number, b: number): Reshaped<R> {
  if (a === b) return { ok: false, says: "Pick two different rows to merge." };
  const keep = rows.find((r) => r.seq === Math.min(a, b));
  const drop = rows.find((r) => r.seq === Math.max(a, b));
  if (!keep || !drop) return { ok: false, says: `There is no row ${!keep ? Math.min(a, b) : Math.max(a, b)} to merge.` };
  if (keep.postedJobId || drop.postedJobId) return { ok: false, says: `Row ${keep.postedJobId ? keep.seq : drop.seq} is posted already; only rows not yet posted can merge.` };
  if (keep.currency !== drop.currency) return { ok: false, says: `Rows ${keep.seq} and ${drop.seq} are priced in different currencies; set one currency before merging.` };
  const pair = new Set([keep.seq, drop.seq]);
  const [pk, pd] = [big(keep.price), big(drop.price)];
  const price = pk === null && pd === null ? null : (pk ?? 0n) + (pd ?? 0n);
  const criteria = [...new Set([...keep.criteria, ...drop.criteria])].slice(0, LIMITS.criteria);
  const scope = [keep.scope, drop.scope].map((s) => (s ?? "").trim()).filter(Boolean).join(" ").slice(0, LIMITS.scope) || null;
  const halves = [keep.title, drop.title].map((t) => t.replace(/ \(part [12]\)$/, ""));
  const title = (halves[0] === halves[1] ? halves[0]! : `${keep.title} and ${drop.title}`).slice(0, LIMITS.title); // two halves of one split come back whole
  const merged = { ...keep, title, price, criteria, scope, dependsOn: [...new Set([...keep.dependsOn, ...drop.dependsOn])].filter((d) => !pair.has(d)).sort((x, y) => x - y) };
  const out = rows.filter((r) => r.seq !== drop.seq).map((r) => {
    if (r.seq === keep.seq) return merged;
    return r.dependsOn.includes(drop.seq) ? { ...r, dependsOn: [...new Set(r.dependsOn.map((d) => (d === drop.seq ? keep.seq : d)))] } : r;
  });
  // a row that sits between the two (after one, before the other) would have to come both before and after the merged row
  if (!acyclic(out)) return { ok: false, says: `Rows ${keep.seq} and ${drop.seq} cannot merge: another row waits on one of them and is waited on by the other.` };
  return { ok: true, rows: out, says: `Rows ${keep.seq} and ${drop.seq} are merged into #${keep.seq}.` };
}

/** Every row waits on the one before it, in the order the rows stand (legacy "A block of n, in order"): easiest to check, and as long
 *  as the chain is deep. Refused once a row is posted, since a posted row's waits are on the project now, not in the plan. */
export function inLine<R extends ShapeRow>(rows: R[]): Reshaped<R> {
  if (rows.length < 2) return { ok: false, says: "One row is already in order." };
  const posted = rows.find((r) => r.postedJobId);
  if (posted) return { ok: false, says: `Row ${posted.seq} is posted already; set what each row waits on by hand instead.` };
  return { ok: true, rows: rows.map((r, i) => ({ ...r, dependsOn: i === 0 ? [] : [rows[i - 1]!.seq] })), says: `The ${rows.length} rows now run one after another, #${rows.map((r) => r.seq).join(" → #")}.` };
}

/** One row taken out of the plan (legacy "Take it out"): what waited on it waits on what it waited on, so no chain is broken. */
export function dropRow<R extends ShapeRow>(rows: R[], seq: number): Reshaped<R> {
  const row = rows.find((r) => r.seq === seq);
  if (!row) return { ok: false, says: `There is no row ${seq} to take out.` };
  if (row.postedJobId) return { ok: false, says: `Row ${seq} is posted already; withdraw the job itself.` };
  if (rows.length === 1) return { ok: false, says: "This is the last row; discard the plan instead." };
  const out = rows.filter((r) => r.seq !== seq).map((r) => (r.dependsOn.includes(seq) ? { ...r, dependsOn: [...new Set([...r.dependsOn.filter((d) => d !== seq), ...row.dependsOn])].sort((x, y) => x - y) } : r));
  return { ok: true, rows: out, says: `Row ${seq} is taken out.` };
}
