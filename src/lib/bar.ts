/* ─── ROUND 28 · L2 · THE BAR, IN ONE PLACE ─────────────────────────────────

   > # ⛔ **THE PAGE AND THE ACT MUST NOT DISAGREE ABOUT WHETHER A MEMBER CLEARS A BAR.**
   > *`society/[id]/page.tsx:82` held the five clauses, and the join control
   > beside them was an `ActBtn` with `records=` and no `act` — so there was
   > nothing to disagree WITH.* **The moment a join writes a row, a bar the
   > surface computes and a bar the server checks are two bars.**

   ⛔ **AND ITS OWN HEADER RECORDS WHY EVERY CLAUSE IS READ:** *the page's
   comment says a society whose bar was `{ minDelivered: 0, domains: [CP],
   minStanding: 0 }` **"admitted literally anybody"** under the old code.* **A
   refusal names the FIRST clause that failed and nothing else.**

   ⚑ **IT IS PURE AND IT TAKES THE MEMBER.** *No viewer, no database — the act
   reads the session and hands the handle in, which is the shape `takeRefusals`
   has used since round nine.*                                              */
import { MEMBER_BY_HANDLE } from "./seed";
import { standingOf, domainsWorked } from "./standing";
import { trustOf } from "./trust";
import { DOMAIN_BY_ID } from "./taxonomy";
import { CAPITAL_BAND_LABEL, type Society } from "./types";

export interface Clause { ok: boolean; say: string }

/** every clause of a society's bar, answered for one member. `null` where the
 *  society has no bar — which is not the same as an empty list. */
export function barClauses(handle: string, s: Society): Clause[] | null {
  if (!s.bar) return null;
  const m = MEMBER_BY_HANDLE[handle];
  const st = standingOf(handle);
  /* ⛔ ROUND 28 · L4 · THE BAR IS AGAINST THE TRUST SCORE, AND THE SEEDED VALUES
     MOVED WITH IT IN THE SAME ACT. *`BRIEF-28`: "a bar of `62` must not silently
     mean two things before and after."* **`seed.ts` carries the derivation and
     the map, above `SOCIETIES`.** ⚑ *`st.delivered` below is still the
     standing's own count, which is a different question and says so.* */
  const tr = trustOf(handle);
  const worked = domainsWorked(handle);
  return [
    { ok: st.delivered >= s.bar.minDelivered, say: `jobs confirmed ≥ ${s.bar.minDelivered}` },
    { ok: tr.score >= s.bar.minStanding, say: `trust score ≥ ${s.bar.minStanding}` },
    {
      ok: s.bar.domains.length === 0 || s.bar.domains.some((d) => worked.includes(d)),
      say: `confirmed work in ${s.bar.domains.map((d) => DOMAIN_BY_ID[d]?.name ?? d).join(" or ")}`,
    },
    {
      ok: s.bar.capital.length === 0 || (!!m && s.bar.capital.includes(m.capital)),
      say: `capital band ${s.bar.capital.map((c) => CAPITAL_BAND_LABEL[c]).join(" or ")}`,
    },
    {
      ok: !s.bar.entityKind || s.bar.entityKind.length === 0 || (!!m && s.bar.entityKind.includes(m.kind)),
      say: `registered as ${(s.bar.entityKind ?? []).join(" or ")}`,
    },
  ];
}

/** ⛔ THE FIRST CLAUSE THAT FAILED, OR NULL. *§G11: a refusal says what would
 *  make it pass, and a list of five says nothing.* */
export function firstFail(handle: string, s: Society): string | null {
  return barClauses(handle, s)?.find((c) => !c.ok)?.say ?? null;
}

/** ⛔ WHY A MEMBER CANNOT JOIN THIS SOCIETY, IN THEIR OWN LANGUAGE — or null.
 *  *One function, so the page's panel and the act's refusal are one sentence.* */
export function joinRefusal(handle: string, s: Society, alreadyIn: boolean, members: number): string | null {
  if (alreadyIn) return "You are already in this room.";
  if (s.route === "invitation")
    return "This room is by invitation. Somebody inside has to bring you, or you arrive on a private code that resolves to it.";
  if (s.route === "application")
    return "This room decides by application, and an admin has to read yours. Nothing here joins you to it.";
  /* ⛔ THE CAP, AND `Infinity` IS "NO CAP" — his ruling, carried as a value the
     comparison cannot get wrong. */
  if (members >= s.cap) return `This room is full — ${s.cap} is its cap.`;
  const failed = firstFail(handle, s);
  if (failed) return `The bar is not met: ${failed}.`;
  return null;
}
