/* ─── ROUND 27 · K1 · USE THE CODE, SET THE PASSWORD, END EVERY SESSION ─────

   ⛔ **IT DOES NOT SIGN THE MEMBER IN.** *A reset proves possession of an inbox,
   not of a password — and `resetWith` has just deleted every session for that
   member precisely because somebody else may have had one.* **Minting a new one
   here would be the product handing out a session on the strength of the thing
   it just invalidated everything for.** ⚑ *They sign in at the door with the
   password they just chose, which is also the only proof it is the one they
   meant to type.* **Every flow read in `notes/reset-sources.md` §① ends the same
   way, and all six are right.**                                             */
import { NextResponse } from "next/server";
import { resetWith } from "@/lib/db/reset";
import { within, sourceOf } from "@/lib/db/limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ct = req.headers.get("content-type") ?? "";
  const isJson = ct.includes("json");
  let email = "", code = "", password = "";
  if (isJson) {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    email = String(b.email ?? ""); code = String(b.code ?? ""); password = String(b.password ?? "");
  } else {
    const f = await req.formData().catch(() => null);
    email = String(f?.get("email") ?? ""); code = String(f?.get("code") ?? ""); password = String(f?.get("password") ?? "");
  }
  const at = email.trim().toLowerCase();
  const back = (why: string) => new URL(`/forgot?at=${encodeURIComponent(at)}&sent=1&no=${why}`, req.url);

  const gate = await within("reset", at, sourceOf(req));
  if (!gate.ok) {
    return isJson
      ? NextResponse.json({ error: gate.says, after: gate.after }, { status: 429 })
      : NextResponse.redirect(back("slow"), 303);
  }

  const out = await resetWith(at, code, password);
  if (isJson) {
    return out.ok
      ? NextResponse.json({ ok: true, handle: out.handle, killed: out.killed })
      : NextResponse.json({ error: out.says }, { status: 400 });
  }
  if (!out.ok) return NextResponse.redirect(back(password.length < 10 ? "short" : "code"), 303);
  /* ⛔ BACK TO THE DOOR, WITH THE ADDRESS FILLED AND THE FACT STATED. Every flow
     in the base ends here, and `/enter` says what happened. */
  return NextResponse.redirect(new URL(`/enter?reset=${out.killed}&at=${encodeURIComponent(at)}`, req.url), 303);
}
