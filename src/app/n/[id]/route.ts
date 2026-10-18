// /n/<id>: the link every notice mail and notice row carries (26 N-2). It marks the notice read, acts as the company the notice is for when
// the person is an active member of it (the Switch rule), and opens the thing. Signed out, the proxy sends it to sign in and back here.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import { NextResponse } from "next/server";
import { read } from "@/modules/notifications/acts/read";
import { safePath } from "@/core/public-routes";
import { env } from "@/core/env";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const out = await read({ id });
  const to = out.ok ? safePath(out.href, "/notifications") : out.code === "nobody" ? `/enter?to=${encodeURIComponent(`/n/${id}`)}` : "/notifications";
  return NextResponse.redirect(new URL(to, env().APP_URL), 303);
}
