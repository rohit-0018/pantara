// When a recipient opens up, held messages are released and delivered (SPEC §Messages · 8, U2); one dismissed from Outside stays held.
import { onEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { mayWrite, unarchive } from "./acts/conversations";

onEvent("settings.changed", "messages.releaseHeld", async (e, tx) => {
  const d = (e.data ?? {}) as { contact_rule?: string };
  if (!d.contact_rule) return;
  const companies = await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("role", "=", "owner").where("removed_at", "is", null).execute();
  for (const { company_id } of companies) {
    const held = await tx.selectFrom("messages as m").innerJoin("conversation_members as cm", "cm.conversation_id", "m.conversation_id")
      .innerJoin("companies as sender", "sender.id", "m.company_id")
      .select(["m.id", "m.conversation_id", "m.company_id", "m.body", "sender.name as sender"]).where("m.state", "=", "held").where("m.dismissed_at", "is", null).where("cm.company_id", "=", company_id).where("m.company_id", "<>", company_id).execute();
    for (const h of held) {
      const a = await mayWrite(tx, h.company_id, company_id);
      if (!a.ok) continue;
      // released only if still held and not dismissed now: a dismiss committed after the read above must win (review W3-close)
      const r = await tx.updateTable("messages").set({ state: "released", held_reason: null, delivered_at: new Date() }).where("id", "=", h.id).where("state", "=", "held").where("dismissed_at", "is", null).executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) continue;
      await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", h.conversation_id).execute();
      await unarchive(tx, h.conversation_id, [company_id]); // delivered now: out of the archive like any new message
      await notifyCompany(tx, company_id, { category: "messages", kind: "message.released", title: `${h.sender}'s message reached you`, body: h.body.slice(0, 160), href: `/inbox/${h.conversation_id}`, names: [h.sender], quoted: true, grouped: true, eventId: e.id }); // who sent it (26 N-24)
    }
  }
});

// a job between two companies opens the way for anything one held from the other: on acceptance for rules that
// need a counterparty, on confirmation for "worked with" (the rule itself decides, through mayWrite)
for (const name of ["job.accepted", "job.confirmed"]) onEvent(name, "messages.releaseBetween", async (e, tx) => {
  const d = (e.data ?? {}) as { posterCompanyId?: string; holderCompanyId?: string };
  if (!d.posterCompanyId || !d.holderCompanyId) return;
  for (const [from, to] of [[d.posterCompanyId, d.holderCompanyId], [d.holderCompanyId, d.posterCompanyId]] as const) {
    const held = await tx.selectFrom("messages as m").innerJoin("conversation_members as cm", "cm.conversation_id", "m.conversation_id")
      .innerJoin("companies as sender", "sender.id", "m.company_id")
      .select(["m.id", "m.conversation_id", "m.body", "sender.name as sender"]).where("m.state", "=", "held").where("m.dismissed_at", "is", null).where("m.company_id", "=", from).where("cm.company_id", "=", to).execute();
    for (const h of held) {
      const a = await mayWrite(tx, from, to);
      if (!a.ok) continue;
      // released only if still held and not dismissed now: a dismiss committed after the read above must win (review W3-close)
      const r = await tx.updateTable("messages").set({ state: "released", held_reason: null, delivered_at: new Date() }).where("id", "=", h.id).where("state", "=", "held").where("dismissed_at", "is", null).executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) continue;
      await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", h.conversation_id).execute();
      await unarchive(tx, h.conversation_id, [to]);
      await notifyCompany(tx, to, { category: "messages", kind: "message.released", title: `${h.sender}'s message reached you`, body: h.body.slice(0, 160), href: `/inbox/${h.conversation_id}`, names: [h.sender], quoted: true, grouped: true }); // 26 N-24
    }
  }
});
