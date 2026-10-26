// messages.release / dismiss — the Outside tab: a held message read by its recipient, delivered into the thread or set aside (Scope p8 figure 8; SPEC §Messages · 8)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { unarchive } from "./conversations";
import { MessageIdInput } from "../schema";

/** A message held for the actor's company, locked: never one it sent, one in a room it left, or one already released or dismissed. */
async function heldForActor(tx: Tx, actor: Actor, messageId: string) {
  const m = await tx.selectFrom("messages").select(["id", "conversation_id", "company_id", "state", "dismissed_at"]).where("id", "=", messageId).where("deleted_at", "is", null).forUpdate().executeTakeFirst();
  const member = m && m.company_id !== actor.companyId ? await tx.selectFrom("conversation_members").select("company_id").where("conversation_id", "=", m.conversation_id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst() : null;
  if (!m || !member) throw new Refused("No such message is held for you.", "not-found");
  if (m.state !== "held" || m.dismissed_at) throw new Refused(m.dismissed_at ? "You dismissed it already." : "It was delivered already; it is in the conversation.", "not-held");
  const sender = await tx.selectFrom("companies").select("name").where("id", "=", m.company_id).executeTakeFirstOrThrow();
  return { ...m, sender: sender.name };
}

export const release = defineAct({
  name: "messages.release",
  input: MessageIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const m = await heldForActor(tx, actor, input.messageId);
    await tx.updateTable("messages").set({ state: "released", held_reason: null, delivered_at: new Date() }).where("id", "=", m.id).execute();
    await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", m.conversation_id).execute();
    await unarchive(tx, m.conversation_id, [actor.companyId!]);
    await emit({ name: "message.released", subjectType: "conversation", subjectId: m.conversation_id, data: { messageId: m.id, by: "recipient" } });
    return did(`Released. ${m.sender}'s message is in your conversation with them now.`, { href: `/inbox/${m.conversation_id}` });
  },
});

export const dismiss = defineAct({
  name: "messages.dismiss",
  input: MessageIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const m = await heldForActor(tx, actor, input.messageId);
    await tx.updateTable("messages").set({ dismissed_at: new Date() }).where("id", "=", m.id).execute();
    await emit({ name: "message.dismissed", subjectType: "conversation", subjectId: m.conversation_id, data: { messageId: m.id } });
    return did(`Dismissed. It is not delivered, even if you open up later, and ${m.sender} is not told.`, { href: "/inbox?view=outside" });
  },
});
