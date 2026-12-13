// Meta's return from Embedded Signup: state checked against this session's cookie, the code exchanged for the business token, the shared
// number read with it, Pantara subscribed to its messages, and the act given it all sealed (client 2026-12-12).
import "@/registry/jobs";
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { log } from "@/core/log";
import { viewer } from "@/core/session";
import { whatsappPort } from "@/core/ports/whatsapp";
import { connectWhatsApp, sealWhatsAppGrant } from "@/modules/connectors/acts/whatsapp";
import { takeConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";

const back = (to: string, word: string) => {
  const home = new URL(env().APP_URL); let u = new URL(to, home);
  if (u.origin !== home.origin) u = new URL("/studio", home);
  u.searchParams.set("whatsapp", word); return NextResponse.redirect(u, 303);
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const flow = await takeConnect(q.get("state"), "whatsapp");
  if (!flow) return back("/settings#connections", "expired");
  const actor = await viewer();
  if (!actor || actor.sessionId !== flow.sessionId) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(flow.to)}`, env().APP_URL), 303);
  if (q.get("error")) return back(flow.to, q.get("error_reason") === "user_denied" || q.get("error") === "access_denied" ? "cancelled" : "failed");
  const code = q.get("code"); const port = whatsappPort();
  if (!port || !code || code.length > 4000) return back(flow.to, "failed");
  try {
    const token = await port.exchange(code);
    const number = await port.shared(token);
    if (!number) return back(flow.to, "no-number");
    await port.subscribe(token, number.wabaId);
    const out = await connectWhatsApp({ grant: sealWhatsAppGrant({ token, number }) }, { actor });
    return back(flow.to, out.ok ? "connected" : out.code === "taken" ? "taken" : "failed");
  } catch (e) { log.warn({ err: String(e) }, "whatsapp connect failed"); return back(flow.to, "failed"); }
}
