// "Connect Google" for the Studio: the person's own account, never the company's (client chat 2026-12-02).
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { googlePort } from "@/core/ports/google";
import { startConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const port = googlePort();
  if (!port) return new NextResponse("Not found", { status: 404 });
  const to = safePath(new URL(req.url).searchParams.get("to"), "/studio");
  const actor = await viewer();
  if (!actor) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(to)}`, env().APP_URL), 303);
  const f = await startConnect(actor.sessionId, to);
  return NextResponse.redirect(port.authUrl(f.state, f.verifier), 303);
}
