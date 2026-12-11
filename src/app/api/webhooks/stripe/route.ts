// Stripe webhooks: verify, store (idempotent by event id), process; never 500 to the provider (design/08; review 13 A4).
import { NextResponse } from "next/server";
import "@/registry/jobs"; // listeners must exist in the bundle that applies the event
import { env } from "@/core/env";
import { verifyStripeSignature } from "@/core/ports/rail";
import { storeWebhook } from "@/modules/money/acts/webhooks";
import { processWebhook } from "@/modules/money/jobs";
import { enqueue } from "@/core/jobs";
import { log } from "@/core/log";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  if (!secret) return new NextResponse("Not found", { status: 404 });
  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) return new NextResponse("Bad signature", { status: 400 });
  let event: { id?: string; type?: string };
  try { event = JSON.parse(payload) as { id?: string; type?: string }; } catch { return new NextResponse("Bad payload", { status: 400 }); }
  if (!event.id || !event.type) return new NextResponse("Bad payload", { status: 400 });
  const stored = await storeWebhook("stripe", event.id, event.type, payload);
  // a duplicate already applied is acknowledged; one stored but never applied (processing and the queue both failed) is retried now (24 L-9)
  if (stored.duplicate && stored.processed) return NextResponse.json({ received: true, duplicate: true });
  try { await processWebhook(stored.id); }
  catch (e) {
    log.warn({ webhook: stored.id, err: String(e) }, "webhook processing deferred to the queue");
    await enqueue("rails.process", { webhookId: stored.id }, { runAt: new Date(Date.now() + 60_000) });
  }
  return NextResponse.json({ received: true });
}
