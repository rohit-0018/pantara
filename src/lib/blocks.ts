/* ─── §AD · THE BLOCK MODEL ──────────────────────────────────────────────────

   A brick is one task. A BLOCK is a project that contains bricks, with the
   order between them written down rather than implied. Everything the product
   says about blocks on nine surfaces is computed here, once, so the Market and
   My Work cannot state two different rules about the same job.

   THE THREE QUESTIONS EVERY SURFACE ASKS:

     · Is this brick in a block, or does it stand alone?      `blockOf`
     · Can it be taken right now, or is it waiting?            `readiness`
     · What is the whole block's position?                     `blockRoll`

   §AD2 · A brick is READY when every brick it depends on has closed. It is
   WAITING when one has not. Nothing else gates it: a waiting brick is not a
   worse job, it is a job whose turn has not come, and the market says which.  */

import { BLOCKS, BLOCK_BY_ID, BRICKS, BRICK_BY_CODE, SETTLEMENTS } from "./seed";
import type { Block, BlockState, Brick, ConsiderationPart, PaymentTiming } from "./types";
import { CAPS, type Tier } from "./escalation";

export const isClosed = (b: Brick) => b.state === "settled" || b.state === "verified";

export const blockOf = (b: Brick): Block | null => (b.block ? BLOCK_BY_ID[b.block] ?? null : null);

/** Every brick in a block, in the order the graph puts them. */
export function bricksOf(id: string): Brick[] {
  const rows = BRICKS.filter((b) => b.block === id);
  return topo(rows);
}

/** Dependency order. A brick never appears before something it waits on. */
export function topo(rows: Brick[]): Brick[] {
  const inSet = new Set(rows.map((r) => r.code));
  const out: Brick[] = [];
  const placed = new Set<string>();
  let guard = 0;
  while (out.length < rows.length && guard++ < 64) {
    for (const r of rows) {
      if (placed.has(r.code)) continue;
      if (r.dependsOn.every((c) => !inSet.has(c) || placed.has(c))) { out.push(r); placed.add(r.code); }
    }
  }
  for (const r of rows) if (!placed.has(r.code)) out.push(r);   /* a cycle would not hide */
  return out;
}

export type Readiness =
  | { state: "ready"; blockedBy: [] }        /* nothing in the way                */
  | { state: "waiting"; blockedBy: Brick[] } /* these must close first            */
  | { state: "solo"; blockedBy: [] };        /* §AD5 · not in a block at all      */

export function readiness(b: Brick): Readiness {
  const waiting = b.dependsOn.map((c) => BRICK_BY_CODE[c]).filter((d) => d && !isClosed(d));
  if (waiting.length) return { state: "waiting", blockedBy: waiting };
  if (!b.block) return { state: "solo", blockedBy: [] };
  return { state: "ready", blockedBy: [] };
}

/** What waits on this one. The other half of the graph, and the reason a late
    brick is expensive: it is holding up named work, and the names are here. */
export function unlocks(code: string): Brick[] {
  return BRICKS.filter((b) => b.dependsOn.includes(code));
}

/** How far into the chain a brick sits. Depth 0 can start on day one. */
export function depth(code: string, seen = new Set<string>()): number {
  const b = BRICK_BY_CODE[code];
  if (!b || !b.dependsOn.length || seen.has(code)) return 0;
  seen.add(code);
  return 1 + Math.max(...b.dependsOn.map((c) => depth(c, seen)));
}

export interface BlockRoll {
  block: Block;
  bricks: Brick[];
  done: number;
  total: number;
  /** Bricks that can be taken right now. */
  ready: Brick[];
  /** Bricks waiting on something. */
  waiting: Brick[];
  held: Brick[];
  gbp: number;
  upfront: number;
  deferred: number;
  /** The longest path through the graph — the block cannot go faster than this. */
  critical: number;
  state: BlockState;
}

export function blockRoll(id: string): BlockRoll | null {
  const block = BLOCK_BY_ID[id];
  if (!block) return null;
  const bricks = bricksOf(id);
  const ready: Brick[] = [], waiting: Brick[] = [], held: Brick[] = [];
  for (const b of bricks) {
    if (isClosed(b) || b.state === "settled") continue;
    if (b.state === "held" || b.state === "delivered") { held.push(b); continue; }
    (readiness(b).state === "waiting" ? waiting : ready).push(b);
  }
  /* ⛔ ROUND 20 · W6 · THIS FILE NO LONGER HAS ITS OWN OPINION ABOUT MONEY.
     It computed committed/upfront/deferred here while `Studio.tsx` computed
     held/released/outstanding inline from the settlement rows — two models of
     one project's money in two files, which is the fault this codebase names
     twice in its own headers. `lib/money.ts` `projectMoney` is the only
     answer, and a second one is now a bug by construction. */
  const m = projectMoney(bricks);
  return {
    block, bricks,
    done: bricks.filter(isClosed).length,
    total: bricks.length,
    ready, waiting, held,
    gbp: m.committed, upfront: m.upfront, deferred: m.deferred,
    critical: bricks.length ? Math.max(...bricks.map((b) => depth(b.code))) + 1 : 0,
    state: block.closedAt ? "closed" : rollState(bricks),
  };
}

function rollState(bricks: Brick[]): BlockState {
  if (!bricks.length) return "forming";
  if (bricks.every(isClosed)) return "closed";
  if (bricks.every((b) => ["delivered", "verified", "settled"].includes(b.state))) return "delivered";
  if (bricks.some((b) => b.state === "held" || b.state === "delivered")) return "running";
  const live = bricks.filter((b) => !isClosed(b));
  return live.every((b) => readiness(b).state === "waiting") ? "stalled" : "running";
}

/* ─── §AF · WHEN THE MONEY ARRIVES ───────────────────────────────────────────

   A price is a shape, not a number. Up front is money that moves before the
   work does; everything else is money that moves after. The product says both
   figures wherever it says a price, because they are not the same offer.     */

export const UPFRONT_TIMINGS: PaymentTiming[] = ["on-signing"];

export interface PaySplit {
  upfront: number;
  deferred: number;
  total: number;
  /** 0–1. What share of the price lands before a line of work is done. */
  share: number;
  byTiming: { when: PaymentTiming; gbp: number; parts: ConsiderationPart[] }[];
}

export function paySplit(parts: ConsiderationPart[]): PaySplit {
  const total = parts.reduce((t, p) => t + p.gbp, 0);
  const upfront = parts.filter((p) => p.when === "on-signing").reduce((t, p) => t + p.gbp, 0);
  const order: PaymentTiming[] = ["on-signing", "on-delivery", "on-confirmation", "on-schedule"];
  const byTiming = order
    .map((when) => ({ when, parts: parts.filter((p) => p.when === when) }))
    .filter((g) => g.parts.length)
    .map((g) => ({ ...g, gbp: g.parts.reduce((t, p) => t + p.gbp, 0) }));
  return { upfront, deferred: total - upfront, total, share: total ? upfront / total : 0, byTiming };
}

/** §AF3 · Held, released and outstanding are three different things on one job.
    Held is in escrow now. Released has been paid. Outstanding has neither
    happened yet — it is a promise with a date on it, and it is the figure a
    person carrying a job for ninety days is actually exposed to. */
export interface JobMoney { held: number; released: number; outstanding: number; upfront: number }

export function jobMoney(b: Brick): JobMoney {
  const s = paySplit(b.consideration);
  let held = 0, released = 0, outstanding = 0;
  for (const p of b.consideration) {
    if (p.released) { released += p.gbp; continue; }
    const paid =
      (p.when === "on-signing" && !!b.claimedAt) ||
      (p.when === "on-delivery" && !!b.deliveredAt) ||
      (p.when === "on-confirmation" && !!b.verifiedAt && b.state === "settled");
    if (paid && b.state === "settled") { released += p.gbp; continue; }
    if (b.escrow?.locked) held += p.gbp; else outstanding += p.gbp;
  }
  return { held, released, outstanding, upfront: s.upfront };
}

/* ─── §AD4 · A PLAN LIMITS HOW MANY BLOCKS YOU MAY HOLD ──────────────────────

   A brick is free to post and always will be. A BLOCK is a standing commitment
   — it holds other people's work in an order, and the order is a claim on their
   time — so the number of them you may run at once is what a plan actually
   sells. Free runs one. Operator runs six. House runs as many as it likes.    */

export const BLOCK_LIMIT: Record<Tier, number> = {
  standard: CAPS.standard.blocks, operator: CAPS.operator.blocks, house: CAPS.house.blocks,
};

export const BLOCK_LIMIT_LABEL: Record<Tier, string> = {
  standard: "One block at a time",
  operator: "Six blocks at a time",
  house: "No limit",
};

export function blocksOwnedBy(handle: string): Block[] {
  return BLOCKS.filter((b) => b.owner === handle && b.closedAt === undefined);
}

export interface BlockAllowance { tier: Tier; used: number; limit: number; left: number; atLimit: boolean }

export function blockAllowance(handle: string, tier: Tier): BlockAllowance {
  const used = blocksOwnedBy(handle).length;
  const limit = BLOCK_LIMIT[tier];
  return { tier, used, limit, left: limit === Infinity ? Infinity : Math.max(0, limit - used), atLimit: used >= limit };
}

/* ─── What the reader holds ──────────────────────────────────────────────── */

export function myBlocks(handle: string): { owned: BlockRoll[]; holding: BlockRoll[] } {
  const owned = BLOCKS.filter((b) => b.owner === handle).map((b) => blockRoll(b.id)!).filter(Boolean);
  const inIds = [...new Set(BRICKS.filter((b) => b.holder === handle && b.block).map((b) => b.block!))];
  const holding = inIds.filter((id) => !owned.some((o) => o.block.id === id)).map((id) => blockRoll(id)!).filter(Boolean);
  return { owned, holding };
}

/** Solo bricks — §AD5. The market carries both kinds side by side. */
export const soloBricks = (rows: Brick[]) => rows.filter((b) => !b.block);
export const blockBricks = (rows: Brick[]) => rows.filter((b) => b.block);

/* ─── §AG4 · A FINISHED PROJECT IS A DIFFERENT ACHIEVEMENT ───────────────────

   Standing counts confirmed deliveries, and it should keep counting only
   those — it is the product's one uninflatable number. But eleven bricks
   delivered into eleven unrelated jobs and eleven delivered inside one project
   that finished are not the same record, and until blocks existed the product
   could not tell them apart.

   So this is counted BESIDE standing rather than folded into it:

     CARRIED   projects where this member closed at least one brick. The work
               was part of something that had to hold together.
     LANDED    projects where they closed a brick AND the whole project closed.
               Somebody else's ordering survived contact with them.
     OWNED     projects they held, that closed. A different job entirely — it is
               not doing the work, it is holding the order.

   None of these can be moved by the member alone, which is the only rule that
   has ever mattered here: every underlying brick still needs the other party's
   tick.                                                                       */

export interface BlockRecord {
  carried: number;
  landed: number;
  owned: number;
  /** the blocks themselves, most recently closed first */
  blocks: { block: Block; mine: number; total: number; closed: boolean }[];
}

export function blockRecordOf(handle: string): BlockRecord {
  const byId = new Map<string, { mine: number; total: number }>();
  for (const b of BRICKS) {
    if (!b.block) continue;
    const row = byId.get(b.block) ?? { mine: 0, total: 0 };
    row.total++;
    if (b.holder === handle && isClosed(b)) row.mine++;
    byId.set(b.block, row);
  }
  const blocks = [...byId.entries()]
    .filter(([, r]) => r.mine > 0)
    .map(([id, r]) => {
      const block = BLOCK_BY_ID[id];
      const rows = BRICKS.filter((x) => x.block === id);
      return { block, mine: r.mine, total: r.total, closed: rows.every(isClosed) };
    })
    .filter((x) => x.block)
    .sort((a, z) => (z.closed ? 1 : 0) - (a.closed ? 1 : 0) || z.mine - a.mine);

  const owned = BLOCKS.filter((b) => b.owner === handle && bricksOf(b.id).length > 0 && bricksOf(b.id).every(isClosed)).length;
  return { carried: blocks.length, landed: blocks.filter((x) => x.closed).length, owned, blocks };
}

/* ─── ROUND 20 · W2 · THE FLOOR: EVERY PROJECT YOU ARE IN, AND WHEN IT MOVED ──

   ⛔ **THE WORKSHOP RENDERED `myBlocks().owned` AND NOTHING ELSE.** Driven for
   `ines`: **2 owned, 9 holding — so the floor showed 18% of itself.** *A
   workspace that omits every project somebody else runs is a workspace for
   people who run projects, and the record says most members are in projects
   they do not run.*

   ⚑ **AND THE BRIEF'S THREE ARRIVAL FIGURES ARE ALL WRONG — driven across all
   65 members, and the corrections make the small arrivals matter MORE:**

     | | brief | driven |
     |---|---|---|
     | in no project | 1 | **8** |
     | in exactly one | 3 | **27** — forty-two per cent |
     | the rest | 2–17 | **2–11**, and only ONE member is in 11 |

   **So "open the only one inline" is the common arrival, not the rare one.**

   ⛔ **AND ONE LINE PER ROW: WHEN IT LAST MOVED, AS A DATE.** *Driven: a last
   change exists for **24 of 24** projects — min 11 days, median 47, max 251.
   The brief said min 1, median 12, max 240.* **Where a feed would be blank this
   line is at its most useful, because "nothing has happened here for 251 days"
   is the most important sentence that project carries.** A date, never a count,
   and never the word "new".                                                   */

const STAMPS = ["postedAt", "claimedAt", "deliveredAt", "verifiedAt", "settledAt"] as const;

/** the most recent lifecycle stamp anywhere in a project, or null. */
export function lastMoved(rows: Brick[]): number | null {
  let t = 0;
  for (const b of rows) for (const k of STAMPS) {
    const v = b[k] as number | undefined;
    if (v && v > t) t = v;
  }
  return t || null;
}

export interface FloorRow extends BlockRoll {
  /** ⛔ whose move it is, and it is the sort */
  yours: number;
  theirs: number;
  lastAt: number | null;
  owner: boolean;
}

/** ⛔ EVERY PROJECT YOU ARE IN — owned AND holding — sorted by whose move it is.
 *  The act computation is `lib/acts.ts`'s and is not repeated: round eighteen's
 *  lesson was that a second idea of "what is waiting on me" is the fault. */
export function floorFor(handle: string, actsOn: (rows: Brick[], me: string) => { id: string; bricks: Brick[] }[]): FloorRow[] {
  const { owned, holding } = myBlocks(handle);
  return [...owned, ...holding]
    .map((r) => {
      const acts = actsOn(r.bricks, handle);
      const closing = acts.filter((a) => a.id === "tick" || a.id === "declare");
      return {
        ...r,
        yours: closing.reduce((t, a) => t + a.bricks.length, 0),
        theirs: r.bricks.filter((b) => !["settled", "verified", "expired", "returned"].includes(b.state)).length,
        lastAt: lastMoved(r.bricks),
        owner: r.block.owner === handle,
      };
    })
    /* ⛔ WHOSE MOVE IT IS, THEN WHAT IS STILL OPEN, THEN WHEN IT LAST MOVED.
       A project nobody has touched for 251 days sorts last among equals, which
       is right: it is the least urgent and the most worth noticing. */
    .sort((a, z) => (z.yours - a.yours) || (z.theirs - a.theirs) || ((z.lastAt ?? 0) - (a.lastAt ?? 0)));
}

/* ─── ROUND 20 · W6 · ONE PROJECT'S MONEY, ONE ARITHMETIC ───────────────────

   ⛔ **TWO FILES HELD TWO MODELS OF THE SAME THING.** *`blocks.ts` computed
   committed, upfront and deferred from `consideration`; `Studio.tsx` computed
   held, released and outstanding inline from the settlement rows; and this
   file — the money file — had no per-project function at all.*

   **That is the exact fault the codebase names twice in its own headers**
   (`lib/acts.ts`, `lib/atlas.ts`): *"the rail said 11, the page said 24 and the
   hero said 17, because three files each had their own idea of what my work
   is."* ⛔ **`W3`'s £178,900 was not trustworthy until this was one function.**

   ⚑ **AND THE SUBSTRATE NOBODY HAD DRAWN: 275 of 3,417 settlement rows attach
   to a job inside a project** — 185 holds, 89 releases, 1 refund — *and every
   release carries the cause that let the money go.*

   ⛔ **BUT THE CAUSE IS A MILESTONE ONLY SOMETIMES, AND THE SURFACE MUST SAY
   WHICH.** *Driven: of the 89 releases inside projects, **81 read "the whole
   job was accepted" and 8 name an actual test*** — *"Coverage at or above 95%
   on statements and branches", "Gas cost per settlement under 180,000 at the
   stated calldata size".* **So "every pound names the test that released it"
   is true of eight of them, and the other eighty-one honestly say the whole
   job was taken.** *A surface that presented all 89 as milestones would be
   inventing a milestone concept the record does not hold.*                   */

export interface ProjectMoney {
  /** everything the jobs are priced at */
  committed: number;
  upfront: number;
  deferred: number;
  /** left an issuer and reached nobody */
  held: number;
  released: number;
  /** agreed, not yet locked or paid */
  outstanding: number;
  /** ⛔ the releases, newest first, each with what let it go */
  releases: { brick: string; gbp: number; at: number; cause: string; test: boolean }[];
  /** how many of those name a test rather than the whole job */
  tests: number;
}

/** ⛔ THE ONLY ANSWER. `blocks.ts` and every surface call this; nothing
 *  recomputes it, and a second opinion is a bug by construction. */
export function projectMoney(bricks: Brick[]): ProjectMoney {
  const codes = new Set(bricks.map((b) => b.code));
  const rows = SETTLEMENTS.filter((r) => codes.has(r.brick));

  let held = 0, released = 0;
  for (const r of rows) {
    if (r.kind === "hold") held += r.gbp;
    else if (r.kind === "release") { held -= r.gbp; released += r.gbp; }
    else if (r.kind === "refund") held -= r.gbp;
  }

  /* the split rule is `paySplit`'s and is not restated — it is three lines up
     in this same file now, which is the whole point of moving this here */
  let committed = 0, upfront = 0, deferred = 0;
  for (const b of bricks) {
    for (const p of b.consideration) committed += p.gbp;
    const sp = paySplit(b.consideration);
    upfront += sp.upfront; deferred += sp.deferred;
  }

  const releases = rows
    .filter((r) => r.kind === "release")
    .sort((a, z) => z.at - a.at)
    .map((r) => {
      const cause = r.cause ?? "the whole job was accepted";
      return { brick: r.brick, gbp: r.gbp, at: r.at, cause, test: cause !== "the whole job was accepted" };
    });

  return {
    committed, upfront, deferred,
    held: Math.max(0, held),
    released,
    outstanding: Math.max(0, committed - released - Math.max(0, held)),
    releases,
    tests: releases.filter((r) => r.test).length,
  };
}
