// /n/<id>: the link every notice mail and notice row carries (26 N-2). It marks the notice read, acts as the company the notice is for when
// the person is an active member of it (the Switch rule), and opens the thing. Signed out, the proxy sends it to sign in and back here.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import { NextResponse } from "next/server";
import { read } from "@/modules/notifications/acts/read";
import { safePath } from "@/core/public-routes";
import { env } from "@/core/env";
import { insecureLocal } from "@/core/session";
import { SAID_COOKIE, switchedWords } from "@/ui/said";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const out = await read({ id });
  const to = out.ok ? safePath(out.href, "/notifications") : out.code === "nobody" ? `/enter?to=${encodeURIComponent(`/n/${id}`)}` : "/notifications";
  const res = NextResponse.redirect(new URL(to, env().APP_URL), 303);
  // a switch said on the page it lands on: the redirect dropped the act's sentence and only the header chip changed (27 P-6)
  const switched = out.ok ? (out.shows as { switched?: string } | undefined)?.switched : undefined;
  if (switched) res.cookies.set(SAID_COOKIE, switchedWords(switched), { path: "/", maxAge: 60, sameSite: "lax", secure: !insecureLocal(env().APP_URL) });
  return res;
}
