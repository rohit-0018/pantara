// @spec QA 2026-12-12 #49 · QA 15 Dec Q15-6: a budget said in rupees before #98 is kept in rupees, never read as pounds
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { budgetOf } from "../board";
import { moneyChecks } from "../findings";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

const file = (d: "up" | "down") => readFileSync(path.resolve(__dirname, `../../../../db/migrations/0153_plan_budget_rupees.${d}.sql`), "utf8");
const run = (d: "up" | "down") => sql.raw(file(d)).execute(db());

describe("0153, rupee budgets saved before #98", () => {
  it("puts back INR where the plan's own goal states its amount in rupees, and down undoes only what up changed and nobody changed since", async () => {
    await run("down"); // the template database ran it already, with nothing to change
    const me = await makePerson(), co = await makeCompany(me.id);
    const old = new Date("2026-12-12T10:00:00Z"), rows = JSON.stringify([{ seq: 1, title: "Logo", fieldId: "DS", currency: "GBP", price: "450000" }]);
    const plan = async (objective: string, o: { at?: Date; currency?: string } = {}) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: me.id, objective, rows, budget_minor: "80000000", budget_currency: o.currency ?? "GBP", created_at: o.at ?? old } as never).execute(); return id; };
    const rupees = await plan("Launch a specialty coffee brand in Bengaluru within ₹8 lakh"), lakh = await plan("A studio within 8 lakh"), pounds = await plan("A cafe in Leeds"),
      fresh = await plan("A cafe within ₹8 lakh", { at: new Date("2026-12-14T10:00:00Z") }), already = await plan("A cafe within ₹8 lakh", { currency: "INR" }), inrWord = await plan("Spend INRx on the brand"),
      passing = await plan("Sell to customers who pay in rupees, budget £8,000"), word = await plan("An export shop for customers in lakh-rich towns"), edited = await plan("A bakery within ₹2 lakh");
    // a rupee mention in a thread the £ plan shares never relabels it
    const thread = uuidv7();
    await db().insertInto("assistant_threads").values({ id: thread, company_id: co.id, person_id: me.id, plan_ids: [pounds, rupees] } as never).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: thread, role: "member", body: "My other shop has 8 lakh rupees" } as never).execute();
    await run("up");
    const cur = async (id: string) => (await db().selectFrom("studio_plans").select("budget_currency").where("id", "=", id).executeTakeFirstOrThrow()).budget_currency;
    expect([await cur(rupees), await cur(lakh), await cur(pounds), await cur(fresh), await cur(already), await cur(inrWord), await cur(passing), await cur(word), await cur(edited)]).toEqual(["INR", "INR", "GBP", "GBP", "INR", "GBP", "GBP", "GBP", "INR"]);
    // Insights then keeps them apart
    const p = await db().selectFrom("studio_plans").select(["budget_minor", "budget_currency"]).where("id", "=", rupees).executeTakeFirstOrThrow();
    const budget = budgetOf({ budget_minor: String(p.budget_minor), budget_currency: p.budget_currency, rows: [{ fieldId: "DS", currency: "GBP", price: 450000n }] });
    const said = moneyChecks({ code: "P-1", jobs: [], budgets: [budget ?? null], unpriced: 0, toPost: 1, typicalOf: () => undefined }).find((f) => f.key === "budget-0");
    expect(said).toMatchObject({ label: "Budget in another currency", sub: "Your budget is INR 800,000; the work is priced in GBP, so the two are not compared" });
    await db().updateTable("studio_plans").set({ budget_currency: "USD" }).where("id", "=", edited).execute(); // a member's own change since
    await run("down");
    expect([await cur(rupees), await cur(lakh), await cur(pounds), await cur(fresh), await cur(already), await cur(edited)]).toEqual(["GBP", "GBP", "GBP", "GBP", "INR", "USD"]);
    await run("up");
  });
});
