// What jobs do when other modules decide something about them (in the same transaction, through core/events).
// An accepted offer from the wire becomes a direct invitation: the offerer takes the job through the ordinary
// accept gate (identity, licence, caps), so a poster's "yes" never hands work to a company that could not accept it.
import { onEvent } from "@/core/events";
import { notify } from "@/core/notify";
import { uuidv7 } from "@/core/ids";

onEvent("request.decided", "jobs.inviteOfferer", async (e, tx) => {
  const d = e.data as { kind?: string; decision?: string; subjectType?: string; subjectId?: string; fromCompanyId?: string };
  if (d.kind !== "offer" || d.decision !== "accept" || d.subjectType !== "job" || !d.subjectId || !d.fromCompanyId) return;
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "state", "holder_company_id"]).where("id", "=", d.subjectId).forUpdate().executeTakeFirst();
  if (!e.actorPersonId || !job || job.state !== "open" || job.holder_company_id) return; // the job moved on; the request row still says accepted, the invitation would be a lie
  await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.id, company_id: d.fromCompanyId, invited_by: e.actorPersonId })
    .onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", created_at: new Date() })).execute();
  await tx.insertInto("events").values({ id: uuidv7(), at: new Date(), name: "job.invited", subject_type: "job", subject_id: job.id, actor_person_id: e.actorPersonId, actor_company_id: e.actorCompanyId, data: JSON.stringify({ code: job.code, companyId: d.fromCompanyId, viaOffer: e.subjectId }) }).execute();
  const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", d.fromCompanyId).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
  for (const p of people) await notify(tx, { personId: p.person_id, companyId: d.fromCompanyId, category: "jobs", kind: "job.invited", title: `Your offer on ${job.code} was accepted`, body: `${job.title} · accept it from the job page and it is yours.`, href: `/jobs/${job.code}`, eventId: e.id });
});
