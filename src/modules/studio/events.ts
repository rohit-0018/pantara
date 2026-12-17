// "Make it a project" (Checklist 31): when projects.fromPlan makes a project from a plan, in the same transaction, the project gets what the
// plan suggests: a budget pot sized to the plan's jobs with Pantara's fee, kept only when the owner says so; the switches the plan suggests,
// each switched on only by the owner; and the business memory the plan's own words and budget give, where the memory has nothing yet.
// Nothing is posted, held or spent here.
import { sql } from "kysely";
import { onEvent } from "@/core/events";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { founderFacts, FACT_KINDS } from "@/modules/agent/founder";
import { economicsOf } from "./startup";
import { switchIdeas, suggestedPot } from "./make-project";
import { questionsOf } from "@/core/engine/tailor";
import type { PlanRow } from "./schema";

onEvent("project.created", "studio.makeProject", async (e, tx) => {
  const planId = (e.data as { studioPlanId?: string } | null)?.studioPlanId;
  if (!planId) return;
  const p = await tx.selectFrom("projects").select(["id", "company_id"]).where("id", "=", e.subjectId).executeTakeFirst();
  const plan = p && await tx.selectFrom("studio_plans").select(["id", "objective", "rows", "budget_minor", "budget_currency", "economics"]).where("id", "=", planId).where("company_id", "=", p.company_id).executeTakeFirst();
  if (!p || !plan) return;
  const rows = ((plan.rows ?? []) as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));

  // a suggested pot for the plan, unless the plan has one already
  const pot = suggestedPot(rows, plan.objective);
  const has = await tx.selectFrom("project_pots").select("id").where("project_id", "=", p.id).where("plan_id", "=", plan.id).executeTakeFirst();
  if (pot && !has) await tx.insertInto("project_pots").values({ id: uuidv7(), project_id: p.id, company_id: p.company_id, plan_id: plan.id, name: pot.name, size_minor: pot.sizeMinor.toString(), currency: pot.currency, period: "once", suggested: true }).execute();

  // the switches it suggests, each off until the owner switches it on
  const sells = !!economicsOf(plan.economics)?.item;
  for (const idea of switchIdeas(rows, sells)) await tx.insertInto("project_switch_ideas").values({ project_id: p.id, company_id: p.company_id, kind: idea.kind, why: idea.why }).onConflict((c) => c.columns(["project_id", "kind"]).doNothing()).execute();

  // the business memory: the plan's own words and its budget, only where nothing is kept yet, and only with the person's memory on
  if (!e.actorPersonId) return;
  const me = await tx.selectFrom("persons").select("studio_memory").where("id", "=", e.actorPersonId).executeTakeFirst();
  if (!me?.studio_memory) return;
  const facts = founderFacts(plan.objective);
  if (!facts.money && plan.budget_minor !== null && plan.budget_currency) {
    const v = fmt(BigInt(plan.budget_minor), plan.budget_currency);
    facts.money = { value: v, said: `The plan's budget: ${v}.` };
  }
  for (const kind of FACT_KINDS) {
    const f = facts[kind];
    if (f) await tx.insertInto("business_memory").values({ company_id: p.company_id, kind, value: f.value.slice(0, 120), said: f.said.slice(0, 220), person_id: e.actorPersonId, thread_id: null })
      .onConflict((c) => c.columns(["company_id", "kind"]).doNothing()).execute();
  }
});

// Templates get better as real projects finish (Checklist 32): a confirmed job posted from a plan cut from a template is one outcome of the
// template's job of that title, what it really cost and the days from taken to confirmed. Once three have finished, the next plan cut from
// the template prices that job from them (template-learning). Kept once per job; a plan renamed by hand keeps the template job's title only
// while the row still has it.
onEvent("job.confirmed", "studio.templateOutcome", async (e, tx) => {
  const job = await tx.selectFrom("jobs").select(["id", "price", "currency", "accepted_at", "confirmed_at"]).where("id", "=", e.subjectId).executeTakeFirst();
  if (!job) return;
  const plan = await tx.selectFrom("studio_plans").select(["template_label", "rows"]).where("template_label", "is not", null)
    .where(sql<boolean>`rows @> ${JSON.stringify([{ postedJobId: job.id }])}::jsonb`).executeTakeFirst();
  if (!plan?.template_label) return;
  const t = await tx.selectFrom("cut_templates").select(["rows", "questions"]).where("label", "=", plan.template_label).executeTakeFirst();
  const row = ((plan.rows ?? []) as PlanRow[]).find((r) => r.postedJobId === job.id);
  if (!t || !row) return;
  // the template's own jobs and the ones its answers add: a title the template never had is the member's own job, not the template's
  const titles = new Set([...((t.rows ?? []) as { title: string }[]), ...questionsOf(t.questions).flatMap((q) => q.options.flatMap((o) => o.add ?? []))].map((r) => r.title.trim().toLowerCase()));
  if (!titles.has(row.title.trim().toLowerCase())) return;
  const at = job.confirmed_at ?? new Date();
  const days = job.accepted_at ? Math.max(0, Math.round(((+at - +job.accepted_at) / 86_400_000) * 100) / 100) : null;
  await tx.insertInto("cut_template_outcomes").values({ job_id: job.id, label: plan.template_label, row_title: row.title.trim().slice(0, 300), currency: job.currency, price: job.price.toString(), days: days === null ? null : String(days), confirmed_at: at })
    .onConflict((c) => c.column("job_id").doNothing()).execute();
});
