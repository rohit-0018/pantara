// The one writer of rail_webhooks rows: store first, process after (review 13 A4).
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";

/** `processed` is false for a duplicate whose first delivery was stored but never applied: Stripe's retry must process it (24 L-9). */
export async function storeWebhook(rail: string, eventId: string, kind: string, payload: string): Promise<{ id: string; duplicate: boolean; processed: boolean }> {
  const id = uuidv7();
  const r = await db().insertInto("rail_webhooks").values({ id, rail, event_id: eventId, kind, payload }).onConflict((oc) => oc.columns(["rail", "event_id"]).doNothing()).executeTakeFirst();
  if (Number(r.numInsertedOrUpdatedRows ?? 0) === 0) {
    const existing = await db().selectFrom("rail_webhooks").select(["id", "processed_at"]).where("rail", "=", rail).where("event_id", "=", eventId).executeTakeFirstOrThrow();
    return { id: existing.id, duplicate: true, processed: existing.processed_at !== null };
  }
  return { id, duplicate: false, processed: false };
}
