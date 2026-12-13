// "Connect X" for the Studio: the person's own account, never the company's (client 2026-12-13).
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { xPort } from "@/core/ports/x";
import { startConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const port = xPort();
  if (!port) return new NextResponse("Not found", { status: 404 });
  const to = safePath(new URL(req.url).searchParams.get("to"), "/studio");
  const actor = await viewer();
  if (!actor) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(to)}`, env().APP_URL), 303);
  const f = await startConnect(actor.sessionId, to, "x");
  return NextResponse.redirect(port.authUrl(f.state, f.verifier), 303);
}
