// What jobs do when other modules decide something about them (in the same transaction, through core/events).
// An accepted offer from the wire becomes a direct invitation: the offerer takes the job through the ordinary
// accept gate (identity, licence, caps), so a poster's "yes" never hands work to a company that could not accept it.
import { emitEvent, onEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { closeWaiting } from "./acts/move";
import { releaseHeld } from "./acts/route";
import type { Tx } from "@/core/db/client";
import { askersOf } from "./shortlist-queries";
import { shortlist } from "./shortlist";
import { checkDelivery, checkWords } from "./delivery-check";
import { AUTO_APPROVE_DAYS } from "./schema";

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

// Blocks (Checklist 50.2): a project step routed to the team, to people the owner knows or to the owner's choice is held until the step
// before it is done; then it is offered, and its 48 hours start. Done is both sides confirming, an operator's decision, or the team's own.
for (const name of ["job.confirmed", "job.paid", "dispute.decided", "job.team_done"]) onEvent(name, "jobs.releaseRoute", async (e, tx) => {
  const done = await tx.selectFrom("jobs").select(["id", "project_id"]).where("id", "=", e.subjectId).executeTakeFirst();
  if (!done?.project_id) return;
  const held = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as j", "j.id", "d.job_id")
    .select(["j.id", "j.code", "j.title", "j.company_id", "j.route", "j.route_next", "j.visibility", "j.society_id"])
    .where("d.project_id", "=", done.project_id).where("d.depends_on_job_id", "=", done.id).where("j.route_held", "=", true).where("j.state", "=", "open").forUpdate("j").execute();
  for (const j of held) {
    const still = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("x.id").where("d.job_id", "=", j.id).where("x.state", "not in", ["confirmed", "paid"]).executeTakeFirst();
    if (!still) await releaseHeld(tx, (ev) => emitEvent(tx, null, ev), j);
  }
});

/** Pantara AI's shortlist of everyone who asked (Checklist 59.2): rewritten whenever an ask or offer comes in, is withdrawn or decided, so it
 *  is always the asks standing now, best first, each with its reasons. */
async function writeShortlist(tx: Tx, jobId: string) {
  await tx.deleteFrom("job_shortlists").where("job_id", "=", jobId).execute();
  const job = await tx.selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", jobId).executeTakeFirst();
  if (!job || job.state !== "open" || job.holder_company_id) return;
  const read = await askersOf(tx, jobId);
  if (!read?.askers.length) return;
  const picks = shortlist(read.askers, read.job);
  await tx.insertInto("job_shortlists").values(picks.map((p) => ({ job_id: jobId, company_id: p.companyId, offer_id: p.offerId, rank: p.rank, points: p.points, reasons: JSON.stringify(p.reasons) }))).execute();
}
for (const name of ["job.take_requested", "job.counter_offered", "job.counter_decided"]) onEvent(name, "jobs.shortlist", (e, tx) => writeShortlist(tx, e.subjectId));

/** Pantara AI checks every delivery against what was agreed (Checklist 59.4) and tells the owner what it found; a pass may release the
 *  money within the owner's limits (studio.releaseChecked), anything else waits for them. */
onEvent("job.delivered", "jobs.checkDelivery", async (e, tx) => {
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "criteria", "deadline", "delivered_at"]).where("id", "=", e.subjectId).executeTakeFirst();
  if (!job?.holder_company_id || !job.delivered_at) return;
  const [ticks, d] = await Promise.all([
    tx.selectFrom("criterion_ticks").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "=", job.id).where("by_company_id", "=", job.holder_company_id).executeTakeFirstOrThrow(),
    tx.selectFrom("job_deliveries").select(["note", "link", "file_id"]).where("job_id", "=", job.id).orderBy("created_at", "desc").limit(1).executeTakeFirst(),
  ]);
  const check = checkDelivery({ criteria: Array.isArray(job.criteria) ? job.criteria.length : 0, holderTicks: Number(ticks.n), note: !!d?.note, link: !!d?.link, file: !!d?.file_id, deliveredAt: new Date(job.delivered_at), deadline: job.deadline });
  const ev = await emitEvent(tx, null, { name: "job.delivery_checked", subjectType: "job", subjectId: job.id, data: { code: job.code, pass: check.pass, lines: check.lines } });
  await notifyCompany(tx, job.company_id, { category: "jobs", kind: "job.delivery_checked", title: `Pantara AI checked ${job.code}: ${check.pass ? "every check passed" : "something to look at"}`, body: `${checkWords(check)} Confirm it, or ask for changes; with no answer in ${AUTO_APPROVE_DAYS} days it is approved.`.slice(0, 400), href: `/jobs/${job.code}#done`, eventId: ev.id });
});
