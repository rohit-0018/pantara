import { BRICKS, SETTLEMENTS, MEMBER_BY_HANDLE } from "./seed";
import { DISPUTES } from "./content";
import { NOW, DAY } from "./taxonomy";
import type { AssetKind, Brick, ConsiderationPart } from "./types";

/* Money objective 1: the four figures and the net, computed from the settlement
   rows at read time. Nothing is stored. */

export interface Position {
  owed: number;      /* work you delivered that has not released to you        */
  owing: number;     /* work delivered to you that you have not released       */
  settled: number;   /* released, in either direction, netted                  */
  held: number;      /* committed against a brick and not yet released         */
  net: number;
  byAsset: Record<string, { owed: number; owing: number; settled: number; held: number }>;
}

export function positionOf(handle: string): Position {
  const p: Position = { owed: 0, owing: 0, settled: 0, held: 0, net: 0, byAsset: {} };
  const bump = (k: AssetKind, f: keyof Omit<Position, "net" | "byAsset">, v: number) => {
    p[f] += v;
    p.byAsset[k] ??= { owed: 0, owing: 0, settled: 0, held: 0 };
    p.byAsset[k][f] += v;
  };

  for (const b of BRICKS) {
    const iAmHolder = b.holder === handle;
    const iAmIssuer = b.issuer === handle;
    if (!iAmHolder && !iAmIssuer) continue;

    for (const part of b.consideration) {
      const released = !!part.released;
      if (iAmHolder) {
        if (b.state === "settled" && released) bump(part.kind, "settled", part.gbp);
        else if (["delivered", "verified"].includes(b.state)) bump(part.kind, "owed", part.gbp);
        else if (b.state === "held") bump(part.kind, "held", part.gbp);
        else if (b.state === "disputed") bump(part.kind, "held", part.gbp);
        else if (b.state === "settled" && !released) bump(part.kind, "owed", part.gbp);
      } else if (iAmIssuer) {
        if (b.state === "settled" && released) bump(part.kind, "settled", -part.gbp);
        else if (["delivered", "verified"].includes(b.state)) bump(part.kind, "owing", part.gbp);
        else if (["held", "disputed"].includes(b.state)) bump(part.kind, "held", part.gbp);
        else if (b.state === "settled" && !released) bump(part.kind, "owing", part.gbp);
      }
    }
  }
  p.net = p.settled + p.owed - p.owing;
  return p;
}

/* Money objective 3: the cascade. Where one settlement went. The shares are
   constants — they are stated here rather than hidden, because a share that is
   a constant should not be dressed up as a computation. */
/* There is no verifier share any more, because there is no verifier. What was
   paid to a third party for attesting now stays with the person who did the
   work. The shares are constants, stated rather than computed. */
/* ⛔ ROUND NINE · THE STALE CONSTANT THE RENORMALISER WAS PAPERING OVER.
   The comment above says the verifier's 3.5% "now stays with the person who
   did the work" — and `doer` was never raised from 0.94. The shares summed to
   0.965, so the loop below divided by the sum and the page printed 97.4% and
   2.6% under a caption reading "Fixed shares, not a computation." It was a
   computation, and it was one that concealed a number nobody had updated.

   The shares sum to 1 now, in both cases, so there is nothing to normalise and
   the caption is true. */
export const CASCADE = {
  doer: 0.975,
  subBrick: 0.05,     /* only where the brick was split, carved out of the doer */
  platform: 0.025,
};

export interface CascadeSegment { label: string; share: number; gbp: number; to: string | null; link: string | null; why: string }

/* ─── ⛔ ROUND 37 · N5 · WHOSE CASCADE IT IS, AND THERE IS NO FALLBACK ───────

   > # ⛔ **A MEMBER WHO JOINED FIVE MINUTES AGO WAS SHOWN `CP-0577`, £1,034,760, ISSUED BY `esther` AND HELD BY `tomasl` — NEITHER OF WHOM EXISTS — UNDER THE HEADING "The cascade".**
   > *Two call sites, character for character: the member's own largest settled
   > job `?? the biggest settled job in the entire record`.*

   ⛔ **THE ROW SAYS FIND THE SHAPE, NOT THE LINE — so the shape is deleted.**
   *A function that cannot express the fallback is the only fix that stops a
   third call site being written next week; patching two `??`s leaves the
   pattern available and 960 lines for it to hide in.*

   ⚑ **AND IT RETURNS `null` RATHER THAN THROWING OR SUBSTITUTING.** *`null` is
   the true answer for a member who has settled nothing, and the surfaces say so
   in words — which is the END: "a member with nothing in play is told so
   once."* */
export function cascadeFor(you: string): Brick | null {
  const mine = BRICKS.filter((b) => b.state === "settled" && (b.holder === you || b.issuer === you));
  if (!mine.length) return null;
  const worth = (b: Brick) => b.consideration.reduce((t, x) => t + x.gbp, 0);
  return mine.sort((a, z) => worth(z) - worth(a))[0];
}

export function cascadeOf(b: Brick): CascadeSegment[] {
  const total = b.consideration.reduce((s, x) => s + x.gbp, 0);
  const split = !!b.splitWith;
  const segs: CascadeSegment[] = [
    { label: "The holder", share: split ? CASCADE.doer - CASCADE.subBrick : CASCADE.doer, gbp: 0, to: b.holder, link: b.holder ? `/record/${b.holder}` : null, why: "The party who did the work and delivered against the criteria." },
  ];
  if (split) segs.push({ label: "Sub-brick holder", share: CASCADE.subBrick, gbp: 0, to: b.splitWith!, link: `/record/${b.splitWith}`, why: "Both names are written to the record; consideration splits with it." });
  segs.push({ label: "Platform", share: CASCADE.platform, gbp: 0, to: null, link: null, why: "Pantara's own share. It is outside the flow of funds; this is billed, not withheld from escrow." });
  /* No renormalisation: the shares are constants and they sum to 1. The last
     segment absorbs the rounding so the parts always add back to the whole —
     a cascade whose pieces do not sum to the settlement is not a cascade. */
  let drawn = 0;
  segs.forEach((x, i) => {
    x.gbp = i === segs.length - 1 ? total - drawn : Math.round(total * x.share);
    drawn += x.gbp;
  });
  return segs;
}

/* Money objective 5: failure and unwinding, written without anyone intervening. */
export function unwindings(handle: string) {
  return BRICKS
    .filter((b) => (b.issuer === handle || b.holder === handle) && ["expired", "returned"].includes(b.state))
    .map((b) => ({
      brick: b,
      returned: b.consideration.reduce((s, p) => s + p.gbp, 0),
      at: b.deadline,
      reason: b.state === "expired"
        ? "The deadline passed with nobody holding it. The escrow expired and the committed consideration went back to the issuer."
        : "The holder handed it back. The hold lapsed, the consideration returned, and a row went to both parties' records.",
    }))
    .sort((a, z) => z.at - a.at);
}

/* Money objective 4: the deferred half, with its own release conditions. */
export function deferredPositions(handle: string) {
  const out: { brick: Brick; part: ConsiderationPart; idx: number; releasesOn: string; monthsLeft: number | null }[] = [];
  for (const b of BRICKS) {
    if (b.holder !== handle) continue;
    b.consideration.forEach((p, idx) => {
      if (!p.vesting && !p.milestone) return;
      if (p.released) return;
      const start = b.settledAt ?? b.verifiedAt ?? b.claimedAt ?? b.postedAt;
      const monthsElapsed = Math.floor((NOW - start) / (30 * DAY));
      const monthsLeft = p.vesting ? Math.max(0, p.vesting.months - monthsElapsed) : null;
      out.push({
        brick: b, part: p, idx,
        releasesOn: p.milestone
          ? `On: ${p.milestone}`
          /* ⛔ "1 months to go" — a plural on a literal one, and it was on the
             page the whole time. Found by driving `/money/pending` as a person
             rather than by reading the template. */
          : monthsElapsed < (p.vesting?.cliffMonths ?? 0)
          ? (() => { const n = p.vesting!.cliffMonths - monthsElapsed; return `Cliff not reached — ${n} month${n === 1 ? "" : "s"} to go`; })()
          : `Vesting monthly, ${monthsLeft} of ${p.vesting!.months} remaining`,
        monthsLeft,
      });
    });
  }
  return out.sort((a, z) => z.part.gbp - a.part.gbp);
}

/* Money objective 7: the export, drawn from the hold and release rows. */
export function exportRows(handle: string) {
  const rows = SETTLEMENTS.filter((s) => s.from === handle || s.to === handle);
  const byAsset: Record<string, { held: number; released: number; refunded: number; count: number }> = {};
  for (const r of rows) {
    byAsset[r.asset] ??= { held: 0, released: 0, refunded: 0, count: 0 };
    const sign = r.to === handle ? 1 : -1;
    if (r.kind === "hold") byAsset[r.asset].held += r.gbp * sign;
    if (r.kind === "release") byAsset[r.asset].released += r.gbp * sign;
    if (r.kind === "refund") byAsset[r.asset].refunded += r.gbp;
    byAsset[r.asset].count++;
  }
  return { rows: rows.sort((a, z) => z.at - a.at), byAsset };
}

export function disputeHolds(handle: string) {
  return DISPUTES
    .filter((d) => d.raisedBy === handle || d.against === handle)
    .map((d) => ({ dispute: d, brick: BRICKS.find((b) => b.code === d.brick)! }))
    .filter((x) => x.brick);
}

/* The four positions, itemised. A figure with no rows behind it is a claim; the
   rows are what make it checkable, and they are what the four doors open onto. */
export type Bucket = "owed" | "owing" | "held" | "settled";
export type Line = { brick: Brick; gbp: number; why: string };

export function linesFor(handle: string): Record<Bucket, Line[]> {
  const out: Record<Bucket, Line[]> = { owed: [], owing: [], held: [], settled: [] };
  const push = (k: Bucket, brick: Brick, gbp: number, why: string) => {
    const row = out[k].find((r) => r.brick.code === brick.code);
    if (row) row.gbp += gbp; else out[k].push({ brick, gbp, why });
  };

  for (const b of BRICKS) {
    const iAmHolder = b.holder === handle;
    const iAmIssuer = b.issuer === handle;
    if (!iAmHolder && !iAmIssuer) continue;
    for (const part of b.consideration) {
      const released = !!part.released;
      /* ⛔ ROUND 15 · §M5 · A LINE SAYS WHAT RELEASED IT, AND THAT IS NOT A
         PHRASE — it is the criterion's own text off the settlement row's
         `cause`. Before this every released line read "You delivered and it was
         released", which is the state machine describing itself. A holder
         reading Money wants to know WHICH test let the money go, and the record
         has held the answer since the binding was added. */
      const rel = SETTLEMENTS.find((x) => x.brick === b.code && x.kind === "release" && x.part === b.consideration.indexOf(part));
      const cause = rel?.cause;
      if (iAmHolder) {
        if (b.state === "settled" && released) push("settled", b, part.gbp, cause ? `Released on: ${cause}` : "You delivered and it was released");
        else if (released) push("settled", b, part.gbp, cause ? `Released on: ${cause}` : "Released early against a criterion");
        else if (["delivered", "verified"].includes(b.state)) push("owed", b, part.gbp, b.state === "verified" ? "Confirmed, awaiting release" : "Delivered, awaiting a confirmation");
        else if (b.state === "held") push("held", b, part.gbp, part.onCriterion
          ? `Locked until: ${b.criteria.find((c) => c.id === part.onCriterion)?.text ?? "a named criterion"}`
          : "You hold it; the money is locked against the criteria");
        else if (b.state === "disputed") push("held", b, part.gbp, "Frozen while the dispute runs");
        else if (b.state === "settled") push("owed", b, part.gbp, "Settled but this component has not moved");
      } else if (iAmIssuer) {
        if (b.state === "settled" && released) push("settled", b, -part.gbp, cause ? `Released on: ${cause}` : "You issued it and it was paid");
        else if (released) push("settled", b, -part.gbp, cause ? `Released on: ${cause}` : "Released early against a criterion");
        else if (["delivered", "verified"].includes(b.state)) push("owing", b, part.gbp, b.state === "verified" ? "Confirmed — yours to release" : "Delivered to you, not yet confirmed");
        else if (["held", "disputed"].includes(b.state)) push("held", b, part.gbp, b.state === "disputed" ? "Frozen while the dispute runs" : "Committed against the criteria");
        else if (b.state === "settled") push("owing", b, part.gbp, "Settled but this component has not moved");
      }
    }
  }
  for (const k of Object.keys(out) as Bucket[])
    out[k].sort((a, z) => Math.abs(z.gbp) - Math.abs(a.gbp));
  return out;
}

/* ─── §AF3 · HELD, RELEASED AND OUTSTANDING ARE THREE DIFFERENT THINGS ───────

   The four figures above answer "who owes whom". They cannot answer the
   question a payment TIMING introduces, which is "when does it move":

     HELD         money in escrow against a job right now. Real, locked, and
                  not yours until the job closes.
     RELEASED     money that has actually moved. Yours.
     OUTSTANDING  a promise with a date on it and nothing behind it yet —
                  every part paid on delivery, on confirmation or on a schedule
                  where nothing has been locked. This is the figure a person
                  carrying three jobs for ninety days is exposed to, and before
                  the payment model existed the product could not state it.

   UP FRONT is carried beside them because it is the answer to the other half:
   how much of what you are owed lands before you do the work rather than after. */

import { paySplit, jobMoney } from "./blocks";

export interface Timing {
  held: number;
  released: number;
  outstanding: number;
  /** of everything you are due, how much is paid on signing */
  upfront: number;
  /** the same three, but for money you owe rather than money you are owed */
  owingHeld: number;
  owingOutstanding: number;
  /** jobs where you are exposed to an outstanding promise, worst first */
  exposure: { brick: Brick; gbp: number; days: number; deferred: boolean }[];
}

export function timingOf(handle: string): Timing {
  const t: Timing = { held: 0, released: 0, outstanding: 0, upfront: 0, owingHeld: 0, owingOutstanding: 0, exposure: [] };
  for (const b of BRICKS) {
    const mine = b.holder === handle, theirs = b.issuer === handle;
    if (!mine && !theirs) continue;
    if (["expired", "returned"].includes(b.state)) continue;
    const m = jobMoney(b);
    if (mine) {
      t.held += m.held; t.released += m.released; t.outstanding += m.outstanding;
      t.upfront += paySplit(b.consideration).upfront;
      /* ⛔ ROUND NINE · `&& b.state !== "settled"` MADE THE ITEMISATION COUNT A
         DIFFERENT SET FROM THE FIGURE IT ITEMISES. `t.outstanding` counted every
         job; this list dropped the settled ones. The screen printed
         "Outstanding £690k" and, 120px below, eight jobs summing to £136,500 —
         20% of the figure directly above them, with nothing reconciling the
         rest.

         A settled job with consideration that is neither released nor locked is
         exactly "a promise with nothing behind it"; it is deferred, and being
         deferred is the interesting part, not a reason to hide it. Same set,
         both ways, and the row says which kind it is. */
      if (m.outstanding > 0) {
        t.exposure.push({
          brick: b, gbp: m.outstanding, deferred: b.state === "settled",
          days: Math.max(0, Math.round((b.deadline - NOW) / DAY)),
        });
      }
    } else {
      t.owingHeld += m.held; t.owingOutstanding += m.outstanding;
    }
  }
  t.exposure.sort((a, z) => z.gbp - a.gbp);
  return t;
}

/** Every open job in the market, split by whether it pays before the work.
    Money objective: a person choosing what to take needs the market's answer,
    not only their own position. */
export function upfrontMarket(): { jobs: number; upfront: number; total: number; share: number } {
  const open = BRICKS.filter((b) => b.state === "open" && b.visibility === "public");
  let upfront = 0, total = 0, jobs = 0;
  for (const b of open) {
    const s = paySplit(b.consideration);
    upfront += s.upfront; total += s.total;
    if (s.upfront > 0) jobs++;
  }
  return { jobs, upfront, total, share: total ? upfront / total : 0 };
}

/* ⛔ ROUND 20 · W6 · `projectMoney` LIVES IN `blocks.ts`, NOT HERE, AND THE
   REASON IS A CYCLE THAT BROKE THE PRODUCT.

   It was written here — the money file is its natural home — and `blocks.ts`
   imported it. **But this file already imports `paySplit` and `jobMoney` from
   `blocks.ts`, so the two became mutually dependent, and `/analyst` and
   `/flows` started serving "This page couldn't load."** *An ESM cycle does not
   fail at build: whichever module is evaluated second finds the first one's
   `const` bindings still in the temporal dead zone, so it fails at RUNTIME, on
   some routes and not others, depending on import order.*

   ⚑ **`npm run job` caught it — 8 findings on two surfaces this row never
   touched — and `tsc` did not.** *A type checker cannot see an initialisation
   order.*

   ⛔ **SO IT SITS BESIDE `paySplit`, WHICH IT NEEDS, AND IS RE-EXPORTED HERE SO
   A CALLER MAY IMPORT IT FROM THE MONEY FILE.** *The row asks for ONE function
   and one it is; which file holds it is not the claim.* */
export { projectMoney, type ProjectMoney } from "./blocks";
