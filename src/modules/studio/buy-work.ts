// Pantara AI buys work within the owner's limits (Checklist 59, design/53). For a job posted from Pantara AI's suggestions inside a project:
// once the asks have had a day (or three came in), it approves the first of its shortlist when the job is ready to reach a person and the
// spend is inside the project's pot and under the pot's per-item limit; otherwise it asks the owner once, with its pick and why. When a
// delivery passed every check, it confirms on the owner's side within the same limit, which releases the money once both sides have.
// Each move is the owner's own act run in their seat (the person who ticked the terms), so every check a press makes is made again.
// The Studio does this because it composes the Market and the project's pots.
import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { actorForSeat } from "@/core/session";
import { fmt, takeRate } from "@/core/money";
import { decideCounterOffer } from "@/modules/jobs/acts/accept";
import { confirm } from "@/modules/jobs/acts/move";
import { readinessOfJob } from "@/modules/jobs/ready-gate";
import { notReadyWords } from "@/core/readiness";
import { pickWords } from "@/modules/jobs/shortlist";
import { checkWords, type DeliveryCheck } from "@/modules/jobs/delivery-check";
import { potsFor } from "@/modules/projects/pot-queries";
import { logAiAction } from "@/core/agent/ai-log";

/** The asks are weighed after this long, or once this many came in: nobody is picked in the first minute (Checklist 59.2). */
export const ASK_WINDOW_HOURS = 24;
export const ASKS_ENOUGH = 3;

type PotRead = Awaited<ReturnType<typeof potsFor>>;
/** Why Pantara AI may not spend on this job without asking, or null (items 10, 12; 59.3): its plan's pot, else the project's own pot. */
const potOf = (read: PotRead, planId: string | null) => read.pots.find((p) => !p.suggested && p.planId !== null && p.planId === planId) ?? read.pots.find((p) => !p.suggested && p.planId === null);
export function potWhy(read: PotRead, planId: string | null, price: bigint, currency: string): string | null {
  const pot = potOf(read, planId);
  if (!pot) return "No pot covers this job, so Pantara asks you first.";
  if (pot.currency !== currency) return `The pot ${pot.name} is in ${pot.currency}; the job is in ${currency}.`;
  const total = price + takeRate(price);
  if (pot.askAbove === 0n) return `Pantara asks before every spend from ${pot.name} until you set what it may spend per item.`;
  if (total > pot.askAbove) return `${fmt(total, currency)} with Pantara's fee is above the ${fmt(pot.askAbove, currency)} it may spend per item from ${pot.name} without asking.`;
  if (pot.figures.over) return `${pot.name} is spent.`;
  return null;
}

type Job = { id: string; code: string; title: string; company_id: string; price: string; currency: string; project: string; plan_id: string | null; seat: string };
const told = (jobId: string, name: string, key: string) => db().selectFrom("events").select("id").where("subject_type", "=", "job").where("subject_id", "=", jobId).where("name", "=", name).where(sql<string>`data->>'key'`, "=", key).executeTakeFirst();
const ownProjectJobs = () => db().selectFrom("jobs as j")
  .innerJoin("terms_confirmations as t", (x) => x.onRef("t.job_id", "=", "j.id").on("t.kind", "=", "post"))
  .innerJoin("projects as p", (x) => x.on((eb) => eb.or([eb("p.id", "=", eb.ref("j.project_id")), eb.exists(eb.selectFrom("project_jobs as pj").select("pj.job_id").whereRef("pj.job_id", "=", "j.id").whereRef("pj.project_id", "=", "p.id"))])))
  .select(["j.id", "j.code", "j.title", "j.company_id", "j.price", "j.currency", "p.id as project", "t.by_person_id as seat",
    sql<string | null>`(select s.id from studio_plans s where s.company_id = j.company_id and s.rows @> jsonb_build_array(jsonb_build_object('postedJobId', j.id::text)) limit 1)`.as("plan_id")])
  .whereRef("p.company_id", "=", "j.company_id").where("j.demo", "=", false);

/** The rule that let Pantara AI spend without asking, for its log (Checklist P5 62). */
async function ruleOf(j: Pick<Job, "project" | "company_id" | "plan_id">, now: Date): Promise<string> {
  const pot = potOf(await potsFor(db(), j.project, j.company_id, now), j.plan_id);
  if (!pot) return "Within the project's pot, as it stood then";
  return `Within the pot ${pot.name}: up to ${fmt(pot.askAbove, pot.currency)} per item without asking`;
}

/** One pass: the asks to approve, then the deliveries to release. Returns what it did, for the log and the tests. */
export async function buyWork(now = new Date()): Promise<{ approved: string[]; asked: string[]; released: string[] }> {
  const out = { approved: [] as string[], asked: [] as string[], released: [] as string[] };
  const open = await ownProjectJobs().where("j.state", "=", "open").where("j.holder_company_id", "is", null).where("j.approval", "=", true)
    .where((eb) => eb.exists(eb.selectFrom("job_shortlists as s").select("s.job_id").whereRef("s.job_id", "=", "j.id")))
    .where(sql<boolean>`((select min(o.created_at) from counter_offers o where o.job_id = j.id and o.state = 'proposed') < ${new Date(now.getTime() - ASK_WINDOW_HOURS * 3600_000)}
      or (select count(*) from counter_offers o where o.job_id = j.id and o.state = 'proposed') >= ${ASKS_ENOUGH})`).limit(100).execute();
  for (const j of open) {
    const top = await db().selectFrom("job_shortlists as s").innerJoin("counter_offers as o", "o.id", "s.offer_id").innerJoin("companies as c", "c.id", "s.company_id")
      .select(["s.offer_id", "s.reasons", "c.name", "o.price", "o.deadline", "o.state"]).where("s.job_id", "=", j.id).orderBy("s.rank").limit(1).executeTakeFirst();
    if (!top || top.state !== "proposed") continue;
    const reasons = Array.isArray(top.reasons) ? (top.reasons as string[]) : [];
    const pick = pickWords(top.name, reasons);
    const ready = await readinessOfJob(db(), j.id, "start", "ai");
    const why = top.price !== null || top.deadline !== null ? `${top.name} asks for other terms, which only you can agree.`
      : !ready ? "The job could not be read." : !ready.ready ? notReadyWords(ready)
      : potWhy(await potsFor(db(), j.project, j.company_id, now), j.plan_id, BigInt(j.price), j.currency);
    const seat = why ? null : await actorForSeat(j.seat, j.company_id);
    let refused = "";
    if (!why && seat) {
      const o = await decideCounterOffer({ offerId: top.offer_id, decision: "accept" }, { actor: seat });
      if (o.ok) {
        const rule = await ruleOf(j, now);
        await tx(async (t) => {
          const held = await t.selectFrom("holds").select("id").where("job_id", "=", j.id).where("state", "in", ["held", "frozen"]).executeTakeFirst();
          await logAiAction(t, { companyId: j.company_id, projectId: j.project, act: "jobs.decideCounterOffer", says: `Approved ${top.name} for ${j.code}.`, href: `/jobs/${j.code}`, allowed: { by: "rule", rule },
            undo: held ? null : { act: "jobs.cancel", inputs: [{ jobId: j.id, reason: "Undone from Pantara AI's log.", __unpaid: true }] } }); // before money is held only (QA 18 Dec E-AG2)
          const ev = await emitEvent(t, null, { name: "job.ai_approved", subjectType: "job", subjectId: j.id, data: { code: j.code, key: top.offer_id, offerId: top.offer_id, company: top.name, reasons } });
          await notifyCompany(t, j.company_id, { category: "jobs", kind: "job.ai_approved", title: `Pantara AI approved ${top.name} for ${j.code}`, body: `${pick} It was within your pot's limit. The money is held as you chose.`.slice(0, 400), href: `/jobs/${j.code}`, eventId: ev.id }, { roles: ["owner"] });
        });
        out.approved.push(j.code);
        continue;
      }
      if (o.code !== "not-ready" && o.code !== "already-held" && o.code !== "not-allowed") continue; // a check that failed is the act's to say; the owner sees the asks
      if (o.code === "not-allowed") refused = "The person who confirmed this job can no longer approve it.";
    }
    const reason = why ?? (seat ? refused || "It could not approve them." : "The person who confirmed this job has left the company.");
    if (await told(j.id, "job.ai_asked", top.offer_id)) continue;
    await tx(async (t) => {
      const ev = await emitEvent(t, null, { name: "job.ai_asked", subjectType: "job", subjectId: j.id, data: { code: j.code, key: top.offer_id, offerId: top.offer_id, company: top.name, why: reason } });
      await notifyCompany(t, j.company_id, { category: "jobs", kind: "job.ai_asked", title: `Pantara AI picked ${top.name} for ${j.code}: approve?`, body: `${pick} It asks you because: ${reason}`.slice(0, 400), href: `/jobs/${j.code}#offers`, eventId: ev.id }, { roles: ["owner"] });
    });
    out.asked.push(j.code);
  }
  // deliveries Pantara AI checked and found to pass: confirmed on the owner's side within the pot's per-item limit (59.5)
  const delivered = await ownProjectJobs().where("j.state", "=", "delivered")
    .where((eb) => eb.not(eb.exists(eb.selectFrom("confirmations as c").select("c.job_id").whereRef("c.job_id", "=", "j.id").whereRef("c.by_company_id", "=", "j.company_id"))))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("events as e").select("e.id").where("e.subject_type", "=", "job").whereRef("e.subject_id", "=", "j.id").where("e.name", "=", "job.ai_released")))).limit(100).execute();
  for (const j of delivered) {
    const last = await db().selectFrom("events").select(["data", "at"]).where("subject_type", "=", "job").where("subject_id", "=", j.id).where("name", "=", "job.delivery_checked").orderBy("at", "desc").limit(1).executeTakeFirst();
    const check = last?.data as (DeliveryCheck & { code: string }) | undefined;
    if (!check?.pass) continue; // not every check passed: the owner decides, and 3 days without an answer approves it
    if (potWhy(await potsFor(db(), j.project, j.company_id, now), j.plan_id, BigInt(j.price), j.currency)) continue; // over the limit: the check's notice already asked the owner
    const seat = await actorForSeat(j.seat, j.company_id);
    if (!seat) continue;
    const o = await confirm({ jobId: j.id, __auto: "checks_passed", note: `Pantara AI checked it within your limits. ${checkWords(check)}`.slice(0, 2000) }, { actor: seat });
    if (!o.ok) continue;
    const rule = await ruleOf(j, now);
    await tx(async (t) => {
      await logAiAction(t, { companyId: j.company_id, projectId: j.project, act: "jobs.confirm", says: `Confirmed ${j.code} on your side: every check passed.`, href: `/jobs/${j.code}`, allowed: { by: "rule", rule } });
      const ev = await emitEvent(t, null, { name: "job.ai_released", subjectType: "job", subjectId: j.id, data: { code: j.code, key: j.id } });
      await notifyCompany(t, j.company_id, { category: "jobs", kind: "job.ai_released", title: `Pantara AI confirmed ${j.code} for you`, body: `Every check passed and it was within your pot's limit, so it confirmed on your side. The money is released once both sides have confirmed.`, href: `/jobs/${j.code}`, eventId: ev.id }, { roles: ["owner"] });
    });
    out.released.push(j.code);
  }
  return out;
}
