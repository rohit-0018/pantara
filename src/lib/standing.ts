import { STANDING_LOG, APPROVALS, BRICKS, MEMBER_BY_HANDLE } from "./seed";
import type { StandingEvent } from "./types";

/* ── Beta posterior ───────────────────────────────────────────────────────
   My Record objective 2: "a Beta posterior over an append only event log in
   which the k-th delivery to the same counterparty is worth 1/k". The prior is
   Beta(2,2) (Race objective 9). Completions and failures are the only inputs.
   Nothing else writes here — not logins, posts, follows, replies or calls.     */

const PRIOR_A = 2, PRIOR_B = 2;

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betacf(a: number, b: number, x: number): number {
  const FPMIN = 1e-30;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < 3e-9) break;
  }
  return h;
}

/** Regularised incomplete beta — the Beta CDF. */
export function betaCdf(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/** Quantile by bisection. Used for the credible interval, which is never hidden. */
export function betaQuantile(p: number, a: number, b: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (betaCdf(mid, a, b) < p) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface Standing {
  handle: string;
  /** 1–100, and it can fall. */
  score: number;
  alpha: number;
  beta: number;
  /** the denominator, always shown beside the score */
  delivered: number;
  failed: number;
  /** How many different people have ACCEPTED this member’s work. Under the
      mutual model this is the confidence signal: one person accepting eleven
      jobs is one accepter, not eleven. */
  acceptedBy: number;
  /** How many different people this member has worked with at all. */
  distinctCounterparties: number;
  /** 90% credible interval, as a width in score points */
  lo: number;
  hi: number;
  width: number;
  band: "new" | "established" | "proven";
  bandReason: string;
  weightedDelivered: number;
  events: StandingEvent[];
}

const cache = new Map<string, Standing>();

/* ─── ⛔ ROUND 28 · L3 · THE CACHE HAD NO WAY OUT, AND THE BRIEF NAMED IT ────
   > *"`standing.ts:88` caches per handle and nothing ever clears it — while
   > every other overlay in this build has an explicit refresh."*
   ⛔ **IT IS WORSE THAN A STALE READ: `standingOf` IS CALLED DURING RENDER**, so
   a figure read once is frozen for the life of the process — and `L3` makes
   these figures MOVE. *An overlay that tops up the array this was computed from
   has to invalidate it in the same breath; `lib/db/standing.ts` does.* */
export function forgetStanding(handle?: string): void {
  if (handle) cache.delete(handle);
  else cache.clear();
}

export function standingOf(handle: string): Standing {
  const hit = cache.get(handle);
  if (hit) return hit;

  const events = STANDING_LOG.filter((e) => e.handle === handle);
  let a = PRIOR_A, b = PRIOR_B, delivered = 0, failed = 0, weighted = 0;
  const counterparties = new Set<string>();
  for (const e of events) {
    counterparties.add(e.counterparty);
    if (e.kind === "completion") { a += e.weight; delivered++; weighted += e.weight; }
    else { b += e.weight; failed++; }
  }
  /* Who has ACCEPTED this member's work. One person accepting eleven jobs is one
     counterparty, not eleven — which is the whole reason the column exists.

     ⛔ **ROUND 28 · L3 · AND IT IS READ FROM THE EVENTS TOO, NOT ONLY FROM
     `APPROVALS`.** *Driven at 1440: a member whose first real delivery had just
     been verified read* **"1 delivery accepted by 0 counterparties"** *— a
     sentence that contradicts itself in eight words.* **`APPROVALS` is the
     generated record's approvals array; a real tick writes the `ticks` table,
     and a real completion event already carries the one fact this set is
     for.** ⚑ *A union, because a seeded member's history is in `APPROVALS` and
     a real member's is in their events, and both are true.* */
  const accepters = new Set([
    ...APPROVALS.filter((a) => a.by === "issuer" && a.counterparty === handle).map((a) => a.handle),
    ...events.filter((e) => e.kind === "completion").map((e) => e.counterparty),
  ]);

  const mean = a / (a + b);
  const lo = betaQuantile(0.05, a, b) * 100;
  const hi = betaQuantile(0.95, a, b) * 100;

  /* Bands read alone — properties of one member, no comparison. */
  let band: Standing["band"] = "new";
  let bandReason = "No accepted deliveries yet";
  if (delivered >= 15 && accepters.size >= 5) {
    band = "proven";
    bandReason = `${delivered} deliveries accepted by ${accepters.size} different counterparties`;
  } else if (delivered >= 1) {
    band = "established";
    bandReason = `${delivered} ${delivered === 1 ? "delivery" : "deliveries"} accepted by ${accepters.size} different ${accepters.size === 1 ? "counterparty" : "counterparties"}`;
  }

  const s: Standing = {
    handle,
    score: delivered + failed === 0 ? 0 : Math.round(mean * 100),
    alpha: a, beta: b,
    delivered, failed,
    acceptedBy: accepters.size,
    distinctCounterparties: counterparties.size,
    lo: Math.round(lo), hi: Math.round(hi), width: Math.round(hi - lo),
    band, bandReason,
    weightedDelivered: weighted,
    events,
  };
  cache.set(handle, s);
  return s;
}

/* ─── ROUND 9V · THE LEDGER — the standing replayed from its own log ──────────

   ⛔ THE POSTERIOR AT EVERY PREFIX OF THE EVENT LOG, AND IT IS THE SAME
   ARITHMETIC `standingOf` RUNS ABOVE — the same accumulator, the same prior,
   the same `betaQuantile` at the same two probabilities. A second copy of this
   fold would be R3-2 in a new place: two functions computing one number, drifting
   the first time either is touched. `step()` is the single statement they share.

   What this makes drawable is the one thing a record product should be able to
   show and could not: **a standing being EARNED**. The score moves as work is
   accepted or handed back, and the 90% interval — which is the honest half —
   starts enormous on a Beta(2,2) prior with no evidence and narrows every time
   somebody accepts something. A thin record and a thick record cannot read
   alike, which is the rule `StandingFigure` already states in words. */
export interface StandingStep {
  at: number;
  /** the score after this event, 1–100 */
  score: number;
  lo: number;
  hi: number;
  kind: StandingEvent["kind"];
  counterparty: string;
  /** deliveries accepted so far — the denominator at this point */
  delivered: number;
}

function step(a: number, b: number) {
  return {
    score: Math.round((a / (a + b)) * 100),
    lo: Math.round(betaQuantile(0.05, a, b) * 100),
    hi: Math.round(betaQuantile(0.95, a, b) * 100),
  };
}

export function standingSeries(handle: string): StandingStep[] {
  const events = STANDING_LOG.filter((e) => e.handle === handle);
  let a = PRIOR_A, b = PRIOR_B, delivered = 0;
  const out: StandingStep[] = [];
  for (const e of events) {
    if (e.kind === "completion") { a += e.weight; delivered++; } else { b += e.weight; }
    out.push({ at: e.at, ...step(a, b), kind: e.kind, counterparty: e.counterparty, delivered });
  }
  return out;
}

/** Settled cash flowed to a member, by asset kind. */
export function settledTo(handle: string) {
  const rows = BRICKS.filter((b) => b.holder === handle && b.state === "settled");
  let gbp = 0;
  for (const b of rows) for (const p of b.consideration) if (p.released) gbp += p.gbp;
  return { gbp, count: rows.length };
}

export function domainsWorked(handle: string): string[] {
  return [...new Set(
    BRICKS.filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"))
      .map((b) => b.domain),
  )];
}

export const ALL_STANDINGS = () =>
  Object.keys(MEMBER_BY_HANDLE)
    .filter((h) => h !== "pantara")
    .map(standingOf);

/* Earned faces: 75, 125 and 200 deliveries verified by other people. */
export function earnedFace(delivered: number): { tier: 1 | 2 | 3; ink: string; write: string; lit: string; name: string } | null {
  /* `ink` FILLS the face; `write` WRITES the name on paper; `lit` writes it on
     the dark room, where the first two are 2.43:1. Two of the three tier
     colours measure under AA as type on paper — Verdigris 4.06:1, Gold 3.12 —
     so the member with the most delivered work had their name in the least
     readable ink in the product. The mark is unchanged; see the note in
     `globals.css` beside the three deep tokens. */
  if (delivered >= 200) return { tier: 3, ink: "var(--color-gold)", write: "var(--color-gold-deep)", lit: "var(--color-gold-lit)", name: "Gold" };
  if (delivered >= 125) return { tier: 2, ink: "var(--color-verdigris)", write: "var(--color-verdigris-deep)", lit: "var(--color-verdigris-lit)", name: "Verdigris" };
  if (delivered >= 75) return { tier: 1, ink: "var(--color-iron)", write: "var(--color-iron-deep)", lit: "var(--color-iron-lit)", name: "Iron" };
  return null;
}

/* ─── ROUND ELEVEN · N3 · R1 · THE COUNTERSIGNATURE INDEX ─────────────────────

   ⛔ WHAT `FOUND-NOT-FIXED.md` 3 RECORDS: *"the record shows what was accepted
   but not the SHAPE of who accepted it: **one client twenty times reads
   identically to twenty clients once**, and the second is the thing this
   market is for. The denominator exists in the data (`Approval.counterparty`)
   and is not drawn."*

   Measured on this record: **32 deliveries, 24 different accepters, and the
   largest single relationship is 3 of 30.** That is a broad record, and the
   page said only "32 deliveries accepted by 24 different counterparties" —
   two numbers a reader has to divide in their head to learn the one fact that
   distinguishes a market from a retainer.

   ⚑ IT IS A COUNT OF PEOPLE, NOT A SCORE. Nothing here ranks a record as
   better or worse; a record concentrated in one client is a real and
   respectable shape, and a freelancer with one long engagement should not be
   told they are worse than somebody with twenty strangers. The object says
   WHICH shape, and the words say what each means. */
export interface Countersigned {
  /** one bar per accepter, largest first */
  runs: { handle: string; n: number }[];
  total: number;
  /** the share the single largest relationship accounts for */
  topShare: number;
}

export function countersigned(handle: string): Countersigned {
  const by = new Map<string, number>();
  for (const a of APPROVALS) {
    if (a.by !== "issuer" || a.counterparty !== handle) continue;
    by.set(a.handle, (by.get(a.handle) ?? 0) + 1);
  }
  const runs = [...by].map(([h, n]) => ({ handle: h, n })).sort((a, z) => z.n - a.n);
  const total = runs.reduce((t, r) => t + r.n, 0);
  return { runs, total, topShare: total ? (runs[0]?.n ?? 0) / total : 0 };
}
