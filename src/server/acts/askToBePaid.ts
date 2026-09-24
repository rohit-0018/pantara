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
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function askToBePaid(gbp: number): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const amount = Math.max(0, Math.round(Number(gbp) || 0));
  if (amount <= 0) return refused("Name what you are asking for.", "refused");

  const live = await destinationsOf(who.handle);
  const stop = canBePaid(live[0] ?? null);

  /* ⛔ THE ROW IS WRITTEN EITHER WAY. See the header. */
  const at = Date.now();
  await sql(
    `insert into payouts (id, member_id, destination, gbp, state, why, at)
     values ($1::uuid, $2::uuid, $3, $4::bigint, $5::text, $6::text, $7::bigint)`,
    [uuidv7(at), who.id, stop ? null : live[0].id, amount,
     stop ? "refused" : "asked",
     stop ? `${stop.rule}: ${stop.why}` : `Asked for, to the destination ending ${live[0].tail}.`, at]);

  if (stop)
    return did(
      `Not attempted, and the row says why: ${stop.why}`,
      `payouts[refused]`, { state: "refused", rule: stop.rule }, "/money");

  return did(
    `Asked for — it has not left yet, and the row will say when it does.`,
    `payouts[asked]`, { state: "asked", tail: live[0].tail }, "/money");
}
