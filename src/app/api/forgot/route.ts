/* ─── ROUND 27 · K1 · ASK FOR A RESET ───────────────────────────────────────

   ⛔ **PUBLIC BY DEFINITION, AND `lib/public.ts` IS TOLD.** *`E1` paid for the
   other answer: a cookieless POST to a route the set has not been told about is
   REDIRECTED to the front door, which returns 200 — so `fetch` reports `ok` and
   the caller believes it worked.* **A redirect is not a refusal and a 200 is
   not a yes.**

   ⛔ **IT ANSWERS A FORM POST WITH A 303 AND A `fetch` WITH JSON, AND THAT IS
   NOT A CONVENIENCE.** *`/forgot` has to work with scripting off — the way back
   INTO a product had better — and a JSON body is a blank page to a browser that
   just submitted a form.* **`/api/signin` settled this shape in round 25 and
   this follows it.**

   ⛔ **IT ALWAYS SAYS THE SAME THING, INCLUDING WHEN THE LIMITER REFUSES**,
   which is the case that is easy to get wrong: *"you have asked too many times
   about this address"* is a statement about the address. **So the refusal
   carries the limiter's own sentence, which names the attempts and the wait and
   says nothing about an account** — and it is still a 429 for a caller, because
   a machine needs to tell the two apart even where a reader must not.        */
import { NextResponse } from "next/server";
import { askForReset, SAID } from "@/lib/db/reset";
import { within, sourceOf } from "@/lib/db/limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ct = req.headers.get("content-type") ?? "";
  const isJson = ct.includes("json");
  let email = "";
  if (isJson) {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    email = String(b.email ?? "");
  } else {
    const f = await req.formData().catch(() => null);
    email = String(f?.get("email") ?? "");
  }
  const at = email.trim().toLowerCase();

  const gate = await within("forgot", at, sourceOf(req));
  if (!gate.ok) {
    return isJson
      ? NextResponse.json({ error: gate.says, after: gate.after }, { status: 429 })
      : NextResponse.redirect(new URL(`/forgot?at=${encodeURIComponent(at)}&slow=1`, req.url), 303);
  }

  await askForReset(at).catch(() => null);
  return isJson
    ? NextResponse.json({ says: SAID })
    : NextResponse.redirect(new URL(`/forgot?at=${encodeURIComponent(at)}&sent=1`, req.url), 303);
}
