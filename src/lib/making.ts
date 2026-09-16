/* ─── §AE3 / §AD3 · WHAT THE ANALYST HANDS YOU WHEN YOU DESCRIBE A JOB ───────

   "The brick design tab should be integrated with Pantara Analyst… describe
   what you need and it drafts the brick, or the whole block with its ordering."

   The decision a person is actually making here is not "how many jobs" — it is
   HOW THE WORK IS CUT, and the three cuts have genuinely different costs:

     ONE        one person carries the whole objective. One contract, one
                standing record, one point of failure, and the smallest pool of
                people who can take it.
     SEQUENCE   every job waits on the one before it. Cheapest to run and
                easiest to check, and it takes as long as the chain is deep.
     PARALLEL   the same jobs with every dependency that is not real removed.
                Fastest, and it needs several people free at the same time.

   Every price is a median of the same registry type's SETTLEMENTS. Where a type
   has under three, it carries NO price — the same rule the Analyst's working
   trail states, and the one that used to be stated and then broken two elements
   later. `thin` is how the surface knows to refuse.                          */

import { ANALYST_OPENING } from "./content";
import { comparables } from "./consensus";
import { TYPE_BY_CODE } from "./taxonomy";
import type { DraftBlock, DraftBrick, DomainId } from "./types";

const WEEK_PER_JOB = 2.2;

/** The record's own answer for a draft: median of settled comparables, and
    whether there are enough of them to state one at all. */
export function priced(domain: DomainId, typeCode: string): { gbp: number; n: number; thin: boolean; from: string[] } {
  const c = comparables(domain, typeCode);
  const vals = c.map((x) => x.gbp).sort((a, z) => a - z);
  const median = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
  return { gbp: vals.length >= 3 ? median : 0, n: vals.length, thin: vals.length < 3, from: c.slice(0, 3).map((x) => x.brick) };
}

function base(): DraftBrick[] {
  const drafts = (ANALYST_OPENING.find((t) => t.drafts)?.drafts ?? []) as DraftBrick[];
  return drafts.map((d) => {
    const p = priced(d.domain, d.typeCode);
    return { ...d, openingPrice: d.gap ? 0 : p.thin ? 0 : p.gbp, timing: "on-confirmation" as const, upfront: 0 };
  });
}

const depthOf = (rows: DraftBrick[]) => {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const memo = new Map<number, number>();
  const walk = (seq: number, seen = new Set<number>()): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    const v = 1 + Math.max(...r.dependsOn.map((d) => walk(d, seen)));
    memo.set(seq, v);
    return v;
  };
  return rows.length ? Math.max(...rows.map((r) => walk(r.seq))) + 1 : 0;
};

const widthOf = (rows: DraftBrick[]) => {
  const byDepth: Record<number, number> = {};
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const walk = (seq: number, seen = new Set<number>()): number => {
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    return 1 + Math.max(...r.dependsOn.map((d) => walk(d, seen)));
  };
  for (const r of rows) { const d = walk(r.seq); byDepth[d] = (byDepth[d] ?? 0) + 1; }
  return Math.max(...Object.values(byDepth), 1);
};

const sum = (rows: DraftBrick[]) => rows.reduce((t, r) => t + r.openingPrice, 0);

/** The three cuts, computed from one objective. */
export function shapes(objective: string): DraftBlock[] {
  const rows = base();

  /* ONE · the whole objective as a single job, priced as the sum of the parts
     with nothing taken off, because one person carrying all of it is not
     cheaper — it is rarer. */
  const one: DraftBrick[] = [{
    seq: 1,
    typeCode: rows[0]?.typeCode ?? "PROTO.SOL.CORE",
    domain: rows[0]?.domain ?? ("PR" as DomainId),
    title: objective.replace(/^I want to /i, "").replace(/\.$/, ""),
    openingPrice: Math.round(sum(rows) * 1.1 / 500) * 500,
    dependsOn: [],
    timing: "on-confirmation",
    upfront: 0,
  }];

  /* SEQUENCE · a straight chain. Every job waits on the one before it. */
  const sequence = rows.map((r, i) => ({ ...r, dependsOn: i === 0 ? [] : [rows[i - 1].seq] }));

  /* PARALLEL · the drafted dependencies and nothing invented on top. This is
     the Analyst's own ordering, which is the only one grounded in the work. */
  const parallel = rows.map((r) => ({ ...r }));

  const mk = (id: string, cut: DraftBlock["cut"], name: string, headline: string, tradeoff: string, b: DraftBrick[]): DraftBlock => {
    const d = depthOf(b);
    return {
      id, cut, name, objective, headline, tradeoff, bricks: b,
      depth: d, width: widthOf(b), gbp: sum(b),
      weeks: Math.max(2, Math.round(d * WEEK_PER_JOB)),
    };
  };

  return [
    mk("one", "one", "One brick", "One person, the whole thing",
       "One contract and one record to check. The smallest pool of people who can take it, and no way to start any part of it early.", one),
    mk("seq", "sequence", `A block of ${rows.length}, in order`, "Every job waits on the one before it",
       "Easiest to check, because nothing starts until the thing it rests on is confirmed. It takes as long as the chain is deep.", sequence),
    mk("par", "parallel", `A block of ${rows.length}, run wide`, "Only the dependencies that are real",
       "Fastest, and it needs several people free at once. Two jobs can be wrong at the same time before either is caught.", parallel),
  ];
}

/** Which drafts cannot be posted, and why. The refusal is per row, at the row. */
export function thinRows(b: DraftBlock): DraftBrick[] {
  return b.bricks.filter((r) => r.gap || priced(r.domain, r.typeCode).thin);
}

export function typeName(code: string): string {
  return TYPE_BY_CODE[code]?.name ?? code;
}
