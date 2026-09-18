/* ─── ROUND ELEVEN · N1 · THE MARKET'S FILTERS, IN ONE PLACE ──────────────────

   ⛔ WHAT `FOUND-NOT-FIXED.md` 1 RECORDS: *"The filters, the sort, the price
   axis and the tape are thrown away at the door: they live on `/market` and do
   not survive a move to any of the nine lenses. A member who sets a field and
   a state and then opens Closing soon loses both."*

   ⛔ AND THE CORRECTION THAT ENTRY EXISTS TO CARRY, WHICH IS WHY THIS IS A
   MODULE AND NOT A LAYOUT: **Next's App Router does not pass `searchParams` to
   a layout, only to a page.** The whole of this state is the query string, and
   `hrefFor` is built on the server from it — so `market/layout.tsx` could not
   render the bar at all without moving it to the client and losing the
   server-built hrefs that keep every filter a real link.

   So the state is READ and APPLIED here, by both pages, from their own
   `searchParams`. One definition, two call sites, no fight with the framework.

   ⚑ AND THE ORDER OF WORK MATTERS: the bar cannot be given to the lens pages
   until the lens pages APPLY every filter it offers. A bar of controls that do
   nothing is walk rule 13, and shipping one to fix a filter complaint would be
   the fault arriving as its own cure. */
import type { Brick, AssetKind, BrickState, DomainId } from "./types";
import { totalGbp } from "./fmt";

export type Shape = "block" | "solo" | "ready" | "upfront" | undefined;
export type Sort = "opens" | "price" | "due" | "recent";

export interface MarketState {
  d?: DomainId; s: BrickState | "all" | "open"; a?: AssetKind;
  room?: string; k: Shape; sort: Sort;
}

const one = (sp: Record<string, string | string[] | undefined>, k: string) =>
  (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

/** every filter this product's market understands, read off one query string */
export function readMarketState(sp: Record<string, string | string[] | undefined>): MarketState {
  const k = one(sp, "k");
  const sort = one(sp, "sort");
  return {
    d: one(sp, "d") as DomainId | undefined,
    s: (one(sp, "s") ?? "open") as MarketState["s"],
    a: one(sp, "a") as AssetKind | undefined,
    room: one(sp, "room"),
    k: (["block", "solo", "ready", "upfront"].includes(k ?? "") ? k : undefined) as Shape,
    sort: (["opens", "price", "due", "recent"].includes(sort ?? "") ? sort : "opens") as Sort,
  };
}

/** the query string for a state, with every default omitted so a URL is short
 *  and a link to "no filters" is `/market` rather than `/market?s=open&sort=opens` */
export function marketQuery(st: MarketState, patch: Partial<MarketState> = {}): string {
  const m = { ...st, ...patch };
  const p = new URLSearchParams();
  if (m.d) p.set("d", m.d);
  if (m.s && m.s !== "open") p.set("s", m.s);
  if (m.a) p.set("a", m.a);
  if (m.room) p.set("room", m.room);
  if (m.k) p.set("k", m.k);
  if (m.sort && m.sort !== "opens") p.set("sort", m.sort);
  const q = p.toString();
  return q ? `?${q}` : "";
}

/** ⛔ APPLIED IDENTICALLY WHEREVER IT IS READ. The door and the nine lenses
 *  narrow the same way or the filter bar is lying on one of them. */
export function applyMarketState<T extends Brick>(rows: T[], st: MarketState,
  ready?: (b: T) => boolean, upfront?: (b: T) => boolean): T[] {
  let out = rows.filter((b) =>
    (!st.d || b.domain === st.d) &&
    (st.s === "all" || b.state === st.s) &&
    (!st.a || b.consideration.some((p) => p.kind === st.a)) &&
    (!st.room || b.society === st.room));
  if (st.k === "block") out = out.filter((b) => !!b.block);
  if (st.k === "solo") out = out.filter((b) => !b.block);
  if (st.k === "ready" && ready) out = out.filter(ready);
  if (st.k === "upfront" && upfront) out = out.filter(upfront);
  return sortMarket(out, st.sort);
}

export function sortMarket<T extends Brick>(rows: T[], sort: Sort): T[] {
  return [...rows].sort((a, z) =>
    sort === "price" ? totalGbp(z.consideration) - totalGbp(a.consideration)
    : sort === "due" ? a.deadline - z.deadline
    : sort === "recent" ? z.postedAt - a.postedAt
    : z.opens - a.opens);
}

/** ⛔ FB1 · same-block bricks tethered, after whatever sort was chosen. Each
 *  block's members gather at the position its FIRST member already earned, so
 *  the sort still decides the order and the block stops scattering. */
export function tetherBlocks<T extends Brick>(rows: T[]): T[] {
  const runs = new Map<string, T[]>();
  const order: (T | string)[] = [];
  for (const b of rows) {
    if (!b.block) { order.push(b); continue; }
    const run = runs.get(b.block);
    if (run) { run.push(b); continue; }
    runs.set(b.block, [b]);
    order.push(b.block);
  }
  return order.flatMap((x) => (typeof x === "string" ? runs.get(x)! : [x]));
}
