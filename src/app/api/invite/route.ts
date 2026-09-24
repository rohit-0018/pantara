/* ─── ROUND 27 · K5 · THE INVITATION, AS A CALLER ──────────────────────────
   ⛔ **NOT PUBLIC.** *It is not in `lib/public.ts`'s set, so a request with no
   session is turned round by the middleware — and the act's own guard is a
   `where` on the member's tier regardless.* ⚑ **Two guards, and the outer one
   is the cheap one.**
   ⛔ **IT EXISTS SO THE GUARD IS ASSERTABLE.** *`npm run lock` drives a member
   who is not the house at it and requires a refusal; without a route there is
   nothing for a gate to press.*                                            */
import { NextResponse } from "next/server";
import { makeInvite } from "@/server/acts/makeInvite";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const out = await makeInvite(String(b.note ?? ""), String(b.cap ?? ""));
  return out.ok
    ? NextResponse.json({ ok: true, ...(out.shows ?? {}) })
    : NextResponse.json({ ok: false, error: out.says }, { status: statusOf(out.why) });
}
