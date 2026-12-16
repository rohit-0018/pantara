// After the first cut the Studio works on the plan it made (client call 2026-11-13): Pantara AI's rows are run from the conversation, a change
// edits the plan on the canvas instead of cutting another, a row Pantara AI cannot make is said so before any card, and the floor never re-cuts.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { confirmProposal, proposalsOf } from "@/core/agent/proposals";
import type { Part } from "@/core/agent/turns";
import { FEE_LINE } from "@/core/engine/converse";
import { TAKE_RATE_RULE } from "@/core/money";
import { RAISE_FEE_LINE } from "../loop";
import { runTurn, systemFor, AFTER_CUT, MIXED_LINE, PIECE_LINE, TOGETHER_LINE, FILES_LINE, BRIEF_LINE, FIND_LINE, REPEAT_LINE, PRICE_ASK, reCut, AUDIENCE, STILL_ASKED, piecesIn, type TurnEvent } from "../loop";
import { actOf, specs } from "../catalogue";
import { partsAfter } from "../cards";
import { say } from "../acts/say";
import { workWords, WORKING_LINES } from "../ui/steps";
import { planWeeks, sizedWeeks, aiMinutes, planCost } from "@/modules/studio/board";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

const AI = { kind: "brand identity", what: "Brand guide with palette and type", aiHours: 3, marketWeeks: 2 };
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job ${seq}`, fieldId: "GN", typeCode: null, price: "50000", currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: [], phase: "build", ...o });
const ROWS = [row(1, { title: "Brand identity for the cafe", fieldId: "DS", ai: AI, by: "market" }), row(2, { title: "Kitchen fit-out", fieldId: "CT" }), row(3, { title: "Online shop with checkout", fieldId: "FE", ai: { kind: "website preview", what: null, aiHours: null, marketWeeks: null } })];

async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify(ROWS) }).execute();
  const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at).toISOString();
  const rows = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { seq: number; title: string; by?: string }[];
  const turn = async (message: string) => {
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const events: TurnEvent[] = [];
    const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [planId], emit: (e) => events.push(e) });
    return { ...r, threadId: s.threadId, events };
  };
  return { actor, co, planId, at, rows, turn };
}
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; },
  async work() { return { outcome: "answered", title: "Brand guide", body: "A guide.", svg: null, sources: [] }; } });
const proposal = (parts: Part[]) => parts.find((p): p is Extract<Part, { type: "proposal" }> => p.type === "proposal");

describe("before the first cut: questions sized to the goal (owner 2026-11-23)", () => {
  it("the prompt sizes questions to the goal and the member, and puts every stated requirement in the rows", () => {
    expect(systemFor({ companyName: "Bean" } as Parameters<typeof systemFor>[0], [])).toContain(AUDIENCE);
    expect(AUDIENCE).toMatch(/as many questions as this goal needs/);
    expect(AFTER_CUT).toMatch(/Every requirement the member states[\s\S]*call ask_member with exactly those first and stop: change nothing yet[\s\S]*studio_editRows[\s\S]*only then go on/);
  });
});

describe("after the first cut, with a model", () => {
  it("\"do job 1 with Pantara AI\": the plan says it can, the row is switched, and the free check runs at once: one card spends the credits", async () => {
    const s = await setUp();
    const said = "can you do job 1 with Pantara AI yourself?";
    let read = ""; const back: string[] = [];
    setEngineForTests(model(async (req) => {
      read = await req.call("studio_plan", { planId: s.planId });
      back.push(await req.call("studio_setBy", { planId: s.planId, seq: 1, by: "ai", intent: said }));
      req.onTool?.("studio_quoteAiWork");
      back.push(await req.call("studio_quoteAiWork", { planId: s.planId, seq: 1, intent: said }));
      back.push(await req.call("studio_quoteAiWork", { planId: s.planId, seq: 1, intent: said })); // the same piece again in the turn (live check 2026-11-28)
      return "Yes: confirm the free check and I will price it.";
    }));
    const r = await s.turn(said);
    const rows = JSON.parse(read.replace(/^<record>|<\/record>[\s\S]*$/g, "")).rows as { seq: number; pantaraAi: { mode: string; by: string } | null }[];
    expect(rows.map((x) => x.pantaraAi?.mode ?? null)).toEqual(["full", null, "preview"]);
    expect(back[0]).toMatch(/^Done: Row 1 is now made by Pantara AI/);
    // one tap (user 2026-11-25): the free check runs at once and the only card spends the checked credits, on the same row
    expect(proposal(r.parts)).toMatchObject({ act: "studio.runAiWork", title: expect.stringMatching(/^Pantara AI makes job 1 for \d+ credits?$/) });
    expect(r.events.some((e) => e.type === "status" && e.line === WORKING_LINES.ai)).toBe(true);
    const cards = await proposalsOf(r.threadId, s.actor);
    expect(cards.map((p) => p.act)).toEqual(["studio.runAiWork"]);
    expect(back[2]).toMatch(/already drawn this turn/); // one card per piece, never two
    expect(proposal(r.parts)).toMatchObject({ versions: { n: 3 } }); // a brand piece's card carries "How many versions?" (it was dropped on the way)
    const quote = await db().selectFrom("studio_ai_works").select(["id", "state"]).where("plan_id", "=", s.planId).where("seq", "=", 1).executeTakeFirstOrThrow();
    expect(cards[0]).toMatchObject({ state: "pending", input: { quoteId: quote.id } });
    expect(quote.state).toBe("quoted");
  });

  it("a website preview row needs no switch: its credits card is drawn at once", async () => {
    const s = await setUp();
    const said = "make the website preview with Pantara AI";
    setEngineForTests(model(async (req) => { await req.call("studio_quoteAiWork", { planId: s.planId, seq: 3, intent: said }); return "Here is the check."; }));
    expect(proposal((await s.turn(said)).parts)).toMatchObject({ act: "studio.runAiWork", title: expect.stringMatching(/^Pantara AI makes job 3 for/) });
  });

  it("\"can you do job 2?\" for a row Pantara AI cannot make: refused before any card, with the reason, and nothing is cut", async () => {
    const s = await setUp();
    const said = "can you do job 2 yourself?";
    let back = "", cut = "";
    setEngineForTests(model(async (req) => {
      cut = await req.call("studio_decompose", { objective: "Kitchen fit-out by Pantara AI", intent: said });
      back = await req.call("studio_quoteAiWork", { planId: s.planId, seq: 2, intent: said });
      return "No: Pantara AI cannot make the kitchen fit-out; it goes to the market.";
    }));
    const r = await s.turn(said);
    expect(cut).toMatch(/^Not cut: the member is asking about the plan already here/);
    expect(back).toMatch(/^Not done: Pantara AI cannot make job 2 \("Kitchen fit-out"\)/);
    expect(proposal(r.parts)).toBeUndefined();
    expect(await proposalsOf(r.threadId, s.actor)).toHaveLength(0);
    // a market row of Pantara AI's kind is switched first: the check says so instead of a card that fails on Confirm
    const s2 = await setUp();
    setEngineForTests(model(async (req) => { back = await req.call("studio_quoteAiWork", { planId: s2.planId, seq: 1, intent: "do job 1 yourself" }); return "x"; }));
    await s2.turn("do job 1 yourself");
    expect(back).toMatch(/set to the market: call studio_setBy/);
  });

  it("a change to the plan edits its rows; a studio_decompose for it is refused and no second plan is drawn", async () => {
    const s = await setUp();
    const said = "change job 2 to a kitchen and bar fit-out";
    let cut = "";
    setEngineForTests(model(async (req) => {
      cut = await req.call("studio_decompose", { objective: "Cafe with a kitchen and bar fit-out", intent: said });
      await req.call("studio_editRows", { planId: s.planId, at: await s.at(), set: [{ seq: 2, title: "Kitchen and bar fit-out" }], intent: said });
      return "Changed.";
    }));
    const r = await s.turn(said);
    expect(cut).toMatch(/^Not cut/);
    expect(r.parts.some((p) => p.type === "did" && p.ok && p.act === "studio_editRows")).toBe(true);
    expect((await s.rows()).find((x) => x.seq === 2)!.title).toBe("Kitchen and bar fit-out");
    expect((await proposalsOf(r.threadId, s.actor)).some((p) => p.act === "studio.decompose")).toBe(false);
    expect(await db().selectFrom("studio_plans").select("id").where("company_id", "=", s.co.id).execute()).toHaveLength(1);
  });

  // client chat 2026-12-07: profit and break-even with figures worked out in code, the plan's cost with Pantara's fee
  it("money_breakEven works out margin, sales and months to break even from the member's price and the plan's total with the fee", async () => {
    const s = await setUp();
    let read = "", bad = "", usd = "", noPlan = "";
    setEngineForTests(model(async (req) => {
      read = await req.call("money_breakEven", { currency: "GBP", price: "25", unitCost: "10", monthly: "200", unitsPerMonth: 50, planId: s.planId });
      bad = await req.call("money_breakEven", { currency: "GBP", price: "abc" });
      usd = await req.call("money_breakEven", { currency: "USD", price: "25", planId: s.planId });
      noPlan = await req.call("money_breakEven", { currency: "GBP", price: "25", planId: "not-a-plan" });
      return "ok";
    }));
    await s.turn("when do I break even if I sell coffee bags at £25?");
    const got = JSON.parse(read.replace(/^<record>|<\/record>[\s\S]*$/g, "").split("\n")[0]!);
    // rows 1-3 are market jobs at 500 each: 1,500 of work and 180 of fee
    expect(got).toMatchObject({ currency: "GBP", upfront: "1680.00", marginPerSale: "15.00", marginPct: 60, salesToBreakEven: 200, profitPerMonth: "550.00", monthsToBreakEven: 4 });
    expect(bad).toMatch(/price: give it as a plain amount/);
    // a plan with no cost in that currency, or an id that is no plan, is said, never read as costing nothing (review of PR #58)
    expect(usd).toMatch(/no cost in USD: its jobs are priced in GBP/); expect(noPlan).toMatch(/No plan of yours by that id/);
    expect(FEE_LINE).toContain("money_breakEven");
  });

  // @spec client chat 2026-12-07 (screenshot): "I have no figure for Pantara's fee", and £1,782 from adding Pantara AI's row in
  it("studio_plan gives each market job's fee, marks Pantara AI's rows as paid in credits, and totals the money in code", async () => {
    const s = await setUp();
    const piece = row(4, { title: "Online shop with checkout for the cafe", fieldId: "FE", ai: { kind: "website preview", what: null, aiHours: null, marketWeeks: null }, by: "ai" });
    await db().updateTable("studio_plans").set({ rows: JSON.stringify([...ROWS.slice(0, 1).map((r) => ({ ...r, by: "ai" })), ...ROWS.slice(1), piece, row(5, { currency: "USDC" }), row(6, { price: "0" })]) }).where("id", "=", s.planId).execute();
    let read = "";
    setEngineForTests(model(async (req) => { read = await req.call("studio_plan", { planId: s.planId }); return "Here is the sum."; }));
    await s.turn("what should I charge per order to earn the plan back?");
    const got = JSON.parse(read.replace(/^<record>|<\/record>[\s\S]*$/g, "")) as { rows: { seq: number; fee?: string; paidIn?: string; feeIfPaidOutside?: string; pantaraAi: { by: string } | null }[]; money: Record<string, unknown> };
    // a USDC job held in escrow has no fee on top (an unposted one says what it pays outside Pantara); a price of 0 is unpriced (review of PR #56)
    expect(got.rows.map((r) => [r.seq, r.fee ?? null, r.paidIn ?? null, r.feeIfPaidOutside ?? null])).toEqual([[1, null, "credits", null], [2, "60.00", null, null], [3, "60.00", null, null], [4, "60.00", null, null], [5, null, null, "60.00"], [6, null, null, null]]);
    // a piece Pantara AI makes is credits; a preview's build is posted to the market beside it, so it is money, on the board too (Checklist 28)
    expect(got.rows.find((r) => r.seq === 4)!.pantaraAi).toMatchObject({ mode: "preview", by: "market" });
    const gbp = { currency: "GBP", work: "1500.00", fee: "180.00", youPay: "1680.00", jobs: 3 }, usdc = { currency: "USDC", work: "500.00", fee: "0.00", youPay: "500.00", jobs: 1 };
    expect(got.money).toEqual({ all: [gbp, usdc], toPost: [gbp, usdc], unpriced: { all: 1, toPost: 1 }, aiRows: 1, feeRule: TAKE_RATE_RULE });
  });

  // review of PR #56: a raise is posted at its target, not its empty price, so it never reads as repriced
  it("a posted raise never reads as repriced, and pays no take rate", async () => {
    const s = await setUp(); const id = uuidv7();
    await db().insertInto("jobs").values({ id, code: `J-CP${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: s.co.id, title: "Seed round", field_id: "CP", price: 900000, currency: "GBP", state: "open", posted_at: new Date() }).execute();
    await db().updateTable("studio_plans").set({ rows: JSON.stringify([row(1, { title: "Seed round", fieldId: "CP", price: null, raise: "900000", postedJobId: id })]) }).where("id", "=", s.planId).execute();
    let read = "";
    setEngineForTests(model(async (req) => { read = await req.call("studio_plan", { planId: s.planId }); return "ok"; }));
    await s.turn("what does my raise cost?");
    const r = (JSON.parse(read.replace(/^<record>|<\/record>[\s\S]*$/g, "")) as { rows: Record<string, unknown>[] }).rows[0]!;
    expect(r.postedPrice).toBeUndefined(); expect(r.fee).toBeUndefined();
  });

  it("every Studio turn knows Pantara's fee and to take a plan's sums from studio_plan, never from adding prices", () => {
    const actor = { companyName: "Bean" } as Parameters<typeof systemFor>[0];
    for (const sys of [systemFor(actor, []), systemFor(actor, ["p"]), systemFor(actor, [], { id: "pr", code: "P-1", title: "Cafe" })]) expect(sys).toContain(FEE_LINE);
    // a job conversation has no studio_plan (JOB_SCOPE): it gets the rule alone (review of PR #56)
    const jobSys = systemFor(actor, [], null, { id: "j", code: "J-1", title: "Logo" });
    expect(jobSys).toContain(TAKE_RATE_RULE); expect(jobSys).not.toContain(FEE_LINE);
    // a raise pays its own flat fee, never the take rate (review of PR #56)
    for (const sys of [systemFor(actor, []), jobSys]) expect(sys).toContain(RAISE_FEE_LINE);
    expect(RAISE_FEE_LINE).toMatch(/flat .+ raise fee when it is posted .*never the take rate/);
    expect(FEE_LINE).toContain(TAKE_RATE_RULE);
    expect(FEE_LINE).toMatch(/Never say the fee is unknown/);
    expect(FEE_LINE).toMatch(/paidIn "credits".*leave its price out of every money figure/);
    expect(FEE_LINE).toMatch(/Never add row prices up yourself/);
  });

  it("new work in so many words may still be cut; the after-cut rules and the Pantara AI tools are offered once a plan exists", () => {
    expect(reCut(["p"], "start over with a new plan for a bakery")).toBe(false);
    expect(reCut(["p"], "make job 3 yourself")).toBe(true);
    expect(reCut([], "make job 3 yourself")).toBe(false);
    // @spec client chat 2026-12-02 (Kirill): a second business in the same conversation is new work; changes to this plan stay held
    expect(reCut(["p"], "Also, what's 15% of 80? And make me a plan for my bike repair shop in Leeds too")).toBe(false);
    expect(reCut(["p"], "make the plan cheaper")).toBe(true);
    expect(reCut(["p"], "add a job for a photographer")).toBe(true);
    const actor = { companyName: "Bean" } as Parameters<typeof systemFor>[0];
    expect(systemFor(actor, ["p"])).toContain(AFTER_CUT);
    expect(systemFor(actor, [])).not.toContain(AFTER_CUT);
    const names = specs().map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["studio_quoteAiWork", "studio_setBy", "studio_makePiece"]));
    // one piece is asked about and made, not cut; the questions that move a price come before a cut (client call 2026-11-21)
    expect(systemFor(actor, [])).toContain(PIECE_LINE);
    expect(systemFor(actor, [])).toContain(TOGETHER_LINE);
    expect(systemFor(actor, [])).toContain(FILES_LINE);
    expect(systemFor(actor, [], { id: "pr", code: "P-1", title: "Cafe" })).toContain(BRIEF_LINE); // short answers in every conversation, the project's too
    // a search is answered with what it found, never twice the same reply, and no word cap (live 2026-11-26)
    for (const line of [FIND_LINE, REPEAT_LINE]) { expect(systemFor(actor, ["p"])).toContain(line); expect(systemFor(actor, [], { id: "pr", code: "P-1", title: "Cafe" })).toContain(line); }
    expect(systemFor(actor, ["p"])).not.toMatch(/80 words/);
    // a project conversation has no studio_makePiece, so it is never told to call it (review 2026-11-24)
    expect(specs(true).map((t) => t.name)).not.toContain("studio_makePiece");
    expect(systemFor(actor, [], { id: "pr", code: "P-1", title: "Cafe" })).not.toContain(PIECE_LINE);
    expect(systemFor(actor, [])).toContain(PRICE_ASK);
    expect(systemFor(actor, [], null, null, "once")).toContain(PRICE_ASK);
    // @spec call notes 2026-11-29 · "irrelevant questions": a meme coin was asked which city; only questions that change a job or its price
    expect(PRICE_ASK).toMatch(/never the city for work done online \(a token, an app, a website, an online shop\)/);
    expect(systemFor(actor, [])).toMatch(/only a question whose answer changes a job or its price, never one asked for completeness/);
    expect(names).not.toContain("studio_runAiWork"); // drawn by the server after the check, from the check's own price
  });
});

describe("after the first cut, with no model (the floor)", () => {
  it("words about the plan are never cut into a second plan", async () => {
    const s = await setUp();
    const r = await s.turn("make job 3 with Pantara AI please");
    expect(proposal(r.parts)).toBeUndefined();
    expect(r.text).toMatch(/no second plan is cut/);
  });
});

describe("working words and times", () => {
  it("a task rotates its own verbs and is marked a task; a cut rotates others; nothing is one fixed word", () => {
    expect(workWords(WORKING_LINES.ai)).toMatchObject({ task: true, words: expect.arrayContaining([WORKING_LINES.ai, "Tinkering"]) });
    expect(workWords(WORKING_LINES.cut)).toMatchObject({ task: false, words: expect.arrayContaining(["Cogitating"]) });
    expect(workWords(null).words.length).toBeGreaterThan(3);
  });
  it("a priced job is sized by its price, an unpriced one by its phase, and a row Pantara AI makes adds minutes, not weeks", () => {
    expect(sizedWeeks("build", 50000n)).toBe(0.5); // £500: a few days
    expect(sizedWeeks("build", 1600000n)).toBe(8); // £16,000
    expect(sizedWeeks("ground", 20000n)).toBe(1);
    expect(sizedWeeks("build", 100000000n)).toBe(12);
    expect(sizedWeeks("verify", null)).toBe(1);
    const rows = [{ seq: 1, dependsOn: [], phase: "build", price: 400000n, by: "ai" as const, ai: { marketWeeks: 3 } }, { seq: 2, dependsOn: [1], phase: "build", price: 400000n }];
    expect(planWeeks({ rows, estimate: {} })).toEqual({ weeks: 2, rough: true, market: 5 }); // market: what the head strikes through (client call 2026-11-21)
    expect(planWeeks({ rows: [{ ...rows[0]!, by: "market" as const }, rows[1]!], estimate: {} })).toEqual({ weeks: 5, rough: true, market: 5 }); // the cut's 3 market weeks, then 2
    expect(aiMinutes("full")).toBeLessThan(10);
  });
  it("a row Pantara AI makes is paid in credits, never added to the plan's money; capital stays out too (client call 2026-11-21)", () => {
    const row = (price: bigint | null, extra: object = {}) => ({ fieldId: "PR", currency: "GBP", price, ...extra });
    const rows = [row(100000n), row(50000n, { by: "ai" as const, ai: { kind: "logo concept" } }), row(900000n, { fieldId: "CP" }), row(20000n, { currency: "USD" }), row(30000n, { by: "ai" as const })];
    expect(planCost(rows, 5)).toEqual({ cost: { GBP: 130000n, USD: 20000n }, credits: 5, aiRows: 1 }); // `by: "ai"` without an AI marking is still a market row
    expect(planCost(rows).credits).toBeNull(); // no price per piece known: no credits figure
    expect(planCost([row(100000n)], 5).credits).toBeNull();
  });
  it("a quoted row counts its own quote, as its card says it; the rest the price per piece (live Studio test 2026-11-30: card 10, board up to 25)", () => {
    const ai = (seq: number) => ({ seq, fieldId: "DS", currency: "GBP", price: null, by: "ai" as const, ai: { kind: "logo concept" } });
    expect(planCost([ai(1), ai(2)], 25, { 1: 10 }).credits).toBe(35);
    expect(planCost([ai(1)], undefined, { 1: 10 }).credits).toBe(10); // the quote alone is enough
    expect(planCost([ai(1), ai(2)], undefined, { 1: 10 }).credits).toBeNull(); // one row still unknown: no figure
  });
});

describe("a break-down after answered questions (user 2026-11-26; review of #39)", () => {
  it("starts by itself only in the reply to the member's answers, never on a first ask or a template, and no words follow it", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const cutAt = async (history: { role: "member" | "assistant"; body: string }[], message: string, template?: string) => {
      const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string };
      setEngineForTests(model(async (req) => { await req.call("studio_decompose", { objective: "Open a cafe in Leeds with a small kitchen", intent: message }); return "I've drawn up the plan as a card."; }));
      const r = await runTurn({ actor, threadId: s.threadId, message, history, planIds: [], emit: () => {}, ...(template && { template }) });
      return r.parts;
    };
    const answered = await cutAt([{ role: "member", body: "Open a cafe in Leeds" }, { role: "assistant", body: "Asked: What is your budget?" }], "About £40,000");
    expect(proposal(answered)).toMatchObject({ act: "studio.decompose", auto: true });
    expect(answered.some((x) => x.type === "text" && /drawn up the plan/.test(x.text))).toBe(false);
    expect(proposal(await cutAt([], "Open a cafe in Leeds with a small kitchen and a budget of £40,000"))?.auto).toBeUndefined();
    expect(proposal(await cutAt([{ role: "assistant", body: "Asked: What is your budget?" }], "About £40,000", "Cafe"))?.auto).toBeUndefined();
  });
});

describe("several pieces asked for in one message (owner 2026-12-03)", () => {
  it("a logo and a website both start in the same turn, and the prompt says to never promise one \"then\" the other", async () => {
    // @spec owner 2026-12-03 · "a nice logo and a 3D detailed website": only the logo started, the site waited to be asked again
    const s = await setUp();
    expect(systemFor(s.actor, [])).toContain(MIXED_LINE);
    expect(MIXED_LINE).toMatch(/several pieces are several studio_makePiece calls in that turn/);
    const back: string[] = []; const said = "Make a nice logo and a detailed website for Mia's Car Zone";
    setEngineForTests(model(async (req) => {
      back.push(await req.call("studio_makePiece", { title: "Mia's Car Zone logo", what: "A logo", scope: "Black and gold", intent: said }));
      back.push(await req.call("studio_makePiece", { title: "Mia's Car Zone website", what: "A car showroom website", scope: "Cars, specs, test drives", intent: said }));
      return "Both are on their way.";
    }));
    const t = await s.turn(said);
    expect(back).toEqual([expect.stringMatching(/^Done: Saved "Mia's Car Zone logo"/), expect.stringMatching(/^Done: Saved "Mia's Car Zone website"/)]);
    const plans = await db().selectFrom("studio_plans").select(["id", "objective"]).where("company_id", "=", s.co.id).where("path", "=", "piece").execute();
    expect(plans.map((p) => p.objective).sort()).toEqual(["Mia's Car Zone logo", "Mia's Car Zone website"]);
    const thread = await db().selectFrom("assistant_threads").select("plan_ids").where("id", "=", t.threadId).executeTakeFirstOrThrow();
    expect(thread.plan_ids).toEqual(expect.arrayContaining(plans.map((p) => p.id)));
  });

  // @spec owner 2026-12-03 · the model made the logo, said the site would follow, and stopped: the server gives it one more round
  it("a model that makes only the logo gets one more round, and makes the website in it", async () => {
    const s = await setUp(); const said = "Make a nice logo and a 3D website for Mia's Car Zone"; const asked: string[] = [];
    setEngineForTests(model(async (req) => {
      asked.push(req.message);
      if (asked.length === 1) { await req.call("studio_makePiece", { title: "Mia's Car Zone logo", what: "A logo", intent: said }); return "The logo is on its way; the website will follow."; }
      await req.call("studio_makePiece", { title: "Mia's Car Zone website", what: "A 3D showroom website", intent: said });
      return "The website is on its way too.";
    }));
    const t = await s.turn(said);
    expect(asked).toEqual([said, STILL_ASKED(["a website"])]);
    const plans = await db().selectFrom("studio_plans").select("objective").where("company_id", "=", s.co.id).where("path", "=", "piece").execute();
    expect(plans.map((p) => p.objective).sort()).toEqual(["Mia's Car Zone logo", "Mia's Car Zone website"]);
    expect(t.text).toMatch(/website is on its way too/);
  });

  // @spec QA 2026-12-14 · a job named "Landing page copy" repriced: its edit card, and no "the website isn't started yet" round after it
  it("no extra round when the turn is about one job whose title names a piece", async () => {
    const s = await setUp(); const asked: string[] = []; const jobId = uuidv7();
    await db().insertInto("jobs").values({ id: jobId, code: `J-LP${jobId.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: s.co.id, title: "Landing page copy", field_id: "GR", price: 40000n, currency: "GBP", state: "open", criteria: JSON.stringify([{ text: "Done" }]), posted_at: new Date() } as never).execute();
    const said = "change the price of my Landing page copy job to 500";
    let back = "";
    setEngineForTests(model(async (req) => { asked.push(req.message); back = await req.call("jobs_edit", { jobId, price: "500", intent: said }); return "Here is the change to confirm."; }));
    const t = await s.turn(said);
    expect(back).toMatch(/card is drawn/);
    expect(asked).toEqual([said]);
    expect(t.text).not.toMatch(/isn.t started/i);
  });

  // @spec QA 2026-12-14 review · a job's title drops only its own piece: a logo asked beside the edit still gets its round
  it("a job edit beside a piece asked for still gets the round for that piece, naming only it", async () => {
    const s = await setUp(); const asked: string[] = []; const jobId = uuidv7();
    await db().insertInto("jobs").values({ id: jobId, code: `J-LQ${jobId.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: s.co.id, title: "Landing page copy", field_id: "GR", price: 40000n, currency: "GBP", state: "open", criteria: JSON.stringify([{ text: "Done" }]), posted_at: new Date() } as never).execute();
    const said = "change the price of my Landing page copy job to 500 and also make me a logo";
    setEngineForTests(model(async (req) => { asked.push(req.message); if (asked.length === 1) await req.call("jobs_edit", { jobId, price: "500", intent: said }); return asked.length === 1 ? "Here is the change to confirm." : "The logo is on its way."; }));
    await s.turn(said);
    expect(asked).toEqual([said, STILL_ASKED(["a logo"])]);
  });

  it("no extra round when the turn waits on the member's answers, or when every asked piece started", async () => {
    const s = await setUp(); let calls = 0;
    setEngineForTests(model(async (req) => { calls++; await req.call("ask_member", { questions: [{ q: "Which cars?", options: ["New", "Pre-owned"] }] }); return "Pick from the choices."; }));
    await s.turn("Make a nice logo and a website for Mia's Car Zone");
    expect(calls).toBe(1);
    calls = 0; const said = "Make a logo and a website for Bean Cafe";
    setEngineForTests(model(async (req) => { calls++; await req.call("studio_makePiece", { title: "Bean Cafe logo", intent: said }); await req.call("studio_makePiece", { title: "Bean Cafe website", intent: said }); return "Both started."; }));
    await s.turn(said);
    expect(calls).toBe(1);
    expect(piecesIn("I want a logo and a 3D detailed website")).toEqual(["a website", "a logo"]);
    expect(piecesIn("plan the launch around our existing website")).toEqual([]);
    expect(piecesIn("Find me a logo designer for my bakery")).toEqual([]);
    // @spec QA 2026-12-10 #8 · what the member lacks is not a piece asked for: no red "not on its own" card under the cut
    expect(piecesIn("I want to start a small bookkeeping business in Manchester. I have no company, no business bank account and no website yet.")).toEqual([]);
    expect(piecesIn("We don't have a website yet")).toEqual([]);
    expect(piecesIn("I haven't got a logo, make me one and a website")).toEqual(["a website"]);
    expect(piecesIn("I'd like to have a website")).toEqual(["a website"]);
  });
});

describe("a piece asked for again with no card left (owner 2026-12-03)", () => {
  it("draws a fresh credits card instead of pointing at one above; a card still waiting is not drawn twice", async () => {
    const s = await setUp();
    const title = "Mia's Car Zone showroom website"; const said = "Make the Mia's Car Zone showroom website now";
    let back: string[] = [];
    setEngineForTests(model(async (req) => { back = [await req.call("studio_makePiece", { title, intent: said }), await req.call("studio_makePiece", { title, intent: said })]; return "Here it is."; }));
    const first = await s.turn(said);
    expect(proposal(first.parts)).toMatchObject({ act: "studio.runAiWork" });
    expect(back[1]).toMatch(/is already in this conversation with its card/); // the card just drawn is live: not drawn twice
    const h = shows(await say({ threadId: first.threadId, message: said }, { actor: s.actor })) as { history: { role: "member" | "assistant"; body: string }[] }; // the new words pass the card over
    const second = await runTurn({ actor: s.actor, threadId: first.threadId, message: said, history: h.history, planIds: [], emit: () => {} });
    expect(back[0]).toMatch(/^A card is drawn for the member: "Pantara AI makes job 1 for \d+ credits?"/);
    expect(proposal(second.parts)).toMatchObject({ act: "studio.runAiWork" });
    expect((await db().selectFrom("studio_plans").select("id").where("company_id", "=", s.co.id).where("path", "=", "piece").execute()).length).toBe(1); // the same piece, not a second one
    expect((await proposalsOf(first.threadId, s.actor)).filter((p) => p.state === "pending")).toHaveLength(1);
  });
});
