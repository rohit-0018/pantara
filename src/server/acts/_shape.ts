/* ─── ROUND 23 · G1 · THE SHAPE EVERY ACT RETURNS ───────────────────────────

   ⛔ **RULE 4: AN ACT RETURNS WHAT THE SURFACE SHOULD NOW SHOW** — *so a write
   nobody can read is impossible to write by construction.* **This is that
   return, and it is the only thing in this directory that is not an act.**

   ⚑ **IT IS A TYPE AND TWO CONSTRUCTORS, NOT A HELPER THAT WRITES.** *Rule 1
   says no act may call another act; a shared SHAPE is not an act, and the gate
   knows the difference because this file contains no statement.*

   ⛔ **A REFUSAL CARRIES THE MEMBER'S OWN WORDS BACK.** *Step ④ of the
   template: "what the member sees when it does not happen — in their own words,
   with their input intact."*                                               */

/* ⛔ ROUND 23 · G2 · WHY IT WAS REFUSED, AS A KIND RATHER THAN A SENTENCE.
   *The first version left a route deciding its status code by grepping the
   refusal's PROSE — so the day a sentence was reworded the status changed with
   it, silently, and the gate that asserted 403 went red for a wording.*
   **A permission model that is legible only as English is not a model.** */
export type Why =
  | "nobody"     /* there is no session — nobody is acting */
  | "not-yours"  /* you are acting, and this is not yours to act on */
  | "not-here"   /* the thing named is not in the record */
  | "not-yet"    /* ⛔ ROUND 36 · N4 · it is yours to take, but not today.
                    *Distinct from `not-yours` on purpose: nothing about the
                    member is wrong and nothing has to be granted — a named job
                    has to close, and then it is theirs.* **`statusOf` maps it
                    to 400 rather than 403, which is the true answer: this is
                    not a permission failure.** */
  | "refused";   /* the record itself said no */

export interface Did {
  ok: boolean;
  /** set on a refusal, and only on a refusal */
  why?: Why;
  /** what the surface says now — a sentence about the row, never an adjective */
  says: string;
  /** ⛔ WHERE IT CAN BE READ. Step ⑤: if nowhere, the slice is not built. */
  href?: string;
  /** the row, named, in the product's own storage grammar */
  row?: string;
  /** ⛔ WHAT THE SURFACE SHOULD NOW SHOW, AS DATA. *Rule 4 is not a sentence
   *  rule — it is that the act hands back the state the caller must draw, so a
   *  write nobody can read is impossible to write.* A count, a new total, the
   *  id of the thing just made. */
  shows?: Record<string, unknown>;
}

export const did = (says: string, row?: string, shows?: Record<string, unknown>, href?: string): Did =>
  ({ ok: true, says, row, shows, href });

/** ⛔ NOTHING MOVED, AND THE SENTENCE SAYS WHAT WOULD MAKE IT MOVE (§G11) —
 *  with the KIND beside it, so a caller can answer without reading English. */
export const refused = (says: string, why: Why = "refused", href?: string): Did =>
  /* ⚑ ROUND 30 · M3 · A REFUSAL MAY CARRY A WAY ON. *`Did.href` already existed
     for the SUCCESS side — "where it can be read". A refusal that names the
     screen which would fix it should be able to hand it over rather than
     leaving a member to search.* */
  ({ ok: false, says, why, href });

/** every caller maps the kind the same way, in one place */
export const statusOf = (why: Why | undefined): number =>
  why === "nobody" ? 401 : why === "not-yours" ? 403 : why === "not-here" ? 404 : 400;

/* ─── ROUND 25 · J3 · AN UNVERIFIED ACCOUNT MAY READ AND MAY NOT ACT ────────
   ⛔ **THE SAME SHAPE AS EVERY OTHER GATE IN THIS PRODUCT: a check stops an
   ACT, never a READ.** *`J3`'s own words, and it is why this lives beside the
   refusal and not in the middle-ware.*

   ⚑ **AND WHY IT IS AN `if` WHEN RULE 3 SAYS EVERY GUARD IS A `WHERE`.** *That
   rule's reason is "a guard in the caller is one a new caller forgets" — and
   the caller of an act's statement is the ACT.* **There is no second caller: no
   write path exists outside `src/server/acts/`, which `npm run acts` asserts
   over the whole tree.** *The alternative — `and exists (select 1 from
   credentials …)` bolted onto fourteen different statements — is the same rule
   written fourteen times, which is the fault this file exists to stop.* */
export function mustBeVerified(who: { handle: string; verified: boolean } | null): Did | null {
  if (!who) return refused("You are not signed in.", "nobody");
  if (who.verified) return null;
  /* ⛔ ROUND 30 · M3 · AND THE REFUSAL CARRIES THE WAY TO FIX IT. *This is the
     sentence 23 of the 26 acts refuse with, and it TOLD a member what was wrong
     and left them to find `/verify` — which had exactly ONE navigational link
     in the whole tree, two clicks from a footer.* **`G11`'s rule is that a
     refusal says what would make it pass; a refusal that names a screen and
     does not carry it is half of one.** */
  return refused(
    "The address on this account has not been proven yet, so nothing can be written from it. Prove it and this works — the code was sent when you joined, and you can ask for another.",
    "not-yours", "/verify");
}

/* ─── ⛔ ROUND 37 · N1 · THE COUNTERPARTY HAS TO BE A PERSON ─────────────────

   > # ⛔ **A STRANGER WHO JOINED THIS MORNING CAN TAKE £3.8M OF WORK FROM ACCOUNTS THAT CAN NEVER SIGN IN.**
   > *41 of the 76 open jobs are takeable by a brand-new member, and the largest
   > is issued by an account with no credentials row. The job reaches `held`,
   > then `delivered`, and stops there for ever — no tick, no settlement, no
   > standing, and a stated price nobody can pay.* **This product's own thesis
   > is what makes it terminal: there is no third party who can close it.**

   ⛔ **THE BOUNDARY IS THE ABSENCE OF A CREDENTIALS ROW, WHICH IS
   `0015_credentials.sql`'s OWN RULING** — *"a nullable column on `members`
   would have made that boundary a value somebody could set by accident; a
   missing row cannot be set at all."* **So the question is asked of that table
   and of nothing else.**

   ⛔ **AND IT IS A `WHERE` CLAUSE, NOT A CHECK ABOVE THE STATEMENT.** *The row's
   END is that the refusal holds on every path into the act — including a
   request that rendered no screen, read no cache, and was made by a process
   that has just started.* **`JOINED` cannot answer it: it is a process-local
   cache that is only correct in a bundle which has awaited `hydrate()`, and it
   holds handles rather than rows.** *A clause in the statement is correct on a
   cold process by construction.*

   ⚑ **IT TAKES THE COLUMN THAT HOLDS THE COUNTERPARTY, so one act can ask it of
   an issuer and another of a member it is about to open a room with.**        */
/* ─── ⛔ THE ENUMERATION THE ROW ASKS FOR, AND WHERE THIS CLAUSE GOES ────────

   **The row makes the enumeration part of the work and refuses to list it, so
   this is that list, driven over `ls src/server/acts` (29 acts on 2026-09-25)
   rather than reasoned from names.**

   ⛔ **THE TEST IS NOT "does it mention another member". It is: does pressing it
   CREATE an obligation whose other side has to act for it to close?**

   | act | verdict |
   |---|---|
   | **`takeJob`** | ⛔ **GUARDED.** It is the one. A take binds the member to deliver and binds the issuer to tick, and an issuer who cannot sign in never ticks. |
   | `deliverJob` · `tickJob` · `disputeJob` · `sayHowItEnds` · `rescopeJob` | **MOVE an obligation that already exists.** *They cannot begin without a take, so the clause above is where the population is closed.* |
   | ⛑ **`returnJob`** | ⛔ **DELIBERATELY NOT GUARDED, AND THIS IS THE SHARPEST LINE HERE.** *Driven 2026-09-25: EIGHT jobs are already held by real members whose issuer can never tick.* **The guard goes on the act that ENTERS a commitment and never on the act that LEAVES one** — guarding the exit would seal those eight in for good. |
   | `askToBePaid` · `openARoom` | **single-party.** *One writes a payout row for the viewer to the viewer's own destination; the other creates a society the viewer owns.* |
   | `reachAMember` · `joinSociety` | **an expectation, not an obligation** — nothing can be owed. ⚑ *Both are real problems and both belong to `N2`: driven, **9 of the 32 societies in the store have an owner who can never sign in**, and a member should be able to SEE that before joining rather than be refused at the door.* |
   | the rest | touch one member: their own account, their own words, their own draft. |                                                                            */
export const isReal = (col: string) =>
  `exists (select 1 from credentials c where c.member_id = ${col})`;

/** ⛔ AND THE REFUSAL IS A PANTARA SENTENCE, NOT ZERO ROWS. *It names what the
 *  other side cannot do, rather than saying no — `escalation.ts` has returned
 *  `{ rule, why, clears }` since round 15 and this is that shape in words.*
 *  ⚑ **It never says "fake" or "invented".** *The member reading it did nothing
 *  wrong and the account is not an accusation; what is true is that nobody can
 *  answer for it, and that is what the sentence says.* */
export const noCounterparty = (what: string, instead: string): string =>
  `Nobody can answer for that account, so ${what} would be a commitment with one side missing — `
  + `it could never be ticked, paid or closed. ${instead}`;
