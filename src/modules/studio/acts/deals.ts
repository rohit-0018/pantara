// studio.planFromDeals · deals the member lists become a plan of bricks the member prices (client call 2026-11-07, P16); no model, no credits, nothing posted.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES, toMinor } from "@/core/money";
import { planFor } from "@/core/plans";
import { estimate } from "./plan";
import type { PlanRow } from "../schema";

const Fee = z.union([z.number().nonnegative(), z.string().trim().max(24)]).nullable().optional();
export const PlanFromDealsInput = z.object({
  /** one brick each, or all the deals as one block */ mode: z.enum(["separate", "one"]),
  deals: z.array(z.object({ title: z.string().trim().min(3).max(160), /** the creator's fee for this brick, as typed ("100" is 100.00) */ fee: Fee, scope: z.string().trim().max(600).optional() })).min(1).max(60),
  currency: z.enum(CURRENCIES).default("GBP"),
  fieldId: z.string().trim().min(2).max(8).default("GN"),
  /** the block's title and fee when mode is "one" */ blockTitle: z.string().trim().min(3).max(160).optional(), blockFee: Fee,
});

const minor = (v: unknown, who: string): bigint | null => {
  if (v === null || v === undefined || v === "") return null;
  const m = toMinor(String(v).replace(/[£$€]|\b(?:GBP|EUR|USDC|USD)\b/gi, "").trim());
  if (m === null || m <= 0n) throw new Refused(`${who}: write the fee as a number, like 250 or 1,200.50.`, "bad-price");
  return m;
};

export const planFromDeals = defineAct({
  name: "studio.planFromDeals",
  input: PlanFromDealsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const field = await tx.selectFrom("fields").select("id").where("id", "=", input.fieldId).where("open", "=", true).executeTakeFirst();
    if (!field) throw new Refused(`"${input.fieldId}" is not an open field.`, "bad-field");
    const make = (seq: number, title: string, price: bigint | null, scope?: string, criteria?: string[]): PlanRow => ({ seq, title, fieldId: input.fieldId, price, currency: input.currency, scope: scope ?? null, phase: null, typeCode: null,
      criteria: criteria ?? [`Done: ${title}`, "Reviewed by the poster with nothing left open"], dependsOn: [] });
    const fees = input.deals.map((d) => minor(d.fee, d.title));
    const sum = fees.some((f) => f !== null) ? fees.reduce<bigint>((t, f) => t + (f ?? 0n), 0n) : null;
    const rows: PlanRow[] = input.mode === "separate"
      ? input.deals.map((d, i) => make(i + 1, d.title, fees[i]!, d.scope))
      : [make(1, input.blockTitle ?? `${input.deals.length} deals as one job`, input.blockFee != null ? minor(input.blockFee, "The block") : sum, input.deals.map((d) => d.title).join("; ").slice(0, 600), input.deals.map((d) => `Done: ${d.title}`).slice(0, 20))];
    const plan = await planFor(tx, actor.companyId!);
    if (rows.length > plan.caps.studio_jobs) throw new Refused(`${plan.name} holds at most ${plan.caps.studio_jobs} jobs in a plan and these are ${rows.length}.`, "cap");
    const est = await estimate(rows, actor, false);
    const id = uuidv7();
    const objective = `${input.deals.length} deal${input.deals.length === 1 ? "" : "s"}: ${input.deals.map((d) => d.title).join(", ")}`.slice(0, 4000);
    await tx.insertInto("studio_plans").values({ id, company_id: actor.companyId!, person_id: actor.personId, objective, state: "draft", path: "deals", rows: JSON.stringify(est.rows.map((r) => ({ ...r, price: r.price?.toString() ?? null }))), dependencies: JSON.stringify([]), estimate: JSON.stringify(est.estimate) }).execute();
    await emit({ name: "studio.deals_planned", subjectType: "studio_plan", subjectId: id, data: { rows: rows.length, mode: input.mode } });
    return did(`${rows.length} brick${rows.length === 1 ? "" : "s"} saved as a plan${rows.some((r) => r.price === null) ? "; the ones without a fee still need one" : ", ready to post"}.`, { href: `/studio/${id}`, shows: { planId: id } });
  },
});
