// Telegram's updates for Pantara's bot (connectors/jobs.ts takeTelegramUpdate): checked by the secret Telegram sends back in
// X-Telegram-Bot-Api-Secret-Token, then taken at once. Never a 500 to Telegram, which would only send it again.
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { telegramPort, telegramSecret } from "@/core/ports/telegram";
import { takeTelegramUpdate } from "@/modules/connectors/jobs";
import { log } from "@/core/log";

export const dynamic = "force-dynamic";
const MAX_BYTES = 256_000;

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req: Request) {
  const secret = telegramSecret();
  if (!telegramPort() || !secret) return new NextResponse("Not found", { status: 404 });
  if (!same(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new NextResponse("Forbidden", { status: 403 });
  const body = await req.text();
  if (body.length > MAX_BYTES) return NextResponse.json({ ok: true, taken: "too-long" });
  let update: unknown;
  try { update = JSON.parse(body); } catch { return NextResponse.json({ ok: true, taken: "ignored" }); }
  try { return NextResponse.json({ ok: true, taken: await takeTelegramUpdate(update) }); }
  catch (e) { log.error({ err: String(e) }, "telegram update failed"); return NextResponse.json({ ok: true, taken: "failed" }); }
}
