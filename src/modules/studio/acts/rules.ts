// studio.postRuleWork: the work a project's Rule suggests, posted on the Market (Checklist items 7, 10). The owner posts it from the to-do
// list; or, when the owner set the Rule to start the work, the server posts it in their name (studio.ruleStart) only within every limit:
// under the pot's per-item limit, inside what is left in the project's own pot, within the plan's open jobs, and past the readiness check.
// Anything short of that and the work waits for the owner, with the reason. The Studio posts it because it composes the Market.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { intoProject } from "@/core/plans";
import { writeJob, bodyOf } from "@/modules/jobs/acts/post";
import { potsFor } from "@/modules/projects/pot-queries";
import { fitsPot } from "@/modules/projects/pots";
import { listWords, missingForWork, ruleWords } from "@/modules/projects/rules";
import { guard } from "@/core/agent/guard";
import { logAiAction, undoOf } from "@/core/agent/ai-log";
import { recordTerms, ruleTerms, ruleTick, UNTICKED } from "@/core/job-terms";
import { termsOf } from "../terms";

export const PostRuleWorkInput = z.object({
  ruleId: z.string().uuid(),
  /** the server, for a Rule set to start the work (studio.ruleStart): held to the limits a member's own post is not */ __auto: z.boolean().optional(),
  /** the owner ticked that they checked the work's terms (Checklist 54); a Rule set to start work carries the tick given when it was switched on */ confirmed: z.boolean().optional(),
});

/** Why a Rule may not start its work by itself now, or null when every limit is met (item 10). */
export function limitsWhy(read: Awaited<ReturnType<typeof potsFor>>, price: bigint, currency: string): string | null {
  const pot = read.pots.find((p) => p.planId === null && !p.suggested); // a suggested pot is no limit until kept (Checklist 31)
  if (!pot) return "No pot covers this project's own work. Add a pot for the rest of the project, and Pantara can start work within it.";
  if (pot.currency !== currency) return `The pot ${pot.name} is in ${pot.currency}; the work is priced in ${currency}.`;
  const fit = fitsPot({ sizeMinor: pot.figures.size, currency: pot.currency, period: pot.period, carryOver: pot.carryOver, createdAt: new Date(), askAboveMinor: pot.askAbove }, pot.figures, price);
  return fit.ok ? null : fit.why;
}

export const postRuleWork = defineAct({
  name: "studio.postRuleWork",
  input: PostRuleWorkInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const r = await tx.selectFrom("project_rules as r").innerJoin("projects as p", "p.id", "r.project_id").selectAll("r").select(["p.code"]).where("r.id", "=", input.ruleId).forUpdate("r").executeTakeFirst();
    if (!r) throw new Refused("No such Rule.", "not-found");
    may(actor, "job.poster", { companyId: r.company_id });
    if (input.__auto) {
      // a retried start never posts this crossing's work twice: keyed on the crossing (epoch ms), not on time (QA 15 Dec Q15-11)
      if (r.crossed_at && (await tx.selectFrom("events").select("id").where("name", "=", "rule.worked").where("subject_id", "=", r.project_id).where(sql<string>`data->>'ruleId'`, "=", r.id).where(sql<string>`data->>'crossedAt'`, "=", String(new Date(r.crossed_at).getTime())).executeTakeFirst())) throw new Refused("This crossing's work is posted already.", "worked");
      if (!r.active || r.action !== "start") throw new Refused("That Rule no longer starts work by itself.", "not-start");
      if (r.state !== "crossed") throw new Refused("The line is kept again, so there is nothing to start.", "kept");
    } else if (!r.waiting) throw new Refused("Nothing from that Rule waits on you.", "not-waiting");
    const criteria = Array.isArray(r.work_criteria) ? (r.work_criteria as string[]) : [];
    const work = { title: r.work_title, brief: r.work_brief, fieldId: r.work_field_id, criteria, priceMinor: r.work_price_minor === null ? null : BigInt(r.work_price_minor), currency: r.currency, days: r.work_days };
    const missing = missingForWork(work); // the readiness check (item 50): nothing half-written reaches a person
    if (missing.length) throw new Refused(`The work needs ${listWords(missing)} before it can be posted. Change the Rule.`, "not-ready");
    // the owner's tick on these very terms: given when the Rule was switched on to start work, or now, on the to-do list (Checklist 54)
    const tick = await ruleTick(tx, r.id, ruleTerms(work));
    if (input.__auto && !tick) throw new Refused("The Rule's work changed since you confirmed it, or was never confirmed. Open the Rule, check the work and tick, and Pantara can start it.", "unconfirmed");
    if (!input.__auto && !tick && !input.confirmed) throw new Refused(UNTICKED, "unconfirmed", { href: `/projects/${r.code}#rules` });
    if (input.__auto) {
      const why = limitsWhy(await potsFor(tx, r.project_id, r.company_id), work.priceMinor!, work.currency);
      if (why) throw new Refused(why, "over-limit");
      // the one server check every AI action passes (Checklist Part 5 item 62): on the allowed list (the owner switched this Rule to start
      // the work), within the limits (just checked), and sure: the crossing was read from a finished check, never from a site it could not read
      const v = guard("studio.postRuleWork", { by: "ai", listed: r.active && r.action === "start", within: true, sure: r.last_value === null ? "low" : "high" });
      if (!v.ok) throw new Refused(v.says, `never-${v.kind}`);
    }
    const body = bodyOf({ title: work.title, description: `${work.brief}\n\nFrom the Rule: ${ruleWords(r)}.`, fieldId: work.fieldId, price: work.priceMinor!.toString(), currency: work.currency,
      deadline: new Date(Date.now() + work.days! * 86400_000), criteria: criteria.map((text) => ({ text })) });
    await intoProject(tx, r.company_id, r.project_id); // the new open job opens the project: Free's one project holds here too
    const out = await writeJob(tx, actor, body, { projectId: r.project_id }); // the plan's open-jobs cap is checked inside (item 10.3)
    const posted = await recordTerms(tx, { companyId: r.company_id, kind: "post", jobId: out.jobId, viaId: tick?.id ?? null, byPersonId: tick && (input.__auto || !input.confirmed) ? tick.byPersonId : actor.personId, terms: termsOf(body) });
    await emit({ name: "job.terms_confirmed", subjectType: "job", subjectId: out.jobId, data: { code: out.code, version: posted.version, ruleId: r.id, ...(tick && { viaRule: tick.id }) } });
    const last = await tx.selectFrom("project_jobs").select((eb) => eb.fn.max("position").as("m")).where("project_id", "=", r.project_id).executeTakeFirst();
    await tx.insertInto("project_jobs").values({ project_id: r.project_id, job_id: out.jobId, position: Number(last?.m ?? 0) + 1 }).onConflict((oc) => oc.doNothing()).execute();
    await tx.updateTable("project_rules").set({ waiting: false, held_why: null, job_id: out.jobId, updated_at: new Date() }).where("id", "=", r.id).execute();
    await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: body.paymentTerms.hold, ruleId: r.id } });
    await emit({ name: "rule.worked", subjectType: "project", subjectId: r.project_id, data: { ruleId: r.id, name: ruleWords(r), code: out.code, auto: !!input.__auto, crossedAt: r.crossed_at ? new Date(r.crossed_at).getTime() : null } });
    // Pantara AI's own action, in its log with the Rule that allowed it and its undo (withdraw the job while nobody holds it)
    if (input.__auto) await logAiAction(tx, { companyId: r.company_id, projectId: r.project_id, act: "studio.postRuleWork", says: `Posted ${out.code}: "${body.title}", within your limits.`, href: `/jobs/${out.code}`,
      allowed: { by: "rule", rule: ruleWords(r), ruleId: r.id }, undo: undoOf("studio.postRuleWork", input, out) });
    return did(`Posted as ${out.code}: "${body.title}". It is on the market now.`, { href: `/jobs/${out.code}`, shows: out });
  },
});
