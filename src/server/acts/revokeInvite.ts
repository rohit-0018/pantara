"use server";
/* ─── ROUND 27 · K5 · “That link stops working now.” ────────────────────────

   ⛔ **REVOKED, NEVER DELETED.** *A token that made accounts has to stay
   readable, or the accounts it made point at nothing* — and the row asks for a
   token that can be **revoked and counted**, which is two things a deleted row
   cannot do.

   ⚑ **AND IT IS IDEMPOTENT BY ITS `where`:** revoking a revoked invitation
   changes no row and says so, rather than moving the timestamp and quietly
   rewriting when it happened.                                              */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function revokeInvite(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const c = String(code ?? "").trim().toLowerCase();
  const rows = await sql<{ code: string; used: string }>(
    `update invites set revoked_at = $1::bigint
       where code = $2::text and revoked_at is null
         and exists (select 1 from members m where m.id = $3::uuid and m.tier = 'house')
     returning code, used::text as used`,
    [Date.now(), c, who.id]);

  if (!rows.length) return refused("Only the house withdraws an invitation, and only one that is still live.", "not-yours");
  const used = Number(rows[0].used);
  return did(`Withdrawn. It made ${used} ${used === 1 ? "account" : "accounts"} and will make no more.`,
    `invites[${c}]`, { code: c, used }, "/invites");
}
