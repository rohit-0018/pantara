// Self-enriching from Pantara's own inbox (design/42 C5): a message between two companies is added to the timeline of every contact either
// company keeps that is linked to the other, in or out, once (unique on contact and message), and their last touch moves. Society
// conversations are left out: a room of many is not a conversation with one contact.
import { sql } from "kysely";
import { onEvent } from "@/core/events";
import { uuidv7 } from "@/core/ids";
import type { Tx } from "@/core/db/client";

// a held message reaches the timeline when it is released, as it reaches the inbox (unique on contact and message: never twice)
const toTimeline = async (e: { data?: unknown }, tx: Tx) => {
  const messageId = (e.data as { messageId?: string } | undefined)?.messageId;
  if (!messageId) return;
  const m = await tx.selectFrom("messages as m").innerJoin("conversations as c", "c.id", "m.conversation_id")
    .select(["m.id", "m.company_id", "m.person_id", "m.body", "m.created_at", "m.conversation_id", "c.society_id"]).where("m.id", "=", messageId).executeTakeFirst();
  if (!m || m.society_id) return;
  const others = (await tx.selectFrom("conversation_members").select("company_id").where("conversation_id", "=", m.conversation_id).where("company_id", "<>", m.company_id).where("left_at", "is", null).execute()).map((r) => r.company_id);
  if (!others.length || others.length > 3) return;
  const body = m.body.slice(0, 600);
  // the receiving side's contacts linked to the sender, and the sender's contacts linked to whoever received it
  const rows = await sql<{ id: string; company_id: string; direction: "in" | "out" }>`
    select id, company_id, 'in' as direction from crm_contacts where company_id in (${sql.join(others)}) and linked_company_id = ${m.company_id}
    union all
    select id, company_id, 'out' as direction from crm_contacts where company_id = ${m.company_id} and linked_company_id in (${sql.join(others)})`.execute(tx);
  for (const r of rows.rows) {
    await tx.insertInto("crm_events").values({ id: uuidv7(), contact_id: r.id, company_id: r.company_id, person_id: r.direction === "out" ? m.person_id : null, kind: "message", channel: "pantara", direction: r.direction, body, message_id: m.id, at: m.created_at })
      .onConflict((oc) => oc.doNothing()).execute();
    await tx.updateTable("crm_contacts").set({ last_touch_at: m.created_at }).where("id", "=", r.id).where((eb) => eb.or([eb("last_touch_at", "is", null), eb("last_touch_at", "<", m.created_at)])).execute();
  }
};
onEvent("message.sent", "crm.timeline", toTimeline);
onEvent("message.released", "crm.timelineReleased", toTimeline);
