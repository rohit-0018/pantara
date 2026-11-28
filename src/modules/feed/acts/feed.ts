// feed.post / reply / like / unlike / quote / offer / edit / delete / follow / unfollow / report — SPEC §The feed · 1–8, U1–U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { fileReport } from "@/core/reports";
import { setPostRemoved } from "@/core/posts";
import type { Tx } from "@/core/db/client";
import { pastDeadline, PAST_DEADLINE, canReach } from "@/modules/jobs/reach";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { mayWrite, noteWhy } from "@/modules/messages/contact";
import { PostInput, ReplyInput, QuoteInput, PostIdInput, EditInput, OfferInput, TopicInput, ReportInput } from "../schema";

async function live(tx: Tx, id: string) {
  const p = await tx.selectFrom("posts").selectAll().where("id", "=", id).where("deleted_at", "is", null).executeTakeFirst();
  if (!p) throw new Refused("No such post.", "not-found");
  return p;
}

export const post = defineAct({
  name: "feed.post",
  input: PostInput,
  requires: "company",
  rate: { gate: "feed.post", subject: (_, a) => a.companyId ?? a.personId }, // per member, and a member is a company (SPEC §Feed L391, gap P3-9)
  async run({ input, actor, tx, emit }) {
    may(actor, "feed.post", null); // restricted: no Wire posts (27 S-5)
    if (input.jobId) {
      const j = await tx.selectFrom("jobs").select(["company_id", "state", "visibility", "direct", "deadline"]).where("id", "=", input.jobId).executeTakeFirst();
      if (!j || j.company_id !== actor.companyId || j.visibility !== "public" || j.direct || j.state !== "open") throw new Refused("Only your own open, public job can be posted to the feed.", "bad-job");
      if (pastDeadline(j.deadline)) throw new Refused(`That job cannot be offered on: ${PAST_DEADLINE.charAt(0).toLowerCase()}${PAST_DEADLINE.slice(1)}`, "past-deadline"); // verify-CD COULD-4
    }
    if (input.fieldId) { const f = await tx.selectFrom("fields").select("id").where("id", "=", input.fieldId).executeTakeFirst(); if (!f) throw new Refused("That field is not on Pantara. Pick one from the list.", "bad-field"); }
    const id = uuidv7();
    await tx.insertInto("posts").values({ id, company_id: actor.companyId!, person_id: actor.personId, body: input.body, field_id: input.fieldId ?? null, topic: input.topic ?? null, job_id: input.jobId ?? null }).execute();
    await emit({ name: "post.made", subjectType: "post", subjectId: id, data: { fieldId: input.fieldId ?? null, topic: input.topic ?? null, jobId: input.jobId ?? null } });
    return did("Posted to the Wire, with your record attached.", { href: `/wire/${id}`, shows: { postId: id } });
  },
});

export const reply = defineAct({
  name: "feed.reply",
  input: ReplyInput,
  requires: "company",
  rate: { gate: "feed.post", subject: (_, a) => a.companyId ?? a.personId }, // per member, and a member is a company (SPEC §Feed L391, gap P3-9)
  async run({ input, actor, tx, emit }) {
    may(actor, "feed.post", null); // restricted: no Wire posts (27 S-5)
    const parent = await tx.selectFrom("posts").selectAll().where("id", "=", input.parentId).executeTakeFirst();
    if (!parent) throw new Refused("No such post.", "not-found");
    const root = parent.parent_id ?? parent.id;
    // a removed post takes no new replies: the ones it had stay under the note, and the thread ends there (25 T-9; SPEC L377)
    const top = root === parent.id ? parent : await tx.selectFrom("posts").select("deleted_at").where("id", "=", root).executeTakeFirst();
    if (parent.deleted_at || top?.deleted_at) throw new Refused("That post was removed, so it takes no new replies. The replies it had stay.", "removed");
    const id = uuidv7();
    await tx.insertInto("posts").values({ id, company_id: actor.companyId!, person_id: actor.personId, body: input.body, parent_id: root }).execute();
    await tx.updateTable("posts").set((eb) => ({ reply_count: eb("reply_count", "+", 1) })).where("id", "=", root).execute();
    await emit({ name: "post.replied", subjectType: "post", subjectId: root, data: { replyId: id } });
    if (parent.company_id !== actor.companyId) await notifyCompany(tx, parent.company_id, { category: "messages", kind: "post.replied", title: `${actor.companyName ?? "A company"} replied to your post`, body: input.body.slice(0, 160), href: `/wire/${root}`, names: [actor.companyName], quoted: true, grouped: true });
    return did("Replied.", { href: `/wire/${root}`, shows: { postId: id } });
  },
});

export const like = defineAct({
  name: "feed.like", input: PostIdInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const p = await live(tx, input.postId);
    const r = await tx.insertInto("post_likes").values({ post_id: p.id, company_id: actor.companyId! }).onConflict((oc) => oc.doNothing()).executeTakeFirst();
    if (Number(r.numInsertedOrUpdatedRows ?? 0)) await tx.updateTable("posts").set((eb) => ({ like_count: eb("like_count", "+", 1) })).where("id", "=", p.id).execute();
    return did("Liked.");
  },
});
export const unlike = defineAct({
  name: "feed.unlike", input: PostIdInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const r = await tx.deleteFrom("post_likes").where("post_id", "=", input.postId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (Number(r.numDeletedRows)) await tx.updateTable("posts").set((eb) => ({ like_count: eb("like_count", "-", 1) })).where("id", "=", input.postId).execute();
    return did("Unliked.");
  },
});

export const quote = defineAct({
  name: "feed.quote",
  input: QuoteInput,
  requires: "company",
  rate: { gate: "feed.post", subject: (_, a) => a.companyId ?? a.personId }, // per member, and a member is a company (SPEC §Feed L391, gap P3-9)
  async run({ input, actor, tx, emit }) {
    may(actor, "feed.post", null); // restricted: no Wire posts (27 S-5)
    const q = await live(tx, input.quoteOfId);
    const id = uuidv7();
    await tx.insertInto("posts").values({ id, company_id: actor.companyId!, person_id: actor.personId, body: input.body, quote_of_id: q.id }).execute();
    await emit({ name: "post.quoted", subjectType: "post", subjectId: q.id, data: { quoteId: id } });
    return did("Quoted with your words.", { href: `/wire/${id}`, shows: { postId: id } });
  },
});

export const offer = defineAct({
  name: "feed.offer",
  input: OfferInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each offer carries a free-text note to the poster (27 S-9)
  async run({ input, actor, tx, emit }) {
    may(actor, "feed.post", null); // restricted: no Wire posts (27 S-5)
    const p = await live(tx, input.postId);
    if (!p.job_id) throw new Refused("That post carries no job to offer on.", "no-job");
    if (p.company_id === actor.companyId) throw new Refused("It is your own job.", "self");
    // an offer is on a job that can still be taken, by a company that may see it (gaps P3-2, P3-7: the job as it stands now)
    const job = await tx.selectFrom("jobs").select(["id", "code", "state", "holder_company_id", "deadline", "visibility", "society_id", "direct", "company_id", "field_id"]).where("id", "=", p.job_id).executeTakeFirstOrThrow();
    if (!(await canReach(tx, actor.companyId!, job))) throw new Refused("That job is not open to you.", "not-found");
    if (job.state !== "open" || job.holder_company_id) throw new Refused(`${job.code} is no longer open: ${job.holder_company_id ? "somebody holds it" : `it is ${(STATE_LABEL[job.state] ?? job.state).toLowerCase()}`}. Offers go only on open jobs.`, "not-open");
    if (pastDeadline(job.deadline)) throw new Refused(PAST_DEADLINE, "past-deadline");
    const open = await tx.selectFrom("requests").select("id").where("kind", "=", "offer").where("from_company_id", "=", actor.companyId!).where("subject_id", "=", p.job_id).where("state", "=", "open").executeTakeFirst();
    if (open) throw new Refused("Your offer is already with them.", "already");
    // the poster's contact rule decides whether the note travels: the offer itself still arrives, without the words (27 S-9; SPEC §Messages · U1)
    const rule = await mayWrite(tx, actor.companyId!, p.company_id);
    const body = rule.ok ? input.body : null;
    const id = uuidv7();
    await tx.insertInto("requests").values({ id, kind: "offer", from_company_id: actor.companyId!, to_company_id: p.company_id, subject_type: "job", subject_id: p.job_id, body }).execute();
    await emit({ name: "request.made", subjectType: "request", subjectId: id, data: { kind: "offer", jobId: p.job_id, postId: p.id, noteHeld: !rule.ok } });
    await notifyCompany(tx, p.company_id, { category: "jobs" /* an offer of work (26 N-21) */, kind: "request.offer", title: `${actor.companyName ?? "A company"} offers to fill ${job.code}`, body: body ? body.slice(0, 160) : "Open the request to accept or decline it.", href: `/inbox/requests#${id}`, names: [actor.companyName], quoted: !!body });
    return did(rule.ok ? `Your offer on ${job.code} reached the poster as a request.` : `Your offer on ${job.code} reached the poster as a request, without your note: ${noteWhy(rule.rule)}.`, { href: `/wire/${p.parent_id ?? p.id}`, shows: { requestId: id } });
  },
});

export const edit = defineAct({
  name: "feed.edit", input: EditInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const p = await live(tx, input.postId);
    if (p.company_id !== actor.companyId) throw new Refused("Only the company that posted it can edit it.", "not-yours");
    if (p.body === input.body) return did("Nothing changed.");
    await tx.insertInto("post_edits").values({ id: uuidv7(), post_id: p.id, body_before: p.body, by_person_id: actor.personId }).execute();
    await tx.updateTable("posts").set({ body: input.body, edited_at: new Date() }).where("id", "=", p.id).execute();
    await emit({ name: "post.edited", subjectType: "post", subjectId: p.id });
    return did("Edited; the earlier wording is kept.", { href: `/wire/${p.parent_id ?? p.id}` });
  },
});

export const remove = defineAct({
  name: "feed.delete", input: PostIdInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const p = await live(tx, input.postId);
    if (p.company_id !== actor.companyId && !actor.operator) throw new Refused("Only the company that posted it can delete it.", "not-yours");
    // soft: replies stay coherent under a tombstone (SPEC §The feed · U2)
    if (!(await setPostRemoved(tx, p.id, true))) throw new Refused("No such post.", "not-found"); // a delete that lost the race to another (QA W3-9)
    await emit({ name: "post.deleted", subjectType: "post", subjectId: p.id });
    return did("Deleted. Replies stay, under a note that the post was removed.", { href: p.parent_id ? `/wire/${p.parent_id}` : "/wire" });
  },
});

export const follow = defineAct({
  name: "feed.follow", input: TopicInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    // a company followed from its record (client call 2026-11-26, 36:45): a listed, active company other than your own
    const followed = input.topic.startsWith("company:") ? await tx.selectFrom("companies").select(["id", "name", "handle"]).where("id", "=", input.topic.slice(8)).where("state", "=", "active").where("in_directory", "=", true).executeTakeFirst() : null;
    if (input.topic.startsWith("company:")) {
      if (!followed) throw new Refused("That company is not listed, so it cannot be followed.", "not-found");
      if (followed.id === actor.companyId) throw new Refused("That is your own company.", "own");
    }
    const added = await tx.insertInto("topic_follows").values({ company_id: actor.companyId!, topic: input.topic }).onConflict((oc) => oc.doNothing()).returning("topic").executeTakeFirst();
    if (followed) {
      if (added) await notifyCompany(tx, followed.id, { category: "records", kind: "company.followed", title: `${actor.companyName ?? "A company"} follows you now`, body: "Their Wire shows your posts.", href: `/record/${actor.companyHandle ?? ""}` });
      return did(`Following ${followed.name}.`, { href: `/record/${followed.handle}` });
    }
    return did(`Following ${input.topic.replace(":", " ")}.`, { href: "/wire?lens=following" });
  },
});
export const unfollow = defineAct({
  name: "feed.unfollow", input: TopicInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await tx.deleteFrom("topic_follows").where("company_id", "=", actor.companyId!).where("topic", "=", input.topic).execute();
    if (input.topic.startsWith("company:")) return did("Unfollowed.", {});
    return did(`Unfollowed ${input.topic.replace(":", " ")}.`, { href: "/wire?lens=following" });
  },
});

export const report = defineAct({
  name: "feed.report", input: ReportInput, requires: "company",
  rate: { gate: "reports", subject: (_, a) => a.personId }, // reports have their own budget, apart from tickets and appeals (24 L-17)
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const p = await live(tx, input.postId);
    const id = await fileReport(tx, actor, "post", p.id, input.reason, { body: p.body.slice(0, 500) }, p.company_id);
    await emit({ name: "report.filed", subjectType: "report", subjectId: id, data: { kind: "post", postId: p.id } });
    return did("Reported. It is in the moderation queue; you can follow it from Help.", { shows: { reportId: id } });
  },
});
