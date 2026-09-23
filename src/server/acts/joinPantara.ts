"use server";
/* ─── ROUND 23 · G1 · “I am joining.” ───────────────────────────────────────

   ⛔ **THE ONE ACT WITH NO VIEWER, AND IT IS THE REASON RULE 2 HAS AN EDGE.**
   *Every other act reads the actor from the session; this is the act that
   creates the member a session can later name.* **It still takes no identity —
   its arguments are the eight answers, and the handle it mints is checked
   against `lib/handles.ts`, the same rule the field reads.**

   ⚑ **NO VIEWER: there is no session to read, because this is the act that
   creates the member one will later name.** *The handle it takes is the name
   being CLAIMED, not the identity of an actor — and `npm run acts` checks that
   this file reads no viewer at all rather than taking the comment's word.*

   ⚑ **THE SESSION IS NOT ITS JOB.** `src/lib/db/session.ts` mints the token and
   the route sets the cookie — *the act writes the member, and the thing that
   makes a viewer stays the one file that knows how.*                       */
import { sql } from "@/lib/db/pg";
import { uuidv7 } from "@/lib/db/uuid";
import { readHandle } from "@/lib/handles";
import { toCapital, toConsent } from "@/lib/answers";
import { refreshMembers } from "@/lib/db/members";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS } from "@/lib/taxonomy";
import { did, refused, type Did } from "./_shape";

export async function joinPantara(answers: {
  handle: string; kind?: unknown; picked?: unknown; capital?: unknown;
  consent?: { record?: string; card?: string; contact?: string };
}): Promise<Did> {
  const handle = String(answers.handle ?? "").trim().toLowerCase();
  const shape = readHandle(handle);
  if (!shape.ok) return refused(shape.why);
  if (MEMBER_BY_HANDLE[handle]) return refused("Taken by a member who is already here — try another.", "not-yours");

  const kind = answers.kind === "organisation" ? "organisation" : answers.kind === "person" ? "person" : null;
  const picked = Array.isArray(answers.picked)
    ? (answers.picked as unknown[]).map(String).filter((d) => DOMAINS.some((x) => x.id === d))
    : [];
  const capital = toCapital(typeof answers.capital === "string" ? answers.capital : null);
  const consent = toConsent(answers.consent ?? {});

  const at = Date.now();
  const id = uuidv7(at);
  try {
    await sql(
      `insert into members (id, label, kind, domains, capital, consent, joined_at)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [id, handle, kind, JSON.stringify(picked), capital, JSON.stringify(consent), at]);
  } catch (e) {
    console.error("[pantara] joinPantara refused:", e);
    return refused("Taken by a member who is already here — try another.", "not-yours");
  }
  /* the next read sees them — `hydrate()` caches per process */
  refreshMembers();
  return did(`@${handle} exists.`, `members[${handle}]`, { handle, id }, `/record/${handle}`);
}
