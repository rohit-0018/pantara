/* ─── ROUND 22 · E4 · A MEMBER CHANGES THEIR OWN PROFILE, AND ONLY THEIRS ───

   ⛔ **THE AUTHORISATION IS THE ROW, NOT A DETAIL — THE BRIEF'S OWN WORDS:
   "every write names its subject and THE SUBJECT IS THE SESSION'S MEMBER, NEVER
   AN ARGUMENT — an edit that accepts *whose profile* as a parameter is an
   impersonation hole with a friendly signature."**

   ⚑ **SO THE SUBJECT IS NOT READ FROM THE BODY AT ALL.** There is no `handle`
   parameter to forge. The `where` clause is `id = <the session's member>`, so a
   request that names somebody else does not fail an authorisation check — **it
   updates nobody**, which is the database refusing it rather than the
   application deciding to.

   ⛔ **AND WHAT A PROFILE MAY NOT BECOME.** *The record separates what a member
   CLAIMS from what the platform CONFIRMED.* **Nothing writable here is a
   confirmed fact:** `identityVerified`, `entityVerified`, `credentials`,
   `tier`, `restricted` and `removed` are `E3`'s `platform` class and no branch
   below can reach them. *A member's own words never wear the clothes of a row
   somebody else ticked.*                                                    */
import { NextResponse } from "next/server";
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshMembers } from "@/lib/db/members";
import { toCapital, toConsent } from "@/lib/answers";
import { DOMAINS } from "@/lib/taxonomy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (v: unknown, max: number) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

/** ⛔ ONE FIELD PER REQUEST, NAMED — and the set is `E3`'s ruling rather than
 *  whatever the body happens to hold. A whole-object write would let a caller
 *  send a key nobody put on the form. */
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
  consent: (v) => JSON.stringify(toConsent((v ?? {}) as { record?: string; card?: string; contact?: string })),
};

export async function POST(req: Request) {
  const who = await viewer();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }

  const field = String(b.field ?? "");
  if (!Object.prototype.hasOwnProperty.call(WRITABLE, field))
    return NextResponse.json({
      error: `“${field}” is not a field you set. Verification, credentials and your tier are the platform's own — the ruling is on your record.`,
    }, { status: 403 });

  const value = WRITABLE[field](b.value);
  try {
    /* ⛔ THE SUBJECT IS THE SESSION. There is no other id in this statement, and
       the column name is a key of `WRITABLE` — never a string from the body. */
    await sql(`update members set ${field} = $1 where id = $2`, [value, who.id]);
  } catch (e) {
    console.error("[pantara] /api/profile refused a write:", e);
    return NextResponse.json({ error: "the record refused it — nothing changed" }, { status: 500 });
  }
  refreshMembers();
  return NextResponse.json({ field, value, handle: who.handle });
}
