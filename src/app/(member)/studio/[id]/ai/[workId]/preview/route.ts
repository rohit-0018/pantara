// A website preview's page from its own address, for <iframe sandbox src> (QA 2026-11-08): only the company that asked for it reads it, and
// it goes out under PREVIEW_CSP (the proxy writes it), so the page loads nothing, runs nothing and stays sandboxed.
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { PREVIEW_CSP } from "@/core/engine/html";
import { withRuntime } from "@/core/engine/site-runtime";
import { withKit } from "@/core/engine/site-craft";
import { aiWorkById } from "@/modules/studio/ai-queries";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/;

// owner 2026-12-02: ?still=1 is the light page the Studio embeds (finished state, no runtime); no param is the live page.
export async function GET(req: Request, ctx: { params: Promise<{ id: string; workId: string }> }) {
  const { id, workId } = await ctx.params;
  const who = await viewer();
  const w = who?.companyId && UUID.test(id) && UUID.test(workId) ? await aiWorkById(workId, who.companyId) : null;
  if (!w || w.plan_id !== id || !w.html) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new URL(req.url).searchParams.get("still") === "1" ? withKit(w.html, { still: true }) : withRuntime(w.html), {
    headers: {
      "content-type": "text/html; charset=utf-8", "content-security-policy": PREVIEW_CSP, "x-content-type-options": "nosniff",
      "x-frame-options": "SAMEORIGIN", "referrer-policy": "no-referrer", "cache-control": "private, no-store",
    },
  });
}
