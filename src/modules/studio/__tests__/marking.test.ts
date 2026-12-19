// Path A / Path B, capital bricks and Insights on a plan (client call 2026-11-07, P11–P13).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setBy, postPlan, decompose, editRows, fitBudget, fitRows, suggestRaise, settledPrice, estimate, savePlan } from "../acts/plan";
import { planCostChart } from "@/modules/agent/charts";
import { PlanRow, DecomposeInput } from "../schema";
import { post as postJob, edit as editJob } from "@/modules/jobs/acts/post";
import { overBudget, partsAfter } from "@/modules/agent/cards";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine, cutFromTemplates } from "@/core/engine/rules";
import { FIXED_FEES } from "@/core/engine/cut";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { planById } from "../queries";
import { boardOf, rowMarks } from "../board";
import { boardExtras, insightsOf } from "../insights";
import { aiRowOf } from "../ai-work";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { takeRate } from "@/core/money";

/** What a fitted plan's jobs are paid: each price with Pantara's fee on it, capital aside (studio/money, Checklist 28). */
const paid = (rows: { fieldId: string; price: bigint | null }[]) => rows.filter((r) => r.fieldId !== "CP" && r.price).reduce((a, r) => a + r.price! + takeRate(r.price!), 0n);

const AI = { kind: "brand identity", what: "Brand guide", aiHours: 2, marketWeeks: 3 };
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: "DS", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: seq > 1 ? [seq - 1] : [], postedJobId: null, ...o });

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

async function setUp(rows: Record<string, unknown>[], o: { plan?: "house" | "standard"; raiser?: boolean } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: o.plan ?? "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (o.raiser) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: co.id, kind: "raiser", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a cafe in Central London", state: "draft", rows: JSON.stringify(rows), why: "Money first, then the brand it pays for." }).execute();
  const stored = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as ReturnType<typeof row>[];
  return { actor, id, co, stored };
}

describe("a market pick is kept (user 2026-11-27)", () => {
  it("records byPicked when the member moves a row to the market, and a later save keeps it", async () => {
    const s = await setUp([row(1, { ai: AI, by: "ai" }), row(2)]);
    shows(await setBy({ planId: s.id, seq: 1, by: "market" }, { actor: s.actor }));
    expect((await s.stored())[0]).toMatchObject({ by: "market", byPicked: true });
    const saved = (await s.stored()).map((r) => ({ ...r, price: r.seq === 2 ? "60000" : r.price }));
    shows(await savePlan({ planId: s.id, rows: saved }, { actor: s.actor }));
    expect((await s.stored())[0]).toMatchObject({ by: "market", byPicked: true });
  });
});

describe("studio.setBy", () => {
  it("a row saved to Pantara AI that the rules no longer give it is posted to the market, not stuck (review of #61)", async () => {
    // @spec §The Studio · post the whole set as a project
    const s = await setUp([row(1, { title: "Baristas hired and trained", fieldId: "GN", ai: { kind: "document", what: null, aiHours: null, marketWeeks: null }, by: "ai" }), row(2)]);
    expect(await postPlan({ confirmed: true, planId: s.id }, { actor: s.actor })).toMatchObject({ ok: true });
    const rows = await s.stored();
    expect(rows[0]!.postedJobId).toBeTruthy();
    expect(rows[1]!.postedJobId).toBeTruthy();
  });

  it("switches an AI-able row to Pantara AI and back, and postPlan leaves an AI row off the market", async () => {
    const s = await setUp([row(1, { ai: AI }), row(2)]);
    expect(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ by: "ai", ai: AI });
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: false, code: "by-ai" });
    const posted = await postPlan({ confirmed: true, planId: s.id }, { actor: s.actor });
    expect(posted).toMatchObject({ ok: true });
    const rows = await s.stored();
    expect(rows[0]!.postedJobId).toBeNull();
    expect(rows[1]!.postedJobId).toBeTruthy();
    expect(await setBy({ planId: s.id, seq: 2, by: "market" }, { actor: s.actor })).toMatchObject({ ok: false });
  });

  it("refuses a row that is not AI work, a capital row, a posted row, a missing row and no change", async () => {
    const s = await setUp([row(1), row(2, { fieldId: "CP", typeCode: "CAP.EQUITY", ai: AI }), row(3, { ai: AI, postedJobId: "00000000-0000-4000-8000-0000000000aa" }), row(4, { ai: AI })]);
    expect(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai" });
    expect(await setBy({ planId: s.id, seq: 2, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai" });
    expect(await setBy({ planId: s.id, seq: 3, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "posted-row" });
    expect(await setBy({ planId: s.id, seq: 9, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await setBy({ planId: s.id, seq: 4, by: "market" }, { actor: s.actor })).toMatchObject({ ok: false, code: "empty" });
  });

  it("refuses another company's plan", async () => {
    const s = await setUp([row(1, { ai: AI })]);
    const other = await setUp([row(1)]);
    expect(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
  });
});

describe("the raise fee (Capital Tab, 2026-10-26)", () => {
  it("House posts two raises free for life; the third, and any raise on another plan, is invoiced £1,000 by Pantara", async () => {
    const s = await setUp([1, 2, 3].map((n) => row(n, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, raise: "5000000", dependsOn: [] })), { raiser: true });
    for (const seq of [1, 2, 3]) expect(await postPlan({ confirmed: true, planId: s.id, seqs: [seq] }, { actor: s.actor })).toMatchObject({ ok: true });
    const raises = await db().selectFrom("capital_raises").select(["free", "fee_minor"]).where("company_id", "=", s.co.id).orderBy("created_at").execute();
    expect(raises).toEqual([{ free: true, fee_minor: "0" }, { free: true, fee_minor: "0" }, { free: false, fee_minor: "100000" }]);
    expect((await db().selectFrom("invoices").select(["kind", "amount"]).where("to_company_id", "=", s.co.id).execute())).toEqual([{ kind: "raise", amount: "100000" }]);
    const told = await db().selectFrom("notifications").select("title").where("company_id", "=", s.co.id).where("kind", "=", "raise.posted").orderBy("created_at").execute();
    expect(told.map((n) => n.title)).toEqual([expect.stringMatching(/House's free raises/), expect.stringMatching(/House's free raises/), expect.stringMatching(/£1,000 raise fee is due/)]);
  });

  it("a raise is posted only by an accepted raiser, from the form too, holds nothing, and cannot be made by moving a job into Capital", async () => {
    const s = await setUp([row(1)], { plan: "standard" });
    const body = { title: "Seed round for the bridge", description: "", fieldId: "CP", price: "5000000", currency: "GBP", deadline: null, criteria: [{ text: "Raised" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" } as const;
    expect(await postJob(body, { actor: s.actor })).toMatchObject({ ok: false, code: "capital-locked" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: s.co.id, kind: "raiser", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const out = await postJob(body, { actor: s.actor });
    expect(out).toMatchObject({ ok: true });
    const jobId = (out as { shows: { jobId: string } }).shows.jobId;
    expect((await db().selectFrom("jobs").select("payment_terms").where("id", "=", jobId).executeTakeFirstOrThrow()).payment_terms).toMatchObject({ hold: "none" });
    expect((await db().selectFrom("invoices").select("kind").where("job_id", "=", jobId).execute()).map((i) => i.kind)).toEqual(["raise"]);
    const other = await postJob({ ...body, title: "Audit the bridge", fieldId: "PR", price: "100000" }, { actor: s.actor });
    expect(await editJob({ jobId: (other as { shows: { jobId: string } }).shows.jobId, fieldId: "CP" }, { actor: s.actor })).toMatchObject({ ok: false, code: "raise-field" });
  });
});

describe("capital bricks", () => {
  it("are locked and refused at posting until the company is an accepted raiser", async () => {
    const s = await setUp([row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", capital: "equity" }), row(2)]);
    const p = (await planById(s.id, s.co.id))!;
    const x = await boardExtras(p);
    expect(x.raiser).toBe(false);
    expect(boardOf(p, {}, {}, x).bricks[0]!.capital).toMatchObject({ kind: "equity", locked: true, why: expect.stringMatching(/raiser check/) });
    expect(boardOf(p, {}, {}, x).bricks[1]!.capital).toBeUndefined();
    expect(await postPlan({ confirmed: true, planId: s.id }, { actor: s.actor })).toMatchObject({ ok: false, code: "capital-locked", says: expect.stringMatching(/^Row 1: .*accepted raiser/) });
    const ok = await setUp([row(1, { fieldId: "CP", typeCode: "CAP.SAFE" })], { raiser: true });
    const q = (await planById(ok.id, ok.co.id))!;
    expect(boardOf(q, {}, {}, await boardExtras(q)).bricks[0]!.capital).toEqual({ kind: "raise", locked: false, why: null });
  });
});

describe("suggested price and insights", () => {
  it("suggests the settled p50 only when the figure is not thin", () => {
    const p = { rows: [{ seq: 1, title: "Logo", dependsOn: [], fieldId: "DS", currency: "GBP" }, { seq: 2, title: "Menu", dependsOn: [], fieldId: "DS", currency: "GBP" }], estimate: { priced: { 1: { p50: "120000", n: 7, thin: false }, 2: { p50: null, n: 1, thin: true } } } };
    expect(rowMarks(p, p.rows[0]!).suggested).toEqual({ price: "120000", currency: "GBP", n: 7 });
    expect(rowMarks(p, p.rows[1]!).suggested).toBeNull();
  });

  it("builds insights from stored rows only, and only for a company on a paid plan", async () => {
    const s = await setUp([row(1, { ai: AI }), row(2)]);
    const p = (await planById(s.id, s.co.id))!;
    const withPrice = { ...p, estimate: { ...p.estimate, priced: { 1: { p50: "90000", n: 5, thin: false, sample: [], basis: "field" as const } } } };
    const out = insightsOf(withPrice, { DS: "Design" }, [{ code: "J-DS-ABCDEFG", title: "Menu design", field_id: "DS", price: 40000n, currency: "GBP" }], [{ id: "p1", body: "Looking for a brand designer", field_id: "DS", company_name: "Kestrel" }]);
    expect(out.map((i) => i.kind)).toEqual(["price", "market", "wire", "time"]);
    expect(out[0]).toMatchObject({ label: "Job number 1: typically £900", detail: expect.stringMatching(/5 settled jobs in Design/), href: "/prices?field=DS" });
    expect(out[1]).toMatchObject({ href: "/jobs/J-DS-ABCDEFG" });
    expect(out[2]).toMatchObject({ href: "/wire/p1" });
    expect(out[3]).toMatchObject({ kind: "time", detail: expect.stringMatching(/estimate/) });
    const paid = await boardExtras(p);
    expect(paid.premium).toBe(true);
    expect(boardOf(p, {}, {}, paid).insights).toBeDefined();
    const free = await setUp([row(1)], { plan: "standard" });
    const fp = (await planById(free.id, free.co.id))!;
    const fx = await boardExtras(fp);
    expect(fx.premium).toBe(false);
    expect(boardOf(fp, {}, {}, fx)).toMatchObject({ premium: false });
    expect(boardOf(fp, {}, {}, fx).insights).toBeUndefined();
  });
});

describe("prices from the start (2026-11-08)", () => {
  it("the board shows the stored estimate that posting sends, with settled work as a suggestion beside it", async () => {
    const s = await setUp([row(1, { price: "80000", priceFrom: "estimate", priceSource: "estimate", dependsOn: [] })]);
    const viewer = { personId: s.actor.personId, companyId: s.co.id, operator: false };
    const p = (await planById(s.id, s.co.id, viewer))!;
    const brick = boardOf(p, {}, {}).bricks[0]!;
    expect(brick).toMatchObject({ price: "80000", priceFrom: "estimate" });
    const withSettled = { ...p, estimate: { ...p.estimate, priced: { 1: { p50: "120000", n: 6, thin: false, sample: [] } } } };
    expect(boardOf(withSettled, {}, {}).bricks[0]).toMatchObject({ price: "80000", priceFrom: "estimate", suggested: { price: "120000", n: 6 } });
    const posted = await postPlan({ confirmed: true, planId: s.id }, { actor: s.actor });
    expect(posted).toMatchObject({ ok: true });
    const job = await db().selectFrom("jobs").select("price").where("id", "=", String((await s.stored())[0]!.postedJobId)).executeTakeFirstOrThrow();
    expect(String(job.price)).toBe(brick.price);
  });

  it("a cut row starts at the model's estimate, labelled with its source, and a member's change makes it theirs", async () => {
    const eng: DecisionEngine = { ...rulesEngine, async decompose() { return { outcome: "answered", path: "model", from: "a test cut", confidence: 0.5, rows: [
      { seq: 1, typeCode: "GAP", field: "GN", gap: true, title: "Coffee bean supplier shortlist", dependsOn: [], estimate: { minor: "80000", source: "https://example.com/beans" } },
      { seq: 2, typeCode: "GAP", field: "GN", gap: true, title: "Cafe opening day plan", dependsOn: [1] },
    ], usage: { inputTokens: 0, outputTokens: 0, model: "test" } }; } };
    setEngineForTests(eng);
    try {
      const s = await setUp([row(1)]);
      const out = await decompose({ objective: "Open a cafe in Central London, budget about £40k" }, { actor: s.actor });
      expect(out).toMatchObject({ ok: true });
      const planId = (out as { shows: { planId: string } }).shows.planId;
      const stored = async () => (await db().selectFrom("studio_plans").select(["rows", "updated_at"]).where("id", "=", planId).executeTakeFirstOrThrow());
      const rows = (await stored()).rows as Record<string, unknown>[];
      expect(rows[0]).toMatchObject({ price: "80000", priceFrom: "estimate", priceSource: "https://example.com/beans" });
      expect(rows[1]).toMatchObject({ price: "80000", priceFrom: "estimate", priceSource: null }); // a row the model left unpriced takes the cut's middle estimate
      const p = (await planById(planId, s.co.id))!;
      expect(boardOf(p, {}, {}).bricks[0]).toMatchObject({ priceFrom: "estimate", priceSource: "https://example.com/beans" });
      const at = new Date((await stored()).updated_at).toISOString();
      expect(await editRows({ planId, at, set: [{ seq: 1, price: "900" }] }, { actor: s.actor })).toMatchObject({ ok: true });
      expect(((await stored()).rows as Record<string, unknown>[])[0]).toMatchObject({ price: "90000", priceFrom: "member", priceSource: null });
    } finally { setEngineForTests(null); }
  });
});

describe("budget and capital (2026-11-08)", () => {
  const est = (seq: number, price: string, o: Record<string, unknown> = {}) => row(seq, { price, priceFrom: "estimate", priceSource: null, dependsOn: [], ...o });

  it("fitRows scales only estimates to the budget exactly, and gives up when fixed prices reach it", () => {
    const rows = [{ seq: 1, fieldId: "DS", currency: "GBP", price: 3000000n, priceFrom: "estimate" }, { seq: 2, fieldId: "GN", currency: "GBP", price: 6300000n, priceFrom: "estimate" }, { seq: 3, fieldId: "GN", currency: "GBP", price: 500000n, priceFrom: "member" }, { seq: 4, fieldId: "CP", currency: "GBP", price: null }];
    const out = fitRows(rows, 5000000n, "GBP")!;
    // the jobs with Pantara's fee on each come within the budget, short of it by less than a unit and its fee per estimate (Checklist 28)
    expect(paid(out)).toBeLessThanOrEqual(5000000n); expect(paid(out)).toBeGreaterThan(5000000n - 2n * 600n);
    expect(out[2]!.price).toBe(500000n);
    expect(out.every((r) => r.price === null || r.price % 100n === 0n)).toBe(true); // whole pounds
    expect(out[3]!.price).toBeNull();
    expect(fitRows(rows, 400000n, "GBP")).toBeNull();
    // a small estimate is never fitted to £0 (it read as unpriced), and the total is still the budget
    const tiny = [{ seq: 1, fieldId: "GN", currency: "GBP", price: 3210000n, priceFrom: "estimate" }, { seq: 2, fieldId: "GN", currency: "GBP", price: 400n, priceFrom: "estimate" }, { seq: 3, fieldId: "GN", currency: "GBP", price: 2400n, priceFrom: "estimate" }];
    const fit = fitRows(tiny, 500000n, "GBP")!;
    expect(fit.every((r) => r.price! >= 100n && r.price! % 100n === 0n)).toBe(true);
    expect(paid(fit)).toBeLessThanOrEqual(500000n); expect(paid(fit)).toBeGreaterThan(500000n - 3n * 600n);
    // a room under one whole unit per estimate is not fitted: the largest row took the shortfall and went to -£4 (PR 28 review)
    const many = Array.from({ length: 10 }, (_, i) => ({ seq: i + 1, fieldId: "GN", currency: "GBP", price: i === 0 ? 100000n : 10000n, priceFrom: "estimate" }));
    expect(fitRows([...many, { seq: 11, fieldId: "GN", currency: "GBP", price: 85000n, priceFrom: "member" }], 100000n, "GBP")).toBeNull(); // £952 with its fee leaves £48: under £1 and its £5 fee for each of 10
    expect(fitRows([...many, { seq: 11, fieldId: "GN", currency: "GBP", price: 80000n, priceFrom: "member" }], 100000n, "GBP")!.every((r) => r.price! > 0n)).toBe(true);
  });

  it("fitRows leaves a Pantara AI row out of the budget: it is paid in credits (review 2026-11-23)", () => {
    const rows = [{ seq: 1, fieldId: "GN", currency: "GBP", price: 150000n, priceFrom: "estimate" }, { seq: 2, fieldId: "DS", currency: "GBP", price: 50000n, priceFrom: "estimate", by: "ai" as const, ai: { kind: "logo concept" } }];
    const out = fitRows(rows, 200000n, "GBP")!;
    expect(out[0]!.price! + takeRate(out[0]!.price!)).toBeLessThanOrEqual(200000n); // the job and its fee fill the budget (Checklist 28)
    expect(out[0]!.price).toBe(178500n);
    expect(out[1]!.price).toBe(50000n);
  });

  it("an over-budget cut leaves a card to fit; fitting makes the work total the budget and capital is left out", async () => {
    const s = await setUp([est(1, "3000000"), est(2, "6300000"), row(3, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, raise: "15000000", dependsOn: [] })]);
    await db().updateTable("studio_plans").set({ budget_minor: "5000000", budget_currency: "GBP" }).where("id", "=", s.id).execute();
    const p = (await planById(s.id, s.co.id))!;
    const board = boardOf(p, {}, {});
    expect(board.budget).toEqual({ minor: "5000000", currency: "GBP", over: true, totalMinor: String(9300000n + takeRate(3000000n) + takeRate(6300000n)), unpriced: 0 }); // Pantara's fee on each job in it (Checklist 28)
    expect(board.unpriced).toEqual([]);
    expect(board.bricks[2]).toMatchObject({ price: null, raise: { minor: "15000000", currency: "GBP" } });
    const thread = (await db().insertInto("assistant_threads").values({ id: uuidv7(), company_id: s.co.id, person_id: s.actor.personId }).returning("id").executeTakeFirstOrThrow()).id;
    const card = await overBudget(s.id, s.actor, thread);
    expect(card).toMatchObject({ type: "proposal", act: "studio.fitBudget", title: "The jobs come to £99,780 with Pantara's fee, over your £50,000 budget", yes: "Fit to my budget (£50,000)", no: "Keep the real estimates (£99,780)" });
    expect(await fitBudget({ planId: s.id }, { actor: s.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/^Fitted to your £50,000 budget/) });
    const q = (await planById(s.id, s.co.id))!;
    expect(boardOf(q, {}, {}).budget).toMatchObject({ over: false });
    expect(BigInt(boardOf(q, {}, {}).budget!.totalMinor)).toBeGreaterThan(4990000n); // what is paid, fee in it, fills the budget
    expect(boardOf(q, {}, {}).bricks[0]).toMatchObject({ priceFrom: "estimate" });
    expect(await partsAfter("studio.fitBudget", { planId: s.id }, { planId: s.id }, s.actor)).toEqual(expect.arrayContaining([expect.objectContaining({ type: "board", compact: true, board: expect.objectContaining({ budget: expect.objectContaining({ over: false }) }) })]));
    expect(await overBudget(s.id, s.actor, thread)).toBeNull();
  });

  it("a row keeps the cut's working title for Pantara AI's brief until the member renames it (call 2026-12-07, 05:22)", async () => {
    // @spec §The Studio · rename, re-scope, re-price
    const s = await setUp([row(1, { title: "Brand guide", workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop", ai: AI, by: "ai", dependsOn: [] })]);
    const stored = await s.stored();
    expect(aiRowOf(stored, 1)).toMatchObject({ title: "Brand guide", workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop" });
    const at = new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", s.id).executeTakeFirstOrThrow()).updated_at).toISOString();
    const renamed = await editRows({ planId: s.id, at, set: [{ seq: 1, title: "Brand book" }] }, { actor: s.actor });
    expect(renamed).toMatchObject({ ok: true });
    const after = await s.stored();
    expect(after[0]).toMatchObject({ title: "Brand book", workTitle: null });
    expect(aiRowOf(after, 1)).toMatchObject({ workTitle: "Brand book" });
    // Undo puts the working title back with the old title (review of #62)
    const shown = (renamed as { shows: { before: Record<string, unknown>[]; at: string } }).shows;
    expect(shown.before[0]).toMatchObject({ title: "Brand guide", workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop" });
    expect(await editRows({ planId: s.id, at: shown.at, __exact: true, set: shown.before as never }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ title: "Brand guide", workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop" });
    // a board save keeps it on rows it did not rename; a member cannot set it outside Undo
    expect(await savePlan({ planId: s.id, rows: (await s.stored()).map((r) => { const { workTitle: _w, ...rest } = r as Record<string, unknown>; return { ...rest, price: "60000" }; }) as never }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop" });
    const at2 = new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", s.id).executeTakeFirstOrThrow()).updated_at).toISOString();
    expect(await editRows({ planId: s.id, at: at2, set: [{ seq: 1, workTitle: "Something else entirely" }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ workTitle: "Brand guide with logo rules, colours, type and tone of voice for the coffee shop" });
  });

  it("a stale preview marking on a row the rules now make whole is read as the kind the title names (review of #62)", () => {
    const rows = [row(1, { title: "Brand website", fieldId: "FE", ai: { kind: "website preview", what: null, aiHours: null, marketWeeks: null }, by: "market" })];
    expect(aiRowOf(rows, 1)!.ai).toMatchObject({ mode: "full", kind: "website" });
  });

  it("a raise target is edited on a capital row only; a capital job is listed at its target, holds nothing, and Pantara invoices the flat raise fee", async () => {
    const s = await setUp([row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, dependsOn: [] }), row(2, { dependsOn: [] })], { raiser: true });
    const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", s.id).executeTakeFirstOrThrow()).updated_at).toISOString();
    expect(await editRows({ planId: s.id, at: await at(), set: [{ seq: 2, raise: "100" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-capital" });
    expect(await editRows({ planId: s.id, at: await at(), set: [{ seq: 1, raise: "50000" }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ raise: "5000000", price: null });
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: true });
    const jobId = String((await s.stored())[0]!.postedJobId);
    const job = await db().selectFrom("jobs").select(["price", "description", "payment_terms"]).where("id", "=", jobId).executeTakeFirstOrThrow();
    expect(String(job.price)).toBe("5000000"); // listed at the amount it seeks (Capital Tab)
    expect(job.payment_terms).toMatchObject({ hold: "none" }); // investors' money never passes through Pantara
    expect(await db().selectFrom("holds").select("id").where("job_id", "=", jobId).executeTakeFirst()).toBeUndefined();
    expect(job.description).toMatch(/Raising up to £50,000 · investors' money never passes through Pantara/);
    // a House company: its first raise is one of the two free for life, so no invoice (Capital Tab)
    expect(await db().selectFrom("capital_raises").select(["free", "fee_minor", "plan_code", "invoice_id"]).where("job_id", "=", jobId).executeTakeFirstOrThrow()).toEqual({ free: true, fee_minor: "0", plan_code: "house", invoice_id: null });
    expect(await db().selectFrom("invoices").select("id").where("job_id", "=", jobId).execute()).toEqual([]);
    // on any other plan the flat £1,000 raise fee is Pantara's own invoice to the raiser, never the job's price, in GBP whatever the raise's currency
    const usd = await setUp([row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, currency: "USD", raise: "2000000", dependsOn: [] })], { raiser: true, plan: "standard" });
    expect(await postPlan({ confirmed: true, planId: usd.id }, { actor: usd.actor })).toMatchObject({ ok: true });
    const usdJob = String((await usd.stored())[0]!.postedJobId);
    expect(await db().selectFrom("invoices").select(["kind", "amount", "currency", "state", "to_company_id", "from_company_id"]).where("job_id", "=", usdJob).execute())
      .toEqual([{ kind: "raise", amount: "100000", currency: "GBP", state: "issued", to_company_id: usd.co.id, from_company_id: null }]);
    const none = await setUp([row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, dependsOn: [] })], { raiser: true });
    expect(await postPlan({ confirmed: true, planId: none.id }, { actor: none.actor })).toMatchObject({ ok: false, code: "raise-amount" });
  });
});

describe("a whole objective, its raise and its prices (QA 2026-11-08)", () => {
  const CAFE = "I want to open a cafe in Central London with a full hot-food kitchen, seating for 40 and an equity raise from investors";

  it("a raise template does not take a cafe that also raises: the model cuts it, and a template cut is still priced from the budget", async () => {
    await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
    let asked = 0;
    const model: DecisionEngine = { ...rulesEngine, name: "claude", async decompose(req) {
      const t = cutFromTemplates(req, "strong"); if (t) return t;
      asked++; return { outcome: "answered", path: "model", from: "a test cut", confidence: 0.5, rows: [
        { seq: 1, typeCode: "GAP", field: "CT", gap: true, title: "Kitchen and seating fit-out", dependsOn: [], estimate: { minor: "9000000", source: null } },
        { seq: 2, typeCode: "CAP.EQUITY", field: "CP", title: "Equity raise from investors", dependsOn: [] },
      ], usage: { inputTokens: 0, outputTokens: 0, model: "test" } }; } };
    setEngineForTests(model);
    try {
      const s = await setUp([row(1)]);
      const out = await decompose({ objective: CAFE, budget: 150000, raise: 50000 }, { actor: s.actor });
      expect(out).toMatchObject({ ok: true });
      expect(asked).toBe(1);
      const rows = (await db().selectFrom("studio_plans").select("rows").where("id", "=", (out as { shows: { planId: string } }).shows.planId).executeTakeFirstOrThrow()).rows as Record<string, unknown>[];
      expect(rows.map((r) => r.fieldId)).toEqual(["CT", "CP", "CM", "GN"]); // a cafe's fire risk assessment and insurance (QA 15 Dec Q15-9)
      expect(rows[1]).toMatchObject({ price: null, raise: "5000000" });
    } finally { setEngineForTests(null); }
    setEngineForTests(rulesEngine);
    try {
      const s = await setUp([row(1)]);
      const out = await decompose({ objective: "Raising money, and the paperwork under it", template: "raise", budget: 20000 }, { actor: s.actor });
      const p = (await planById((out as { shows: { planId: string } }).shows.planId, s.co.id))!;
      const work = p.rows.filter((r) => r.fieldId !== "CP");
      expect(work.length).toBeGreaterThan(0);
      expect(work.every((r) => r.price !== null && (r.priceFrom === "estimate" || r.priceFrom === "settled"))).toBe(true);
      expect(boardOf(p, {}, {}).budget).toMatchObject({ unpriced: 0 });
    } finally { setEngineForTests(null); }
  });
  it("takes only a currency Pantara can show as the budget's (QA 2026-12-12 #49)", () => {
    const of = (budgetCurrency: string) => DecomposeInput.safeParse({ objective: "Open a shop in Pune with a website", budget: 800000, budgetCurrency });
    expect(of("inr").success).toBe(true); expect(of("USD").success).toBe(true);
    expect(of("XYZ").success).toBe(false); expect(of("ABCD").success).toBe(false);
  });
  it("keeps a budget said in another currency as said, never read as pounds (QA 2026-12-12 #49)", async () => {
    await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
    setEngineForTests(rulesEngine);
    try {
      const s = await setUp([row(1)]);
      const out = await decompose({ objective: "Raising money, and the paperwork under it", template: "raise", budget: 800000, budgetCurrency: "INR" }, { actor: s.actor });
      const p = (await planById((out as { shows: { planId: string } }).shows.planId, s.co.id))!;
      expect([String(p.budget_minor), p.budget_currency]).toEqual(["80000000", "INR"]);
      expect(boardOf(p, {}, {}).budget).toMatchObject({ currency: "INR", over: false, apart: "GBP" });
      expect(p.rows.filter((r) => r.fieldId !== "CP").every((r) => r.price === null)).toBe(true);
      expect(await fitBudget({ planId: p.id }, { actor: s.actor })).toMatchObject({ ok: false, code: "other-currency", says: expect.stringContaining("Your budget is in INR") });
      const g = await decompose({ objective: "Raising money, and the paperwork under it", template: "raise", budget: 800000, budgetCurrency: "GBP" }, { actor: s.actor });
      const gp = (await planById((g as { shows: { planId: string } }).shows.planId, s.co.id))!;
      expect(gp.rows.filter((r) => r.fieldId !== "CP").every((r) => r.price !== null)).toBe(true);
      expect(boardOf(gp, {}, {}).budget).not.toHaveProperty("apart");
      const usdc = { ...s.actor, settings: { ...s.actor.settings, currency: "USDC" } } as typeof s.actor;
      const u = await decompose({ objective: "Raising money, and the paperwork under it", template: "raise", budget: 40000, budgetCurrency: "USD" }, { actor: usdc });
      const up = (await planById((u as { shows: { planId: string } }).shows.planId, s.co.id))!;
      expect(up.budget_currency).toBe("USDC");
      expect(up.rows.filter((r) => r.fieldId !== "CP").every((r) => r.price !== null && r.currency === "USDC")).toBe(true);
      expect(boardOf(up, {}, {}).budget).not.toHaveProperty("apart");
    } finally { setEngineForTests(null); }
  });
});

describe("only work Pantara AI can make (QA 2026-11-08)", () => {
  it("a website row is a market job with a preview beside it: no switch, it posts, and a real build is refused outright", async () => {
    const web = row(1, { title: "Brand website with a shop page", fieldId: "FE", by: "ai", ai: { kind: "brand identity", what: null, aiHours: null, marketWeeks: null }, criteria: ["Live pages", "A working cart"], dependsOn: [] });
    const kitchen = row(2, { title: "Kitchen fit-out", fieldId: "GN", ai: { kind: "research report", what: null, aiHours: null, marketWeeks: null }, dependsOn: [] });
    const s = await setUp([web, kitchen]);
    const p = (await planById(s.id, s.co.id))!;
    expect(boardOf(p, {}, {}).bricks[0]!.ai).toMatchObject({ can: true, mode: "preview", by: "market" });
    expect(boardOf(p, {}, {}).bricks[1]!.ai).toBeUndefined();
    expect(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "preview-only" });
    expect(await setBy({ planId: s.id, seq: 2, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai", says: "Pantara AI cannot build row 2; it goes to the market." });
    expect(aiRowOf(await s.stored(), 1)!.ai).toMatchObject({ kind: "website preview", mode: "preview" });
    expect(aiRowOf(await s.stored(), 2)!.ai).toBeNull();
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: true }); // stored as "ai" from before, a preview row still posts
  });
});

describe("the raise is the member's, and duplicates are refused (QA 2026-11-08)", () => {
  it("the raise is only the member's own answer: £5,000 with a £5,000 budget is kept, and \"I don't know\" stays empty whatever the model wrote", async () => {
    const cut: DecisionEngine = { ...rulesEngine, async decompose() { return { outcome: "answered", path: "model", from: "a test cut", confidence: 0.5, rows: [
      { seq: 1, typeCode: "CAP.EQUITY", field: "CP", title: "Raising up to £100,000 from investors", scope: "Raise up to £100,000.", dependsOn: [] },
      { seq: 2, typeCode: "GAP", field: "GN", gap: true, title: "Coffee bean supplier shortlist", dependsOn: [1], estimate: { minor: "40000", source: null } },
    ], usage: { inputTokens: 0, outputTokens: 0, model: "test" } }; } };
    setEngineForTests(cut);
    try {
      const s = await setUp([row(1)]);
      const stored = async (o: unknown) => (await db().selectFrom("studio_plans").select("rows").where("id", "=", (o as { shows: { planId: string } }).shows.planId).executeTakeFirstOrThrow()).rows as Record<string, unknown>[];
      const a = await decompose({ objective: "Open a café funded by investors. Total budget £5,000.", budget: 5000, raise: 5000 }, { actor: s.actor });
      expect((await stored(a))[0]!.raise).toBe("500000");
      const b = await decompose({ objective: "Open a café funded by raising up to £100,000 from investors. Total budget £5,000.", budget: 5000 }, { actor: s.actor });
      expect((await stored(b))[0]!.raise ?? null).toBeNull();
      // no budget and no amount: the raise is what the other jobs add up to, said as an assumption (client call 2026-11-21, 01:19:41)
      const c = await decompose({ objective: "Open a café funded by investors." }, { actor: s.actor });
      expect((await stored(c))[0]!.raise).toBe("44800"); // what the jobs are paid, Pantara's fee in it (Checklist 28)
    } finally { setEngineForTests(null); }
  });

  it("suggestRaise: the whole total with no budget, the gap past a budget, nothing when the budget covers it or the member named the raise", () => {
    const rows = [row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, dependsOn: [] }), row(2, { price: "8160000", dependsOn: [1] })].map((r) => PlanRow.parse(r));
    const all = suggestRaise(rows, 8_160_000n, null, "GBP");
    expect(all.rows[0]!.raise).toBe("8160000");
    expect(all.assumption).toMatchObject({ about: "How much to raise", rows: [1] });
    expect(all.assumption!.assumed).toContain("£81,600");
    expect(suggestRaise(rows, 8_160_000n, 5_000_000n, "GBP").rows[0]!.raise).toBe("3160000");
    expect(suggestRaise(rows, 8_160_000n, 9_000_000n, "GBP")).toEqual({ rows, assumption: null });
    const named = rows.map((r) => (r.seq === 1 ? { ...r, raise: "100" } : r));
    expect(suggestRaise(named, 8_160_000n, null, "GBP").rows[0]!.raise).toBe("100");
    expect(suggestRaise(rows, 8_160_000n, 8_160_000n, "GBP")).toEqual({ rows, assumption: null });
  });

  it("suggestRaise puts the raise on the first capital row only, and says \"so far\" while some jobs are unpriced", () => {
    const rows = [row(1, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, dependsOn: [] }), row(2, { fieldId: "CP", typeCode: "CAP.EQUITY", price: null, dependsOn: [] }), row(3, { price: "8160000", dependsOn: [] }), row(4, { price: null, dependsOn: [] })].map((r) => PlanRow.parse(r));
    const out = suggestRaise(rows, 8_160_000n, null, "GBP");
    expect(out.rows.map((r) => r.raise ?? null)).toEqual(["8160000", null, null, null]);
    expect(out.assumption).toMatchObject({ rows: [1], assumed: expect.stringContaining("add up to so far") });
    expect(suggestRaise(rows, 8_160_000n, 5_000_000n, "GBP").assumption!.assumed).toContain("cost so far beyond");
    // @spec QA 16 Dec 7 · a budget said in another currency is named, never "you did not say you have money"
    const apart = suggestRaise(rows, 8_160_000n, null, "EUR", { minor: 2_000_000n, currency: "GBP" }).assumption!.assumed;
    expect(apart).toContain("as your budget of £20,000 is in another currency, so it was not set against the work");
    expect(apart).not.toContain("did not say you have money");
  });

  it("a Pantara AI row is out of the plan's money everywhere: the stored estimate and the cost chart agree with the canvas (review 2026-11-23)", async () => {
    const rows = [row(1, { by: "ai", ai: AI, price: "300000", dependsOn: [] }), row(2, { price: "50000", dependsOn: [] })].map((r) => PlanRow.parse(r));
    expect((await estimate(rows, null, false, false)).estimate.cost).toEqual({ GBP: "50000" });
    const chart = planCostChart({ id: "p", rows } as never, {});
    expect(chart).toMatchObject({ total: String(50000n + takeRate(50000n)) }); // the plan's one total, fee in it (Checklist 28)
    expect(chart.bars.map((x) => x.seq)).toEqual([2]);
  });

  it("an official fee survives settled work and budget fitting (client call 2026-11-21, 01:14:29)", () => {
    const fee = PlanRow.parse(row(1, { title: "Company set-up at Companies House", fieldId: "LE", price: "10000", priceFrom: "estimate", priceSource: FIXED_FEES[0]!.source, dependsOn: [] }));
    expect(settledPrice(fee, 500_000n, 6, true)).toMatchObject({ price: 10000n, priceFrom: "estimate" });
    expect(settledPrice({ ...fee, priceSource: "https://example.com/guess" }, 500_000n, 6, true)).toMatchObject({ price: 500_000n, priceFrom: "settled" });
    const fit = fitRows([{ seq: 1, fieldId: "LE", currency: "GBP", price: 10000n, priceFrom: "estimate", priceSource: FIXED_FEES[0]!.source }, { seq: 2, fieldId: "GN", currency: "GBP", price: 900000n, priceFrom: "estimate", priceSource: null }], 500000n, "GBP")!;
    expect(fit[0]!.price).toBe(10000n);
    expect(paid(fit)).toBeLessThanOrEqual(500000n); expect(paid(fit)).toBeGreaterThan(500000n - 600n);
  });

  it("fitBudget refuses a plan stored with two rows of one number rather than doubling one", async () => {
    const s = await setUp([row(1, { price: "100000", priceFrom: "estimate", dependsOn: [] }), row(1, { title: "Another", price: "200000", priceFrom: "estimate", dependsOn: [] })]);
    await db().updateTable("studio_plans").set({ budget_minor: "100000", budget_currency: "GBP" }).where("id", "=", s.id).execute();
    expect(await fitBudget({ planId: s.id }, { actor: s.actor })).toMatchObject({ ok: false, code: "dup-seq" });
  });
});

describe("a code row switched to Pantara AI (client 2026-11-30)", () => {
  // @spec client 2026-11-30 · "creation of the coin contract can be done via ai": row 10 of a meme coin plan, cut as a market job with no AI marking
  it("switches a contract row with no AI marking, marks it as code, and still refuses its security audit", async () => {
    const s = await setUp([row(1, { title: "Creation of the coin contract", fieldId: "PR", typeCode: null }), row(2, { title: "Security audit of the contracts", fieldId: "SC", typeCode: null })]);
    shows(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: s.actor }));
    expect((await s.stored())[0]).toMatchObject({ by: "ai", ai: { kind: "code", what: null } });
    expect(await setBy({ planId: s.id, seq: 2, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai" });
  });
});

describe("a row stored with no Pantara AI card (live 2026-12-12)", () => {
  it("names a piece Pantara AI makes: it can be switched to Pantara AI, and keeps the kind the rules give it; a generic or hands-on title cannot", async () => {
    // @spec client call 2026-12-07 · completion checks for posts: launch-week posts added before #85 could never be made
    const s = await setUp([row(1, { title: "Launch-week social posts: LinkedIn, X and Instagram", scope: "Two LinkedIn posts, one X post and one Instagram post" }), row(2), row(3, { title: "Launch event at the venue", fieldId: "GR" })]);
    const rows = await s.stored();
    expect(aiRowOf(rows, 1)?.ai).toMatchObject({ kind: "social content", mode: "full" });
    expect(aiRowOf(rows, 2)?.ai).toBeNull();
    expect(aiRowOf(rows, 3)?.ai).toBeNull();
    expect(await setBy({ planId: s.id, seq: 1, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[0]).toMatchObject({ by: "ai", ai: { kind: "social content" } });
    expect(await setBy({ planId: s.id, seq: 2, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai" });
    expect(await setBy({ planId: s.id, seq: 3, by: "ai" }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-ai" });
  });
});
