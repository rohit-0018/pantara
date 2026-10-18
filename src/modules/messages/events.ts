// When a recipient opens up, held messages are released and delivered (SPEC §Messages · 8, U2).
import { onEvent } from "@/core/events";
import { notify } from "@/core/notify";
import { mayWrite, unarchive } from "./acts/conversations";

onEvent("settings.changed", "messages.releaseHeld", async (e, tx) => {
  const d = (e.data ?? {}) as { contact_rule?: string };
  if (!d.contact_rule) return;
  const companies = await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("role", "=", "owner").where("removed_at", "is", null).execute();
  for (const { company_id } of companies) {
    const held = await tx.selectFrom("messages as m").innerJoin("conversation_members as cm", "cm.conversation_id", "m.conversation_id")
      .select(["m.id", "m.conversation_id", "m.company_id", "m.body"]).where("m.state", "=", "held").where("cm.company_id", "=", company_id).where("m.company_id", "<>", company_id).execute();
    for (const h of held) {
      const a = await mayWrite(tx, h.company_id, company_id);
      if (!a.ok) continue;
      await tx.updateTable("messages").set({ state: "released", held_reason: null, delivered_at: new Date() }).where("id", "=", h.id).execute();
      await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", h.conversation_id).execute();
      await unarchive(tx, h.conversation_id, [company_id]); // delivered now: out of the archive like any new message
      const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", company_id).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
      for (const p of people) await notify(tx, { personId: p.person_id, companyId: company_id, category: "messages", kind: "message.released", title: "A held message reached you", body: h.body.slice(0, 160), href: `/inbox/${h.conversation_id}`, eventId: e.id });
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
      .select(["m.id", "m.conversation_id", "m.body"]).where("m.state", "=", "held").where("m.company_id", "=", from).where("cm.company_id", "=", to).execute();
    for (const h of held) {
      const a = await mayWrite(tx, from, to);
      if (!a.ok) continue;
      await tx.updateTable("messages").set({ state: "released", held_reason: null, delivered_at: new Date() }).where("id", "=", h.id).execute();
      await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", h.conversation_id).execute();
      await unarchive(tx, h.conversation_id, [to]);
      const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", to).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
      for (const pp of people) await notify(tx, { personId: pp.person_id, companyId: to, category: "messages", kind: "message.released", title: "A held message reached you", body: h.body.slice(0, 160), href: `/inbox/${h.conversation_id}` });
    }
  }
});
