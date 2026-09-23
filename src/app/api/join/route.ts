/* ─── ROUND 22 · E1 · A STRANGER BECOMES A MEMBER ───────────────────────────

   ⛔ **THE LAST CONTROL OF THE FUNNEL WAS A PLAIN `href="/market"` LINK.**
   *Eight answers, eighty lines of surface, five admission clauses computed
   live — and the button at the end navigated.* **No account was created and
   nothing typed was kept.**

   ⛔ **WHAT THIS ROW CREATES, AND WHAT IT DELIBERATELY DOES NOT.** `D1`'s
   `members` table is **id and label** — identity, and not one attribute — so
   this writes the identity row and opens the session. **The eight answers land
   on columns in `E2`, which is also where the resolver lives that lets a member
   with no generated record be read at all.** *Naming that boundary is the
   difference between a row that can close and one that cannot.*

   ⚑ **THE BROWSER KEY IS NOT CLEARED.** It is still the only place the eight
   answers are, and `E2` is what moves them. **A write path that deletes the
   only copy of something it has not stored yet is the one unrecoverable
   mistake available here.**                                                */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql } from "@/lib/db/pg";
import { uuidv7 } from "@/lib/db/uuid";
import { open, COOKIE, TTL_DAYS } from "@/lib/db/session";
import { readHandle } from "@/lib/handles";
import { toCapital, toConsent } from "@/lib/answers";
import { refreshMembers } from "@/lib/db/members";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS } from "@/lib/taxonomy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }
  const handle = String(b.handle ?? "").trim().toLowerCase();

  /* ⛔ THE SERVER IS THE GUARD AND THE FIELD IS THE CONVENIENCE. The check as
     you type is what stops a member wasting eight answers; it is not what makes
     the handle unique. `members.label` is unique and this is the sentence that
     says so before the database has to. */
  const shape = readHandle(handle);
  if (!shape.ok) return NextResponse.json({ error: shape.why }, { status: 400 });
  if (MEMBER_BY_HANDLE[handle])
    return NextResponse.json({ error: "Taken by a member who is already here — try another." }, { status: 409 });

  /* ─── ROUND 22 · E2 · THE EIGHT ANSWERS LAND ON THE ROW THAT IS CREATED ───
     ⛔ **THEY WENT TO ONE BROWSER KEY THAT 1 FILE WROTE AND 0 FILES READ**, and
     `Onboard.tsx:45` has been telling members what each one feeds for three
     rounds. *`lib/answers.ts` translates what a member SAW into what the record
     STORES, and `npm run answers` checks that every answer names a real field.*
     ⚑ **An answer that is missing is stored as null rather than as a guess** —
     null means "ask the record", and for a member the record never had it means
     the honest empty value. */
  const kind = b.kind === "organisation" ? "organisation" : b.kind === "person" ? "person" : null;
  const picked = Array.isArray(b.picked)
    ? (b.picked as unknown[]).map(String).filter((d) => DOMAINS.some((x) => x.id === d))
    : [];
  const capital = toCapital(typeof b.capital === "string" ? b.capital : null);
  const consent = toConsent((b.consent ?? {}) as { record?: string; card?: string; contact?: string });

  const at = Date.now();
  const id = uuidv7(at);
  try {
    await sql(
      `insert into members (id, label, kind, domains, capital, consent, joined_at)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [id, handle, kind, JSON.stringify(picked), capital, JSON.stringify(consent), at]);
  } catch (e) {
    /* the unique index is the real guard, and this is what it sounds like */
    console.error("[pantara] /api/join refused a member:", e);
    return NextResponse.json({ error: "Taken by a member who is already here — try another." }, { status: 409 });
  }

  /* ⛔ AND THEY ARE SIGNED IN AS THEMSELVES, IMMEDIATELY. A funnel that creates
     an account and then shows you a sign-in door has asked you to prove you are
     the person you just invented. */
  /* ⛔ THE NEXT READ SEES THEM. `hydrate()` caches per process and this is the
     write that invalidates it — without this line the member exists in the
     table and not in the map every surface reads. */
  refreshMembers();

  const token = await open(handle);
  if (!token) return NextResponse.json({ error: "the member was written but the session was not" }, { status: 500 });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86400,
  });

  return NextResponse.json({ handle, id });
}
