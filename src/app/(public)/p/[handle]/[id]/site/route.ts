// A shared website's page from its own address, for the shared page's <iframe sandbox src> (studio.shareWork): anyone with the link reads it
// while it is shared, under PREVIEW_CSP (the proxy writes it), so it loads nothing and runs nothing.
import { NextResponse } from "next/server";
import { sharedWork } from "@/modules/studio/ai-queries";
import { PREVIEW_CSP } from "@/core/engine/html";
import { withRuntime } from "@/core/engine/site-runtime";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ handle: string; id: string }> }) {
  const { handle, id } = await ctx.params;
  const w = await sharedWork(handle, id);
  if (!w?.html) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(withRuntime(w.html), {
    headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": PREVIEW_CSP, "x-content-type-options": "nosniff", "x-frame-options": "SAMEORIGIN", "referrer-policy": "no-referrer", "cache-control": "no-store" },
  });
}
