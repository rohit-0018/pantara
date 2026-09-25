"use server";
/* ─── ROUND 23 · G1 · “I change this about myself.” ─────────────────────────

   ⚑ **IT WAS CALLED `setOnProfile` AND THE GATE REFUSED THE NAME** — rule 5:
   named after the member's sentence, not the table. *`set…` is a statement;
   this is a person correcting their own record.*

   ⛔ **THE SUBJECT IS THE SESSION AND THERE IS NO OTHER ID IN THE STATEMENT.**
   *Round 22's `E4` built it that way and the rule it was obeying is rule 3: the
   guard is the `WHERE`, not an `if` above the call.* **A request that names
   somebody else does not fail a check — it updates nobody.**

   ⚑ **AND THE WRITABLE SET IS `E3`'s RULING RATHER THAN WHATEVER THE BODY
   HOLDS.** Verification, credentials and a tier are the platform's own, and no
   branch here can reach them.                                              */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshMembers } from "@/lib/db/members";
import { toCapital, toConsent } from "@/lib/answers";
import { DOMAINS } from "@/lib/taxonomy";
import { did, refused, type Did, mustBeVerified } from "./_shape";

const text = (v: unknown, max: number) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

const WRITABLE: Record<string, (v: unknown) => unknown> = {
  name: (v) => text(v, 60),
  bio: (v) => text(v, 240),
  location: (v) => text(v, 60),
  jurisdiction: (v) => text(v, 60),
  kind: (v) => (v === "organisation" ? "organisation" : v === "person" ? "person" : null),
  capital: (v) => toCapital(typeof v === "string" ? v : null),
  domains: (v) => JSON.stringify(Array.isArray(v)
    ? (v as unknown[]).map(String).filter((d) => DOMAINS.some((x) => x.id === d))
    : []),
  /* ⛔ ROUND 37 · N3 · `shown` TRAVELS WITH THE OTHER THREE. *It was not in this
     shape, so the one consent a member could give about being counted could not
     reach the column.* */
  consent: (v) => JSON.stringify(toConsent((v ?? {}) as { record?: string; card?: string; contact?: string; shown?: boolean })),
};

export async function changeAboutYourself(field: string, value: unknown): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no profile to change.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;
  if (!Object.prototype.hasOwnProperty.call(WRITABLE, field))
    return refused(`“${field}” is not a field you set. Verification, credentials and your tier are the platform's own — the ruling is on your record.`, "not-yours");

  try {
    await sql(`update members set ${field} = $1 where id = $2`, [WRITABLE[field](value), who.id]);
  } catch (e) {
    console.error("[pantara] setOnProfile refused:", e);
    return refused("The record refused it — nothing changed.");
  }
  refreshMembers();
  return did(`Written · members.${field}`, `members.${field}[${who.handle}]`,
    { field, value: WRITABLE[field](value), handle: who.handle }, `/record/${who.handle}`);
}
