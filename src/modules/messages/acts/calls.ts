// messages.bookCall / answerCall / cancelCall — "Book a call" in a thread between two companies: a time asked for, accepted or declined
// (another suggested), or called off (Scope p8 figure 8; prototype call page and InboxView "When suits you?")
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { EventInput, Emitted } from "@/core/events";
import { mayWrite, type Rule } from "../contact";
import { memberOf } from "./conversations";
import { BookCallInput, AnswerCallInput, CallIdInput, CALL_STATE } from "../schema";

const ruleSays = (name: string, rule: Rule) => rule === "nobody" ? `${name} takes messages from nobody right now, so a call cannot be asked for.` : `${name} takes messages only from companies they have worked with, so a call cannot be asked for.`;

/** Write one proposed call and tell the other side; the contact rule applies as it does to a message (SPEC §Messages · U1). */
async function propose(tx: Tx, actor: Actor, emit: (e: EventInput) => Promise<Emitted>, c: { conversationId: string; to: { id: string; name: string }; startsAt: Date; note?: string; link?: string; replaces?: string }) {
  const allowed = await mayWrite(tx, actor.companyId!, c.to.id);
  if (!allowed.ok) throw new Refused(ruleSays(c.to.name, allowed.rule), "contact-rule");
  const id = uuidv7();
  await tx.insertInto("calls").values({ id, conversation_id: c.conversationId, from_company_id: actor.companyId!, to_company_id: c.to.id, proposed_by: actor.personId, starts_at: c.startsAt, note: c.note ?? null, link: c.link ?? null, replaces: c.replaces ?? null }).execute();
  const ev = await emit({ name: "call.proposed", subjectType: "call", subjectId: id, data: { conversationId: c.conversationId, toCompanyId: c.to.id, startsAt: c.startsAt.toISOString(), replaces: c.replaces ?? null } });
  await notifyCompany(tx, c.to.id, { category: "messages", kind: "call.proposed", title: `${actor.companyName ?? "A company"} asks for a call on {when}`, when: c.startsAt, body: c.note ?? "Accept the time, or decline and suggest another.", quoted: !!c.note, href: `/call/${id}`, names: [actor.companyName], eventId: ev.id });
  return id;
}

/** The call, locked, for one of its two companies; anyone else is told nothing about it. */
async function callOf(tx: Tx, actor: Actor, callId: string) {
  const c = await tx.selectFrom("calls").selectAll().where("id", "=", callId).forUpdate().executeTakeFirst();
  if (!c || (c.from_company_id !== actor.companyId && c.to_company_id !== actor.companyId)) throw new Refused("No such call.", "not-found");
  const other = await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", c.from_company_id === actor.companyId ? c.to_company_id : c.from_company_id).executeTakeFirstOrThrow();
  return { c, other };
}

export const bookCall = defineAct({
  name: "messages.bookCall",
  input: BookCallInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each one notifies, as a message does
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    const others = await tx.selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["co.id", "co.name", "co.state"]).where("m.conversation_id", "=", c.id).where("m.company_id", "<>", actor.companyId!).where("m.left_at", "is", null).execute();
    if (c.kind !== "direct" || others.length !== 1) throw new Refused("A call is booked in a conversation between two companies; in a room there is nobody to book it with.", "not-direct");
    const to = others[0]!;
    if (to.state !== "active") throw new Refused("That company cannot be written to right now; its account is paused until an operator lifts that.", "bad-company");
    const waiting = await tx.selectFrom("calls").select("id").where("conversation_id", "=", c.id).where("state", "=", "proposed").where("starts_at", ">", new Date()).executeTakeFirst();
    if (waiting) throw new Refused("A call asked for here still waits on an answer. Answer or cancel it from its page first.", "already-proposed");
    const id = await propose(tx, actor, emit, { conversationId: c.id, to, startsAt: input.startsAt, note: input.note, link: input.link });
    return did(`Asked. ${to.name} accepts the time or suggests another; the call has its own page.`, { href: `/call/${id}`, shows: { callId: id } });
  },
});

export const answerCall = defineAct({
  name: "messages.answerCall",
  input: AnswerCallInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const { c, other } = await callOf(tx, actor, input.callId);
    if (c.to_company_id !== actor.companyId) throw new Refused(`It waits on ${other.name}'s answer. You can cancel it from its page.`, "not-yours");
    if (c.state !== "proposed") throw new Refused(`It is ${CALL_STATE[c.state]?.toLowerCase() ?? c.state} already.`, "already-decided");
    if (input.decision === "accept" && new Date(c.starts_at) <= new Date()) throw new Refused("That time has passed. Decline it and suggest another.", "past");
    await tx.updateTable("calls").set({ state: input.decision === "accept" ? "accepted" : "declined", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", c.id).execute();
    const ev = await emit({ name: input.decision === "accept" ? "call.accepted" : "call.declined", subjectType: "call", subjectId: c.id, data: { fromCompanyId: c.from_company_id } });
    if (input.decision === "accept") {
      await notifyCompany(tx, c.from_company_id, { category: "messages", kind: "call.accepted", title: `${actor.companyName ?? "They"} accepted the call on {when}`, when: new Date(c.starts_at), href: `/call/${c.id}`, names: [actor.companyName], eventId: ev.id });
      return did("Accepted. The time is on the call's page, in both your zones.", { href: `/call/${c.id}` });
    }
    const next = input.startsAt ? await propose(tx, actor, emit, { conversationId: c.conversation_id, to: other, startsAt: input.startsAt, note: input.note, link: c.link ?? undefined, replaces: c.id }) : null;
    if (!next) await notifyCompany(tx, c.from_company_id, { category: "messages", kind: "call.declined", title: `${actor.companyName ?? "They"} declined the call on {when}`, when: new Date(c.starts_at), href: `/call/${c.id}`, names: [actor.companyName], eventId: ev.id });
    return did(next ? `Declined, and another time suggested. It waits on ${other.name}.` : `Declined. ${other.name} is told.`, { href: `/call/${next ?? c.id}` });
  },
});

export const cancelCall = defineAct({
  name: "messages.cancelCall",
  input: CallIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const { c, other } = await callOf(tx, actor, input.callId);
    if (c.state === "proposed" && c.to_company_id === actor.companyId) throw new Refused("It waits on your answer: accept or decline it.", "answer-it");
    if (c.state !== "proposed" && c.state !== "accepted") throw new Refused(`It is ${CALL_STATE[c.state]?.toLowerCase() ?? c.state} already.`, "already-decided");
    if (new Date(c.starts_at) <= new Date()) throw new Refused("Its time has passed, so there is nothing to call off.", "past");
    await tx.updateTable("calls").set({ state: "cancelled", cancelled_by: actor.personId, cancelled_at: new Date() }).where("id", "=", c.id).execute();
    const ev = await emit({ name: "call.cancelled", subjectType: "call", subjectId: c.id, data: { by: actor.companyId } });
    await notifyCompany(tx, other.id, { category: "messages", kind: "call.cancelled", title: `${actor.companyName ?? "They"} called off the call on {when}`, when: new Date(c.starts_at), href: `/call/${c.id}`, names: [actor.companyName], eventId: ev.id });
    return did(`Cancelled. ${other.name} is told.`, { href: `/call/${c.id}` });
  },
});
