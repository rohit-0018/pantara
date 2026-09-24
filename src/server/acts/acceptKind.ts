"use server";
/* ─── ROUND 28 · L1 · “I take this as payment.” ─────────────────────────────

   ⛔ **ONE STATEMENT, AND IT IS A TOGGLE WRITTEN AS AN UPSERT-OR-DELETE.**
   *Two acts for on and off would be two files saying one thing, and the rule is
   one act = one action.* **The action is "set whether I take this kind", and
   `on` is its argument rather than its name.**

   ⚑ **CASH CANNOT BE TURNED OFF.** *A member who takes nothing is a member who
   can hold no work at all, and the product would have to explain that
   everywhere rather than here.* **It is the one kind with no control beside
   it.**                                                                    */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { ASSET_LABEL } from "@/lib/types";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function acceptKind(kind: string, on: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const k = String(kind ?? "");
  if (!(k in ASSET_LABEL)) return refused("That is not one of the eight things a job can pay in.", "refused");
  if (k === "cash") return refused("Everybody takes money. It is the one kind with no choice beside it.", "refused");

  const want = String(on ?? "") !== "off";
  /* ⛔ ONE STATEMENT, AND `npm run acts` IS WHY IT IS SHAPED THIS WAY. *The
     first version branched — an `insert` for on and a `delete` for off — and
     the gate said: "2 write statements and no transaction; if it needs two it
     is two acts, or a transaction with a name of its own."* **It needs neither:
     only one branch ever runs, and a data-modifying CTE says that in SQL.**
     ⚑ *A transaction around a single branch would have satisfied the gate while
     making the act look like something it is not.* */
  await sql(
    `with off as (
       delete from accepts
        where member_id = $1::uuid and kind = $2::text and not $3::boolean
       returning 1)
     insert into accepts (member_id, kind, at)
     select $1::uuid, $2::text, $4::bigint where $3::boolean
     on conflict (member_id, kind) do nothing`,
    [who.id, k, want, Date.now()]);

  const label = ASSET_LABEL[k as keyof typeof ASSET_LABEL];
  return did(
    want ? `${label} is on your list — a job paying in it opens on that by default.`
         : `${label} is off your list. You can still post one; it just is not the default.`,
    `accepts[${who.handle}/${k}]`, { kind: k, on: want }, "/record");
}
