import { APPROVALS } from "./seed";

/* ── THE RECIPROCAL-VERIFICATION RING ─────────────────────────────────────── */

/* ⛔ ROUND NINE · THIS DETECTOR COULD NEVER RETURN ANYTHING.
     The key was built from a SORTED pair and then looked up REVERSED, so the
     second clause was false by construction unless the two handles were equal.
     Run against the real record: 816 pairs, 814 with two or more rows, result
     zero. On screen that printed "Flagged 0" and "0 pairs currently carry the
     mark" beside a ladder step called "A mark on both walls" and a member
     struck through for a reciprocal verification ring. Three statements
     contradicting each other on one screen, and nothing to find them.

     And the sorted key was hiding the thing it was meant to measure. Merging
     both directions into one bucket loses direction, and DIRECTION IS THE
     WHOLE SIGNAL: two people confirming each other is not suspicious, two
     people confirming ONLY each other is. So ticks are counted directionally,
     a pair qualifies when they flow both ways, and it is flagged only when
     that pair is most of what BOTH parties have ever confirmed.

   ⛔ ROUND THREE T17 · AND IT LIVED INSIDE `src/app/trust/page.tsx`, EXPORTED
   NOWHERE — so the mark it computes landed on ZERO walls while `MANIFEST.tsv:61`
   and `manifest.ts` both claimed "the mark lands on both walls". Driven against
   the record: `/record/junia` had 0 occurrences of it and `/record/roland` had 2,
   both of which were his removal REASON string rather than the detector's mark.
   A rule enforced on one route and claimed on two is a rule the product does not
   have. */

/** Pairs who confirm only each other, as `[a|b, ticks]`, worst first. */
export function ringPairs(): [string, number][] {
  const RING_SHARE = 0.6;
  const out = new Map<string, number>();          /* who ticked whom, directed */
  const total = new Map<string, number>();        /* how much each has ticked  */
  for (const v of APPROVALS) {
    out.set(`${v.handle}|${v.counterparty}`, (out.get(`${v.handle}|${v.counterparty}`) ?? 0) + 1);
    total.set(v.handle, (total.get(v.handle) ?? 0) + 1);
  }
  return [...new Set(APPROVALS.map((v) => [v.handle, v.counterparty].sort().join("|")))]
    .map((k) => {
      const [a, b] = k.split("|");
      const ab = out.get(`${a}|${b}`) ?? 0, ba = out.get(`${b}|${a}`) ?? 0;
      const shareA = ab / Math.max(1, total.get(a) ?? 0);
      const shareB = ba / Math.max(1, total.get(b) ?? 0);
      return { k, a, b, both: ab + ba, shareA, shareB };
    })
    /* ticks in BOTH directions, more than once each way, and for both of them
       this one counterparty is most of their confirming */
    .filter((r) => r.both >= 4 && Math.min(r.shareA, r.shareB) >= RING_SHARE)
    .sort((x, z) => Math.min(z.shareA, z.shareB) - Math.min(x.shareA, x.shareB))
    .slice(0, 4)
    .map((r) => [r.k, r.both] as [string, number]);
}

/** Does this member carry the mark, and with whom? */
export function ringFor(handle: string): { with: string; ticks: number } | null {
  for (const [k, ticks] of ringPairs()) {
    const [a, b] = k.split("|");
    if (a === handle) return { with: b, ticks };
    if (b === handle) return { with: a, ticks };
  }
  return null;
}
