// What jobs do when other modules decide something about them (in the same transaction, through core/events).
// An accepted offer from the wire becomes a direct invitation: the offerer takes the job through the ordinary
// accept gate (identity, licence, caps), so a poster's "yes" never hands work to a company that could not accept it.
import { emitEvent, onEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { closeWaiting } from "./acts/move";

onEvent("request.decided", "jobs.inviteOfferer", async (e, tx) => {
  const d = e.data as { kind?: string; decision?: string; subjectType?: string; subjectId?: string; fromCompanyId?: string };
  if (d.kind !== "offer" || d.decision !== "accept" || d.subjectType !== "job" || !d.subjectId || !d.fromCompanyId) return;
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "state", "holder_company_id"]).where("id", "=", d.subjectId).forUpdate().executeTakeFirst();
  if (!e.actorPersonId || !job || job.state !== "open" || job.holder_company_id) return; // the job moved on; the request row still says accepted, the invitation would be a lie
  await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.id, company_id: d.fromCompanyId, invited_by: e.actorPersonId })
    .onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", created_at: new Date() })).execute();
  await tx.insertInto("events").values({ id: uuidv7(), at: new Date(), name: "job.invited", subject_type: "job", subject_id: job.id, actor_person_id: e.actorPersonId, actor_company_id: e.actorCompanyId, data: JSON.stringify({ code: job.code, companyId: d.fromCompanyId, viaOffer: e.subjectId }) }).execute();
  await notifyCompany(tx, d.fromCompanyId, { category: "jobs", kind: "job.invited", title: `Your offer on ${job.code} was accepted`, body: `${job.title} · accept it from the job page and it is yours.`, href: `/jobs/${job.code}`, eventId: e.id });
});

/** The poster's bank pulled the payment back while the job was still open: it leaves the market, or it would be offered as paid in with no
 *  money behind it (live check 2026-12-11). Re-posting asks for the money again. A job somebody holds goes on, and both sides are told by
 *  money; a competition with entries in is owed a winner (jobs.withdraw), so an operator decides it from the fault the chargeback raises. */
const CHARGED_BACK = "The poster's bank took the payment for this job back";
onEvent("hold.charged_back", "jobs.offTheMarket", async (e, tx) => {
  const jobId = (e.data as { jobId?: string }).jobId;
  if (!jobId) return;
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "state", "holder_company_id"]).where("id", "=", jobId).forUpdate().executeTakeFirst();
  if (!job || job.state !== "open" || job.holder_company_id) return;
  if (await tx.selectFrom("competition_entries").select("id").where("job_id", "=", job.id).where("state", "=", "in").executeTakeFirst()) return;
  await tx.updateTable("jobs").set({ state: "withdrawn", withdrawn_reason: CHARGED_BACK }).where("id", "=", job.id).execute();
  const ev = await emitEvent(tx, null, { name: "job.withdrawn", subjectType: "job", subjectId: job.id, data: { code: job.code, reason: CHARGED_BACK } });
  await closeWaiting(tx, job, { kind: "job.withdrawn", title: `${job.code} was withdrawn · ${job.title.slice(0, 40)}`, body: `${CHARGED_BACK}. Your invitation or offer on it is closed.`, eventId: ev.id });
});
