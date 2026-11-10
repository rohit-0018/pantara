// messages.open / send / read / mute / archive / respondToRequest / toJob — SPEC §Messages · 1–9, 11, U1–U5
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { within } from "@/core/rate";
import { takeFile, prepareFile } from "@/core/files";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { writeJob, bodyOf } from "@/modules/jobs/acts/post";
import { CANNOT_TAKE_WORK } from "@/modules/jobs/schema";
import { pastDeadline } from "@/modules/jobs/reach";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { fileReport } from "@/core/reports";
import { mayWrite, offerRefusal, type Rule } from "../contact";
import { OpenInput, SendInput, ConversationIdInput, MuteInput, RespondRequestInput, ToJobInput, ReportConversationInput, cutNotice, isSystemNote } from "../schema";

// the contact rule lives in ../contact so jobs can apply it to direct offers without importing this file (24 A-4)
export { mayWrite };

export async function memberOf(tx: Tx, actor: Actor, conversationId: string) {
  const c = await tx.selectFrom("conversations").selectAll().where("id", "=", conversationId).forUpdate().executeTakeFirst();
  if (!c) throw new Refused("No such conversation.", "not-found");
  const m = await tx.selectFrom("conversation_members").selectAll().where("conversation_id", "=", c.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
  if (!m) throw new Refused("No such conversation.", "not-found"); // a member who left is a stranger to the room
  return { c, m };
}

/** This person has read the thread up to now: their own unread count (SPEC L339); the company's last_read_at above feeds the other side's receipt. */
async function markRead(tx: Tx, conversationId: string, personId: string) {
  const now = new Date();
  await tx.insertInto("conversation_reads").values({ conversation_id: conversationId, person_id: personId, read_at: now }).onConflict((oc) => oc.columns(["conversation_id", "person_id"]).doUpdateSet({ read_at: now })).execute();
}

async function writeMessage(tx: Tx, actor: Actor, conversation: { id: string; kind: string }, body: string, fileId: string | null, held: null | Rule) {
  const id = uuidv7();
  await tx.insertInto("messages").values({ id, conversation_id: conversation.id, company_id: actor.companyId!, person_id: actor.personId, body, file_id: fileId, state: held ? "held" : "delivered", delivered_at: held ? null : new Date(), held_reason: held ? (held === "nobody" ? "they take messages from nobody right now" : "they take messages from companies they have worked with") : null }).execute();
  if (!held) await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", conversation.id).execute();
  await tx.updateTable("conversation_members").set({ last_read_at: new Date() }).where("conversation_id", "=", conversation.id).where("company_id", "=", actor.companyId!).execute();
  await markRead(tx, conversation.id, actor.personId);
  return id;
}

/** A delivered message brings the thread back out of the archive for whoever had put it there; it is unread to them as any message is. */
export async function unarchive(tx: Tx, conversationId: string, companyIds: string[]) {
  if (!companyIds.length) return;
  await tx.updateTable("conversation_members").set({ archived: false }).where("conversation_id", "=", conversationId).where("company_id", "in", companyIds).where("archived", "=", true).execute();
}

export const open = defineAct({
  name: "messages.open",
  input: OpenInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    if (input.toCompanyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const to = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.toCompanyId).executeTakeFirst();
    if (!to || to.state !== "active") throw new Refused("That company cannot be written to right now; its account is paused until an operator lifts that.", "bad-company");
    const existing = await tx.selectFrom("conversations as c").select("c.id").where("c.kind", "=", "direct")
      .where((eb) => eb.exists(eb.selectFrom("conversation_members as a").select("a.conversation_id").whereRef("a.conversation_id", "=", "c.id").where("a.company_id", "=", actor.companyId!)))
      .where((eb) => eb.exists(eb.selectFrom("conversation_members as b").select("b.conversation_id").whereRef("b.conversation_id", "=", "c.id").where("b.company_id", "=", to.id)))
      // the pair's own thread, not an introduction room they share with a third company
      .where((eb) => eb.not(eb.exists(eb.selectFrom("conversation_members as x").select("x.conversation_id").whereRef("x.conversation_id", "=", "c.id").where("x.company_id", "not in", [actor.companyId!, to.id])))).executeTakeFirst();
    const allowed = await mayWrite(tx, actor.companyId!, to.id);
    let conversationId = existing?.id;
    if (!conversationId) {
      conversationId = uuidv7();
      await tx.insertInto("conversations").values({ id: conversationId, kind: "direct" }).execute();
      await tx.insertInto("conversation_members").values([{ conversation_id: conversationId, company_id: actor.companyId! }, { conversation_id: conversationId, company_id: to.id }]).execute();
      await emit({ name: "conversation.opened", subjectType: "conversation", subjectId: conversationId, data: { toCompanyId: to.id } });
    }
    const msgId = await writeMessage(tx, actor, { id: conversationId, kind: "direct" }, input.body, null, allowed.ok ? null : allowed.rule);
    if (!allowed.ok) {
      await emit({ name: "message.held", subjectType: "conversation", subjectId: conversationId, data: { messageId: msgId, rule: allowed.rule } });
      return did(allowed.rule === "nobody" ? `${to.name} takes messages from nobody right now. Yours is held and reaches them if they open up.` : `${to.name} takes messages only from companies they have worked with. Yours is held and reaches them if they open up, or once you work together.`, { href: `/inbox/${conversationId}`, shows: { conversationId, held: true } });
    }
    const ev = await emit({ name: "message.sent", subjectType: "conversation", subjectId: conversationId, data: { messageId: msgId } });
    await unarchive(tx, conversationId, [to.id]);
    await notifyCompany(tx, to.id, { category: "messages", kind: "message.received", title: `${actor.companyName ?? "A company"} wrote to you`, body: input.body.slice(0, 160), href: `/inbox/${conversationId}`, names: [actor.companyName], quoted: true, grouped: true, eventId: ev.id }, { except: actor.personId }); // one mail per thread per window (26 N-12), their words quoted (N-15)
    return did("Sent.", { href: `/inbox/${conversationId}`, shows: { conversationId, held: false } });
  },
});

const SendWithFile = SendInput.extend({ file: z.instanceof(Buffer).or(z.instanceof(Uint8Array)).transform((b) => Buffer.from(b)).optional() });

export const send = defineAct({
  name: "messages.send",
  input: SendWithFile,
  requires: "company",
  rate: { gate: "messages.send.minute", subject: (_, a) => a.personId },
  // an attached image is decoded before the transaction, a few at a time (28 K-2)
  async prepare(input, actor) { may(actor, "company.act", null); return input.file ? { ...input, file: await prepareFile(input.file) } : input; },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    // the act carries one gate, so the hourly cap is checked here as well: 10 a minute alone allowed 600 an hour (SPEC §Security L544, gap P4-6)
    const hour = await within("messages.send.hour", actor.personId);
    if (!hour.ok) throw new Refused(hour.says, "rate-limited");
    const { c } = await memberOf(tx, actor, input.conversationId);
    if (!input.body && !input.file) throw new Refused("Write something or attach a file.", "empty");
    // everybody still in the room hears of it, archived or not: archiving hides a thread until somebody writes (SPEC §Messages · 11)
    const others = (await tx.selectFrom("conversation_members").select("company_id").where("conversation_id", "=", c.id).where("company_id", "<>", actor.companyId!).where("left_at", "is", null).execute()).map((m) => m.company_id);
    let held: null | Rule = null;
    // the contact rule guards a thread between two companies; an introduction room is entered by each one's own yes (the middle party
    // agreed, the target accepted), so nobody's rule holds a message there from the others (walkthrough 22 F, S-6)
    if (c.kind === "direct" && others.length === 1) { // the rule is theirs whether or not they archived the thread
      const a = await mayWrite(tx, actor.companyId!, others[0]!); if (!a.ok) held = a.rule;
    }
    const fileId = input.file ? (await takeFile(tx, input.file, { kind: "attachment", ownerCompanyId: actor.companyId })).id : null;
    const msgId = await writeMessage(tx, actor, c, input.body, fileId, held);
    if (held) { await emit({ name: "message.held", subjectType: "conversation", subjectId: c.id, data: { messageId: msgId, rule: held } }); return did("Held: they are not taking messages from you right now. It reaches them if they open up.", { href: `/inbox/${c.id}` }); }
    const ev = await emit({ name: "message.sent", subjectType: "conversation", subjectId: c.id, data: { messageId: msgId, fileId } });
    await unarchive(tx, c.id, others);
    const muted = new Set(others.length ? (await tx.selectFrom("conversation_members").select("company_id").where("conversation_id", "=", c.id).where("company_id", "in", others).where("muted", "=", true).execute()).map((m) => m.company_id) : []); // one read for every member (25 F-17)
    for (const other of others) {
      if (!muted.has(other)) await notifyCompany(tx, other, { category: "messages", kind: "message.received", title: `${actor.companyName ?? "A company"}: ${c.title ?? "new message"}`, body: input.body.slice(0, 160) || "Sent a file.", href: `/inbox/${c.id}`, names: [actor.companyName, c.title], quoted: !!input.body, grouped: true, eventId: ev.id }); // 26 N-12, N-15
    }
    return did("Sent.", { href: `/inbox/${c.id}` });
  },
});

export const read = defineAct({
  name: "messages.read",
  input: ConversationIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    await tx.updateTable("conversation_members").set({ last_read_at: new Date() }).where("conversation_id", "=", c.id).where("company_id", "=", actor.companyId!).execute();
    await markRead(tx, c.id, actor.personId);
    return did("Read.");
  },
});

export const mute = defineAct({
  name: "messages.mute", input: MuteInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    await tx.updateTable("conversation_members").set({ muted: input.on }).where("conversation_id", "=", c.id).where("company_id", "=", actor.companyId!).execute();
    return did(input.on ? "Muted: no notifications from this room." : "Unmuted.", { href: `/inbox/${c.id}` });
  },
});

export const archive = defineAct({
  name: "messages.archive", input: MuteInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    await tx.updateTable("conversation_members").set({ archived: input.on }).where("conversation_id", "=", c.id).where("company_id", "=", actor.companyId!).execute();
    return did(input.on ? "Archived. It comes back to your inbox, unread, when somebody writes." : "Back in your inbox.", { href: "/inbox" });
  },
});

export const respondToRequest = defineAct({
  name: "messages.respondToRequest",
  input: RespondRequestInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each answer notifies and may open a room (gap P4-6)
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await tx.selectFrom("requests").selectAll().where("id", "=", input.requestId).forUpdate().executeTakeFirst();
    if (!r || r.to_company_id !== actor.companyId) throw new Refused("No such request.", "not-found");
    if (r.state !== "open") throw new Refused(`Already ${r.state}.`, "already-decided");
    if (r.kind === "vouch") throw new Refused("Vouches are confirmed or ignored from the request itself.", "use-vouch-acts");
    if (r.kind === "offer" && input.decision === "accept" && r.subject_type === "job") {
      // the job may have moved on since the offer was made: say so rather than "accepted" over an invitation that is never written (gap P3-7)
      const j = await tx.selectFrom("jobs").select(["code", "state", "holder_company_id", "deadline"]).where("id", "=", r.subject_id).executeTakeFirst();
      if (!j || j.state !== "open" || j.holder_company_id) throw new Refused(`${j?.code ?? "That job"} is no longer open${j?.holder_company_id ? ": somebody holds it" : j ? `: it is ${(STATE_LABEL[j.state] ?? j.state).toLowerCase()}` : ""}, so the offer cannot be accepted. Decline it, or re-post the job and offer it to them from its page.`, "not-open");
      if (pastDeadline(j.deadline)) throw new Refused(`${j.code}'s deadline has passed, so the offer cannot be accepted. Re-post it with a new deadline, then offer it to them.`, "past-deadline");
    }
    await tx.updateTable("requests").set({ state: input.decision === "accept" ? "accepted" : "declined", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", r.id).execute();
    const ev = await emit({ name: "request.decided", subjectType: "request", subjectId: r.id, data: { kind: r.kind, decision: input.decision, subjectType: r.subject_type, subjectId: r.subject_id, fromCompanyId: r.from_company_id } });
    if (r.kind === "introduction" && input.decision === "accept" && r.subject_type === "company") {
      // the middle party agreed (SPEC §The network · 5). The company to be introduced is asked in turn: nobody is put in a room they did
      // not choose, and the room then holds three companies who each said yes (walkthrough 22 F, S-6)
      const target = r.via_company_id ?? r.subject_id;
      const t = await tx.selectFrom("companies").select(["name", "handle"]).where("id", "=", target).executeTakeFirstOrThrow();
      const asker = await tx.selectFrom("companies").select("name").where("id", "=", r.from_company_id).executeTakeFirstOrThrow();
      // the asker's note reaches the target only under the target's contact rule (27 S-9; SPEC §Messages · U1)
      const body = r.body && (await mayWrite(tx, r.from_company_id, target)).ok ? r.body : null;
      const id = uuidv7();
      await tx.insertInto("requests").values({ id, kind: "introduction", from_company_id: r.from_company_id, to_company_id: target, via_company_id: actor.companyId!, subject_type: "request", subject_id: r.id, body }).execute();
      const made = await emit({ name: "request.made", subjectType: "request", subjectId: id, data: { kind: "introduction", via: actor.companyId, to: target, agreedRequest: r.id } });
      await notifyCompany(tx, target, { category: "messages", kind: "request.introduction", title: `${actor.companyName ?? "A company you worked with"} would like to introduce ${asker.name} to you`, body: body ?? "Open the request to accept or decline.", href: `/inbox/requests#${id}`, names: [actor.companyName, asker.name], quoted: !!body, eventId: made.id });
      await notifyCompany(tx, r.from_company_id, { category: "messages", kind: "request.accepted", title: `${actor.companyName ?? "They"} agreed to introduce you to ${t.name}`, body: `${t.name} is asked now; a room with the three of you opens when they accept.`, href: `/record/${t.handle}`, names: [actor.companyName, t.name], eventId: ev.id });
      return did(`Agreed. ${t.name} is asked now; a room with the three of you opens when they accept.`, { href: "/inbox/requests" });
    }
    if (r.kind === "introduction" && input.decision === "accept") {
      // the company being introduced accepted: open the room with all three (the asker, the middle party who agreed, and them)
      const middle = r.via_company_id;
      const id = uuidv7();
      await tx.insertInto("conversations").values({ id, kind: "direct", title: "Introduction" }).execute();
      await tx.insertInto("conversation_members").values([...new Set([actor.companyId!, r.from_company_id, ...(middle ? [middle] : [])])].map((company_id) => ({ conversation_id: id, company_id }))).execute();
      await writeMessage(tx, actor, { id, kind: "direct" }, r.body ? `Introduction accepted: ${r.body}` : "Introduction accepted.", null, null);
      for (const co of [r.from_company_id, middle]) if (co && co !== actor.companyId) await notifyCompany(tx, co, { category: "messages", kind: "request.accepted", title: `${actor.companyName ?? "They"} accepted the introduction`, body: "A room with the three of you is open.", href: `/inbox/${id}`, names: [actor.companyName], eventId: ev.id });
      return did("Accepted. A room with the three of you is open.", { href: `/inbox/${id}` });
    }
    if (r.kind === "offer" && input.decision === "accept") return did("Accepted. They are invited to take the job and it is theirs the moment they accept it.", { href: "/inbox/requests" }); // jobs/events.ts writes the invitation and tells them
    // never a link to /record/null: the handle is read from the company row, and without one the notice opens the requests (review 23 R-6)
    const handle = actor.companyHandle ?? (await tx.selectFrom("companies").select("handle").where("id", "=", actor.companyId!).executeTakeFirst())?.handle;
    if (input.decision === "accept") await notifyCompany(tx, r.from_company_id, { category: "messages", kind: "request.accepted", title: `${actor.companyName ?? "They"} accepted your ${r.kind}`, href: handle ? `/record/${handle}` : "/inbox/requests", names: [actor.companyName], eventId: ev.id });
    return did(input.decision === "accept" ? "Accepted." : "Declined.", { href: "/inbox/requests" });
  },
});

export const toJob = defineAct({
  name: "messages.toJob",
  input: ToJobInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    // a job is cut only in a two-company direct thread: in a room or an introduction there is no one "other side" to offer it to (gap P3-1)
    const others = await tx.selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["m.company_id", "co.name", "co.state"]).where("m.conversation_id", "=", c.id).where("m.company_id", "<>", actor.companyId!).where("m.left_at", "is", null).execute();
    if (c.kind !== "direct" || others.length !== 1) throw new Refused("A job is cut only from a conversation between two companies. Post it from Post work and offer it to the company you want.", "not-direct");
    const other = others[0]!;
    if (other.state !== "active") throw new Refused(CANNOT_TAKE_WORK, "bad-company"); // the invitation jobs.post would refuse (QA W3-12a)
    // the offer reaches the other side as a message would, so their contact rule applies here too (SPEC §Messages · 6, 7, U1; gap P3-1)
    const allowed = await mayWrite(tx, actor.companyId!, other.company_id);
    if (!allowed.ok) throw new Refused(offerRefusal(other.name, allowed.rule, " from here"), "contact-rule");
    // the terms come across in words: what the form carried from the thread, or else the last thing said in it (never the thread's id)
    const said = input.description ? null : (await tx.selectFrom("messages").select("body").where("conversation_id", "=", c.id).where("state", "<>", "held").where("deleted_at", "is", null).where("body", "<>", "").orderBy("created_at", "desc").limit(50).execute()).find((m) => !isSystemNote(m.body)); // a person's words, never an earlier cut's notice (24 T-8)
    const terms = (input.description || said?.body || "").trim();
    const where = `Agreed in a conversation between ${actor.companyName ?? "the poster"} and ${other.name}.`;
    const body = bodyOf({ title: input.title, description: terms ? `${terms}\n\n${where}` : where, fieldId: input.fieldId, price: input.price.toString(), currency: input.currency, deadline: input.deadline ?? null, criteria: input.criteria.map((text) => ({ text })), paymentTerms: input.paymentTerms, visibility: "members" }); // the terms chosen in the thread, held to the same rules as Post work (SPEC §Messages · 5, §Posting · 3)
    const out = await writeJob(tx, actor, body, { direct: true }); // offered to the other side of the conversation, not posted openly (SPEC §Posting · 5)
    await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: body.paymentTerms.hold, fromConversation: c.id } });
    await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: out.jobId, company_id: other.company_id, invited_by: actor.personId }).onConflict((oc) => oc.doNothing()).execute();
    await emit({ name: "job.invited", subjectType: "job", subjectId: out.jobId, data: { code: out.code, companyId: other.company_id, fromConversation: c.id } });
    await writeMessage(tx, actor, c, cutNotice(out.code), null, null);
    await notifyCompany(tx, other.company_id, { category: "jobs" /* a work offer, heard by whoever mutes Messages (26 N-21) */, kind: "job.invited", title: `${actor.companyName ?? "They"} turned your conversation into ${out.code}`, href: `/jobs/${out.code}`, names: [actor.companyName] });
    return did(`Posted as ${out.code} with the terms carried across.`, { href: `/jobs/${out.code}`, shows: out });
  },
});

export const report = defineAct({
  name: "messages.report",
  input: ReportConversationInput,
  requires: "company",
  rate: { gate: "reports", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const { c } = await memberOf(tx, actor, input.conversationId);
    // the report is about a company only in a thread of two, where the other side is the sender; in a room or a job's thread any other
    // member could have written it, and an upheld report takes 5 off its subject's score, so none is named (review W3-close)
    const others = c.kind === "direct" ? await tx.selectFrom("conversation_members").select("company_id").where("conversation_id", "=", c.id).where("company_id", "<>", actor.companyId!).where("left_at", "is", null).execute() : [];
    const other = others.length === 1 ? others[0] : null;
    const last = await tx.selectFrom("messages").select("body").where("conversation_id", "=", c.id).where("company_id", "<>", actor.companyId!).orderBy("created_at", "desc").limit(3).execute();
    const id = await fileReport(tx, actor, "conversation", c.id, input.reason, { kind: c.kind, recent: last.map((m) => m.body.slice(0, 300)) }, other?.company_id ?? null);
    await emit({ name: "report.filed", subjectType: "report", subjectId: id, data: { kind: "conversation", conversationId: c.id } });
    return did("Reported with the last three messages from the other side. Follow it from Help.", { shows: { reportId: id } });
  },
});
