// "Make it a project" (Checklist 31): when projects.fromPlan makes a project from a plan, in the same transaction, the project gets what the
// plan suggests: a budget pot sized to the plan's jobs with Pantara's fee, kept only when the owner says so; the switches the plan suggests,
// each switched on only by the owner; and the business memory the plan's own words and budget give, where the memory has nothing yet.
// Nothing is posted, held or spent here.
import { onEvent } from "@/core/events";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { founderFacts, FACT_KINDS } from "@/modules/agent/founder";
import { economicsOf } from "./startup";
import { switchIdeas, suggestedPot } from "./make-project";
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
