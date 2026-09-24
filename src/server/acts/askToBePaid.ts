"use server";
/* ─── ROUND 27 · K3 · “Pay me what is mine.” ────────────────────────────────

   > # ⛔ **THE ROW: "A FAILED PAYOUT IS ITS OWN STATE WITH ITS OWN ROW, NEVER A SILENT RETRY."**
   > *A silent retry is a product that cannot tell "we are trying" from "we gave
   > up", and a member watching for money is the person least able to wait for
   > the difference.*

   ⛔ **SO EVERY ASK WRITES A ROW, INCLUDING THE ONES THIS PRODUCT REFUSES
   ITSELF.** *`refused` is the only state that exists today — there is no
   partner — and a refusal with no row is a member who asked and has nothing to
   read.* **The row carries WHY, and `why` is `not null` on the table.**

   ⚑ **ONE STATEMENT.** *The `canBePaid` check happens before it, in the
   library both the Market's refusal and the Money tab read, so the three
   surfaces cannot disagree about why somebody cannot be paid.*          */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { destinationsOf } from "@/lib/db/paid";
import { canBePaid, NO_PARTNER } from "@/lib/money/payout";
import { positionOf } from "@/lib/money";
import { hydrate } from "@/lib/db/members";
import { hydrateJobs } from "@/lib/db/jobs";
import { now } from "@/lib/clock";
import { did, refused, type Did, mustBeVerified } from "./_shape";

/* ─── ROUND 30 · M5 · THE AMOUNT IS NOT A PARAMETER ANY MORE ────────────────

   > # ⛔ **IT TOOK `gbp` FROM THE BROWSER AND WROTE IT, UNCHECKED AGAINST ANYTHING.**
   > *`WhereYouArePaid` bound the figure the page had computed — which was
   > honest — and a server action is an HTTP endpoint: anybody could post any
   > number and the row said they had asked for it.*
   > ⛔ **SO IT IS NOT CHECKED, IT IS NOT ACCEPTED.** *A check the caller can
   > still supply an input to is a check somebody will find a way around; a
   > parameter that does not exist is not.* **The act reads what the record says
   > is owed, with its own eyes.**
   > ⚑ *Round twenty-six's shape for the third time this round: the thing that
   > made it wrong was that it was OPTIONAL to get right.*

   ⛔ **AND IT HYDRATES FIRST, BECAUSE `positionOf` READS `BRICKS`.** *Built at
   module load from the generated record — `/money`'s own page carries the
   finding: a member took a job through the product, delivered it, and the page
   showed them owed £0 until `hydrateJobs()` was added ahead of it.* **An act
   that skipped it would refuse a member the money they are owed, which is the
   same fault pointing the other way.**                                     */
export async function askToBePaid(): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  await hydrate();
  await hydrateJobs();
  /* ⛔ THE RECORD'S OWN FIGURE. *The same lens `/money` draws the “Owed to you”
     tile from, so the number on the screen and the number in the row cannot
     disagree.* */
  const amount = Math.max(0, Math.round(positionOf(who.handle).owed));
  if (amount <= 0)
    return refused(
      "Nothing is owed to you, so there is nothing to ask for. What is owed is work you have delivered that has not been released yet.",
      "refused", "/money");

  const live = await destinationsOf(who.handle);
  const stop = canBePaid(live[0] ?? null);
  const why = stop ? `${stop.rule}: ${stop.why}` : `Asked for, to the destination ending ${live[0].tail}.`;
  const state = stop ? "refused" : "asked";

  /* ─── ⛔ THE OUTSTANDING WINDOW ─────────────────────────────────────────
     > **THE ROW: "a second press within one outstanding window returns the
     > request already recorded rather than writing another."**
     ⛔ **AND THE TRAP IT NAMES: THIS PRODUCT RULES THAT EVERY ASK WRITES A ROW,
     INCLUDING THE ONES IT REFUSES ITSELF** *(this file's own header, and
     migration `0018`) — because a refusal with no row is a member who asked and
     has nothing to read.* **So a blanket no-duplicate rule would overrule a
     deliberate decision, and this is not one.**
     ⚑ *What is outstanding is: a payout still in flight (`asked`), or a refusal
     this ask would repeat word for word — same figure, same reason, nothing
     changed. The second is the member pressing twice, and the answer is the row
     they already have.* **The day they add a destination, `why` changes and a
     new row is written, which is the ruling working.** */
  const open = await sql<{ id: string; state: string; gbp: string; why: string; at: string }>(
    `select id, state, gbp::text as gbp, why, at::text as at
       from payouts
      where member_id = $1::uuid
        and (state = 'asked' or (state = $2::text and gbp = $3::bigint and why = $4::text))
      order by at desc limit 1`,
    [who.id, state, amount, why]).catch(() => []);

  if (open.length) {
    const r = open[0];
    return did(
      r.state === "asked"
        ? `You have already asked for this and it has not left yet. The row from before stands — nothing was written twice.`
        : `You asked for this already and the answer has not changed: ${stop ? stop.why : why}`,
      `payouts[${r.state}]`,
      { state: r.state, already: true, gbp: Number(r.gbp), at: Number(r.at) },
      "/money");
  }

  /* ⛔ THE ROW IS WRITTEN EITHER WAY. See the header. */
  const at = now();
  await sql(
    `insert into payouts (id, member_id, destination, gbp, state, why, at)
     values ($1::uuid, $2::uuid, $3, $4::bigint, $5::text, $6::text, $7::bigint)`,
    [uuidv7(at), who.id, stop ? null : live[0].id, amount, state, why, at]);

  if (stop)
    return did(
      `Not attempted, and the row says why: ${stop.why}`,
      `payouts[refused]`, { state: "refused", rule: stop.rule, gbp: amount }, "/money");

  return did(
    `Asked for ${amount} — it has not left yet, and the row will say when it does.`,
    `payouts[asked]`, { state: "asked", tail: live[0].tail, gbp: amount }, "/money");
}
