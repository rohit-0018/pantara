// jobs.ask / answer — SPEC §A job · 3, U3 (a questions thread, readable by anyone who can see the job)
import { notifyCompany } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { AskInput, AnswerInput, STATE_LABEL } from "../schema";
import { canReach, type Reachable } from "../reach";

/** A society job exists only for the room's members, a direct offer only for the companies offered it; anybody else is told there is
 *  no such job (SPEC §Societies · U5, §Posting · 5). */
async function visibleJob<T extends Reachable>(tx: Tx, actor: Actor, job: T | undefined): Promise<T> {
  if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found");
  return job;
}

export const ask = defineAct({
  name: "jobs.ask",
  input: AskInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const job = await visibleJob(tx, actor, await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "state", "visibility", "society_id", "direct", "field_id"]).where("id", "=", input.jobId).executeTakeFirst());
    if (job.company_id === actor.companyId) throw new Refused("It is your job; answer questions instead.", "own-job");
    if (!["open", "accepted"].includes(job.state)) throw new Refused(`A ${STATE_LABEL[job.state] ?? job.state} job takes no more questions.`, "closed");
    const id = uuidv7();
    await tx.insertInto("job_questions").values({ id, job_id: job.id, asked_by_company_id: actor.companyId!, asked_by_person_id: actor.personId, body: input.body }).execute();
    const ev = await emit({ name: "job.question", subjectType: "job", subjectId: job.id, data: { code: job.code, questionId: id } });
    await notifyCompany(tx, job.company_id, { category: "jobs", kind: "job.question", title: `A question on ${job.code} · ${job.title.slice(0, 40)}`, body: input.body.slice(0, 200), href: `/jobs/${job.code}#questions`, names: [job.title], quoted: true, eventId: ev.id }); // the job's title, not only its code (26 N-26)
    return did("Asked. The poster is told; the answer shows here for everyone who can see the job.", { href: `/jobs/${job.code}#questions`, shows: { questionId: id } });
  },
});

export const answer = defineAct({
  name: "jobs.answer",
  input: AnswerInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const q = await tx.selectFrom("job_questions").innerJoin("jobs", "jobs.id", "job_questions.job_id").select(["job_questions.id", "job_questions.job_id", "job_questions.asked_by_company_id", "job_questions.answered_at", "jobs.code", "jobs.title", "jobs.company_id"]).where("job_questions.id", "=", input.questionId).forUpdate("job_questions").executeTakeFirst();
    if (!q) throw new Refused("No such question.", "not-found");
    may(actor, "job.poster", { companyId: q.company_id });
    if (q.answered_at) throw new Refused("That question already has an answer.", "already-answered");
    await tx.updateTable("job_questions").set({ answer: input.answer, answered_by_person_id: actor.personId, answered_at: new Date() }).where("id", "=", q.id).execute();
    const ev = await emit({ name: "job.answered", subjectType: "job", subjectId: q.job_id, data: { code: q.code, questionId: q.id } });
    await notifyCompany(tx, q.asked_by_company_id, { category: "jobs", kind: "job.answered", title: `Your question on ${q.code} was answered · ${q.title.slice(0, 40)}`, body: input.answer.slice(0, 200), href: `/jobs/${q.code}#questions`, names: [q.title], quoted: true, eventId: ev.id });
    return did("Answered.", { href: `/jobs/${q.code}#questions` });
  },
});
