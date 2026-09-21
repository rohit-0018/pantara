/* ─── ROUND 17 · §③ Q8 · WHAT A TIER BUYS: PLACES, NEVER POSITION ────────────

   ⛔ HIS RULING WAS "HAVE A THINK ABOUT WHAT IS BEST", SO THIS FILE IS THE
   ANSWER AND ITS REASONING, WRITTEN SO HE CAN OVERRULE IT ON SIGHT.

   `/premium` promises, in print, in two places and on `/welcome` in a third:
   *"Money buys capacity. It cannot buy a better place in anything anybody
   sees."* and *"No match, search result or board moves. No category opens
   because you paid."*

   ⛔ AND THE REASON THAT PROMISE CANNOT BE SOFTENED IS ARITHMETIC, NOT TASTE.
   The Market's default sort is MOST LOOKED AT — `b.opens`, a count of real
   rows. A paid boost applied there would not be a display rule bent for a
   customer; it would make a TRUE FIGURE LIE, in the one product whose entire
   moat is that its record cannot be gamed. The moment "most looked at" can be
   bought, every other figure in the product is worth asking about.

   ✅ SO A TIER BUYS PLACES. A House member's job is seen by more people BECAUSE
   IT IS IN MORE LISTS, never because it was moved up anybody's. Nobody's
   ordering changes. No figure becomes untrue. `opens` still counts opens.

   ⛔ AND THE EXTRA PLACES ARE DERIVED FROM THE RECORD RATHER THAN CHOSEN.
   A job belongs to a venture, and a venture spans fields: Ostium carries
   Protocol Engineering, Security & Audit, Design and Research work under one
   objective. A job inside it is genuinely part of the Security & Audit
   conversation even when its own field is Protocol Engineering — so THOSE are
   the places it may also be listed in, and a job in no venture has none to
   offer. **A tier cannot conjure a place. It can only stop capping the ones
   the work already has.**

   ⚑ AND IT CARRIES `BRIEF-15 §M8`'s LABEL, which is the same rule one round on:
   the consequence is the label. A member is told how many more people can see
   it and why, before and after, in figures.                                   */

import { BRICKS, ACTIVE, MEMBER_BY_HANDLE } from "./seed";
import { tierOf, type Tier } from "./escalation";
import type { Brick, DomainId } from "./types";

/** How many fields one job may be listed in, by the issuer's tier. */
export const PLACES: Record<Tier, number> = { standard: 1, operator: 2, house: 4 };

/* ⛔ THE FIRST ONE IS THE JOB'S OWN FIELD AND IT IS NEVER BOUGHT. A standard
   member is not being kept out of anything — one field is where a job lives.
   What a tier lifts is the CAP on the extra ones the venture already earned. */
export function fieldsFor(b: Brick): { own: DomainId; extra: DomainId[]; capped: number } {
  const cap = PLACES[tierOf(b.issuer)];
  /* ⛔ ROUND 12 · G14 · A JOB A MACHINE WROTE GETS ONE FIELD, WHATEVER THE TIER
     — OR THIS PERK IS A FLOODING LICENCE.

     The perk above is sound because a person writing a job is rate-limited by
     being a person: they have to want it, price it and defend it. **A scan does
     not get tired.** House buys four places; a market scan can write four lines
     a market across eight markets in an afternoon; four places times that is a
     machine putting a hundred and twenty-eight listings into fields it has
     never delivered in, and every one of them true to the letter of "a tier
     buys places, never position".

     ⛔ The rule that survives is the one round seventeen actually settled: a
     tier buys CAPACITY, and capacity is the thing a machine already has for
     free. So the lift applies to what a person wrote and to nothing else.
     `BRIEF-12` G14, and it is the only line in this file a signature cannot
     overrule — he can sign the job, and the job still gets one field. */
  if (b.origin) return { own: b.domain, extra: [], capped: 0 };
  if (!b.venture) return { own: b.domain, extra: [], capped: 0 };
  const across = [...new Set(
    BRICKS.filter((x) => x.venture === b.venture && x.domain !== b.domain).map((x) => x.domain),
  )];
  return { own: b.domain, extra: across.slice(0, Math.max(0, cap - 1)), capped: Math.max(0, across.length - (cap - 1)) };
}

/** Is this job listed in this field — its own, or one its venture reaches? */
export function listedIn(b: Brick, domain: DomainId): boolean {
  if (b.domain === domain) return true;
  return fieldsFor(b).extra.includes(domain);
}

/** ⛔ HOW MANY MORE PEOPLE CAN SEE IT, AND IT IS A COUNT OF REAL MEMBERS.
    Everybody who has delivered in one of the extra fields and has not already
    got it through its own — the same test `whoCouldFill` uses in §M8, so the
    two figures in this product that say "how many people" mean the same thing. */
export function reachedBy(b: Brick): { extra: number; own: number } {
  const { own, extra } = fieldsFor(b);
  const did = (d: DomainId) => new Set(
    BRICKS.filter((x) => x.domain === d && x.holder && (x.state === "verified" || x.state === "settled"))
      .map((x) => x.holder!),
  );
  const base = did(own);
  const more = new Set<string>();
  for (const d of extra) for (const h of did(d)) if (!base.has(h) && h !== b.issuer) more.add(h);
  return { own: base.size, extra: [...more].filter((h) => MEMBER_BY_HANDLE[h] && !MEMBER_BY_HANDLE[h].removed).length };
}

/** ⛔ THE LABEL, AND IT SAYS THE REFUSAL AS WELL AS THE PERK. A tier page that
    only prints what paying adds is a tier page nobody believes. */
export function placesSays(b: Brick): string {
  const { extra, capped } = fieldsFor(b);
  const r = reachedBy(b);
  if (b.origin) return "In one field. A machine wrote this one, and no tier widens a job a machine wrote — that is how a perk becomes a flood.";
  if (!b.venture) return "In one field. A job outside a venture has no other field to be in — a tier cannot invent one.";
  if (!extra.length) {
    return capped
      ? `In one field. ${capped} more ${capped === 1 ? "field is" : "fields are"} inside this venture and your tier lists one at a time.`
      : "In one field, which is every field this venture touches.";
  }
  return `In ${extra.length + 1} fields — ${r.extra} more people can see it, and nobody's list changed order.`;
}

/** Members with confirmed work in a field, for the count above. */
export function activeIn(domain: DomainId): number {
  return ACTIVE.filter((m) =>
    BRICKS.some((b) => b.domain === domain && b.holder === m.handle && (b.state === "verified" || b.state === "settled")),
  ).length;
}
