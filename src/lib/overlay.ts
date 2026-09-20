import { BRICKS } from "./seed";
import { POSTS } from "./content";
import { NOW, DAY } from "./taxonomy";
import type { DomainId } from "./types";

/* ⛔ ITS OWN MODULE, AND THAT IS THE IMPORT GRAPH TALKING. `content.ts` imports
   `consensus.ts` — the feed reads the price reference — so the overlay could
   not live beside the other Consensus computations without `consensus.ts`
   importing `POSTS` straight back. ES modules tolerate that cycle and then
   hand you an empty array at evaluation time, which is a fault that appears as
   "no events" and never as an error. A third module imports both and neither
   imports it. */

/* ─── ROUND 15 · §M7 · THE POLICY AND EVENT OVERLAY ──────────────────────────

   `SPEC.md` The Consensus §6: *"Places dated external events against the demand
   series so that a category's movement can be read beside them. This is a
   proposal requiring an events table that does not exist."*

   ⛔ AND THE PRODUCT HAS BEEN PRINTING THAT SENTENCE AS A REFUSAL WHILE HOLDING
   THE TABLE. `/consensus/limits` says, in the "What it cannot tell you" panel:
   *"No. The overlay needs an events table with dated regulatory items, and no
   such table exists."* Measured: FOUR posts carry an `outsideEvent` with a
   SOURCE, a dated post, and an INSTRUMENT that is a type code —

     FCA Register       · SEC.AUDIT.FULL      · Guidance issued on custody…
     FCA Register       · PROTO.BRIDGE        · Transitional provisions extended…
     Official Journal   · PROTO.RUST.CLIENT   · Registration granted…
     Companies House    · TOKEN.SIM           · Guidance issued on custody…

   A dated regulatory item, its source, and the exact instrument it bears on.
   That is the table. It has existed since whichever round added `outsideEvent`
   and the refusal beside it was never revisited — the eighth rule this round
   has found written down and unread, and the first where the product refused a
   feature it already had the data for.

   ⛔ WHAT THE REFUSAL GOT RIGHT AND WHAT IT KEEPS. *"An overlay assembled from
   keywords would be a claim the record cannot support"* is correct and still
   binds: nothing here matches a headline against a field by reading words. An
   event attaches to a series only where its `instrument` IS that series' type
   code, which is an identifier the record wrote, not a resemblance.

   ⛔ AND THE OVERLAY REFUSES THE ONLY THING ANYBODY WANTS FROM IT. Four events
   cannot say what a rule did to a price. Placing a mark on a week and letting
   a reader infer causation is exactly the claim this product exists not to
   make, so the overlay places the event, names its source, and says in words
   that it is a date beside a line and not an explanation of it. */

export interface PolicyEvent {
  at: number;
  source: string;
  instrument: string;
  headline: string;
  domain: DomainId;
  /** which week of a series it falls in, filled by `overlayFor` */
  week?: number;
}

/** Every dated external item the record holds, newest first. */
export function policyEvents(): PolicyEvent[] {
  const out: PolicyEvent[] = [];
  for (const p of POSTS) {
    if (!p.outsideEvent) continue;
    const b = BRICKS.find((x) => x.typeCode === p.outsideEvent!.instrument);
    if (!b) continue;
    out.push({
      at: p.at, source: p.outsideEvent.source, instrument: p.outsideEvent.instrument,
      headline: p.outsideEvent.headline, domain: b.domain,
    });
  }
  return out.sort((a, z) => z.at - a.at);
}

/** ⛔ PLACED BY IDENTIFIER, NEVER BY RESEMBLANCE. An event lands on a series
    only where the type code it names belongs to that series' field, and the
    week is computed from the same arithmetic `settledSeries` uses — so the mark
    sits on the column it is about rather than near it. */
export function overlayFor(domain: DomainId | null, weeks = 26): PolicyEvent[] {
  return policyEvents()
    .filter((e) => !domain || e.domain === domain)
    .map((e) => {
      const w = Math.floor((NOW - e.at) / (7 * DAY));
      return { ...e, week: weeks - 1 - w };
    })
    .filter((e) => e.week! >= 0 && e.week! < weeks);
}
