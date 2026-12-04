// A shared website's page from its own address, for the shared page's <iframe sandbox src> (studio.shareWork): anyone with the link reads it
// while it is shared, under PREVIEW_CSP (the proxy writes it), so it loads nothing and runs nothing.
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { sharedWork, siteLogo } from "@/modules/studio/ai-queries";
import { PREVIEW_CSP } from "@/core/engine/html";
import { servedSite } from "@/core/engine/site-runtime";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ handle: string; id: string }> }) {
  const { handle, id } = await ctx.params;
  const w = await sharedWork(handle, id);
  if (!w?.html) return new NextResponse("Not found", { status: 404 });
  const html = servedSite(w.html, await siteLogo(w.plan_id, w.company_id));
  const etag = `"${createHash("sha256").update(html).digest("base64url").slice(0, 27)}"`;
  // a minute's cache at most, so a redrawn logo or a stopped share reaches visitors soon (owner 2026-12-03)
  const headers = { "content-type": "text/html; charset=utf-8", "content-security-policy": PREVIEW_CSP, "x-content-type-options": "nosniff", "x-frame-options": "SAMEORIGIN", "referrer-policy": "no-referrer", "cache-control": "public, max-age=0, s-maxage=60, must-revalidate", etag };
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers });
  return new NextResponse(html, { headers });
}
