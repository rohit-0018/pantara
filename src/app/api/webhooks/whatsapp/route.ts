// Meta's WhatsApp webhook for every connected number (connectors/jobs.ts takeWhatsAppUpdate). GET is Meta's one-time check of the
// verify token; each POST is signed with the app secret (X-Hub-Signature-256) and taken at once. Never a 500 to Meta, which would only
// send it again.
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { whatsappPort, whatsappSigned, whatsappVerifyToken } from "@/core/ports/whatsapp";
import { takeWhatsAppUpdate } from "@/modules/connectors/jobs";
import { log } from "@/core/log";

export const dynamic = "force-dynamic";
const MAX_BYTES = 512_000;
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, token = whatsappVerifyToken();
  if (!whatsappPort() || !token) return new NextResponse("Not found", { status: 404 });
  const challenge = q.get("hub.challenge") ?? "";
  if (q.get("hub.mode") !== "subscribe" || !same(q.get("hub.verify_token") ?? "", token) || !/^[A-Za-z0-9_-]{1,200}$/.test(challenge)) return new NextResponse("Forbidden", { status: 403 });
  return new NextResponse(challenge, { status: 200, headers: { "content-type": "text/plain" } });
}

export async function POST(req: Request) {
  if (!whatsappPort()) return new NextResponse("Not found", { status: 404 });
  const body = await req.text();
  if (body.length > MAX_BYTES) return NextResponse.json({ ok: true, kept: 0 });
  if (!whatsappSigned(body, req.headers.get("x-hub-signature-256"))) return new NextResponse("Forbidden", { status: 403 });
  let update: unknown;
  try { update = JSON.parse(body); } catch { return NextResponse.json({ ok: true, kept: 0 }); }
  try { return NextResponse.json({ ok: true, kept: await takeWhatsAppUpdate(update) }); }
  catch (e) { log.error({ err: String(e) }, "whatsapp update failed"); return NextResponse.json({ ok: true, kept: 0 }); }
}
