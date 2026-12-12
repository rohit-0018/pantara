// @spec client 2026-12-07 · Insights: financial checks, and every finding in one place (design/38 §Findings)
import { describe, it, expect, vi } from "vitest";
import type { Actor } from "@/core/session";

const who = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => who.actor }));

import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { create } from "@/modules/projects/acts/project";
import { proposeVentureBrief } from "@/modules/projects/acts/venture-brief";
import { findingsOf, moneyChecks, sums, type FJob } from "../findings";
import { projectFindings } from "../findings-queries";
import { readingsFor } from "../insights";
import { insightSections, type Interest } from "../ui/insights/shape";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const job = (code: string, o: Partial<FJob> = {}): FJob => ({ id: code, code, title: `Job ${code}`, state: "accepted", link: "", step: 0, price: 10_000n, currency: "GBP", deadline: null, fieldId: "PR", fieldName: "Protocol", solid: "#000", deep: "#000", holderId: "h1", holderName: "Halide", hold: null, ...o });
const hold = (state: string, minor = 11_200n, currency = "GBP") => ({ state, minor, currency });
const typical = () => ({ p25: 8_000n, p50: 9_000n, p75: 12_000n, n: 9, thin: false });
const base = { code: "P-1", jobs: [] as FJob[], budgets: [], unpriced: 0, toPost: 0, typicalOf: () => undefined };
const by = (fs: { key: string }[], key: string) => fs.find((f) => f.key === key);
const none: Interest = { posted: 0, views: 0, viewers: 0, viewsWeek: 0, saved: 0, questions: 0, offers: 0 };

describe("money checks", () => {
  it("says nothing where there is nothing to check", () => { expect(moneyChecks(base)).toEqual([]); });
  it("what is not paid in, what waits on a tick and what is in dispute, with the money in each, never added across currencies", () => {
    const f = moneyChecks({ ...base, jobs: [job("A", { hold: hold("pending") }), job("B", { hold: hold("pending", 150_000n, "EUR") }), job("C", { state: "delivered", hold: hold("held") }), job("D", { state: "disputed", hold: hold("frozen") }), job("X", { state: "withdrawn", hold: hold("pending") })] });
    expect(by(f, "unfunded")).toMatchObject({ tone: "fix", label: "2 jobs not paid in yet", value: "£112 + €1,500", href: "/money#fund" });
    expect(by(f, "tick")).toMatchObject({ tone: "fix", label: "1 job delivered, waiting on your tick", value: "£112", href: "/jobs/C" });
    expect(by(f, "frozen")).toMatchObject({ tone: "watch", href: "/jobs/D" });
    expect(by(f, "held")).toMatchObject({ tone: "ok", label: "1 job paid in and held" });
    expect(f.map((x) => x.tone)).toEqual([...f.map((x) => x.tone)].sort((a, b) => ["fix", "watch", "ok"].indexOf(a) - ["fix", "watch", "ok"].indexOf(b)));
    expect(sums([])).toBe("");
  });
  it("a dispute with nothing paid in is in dispute, not a payment to make (QA 2026-12-12 #42)", () => {
    const f = moneyChecks({ ...base, jobs: [job("Q", { state: "disputed", hold: hold("pending") })] });
    expect(by(f, "unfunded")).toBeUndefined();
    expect(by(f, "frozen")).toMatchObject({ tone: "watch", label: "1 job in dispute", href: "/jobs/Q" });
    expect((by(f, "frozen") as { value?: string }).value).toBeUndefined();
    const mixed = moneyChecks({ ...base, jobs: [job("Q", { state: "disputed", hold: hold("pending") }), job("D", { state: "disputed", hold: hold("frozen") }), job("A", { hold: hold("pending") })] });
    expect(by(mixed, "frozen")).toMatchObject({ label: "2 jobs in dispute", value: "£112" }); // only the frozen money is said
    expect(by(mixed, "unfunded")).toMatchObject({ label: "1 job not paid in yet" });
  });
  it("the budget: over by how much, or within it, with jobs not priced said", () => {
    const b = { minor: "300000", currency: "GBP", over: true, totalMinor: "340000", unpriced: 0 };
    expect(by(moneyChecks({ ...base, budgets: [b] }), "budget-0")).toMatchObject({ tone: "fix", label: "Over your budget", value: "+£400" });
    expect(by(moneyChecks({ ...base, budgets: [null, { ...b, over: false, totalMinor: "100000", unpriced: 2 }], unpriced: 2 }), "budget-1")).toMatchObject({ tone: "ok", label: "Within budget so far", sub: "£1,000 planned against £3,000, 2 jobs not priced" });
  });
  it("a budget in another currency is never compared with the work (QA 2026-12-12 #49)", async () => {
    const { budgetOf } = await import("../board");
    const b = budgetOf({ budget_minor: "80000000", budget_currency: "INR", rows: [{ fieldId: "FE", currency: "GBP", price: 450000n }] });
    expect(b).toMatchObject({ currency: "INR", over: false, apart: "GBP" });
    const f = by(moneyChecks({ ...base, budgets: [b ?? null] }), "budget-0");
    expect(f).toMatchObject({ tone: "watch", label: "Budget in another currency", sub: "Your budget is INR 800,000; the work is priced in GBP, so the two are not compared" });
    expect(budgetOf({ budget_minor: "300000", budget_currency: "GBP", rows: [{ fieldId: "FE", currency: "GBP", price: 450000n }] })).not.toHaveProperty("apart");
  });
  it("prices against settled work, and one company holding most of it; too few to say is not a pass", () => {
    const dear = moneyChecks({ ...base, jobs: [job("A", { price: 18_000n }), job("B"), job("C", { holderId: "h2", holderName: "Tess", price: 2_000n })], typicalOf: typical });
    expect(by(dear, "above")).toMatchObject({ tone: "watch", label: "1 posted job priced above typical", value: "+100%", href: "/jobs/A" });
    expect(by(dear, "share")).toMatchObject({ tone: "watch", label: "Halide has most of the work", value: "93%" });
    expect(by(moneyChecks({ ...base, jobs: [job("A"), job("B")] }), "above")).toBeUndefined();
    expect(by(moneyChecks({ ...base, jobs: [job("A"), job("B")] }), "share")).toBeUndefined();
  });
});

describe("findings", () => {
  it("brings the money, dates, pieces, brief, checks and website together, what to fix first, and leaves out what is fine", () => {
    const jobs = [job("A", { deadline: new Date("2026-12-01"), hold: hold("held") }), job("B", { state: "delivered", deadline: new Date("2026-12-01"), hold: hold("held") })];
    const all = findingsOf({ code: "P-1", now: new Date("2026-12-04"), money: moneyChecks({ ...base, jobs }), jobs, failed: [{ id: "w1", title: "Logo" }], proposals: 2,
      checks: [{ key: "bank", name: "Business bank account", state: "open", says: "No bank account on Money yet", href: "/money#payouts" }, { key: "website", name: "Website", state: "met", says: "Made", href: null }],
      scan: { site: "https://devco.example/", host: "devco.example", failing: ["No description"] } });
    expect(all.map((f) => [f.area, f.tone, f.label])).toEqual([
      ["Money", "fix", "1 job delivered, waiting on your tick"], ["Dates", "fix", "Job A"], ["Pieces", "fix", "Logo"], ["Brief", "fix", "2 changes to the venture brief waiting for your yes"],
      ["Business", "watch", "Business bank account"], ["Website", "watch", "No description"]]);
    expect(all[1]).toMatchObject({ value: "3 days", href: "/jobs/A" }); expect(all[5]!.href).toBe("/seo/site?site=https%3A%2F%2Fdevco.example%2F");
    const [first, money] = insightSections({ code: "P-1", interest: none, plans: [], found: { all, money: moneyChecks({ ...base, jobs }) } });
    expect(first).toMatchObject({ title: "Findings", figure: "4", unit: "to fix, 2 to watch" }); // every row in the line it reads as (tester 2026-12-12 #5) expect(first!.rows[0]).toMatchObject({ tag: "Money" });
    expect(money).toMatchObject({ title: "Money checks", figure: "1", unit: "fine, 1 to fix" });
    expect(insightSections({ code: "P-1", interest: none, plans: [] })[0]!.title).toBe("Interest");
    expect(insightSections({ code: "P-1", interest: { ...none, ever: 3, views: 5, viewers: 2 }, plans: [] })[0]).toMatchObject({ title: "Interest", figure: "5", unit: "views" });
    const watchOnly = all.filter((f) => f.tone === "watch");
    expect(insightSections({ code: "P-1", interest: none, plans: [], found: { all: watchOnly, money: [] } })[0]).toMatchObject({ figure: "2", unit: "to watch" });
    // a business check with nowhere of its own opens the project's checks, not the top of the page
    const bare = findingsOf({ code: "P-1", now: new Date("2026-12-04"), money: [], jobs: [], failed: [], proposals: 0, checks: [{ key: "vat", name: "VAT", state: "open", says: "Not registered", href: null }], scan: null });
    expect(bare[0]!.href).toBe("/projects/P-1#business-checks");
  });

  it("reads them from the project's own rows, and only for the company that runs it", async () => {
    const p = await makePerson(), co = await makeCompany(p.id, { plan: "house" }), me = await actorFor(p.id, co.id, "owner");
    const q = await makePerson(), other = await makeCompany(q.id, { name: "Halide" }), them = await actorFor(q.id, other.id, "owner");
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const id = shows(await create({ title: "Budget app", objective: "A budgeting app", references: ["https://www.devco.example/"], jobIds: [] }, { actor: me })).id as string;
    const jobId = uuidv7();
    await db().insertInto("jobs").values({ id: jobId, code: "J-FIND1", company_id: co.id, holder_company_id: other.id, title: "App icon", field_id: "PR", price: 50_000, currency: "GBP", state: "accepted", posted_at: new Date(), accepted_at: new Date(), deadline: new Date(Date.now() - 2 * 86400_000), description: "" } as never).execute();
    await db().insertInto("project_jobs").values({ project_id: id, job_id: jobId }).execute();
    await db().insertInto("holds").values({ id: uuidv7(), job_id: jobId, payer_company_id: co.id, payee_company_id: other.id, amount: 56_000n, currency: "GBP", rail: "manual", state: "pending" }).execute();
    await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: co.id, requested_by: p.id, site: "https://devco.example/", state: "done", findings: JSON.stringify({ score: 50, findings: [{ key: "title", ok: true, says: "It has a title", fix: null, field: null }, { key: "description", ok: false, says: "No description", fix: "Write one", field: null }] }) }).execute();
    shows(await proposeVentureBrief({ projectId: id, section: "what", body: "A budgeting app for students." }, { actor: me }));
    const f = (await projectFindings(id, me, { plans: [], toPost: 0, unpriced: 0 }))!;
    expect(by(f.money, "unfunded")).toMatchObject({ value: "£560" });
    expect(f.all.map((x) => x.key)).toEqual(expect.arrayContaining(["unfunded", "late-J-FIND1", "brief", "check-website", "site-0"]));
    expect(await projectFindings(id, them, { plans: [], toPost: 0, unpriced: 0 })).toBeNull();
  });

  it("a plan with every row taken out still reads: the page failed on an empty list of fields", async () => {
    const p = await makePerson(), co = await makeCompany(p.id); who.actor = await actorFor(p.id, co.id, "owner");
    const plan = { id: uuidv7(), company_id: co.id, person_id: p.id, rows: [] } as unknown as NonNullable<Parameters<typeof readingsFor>[1]>;
    expect(await readingsFor(plan.id, plan)).toEqual({ prices: [], network: [], cost: [], unpriced: 0 });
  });
});
