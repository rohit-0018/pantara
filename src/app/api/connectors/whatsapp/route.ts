// "Connect WhatsApp" for the Studio: Meta's Embedded Signup for the person's own WhatsApp Business number (client 2026-12-12).
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { whatsappPort } from "@/core/ports/whatsapp";
import { startConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const port = whatsappPort();
  if (!port) return new NextResponse("Not found", { status: 404 });
  const to = safePath(new URL(req.url).searchParams.get("to"), "/studio");
  const actor = await viewer();
  if (!actor) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(to)}`, env().APP_URL), 303);
  const f = await startConnect(actor.sessionId, to, "whatsapp");
  return NextResponse.redirect(port.authUrl(f.state), 303);
}
