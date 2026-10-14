"use server";
/* ─── ROUND 27 · K5 · “Here is a link, and it stops at fifty.” ──────────────

   ⛔ **ONLY THE HOUSE.** *`isHouse` is the guard and it is a `where` on the
   select inside the statement rather than an `if` above it — rule 3.*

   ⚑ **THE CODE IS DRAWN, NOT COMPOSED.** *`randomBytes`, base32-ish, ten
   characters: short enough to read out loud on a call and long enough that
   guessing one is not a strategy.* **`Math.random` would make the invitation
   list of a product with money in it predictable from one code.**          */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { randomBytes } from "node:crypto";
import { did, refused, type Did, mustBeVerified } from "./_shape";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/* ⛔ `cap` IS A STRING BECAUSE `ActBtn` HANDS ONE. *The component's text box
   returns what a person typed, and a `number` in the signature would be a
   signature that lies about its caller.* **It is parsed here, where the refusal
   for an unparseable one can be a sentence rather than a `NaN`.** */
export async function makeInvite(note: string, cap: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const what = String(note ?? "").trim();
  const typed = String(cap ?? "").replace(/[^0-9]/g, "");
  if (!typed) return refused("Say how many accounts it may make. A number, and it becomes the cap.", "refused");
  const n = Math.max(1, Math.min(5000, Number(typed)));
  if (what.length < 3) return refused("Say what the invitation is for — “the first fifty” is enough. It is what a revocation will be reasoned about later.", "refused");

  const bytes = randomBytes(10);
  const code = Array.from(bytes).map((b) => ALPHABET[b % ALPHABET.length]).join("");

  /* ⛔ THE GUARD IS THE `select`'s `where`, so a member who is not the house
     writes nothing rather than being told they may not. */
  const rows = await sql<{ code: string }>(
    `insert into invites (code, note, cap, made_by, made_at)
     select $1::text, $2::text, $3::int, m.id, $4::bigint
       from members m where m.id = $5::uuid and m.tier = 'house'
     returning code`,
    [code, what, n, Date.now(), who.id]);

  if (!rows.length) return refused("Only the house makes invitations.", "not-yours");
  return did(`Made — ${code}, good for ${n} ${n === 1 ? "account" : "accounts"}.`,
    `invites[${code}]`, { code, cap: n }, "/invites");
}
