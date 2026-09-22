/* ─── ROUND 20 · W3 · MONEY THAT CANNOT MOVE ────────────────────────────────

   ⛔ **THE MOST COMMON OVERDUE CONDITION IN THIS PRODUCT IS NOT THAT NOBODY IS
   WORKING ON SOMETHING. IT IS THAT THE WORK IS FINISHED AND NOBODY CLOSED IT.**

   **Driven today, and the two figures in circulation are BOTH right because
   they count different populations:**

     · **18 of 18** delivered jobs anywhere await the issuer's signature.
     · **8 of those sit inside a project** — which is the brief's figure.
     · **All 18** have the holder's signature already stamped.
     · **All 18** have money locked in escrow: **£526,600**, £178,900 of it
       inside projects.
     · Oldest **358 days**, on the product's own clock.

   > # ⛔ **THE ONE THING I GOT WRONG HERE IS THE MOST USEFUL FINDING IN THE FILE, SO IT IS WRITTEN DOWN RATHER THAN QUIETLY FIXED.**
   > **My first pass measured every age with `Date.now()` and reported the
   > brief's list as stale by ten days on every entry. THE BRIEF WAS RIGHT AND
   > I WAS WRONG.**
   > ⚑ *`taxonomy.ts`'s `NOW` is pinned to **2026-09-12**; the wall clock is
   > **2026-09-22** — a ten-day gap that grows by one day every day.*
   > ⛔ **SO ANY FIGURE DRIVEN WITH `Date.now()` DISAGREES WITH THE PRODUCT BY
   > THE AGE OF THE PINNED CLOCK, AND THE DISAGREEMENT LOOKS EXACTLY LIKE A
   > STALE DOCUMENT.** *I nearly "corrected" eight true figures.* **Anything
   > measuring days-ago imports `NOW`. Nothing calls `Date.now()`.**
   >
   > *The same error made me refute the row's structural claim. Re-driven on the
   > product's clock: **11 live project jobs past their deadline, 8 of them
   > delivered, 3 open** — the row's own figure, and it stands.* **The most
   > common overdue condition in a project is not that nobody is working on it;
   > it is that the work is finished and nobody closed it.**

   > # ⛔ **AND THE FACT THAT DECIDES THE DESIGN IS IN NEITHER THE BRIEF NOR THE DESK'S MESSAGE: THE SIGNED-IN MEMBER HAS NO PRESS.**
   > **She is the HOLDER on 3 of the 18 — £68,700 of her own money — and the
   > ISSUER on ZERO of them.** *Every one of those eighteen signatures belongs
   > to somebody else.* **So a row that ends in "sign it" offers her a control
   > she cannot press, which is the one thing `ActBtn` exists to stop.** What
   > she can do is ASK, and the record settles that: it writes a row into the
   > issuer's inbox.                                                          */

import { BRICKS, SETTLEMENTS, ME, MEMBER_BY_HANDLE } from "./seed";
import { NOW, DAY } from "./taxonomy";
import type { Brick } from "./types";

/** hold minus everything that left again — the money actually locked. */
export function escrowOn(code: string): number {
  let held = 0;
  for (const r of SETTLEMENTS) {
    if (r.brick !== code) continue;
    if (r.kind === "hold") held += r.gbp;
    else if (r.kind === "release" || r.kind === "refund") held -= r.gbp;
  }
  return Math.max(0, held);
}

export interface Frozen {
  brick: Brick;
  /** whose signature it is waiting on */
  signer: string;
  signerName: string;
  days: number;
  gbp: number;
  /** ⛔ the three relations, and they decide which act is offered */
  yoursToSign: boolean;
  yoursToWaitFor: boolean;
  inProject: boolean;
}

export function frozen(me: string = ME): Frozen[] {
  return BRICKS
    .filter((b) => b.state === "delivered" && !b.approvals.issuer)
    .map((b) => ({
      brick: b,
      signer: b.issuer,
      signerName: MEMBER_BY_HANDLE[b.issuer]?.name ?? b.issuer,
      days: Math.max(0, Math.round((NOW - (b.deliveredAt ?? NOW)) / DAY)),
      gbp: escrowOn(b.code),
      yoursToSign: b.issuer === me,
      yoursToWaitFor: b.holder === me,
      inProject: !!b.block,
    }))
    /* ⛔ THE LONGEST WAIT FIRST, ALWAYS. A sum sorted by size buries the
       358-day one under the expensive one, and the age is the scandal. */
    .sort((a, z) => z.days - a.days);
}

export interface FrozenSum {
  rows: Frozen[]; n: number; gbp: number;
  oldest: number;
  yours: Frozen[]; yoursGbp: number;
  toSign: Frozen[];
  inProject: number; inProjectGbp: number;
}

export function frozenSum(me: string = ME): FrozenSum {
  const rows = frozen(me);
  const yours = rows.filter((r) => r.yoursToWaitFor);
  const inP = rows.filter((r) => r.inProject);
  return {
    rows, n: rows.length,
    gbp: rows.reduce((t, r) => t + r.gbp, 0),
    oldest: rows[0]?.days ?? 0,
    yours, yoursGbp: yours.reduce((t, r) => t + r.gbp, 0),
    toSign: rows.filter((r) => r.yoursToSign),
    inProject: inP.length, inProjectGbp: inP.reduce((t, r) => t + r.gbp, 0),
  };
}
