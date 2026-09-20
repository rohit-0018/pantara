/* ─── ROUND 17 · §Q5 · THE BOARD'S DATA, IN ITS OWN MODULE ───────────────────

   ⛔ THE BOARD MOVED TO `/consensus` IN ROUND FOURTEEN AND ITS ARITHMETIC DID
   NOT. `lib/wire.ts` went on building the twelve-by-twelve settlement matrix
   for a surface that is not the Wire — so the Wire's module was the authority
   on a thing the Wire no longer shows, and `consensus/page.tsx` imported four
   functions from the feed to draw the tab the founder calls "data across the
   platform".

   ⚑ A HALF-MOVE IS HOW A SURFACE ENDS UP OWNING SOMETHING THAT IS NOT ITS
   SUBJECT — which is exactly the fault `FB9` names in the other direction. The
   component travelled, its hrefs travelled, and the numbers stayed behind.

   Everything below is unchanged from where it was written, including the note
   that decided the granularity, because the reasoning is the record.           */
import { BRICKS } from "./seed";
import { NOW } from "./taxonomy";

/* ⛔ ROUND THREE P1 · THE BOARD — the Wire's third register, and the one it
   never had. A wire service has three: the TAPE (what printed), the BOARD
   (where the market is) and the COPY (what people said). This tab was 9 982px
   of copy with a tape bolted on top and no board at all, which is why its
   headline asked a question its 42 posts could not answer.

   Source, opened in full: Bloomberg Live, refero screen
   ce1eb55d-49f9-41c3-bace-0b3dade075c4. What sits dead centre of that page is
   not a feed — it is a SEASONAL PERFORMANCE matrix, twelve rows by nine columns
   plus an Avg column, mono figures, one cell per period, a summary row along
   the bottom, read at a glance. The prose is the sidebar. Taken: the matrix as
   the centre of a live market page, the margin column and margin row that make
   every figure carry its own denominator, and mono for every numeral with sans
   for labels only. Not taken: its black ground, its red and green, its serif,
   its video, its subscription bar.

   ⛔ AND I CHECKED THE GRANULARITY AGAINST THE DATA BEFORE DRAWING IT, WHICH
   CHANGED THE DESIGN TWICE. Twelve fields by twenty-four hours: the platform
   settles about one brick a day, so 99% of that board is empty. Twelve fields
   by thirteen weeks — the granularity the research proposed — measures 54
   settlements over 156 cells, 0.35 each, and two thirds of it is still blank.
   Twelve fields by TWELVE MONTHS measures 300 settlements over 144 cells at 2.1
   each, and that is a matrix of figures rather than a scatter of dots. A board
   whose cells are mostly empty is not a board, it is a decorative grid, and I
   would have shipped one on the research as written. */
export type BoardCell = { n: number; gbp: number };
export type BoardMonth = { key: string; label: string; year: number };

function monthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function boardMonths(n = 12): BoardMonth[] {
  const out: BoardMonth[] = [];
  const d = new Date(NOW);
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push({ key: monthKey(m.getTime()), label: MON[m.getUTCMonth()], year: m.getUTCFullYear() });
  }
  return out;
}

export function board(n = 12) {
  const months = boardMonths(n);
  const idx = new Map(months.map((m, i) => [m.key, i]));
  const fields = [...new Set(BRICKS.map((b) => b.domain))];
  const grid = new Map<string, BoardCell[]>();
  for (const f of fields) grid.set(f, months.map(() => ({ n: 0, gbp: 0 })));

  for (const b of BRICKS) {
    if (b.state !== "settled" || !b.settledAt) continue;
    const i = idx.get(monthKey(b.settledAt));
    if (i === undefined) continue;
    const cell = grid.get(b.domain)![i];
    cell.n++;
    cell.gbp += b.consideration.reduce((t, p) => t + p.gbp, 0);
  }

  const rows = fields
    .map((domain) => {
      const cells = grid.get(domain)!;
      return {
        domain,
        cells,
        total: cells.reduce<BoardCell>((t, c) => ({ n: t.n + c.n, gbp: t.gbp + c.gbp }), { n: 0, gbp: 0 }),
      };
    })
    .sort((a, z) => z.total.gbp - a.total.gbp);

  const cols = months.map((_, i) =>
    rows.reduce<BoardCell>((t, r) => ({ n: t.n + r.cells[i].n, gbp: t.gbp + r.cells[i].gbp }), { n: 0, gbp: 0 }));
  const grand = cols.reduce<BoardCell>((t, c) => ({ n: t.n + c.n, gbp: t.gbp + c.gbp }), { n: 0, gbp: 0 });
  const max = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c.n)));

  return { months, rows, cols, grand, max };
}

/** The drill-down: what is actually in one cell of the Board. */
export function boardCell(domain: string, key: string) {
  return BRICKS
    .filter((b) => b.domain === domain && b.state === "settled" && b.settledAt && monthKey(b.settledAt) === key)
    .sort((a, z) => z.settledAt! - a.settledAt!);
}

/** One field's whole year, or one month across every field. */
export function boardRow(domain: string, months: BoardMonth[]) {
  const keys = new Set(months.map((m) => m.key));
  return BRICKS
    .filter((b) => b.domain === domain && b.state === "settled" && b.settledAt && keys.has(monthKey(b.settledAt)))
    .sort((a, z) => z.settledAt! - a.settledAt!);
}
export function boardCol(key: string) {
  return BRICKS
    .filter((b) => b.state === "settled" && b.settledAt && monthKey(b.settledAt) === key)
    .sort((a, z) => z.settledAt! - a.settledAt!);
}

/* ─── ROUND 17 · §Q10 · READING ACROSS THE PLATFORM, NOT DOWN ONE FIELD ──────

   ⛔ THIS IS THE NEW DEPTH, AND "NEW" IS DOING REAL WORK IN THAT SENTENCE.
   `BRIEF-17` §Q10 gates the Consensus's new depth behind Operator and says it
   retracts nothing, because what is free on a cold account stays free. THE
   BOARD IS NOT THAT. It arrived in round fourteen and has been free ever
   since; gating it now would take something away from every standard member
   who already has it, which is the one thing Q10 says gating must not do. The
   board stays open and this is gated instead.

   ⚑ AND IT ANSWERS THE TAB'S OWN SENTENCE, WHICH NOTHING ON IT DOES YET. His
   words are *"data ACROSS THE PLATFORM for users to access, and make insightful
   decisions based on it."* Everything the Consensus draws today is PER FIELD —
   a price, a wait, a column of settlements, a board you read one cell at a
   time. Nothing reads across.

   ⛔ AND THE OBVIOUS CROSS-READING IS NOT THERE, WHICH IS THE FINDING.
   The first version built co-occurrence: which fields are carried by the same
   venture. Measured, it said nothing — the top SIX pairs were all "Capital
   and …" at fourteen ventures each, and setting the ubiquitous fields aside
   left ZERO pairs, because ELEVEN OF TWELVE FIELDS APPEAR IN AT LEAST NINE OUT
   OF TEN VENTURES. Every venture on this platform touches nearly every field.
   A co-occurrence reading of that is a reading of the denominator.

   ✅ SO IT READS THE THING THAT DOES VARY: WHERE THE MONEY GOES AGAINST WHERE
   THE WORK GOES. A field's share of settled VALUE and its share of settled
   JOBS are two different numbers, and the gap between them is the decision a
   member is actually making — Legal at nine percent of the jobs and three of
   the money is a different career from Capital at the reverse. Both halves are
   counts of settled rows. Nothing is weighted, nothing is scored, and there is
   no ranking anybody could buy.                                              */

import { VENTURES } from "./seed";
import { DOMAIN_BY_ID } from "./taxonomy";
import type { DomainId } from "./types";

/** ⛔ WHY THE CO-OCCURRENCE READING IS ABSENT, KEPT SO THE SURFACE CAN SAY IT.
    A field in nearly every venture pairs with everything and tells you nothing.
    This product states an absence rather than filling it, and this is the
    absence: eleven of twelve. */
export function ubiquitous(): { domain: DomainId; ventures: number }[] {
  const total = VENTURES.length;
  const per = new Map<DomainId, number>();
  for (const v of VENTURES) {
    for (const d of new Set(BRICKS.filter((b) => b.venture === v.id).map((b) => b.domain))) {
      per.set(d, (per.get(d) ?? 0) + 1);
    }
  }
  return [...per.entries()]
    .filter(([, n]) => n >= total * 0.9)
    .map(([domain, ventures]) => ({ domain, ventures }))
    .sort((a, z) => z.ventures - a.ventures);
}

export interface Split {
  domain: DomainId;
  jobs: number;
  gbp: number;
  /** share of all settled jobs, and of all settled value */
  jobShare: number;
  gbpShare: number;
  /** ⛔ THE ONE NUMBER THAT IS THE POINT: value share minus job share. Positive
      means the field carries more money than work; negative, more work than
      money. It is a difference of two measured shares, not an index. */
  gap: number;
}

export function valueAgainstWork(): Split[] {
  const settled = BRICKS.filter((b) => b.state === "settled");
  const totalJobs = settled.length || 1;
  const totalGbp = settled.reduce((s, b) => s + b.consideration.reduce((t, p) => t + p.gbp, 0), 0) || 1;
  const per = new Map<DomainId, { jobs: number; gbp: number }>();
  for (const b of settled) {
    const e = per.get(b.domain) ?? { jobs: 0, gbp: 0 };
    e.jobs += 1;
    e.gbp += b.consideration.reduce((t, p) => t + p.gbp, 0);
    per.set(b.domain, e);
  }
  return [...per.entries()]
    .map(([domain, v]) => {
      const jobShare = v.jobs / totalJobs;
      const gbpShare = v.gbp / totalGbp;
      return { domain, jobs: v.jobs, gbp: v.gbp, jobShare, gbpShare, gap: gbpShare - jobShare };
    })
    .sort((a, z) => z.gap - a.gap);
}

export const fieldName = (d: DomainId) => DOMAIN_BY_ID[d]?.name ?? String(d);
