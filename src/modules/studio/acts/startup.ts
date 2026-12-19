// studio.setEconomics — the founder's own start-up figures on a plan (Checklist 28): what one item sells for and costs, the sales a month,
// the rent, the other running costs, the deposit and the first stock. Each one set is marked as theirs; a cleared one is no figure at all.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { fmt } from "@/core/money";
import { START_KEYS, START_LABEL, MONEY_KEYS, economicsOf, figureOf, type StartKey, type Economics } from "../startup";
import { paidInMoney, type MoneyRow } from "../money";

export const SetEconomicsInput = z.object({
  planId: z.string().uuid(),
  /** what is sold, in a few words */ item: z.string().trim().max(80).nullable().optional(),
  /** each figure as typed: "2,000", "3.50", "400" */ set: z.record(z.enum(START_KEYS), z.string().trim().max(24)).default({}),
  /** figures to take away */ clear: z.array(z.enum(START_KEYS)).max(START_KEYS.length).default([]),
  /** the currency, when the plan has none of its own yet */ currency: z.string().min(3).max(4).optional(),
});

export const setEconomics = defineAct({
  name: "studio.setEconomics",
  input: SetEconomicsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "economics", "budget_currency", "rows"]).where("id", "=", input.planId).forUpdate().executeTakeFirst();
    if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
    may(actor, "job.post", null);
    const keys = Object.keys(input.set) as StartKey[];
    if (!keys.length && !input.clear.length && input.item === undefined) throw new Refused("Nothing was changed.", "empty");
    const bad = keys.filter((k) => figureOf(k, input.set[k]!) === null);
    if (bad.length) throw new Refused(`Give ${bad.map((k) => `the ${START_LABEL[k]}`).join(" and ")} as a plain figure${bad.some((k) => k === "rampMonths") ? " (months from 1 to 36)" : ""}.`, "not-a-figure");
    const firstCurrency = (p.rows as (MoneyRow & { price?: string | null })[]).find((r) => r.price && paidInMoney(r))?.currency; // the first priced job, as startUp's sums read it (QA 16 Dec 2)
    const was: Economics = economicsOf(p.economics) ?? { currency: firstCurrency ?? input.currency ?? p.budget_currency ?? "GBP", item: null, figures: {} }; // the jobs' own currency, so they stay in it (QA 16 Dec 2)
    const figures = { ...was.figures };
    for (const k of input.clear) delete figures[k];
    for (const k of keys) figures[k] = { value: figureOf(k, input.set[k]!)!, by: "founder", source: null };
    const next: Economics = { ...was, item: input.item === undefined ? was.item ?? null : input.item || null, figures };
    await tx.updateTable("studio_plans").set({ economics: JSON.stringify(next), updated_at: new Date() }).where("id", "=", p.id).execute();
    await emit({ name: "studio.economics_set", subjectType: "studio_plan", subjectId: p.id, data: { set: keys, clear: input.clear } });
    const said = keys.map((k) => `${START_LABEL[k]} ${(MONEY_KEYS as readonly string[]).includes(k) ? fmt(BigInt(figures[k]!.value), next.currency) : figures[k]!.value}`);
    return did(said.length ? `Kept: ${said.join(", ")}.` : "Kept.", { href: `/studio/${p.id}`, shows: { planId: p.id, set: keys, clear: input.clear } });
  },
});
