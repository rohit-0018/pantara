// support.openTicket / reply / close — SPEC §Help and support · 2, 3, 4, U1, U2
import "../mail";
import { notify } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { env } from "@/core/env";
import { uuidv7, nextSequence } from "@/core/ids";
import { queueMail } from "@/core/ports/mailer";
import { OpenTicketInput, ReplyInput, CloseInput } from "../schema";

export const openTicket = defineAct({
  name: "support.openTicket",
  input: OpenTicketInput,
  requires: "none",
  rate: { gate: "support.ticket", subject: (input) => input.email },
  async run({ input, actor, tx, emit }) {
    const personId = actor.personId || null;
    const to = actor.personId ? actor.email : input.email; // a signed-in member cannot address a receipt to somebody else
    const fault = input.faultCode ? await tx.selectFrom("faults").select("id").where("code", "=", input.faultCode).executeTakeFirst() : null;
    const id = uuidv7();
    const reference = `S-${String(await nextSequence(tx, "tickets")).padStart(5, "0")}`;
    await tx.insertInto("support_tickets").values({ id, reference, person_id: personId, email: to, subject: input.subject, body: input.body, fault_code: fault ? input.faultCode! : null }).execute();
    await queueMail(tx, { to, template: "ticket-receipt", data: { reference } });
    await queueMail(tx, { to: env().SUPPORT_EMAIL, template: "ticket-to-support", data: { reference, subject: input.subject, body: input.body, email: to, faultCode: fault ? input.faultCode : null } });
    await emit({ name: "ticket.opened", subjectType: "ticket", subjectId: id, data: { reference, faultCode: fault ? input.faultCode : null } });
    const faultNote = input.faultCode && !fault ? " The fault code you quoted was not found; the message still went through." : "";
    return did(`Sent. Your reference is ${reference}; a receipt is on its way to ${to}.${faultNote}`, { href: "/help", shows: { reference, id } });
  },
});

export const reply = defineAct({
  name: "support.reply",
  input: ReplyInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const t = await tx.selectFrom("support_tickets").selectAll().where("id", "=", input.ticketId).forUpdate().executeTakeFirst();
    if (!t) throw new Refused("No such ticket.", "not-found");
    await tx.updateTable("support_tickets").set({ state: input.close ? "closed" : "answered" }).where("id", "=", t.id).execute();
    await audit(tx, actor, "support.reply", "ticket", t.id, null, { reference: t.reference, closed: !!input.close });
    const ev = await emit({ name: "ticket.answered", subjectType: "ticket", subjectId: t.id, data: { reference: t.reference, body: input.body } });
    const mail = { to: t.email, template: "ticket-answer", data: { reference: t.reference, subject: t.subject, body: input.body } };
    // a member's answer also stands on their notifications page (26 N-25); a signed-out sender gets the mail alone
    if (t.person_id) await notify(tx, { personId: t.person_id, category: "security", kind: "ticket.answered", title: `Support answered ${t.reference}`, body: "The answer is on Help, under your requests, and in your mail.", href: "/help#yours", eventId: ev.id, mail });
    else await queueMail(tx, mail);
    return did(`Answered ${t.reference}${input.close ? " and closed it" : ""}.`, { href: "/ops/tickets" });
  },
});

export const close = defineAct({
  name: "support.close",
  input: CloseInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const t = await tx.selectFrom("support_tickets").select(["id", "reference", "state"]).where("id", "=", input.ticketId).forUpdate().executeTakeFirst();
    if (!t) throw new Refused("No such ticket.", "not-found");
    if (t.state === "closed") return did(`${t.reference} is already closed.`);
    await tx.updateTable("support_tickets").set({ state: "closed" }).where("id", "=", t.id).execute();
    await audit(tx, actor, "support.close", "ticket", t.id, null, { reference: t.reference });
    await emit({ name: "ticket.closed", subjectType: "ticket", subjectId: t.id });
    return did(`${t.reference} closed.`, { href: "/ops/tickets" });
  },
});
