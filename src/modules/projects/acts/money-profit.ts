// projects.setEstimates / setPlanResult (Checklist 42, 66): the owner's money estimates for a project, every figure in them marked Estimate
// wherever it is shown, until Xero, QuickBooks or sales data is connected; and what a plan brought in ("40 bookings"), so its cost per
// result is worked out from what Pantara's records say it spent. An owner or a manager of the project's company.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { CURRENCIES } from "@/core/money";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { roleIn } from "../role-queries";

const Minor = z.union([z.bigint(), z.string().regex(/^\d{1,13}$/), z.number().int().nonnegative()]).transform((v) => BigInt(v)).nullish();
export const SetEstimatesInput = z.object({
  projectId: z.string().uuid(),
  currency: z.enum(CURRENCIES),
  item: z.string().trim().max(80).nullish(),
  priceMinor: Minor, unitCostMinor: Minor, fixedMonthlyMinor: Minor, cashMinor: Minor,
  /** items sold a month; a fraction is kept (one every two months is 0.5) */ salesPerMonth: z.number().min(0).max(999_999_999, "Keep it under a billion a month.").nullish(), // numeric(12,3): 1e9 overflowed (QA 18 Dec H1)
  /** the card or payment fee, in basis points of the price (290 = 2.9%) */ feeBp: z.number().int().min(0).max(5000).nullish(),
});
export const SetPlanResultInput = z.object({
  projectId: z.string().uuid(), planId: z.string().uuid(),
  count: z.number().min(0).max(1_000_000_000), unit: z.string().trim().min(1).max(40),
});

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "company_id"]).where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id }); // an owner or a manager of the project's company
  const r = await roleIn(p.id, actor, tx); // named members and viewers do not run the project (Checklist 96)
  may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  return p;
}

export const setEstimates = defineAct({
  name: "projects.setEstimates",
  input: SetEstimatesInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const s = (v: bigint | null | undefined) => (v === null || v === undefined ? null : v.toString());
    const values = { currency: input.currency, item: input.item || null, price_minor: s(input.priceMinor), unit_cost_minor: s(input.unitCostMinor), fixed_monthly_minor: s(input.fixedMonthlyMinor),
      sales_per_month: input.salesPerMonth === null || input.salesPerMonth === undefined ? null : String(input.salesPerMonth), cash_minor: s(input.cashMinor), fee_bp: input.feeBp ?? null, updated_by: actor.personId, updated_at: new Date() };
    await tx.insertInto("project_estimates").values({ project_id: p.id, company_id: p.company_id, ...values }).onConflict((oc) => oc.column("project_id").doUpdateSet(values)).execute();
    await emit({ name: "estimates.set", subjectType: "project", subjectId: p.id, data: { currency: input.currency } });
    return did("Your estimates are kept. Every figure worked out from them is marked Estimate until your accounts are connected.", { href: `/projects/${p.code}#money` });
  },
});

export const setPlanResult = defineAct({
  name: "projects.setPlanResult",
  input: SetPlanResultInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const plan = await tx.selectFrom("studio_plans").select(["id", "objective"]).where("id", "=", input.planId).where("company_id", "=", p.company_id)
      .where((eb) => eb.or([eb("project_id", "=", p.id), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").where("t.project_id", "=", p.id).whereRef("t.company_id", "=", "studio_plans.company_id").where(sql<boolean>`studio_plans.id = any(t.plan_ids)`))]))
      .executeTakeFirst();
    if (!plan) throw new Refused("That plan is not in this project.", "not-found");
    const values = { count: String(input.count), unit: input.unit, updated_by: actor.personId, updated_at: new Date() };
    await tx.insertInto("plan_results").values({ plan_id: plan.id, project_id: p.id, company_id: p.company_id, ...values }).onConflict((oc) => oc.column("plan_id").doUpdateSet(values)).execute();
    await emit({ name: "plan_result.set", subjectType: "project", subjectId: p.id, data: { planId: plan.id, plan: plan.objective, count: input.count, unit: input.unit } });
    return did(`${plan.objective}: ${input.count} ${input.unit} recorded as what it brought in.`, { href: `/projects/${p.code}#money` });
  },
});
