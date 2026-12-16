// The board in the chat (design/29 §Board in the chat): one function draws the totals for the canvas and the thread; show_board draws
// pieces of the member's own plan; a plan change leaves a summary strip; an unposted edit can be put back, and not over a newer change.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fmt, takeRate } from "@/core/money";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { confirmProposal } from "@/core/agent/proposals";
import type { Part } from "@/core/agent/turns";
import { boardOf, chainWeeks, planWeeks } from "@/modules/studio/board";
import { planById } from "@/modules/studio/queries";
import { editRows } from "@/modules/studio/acts/plan";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { runTurn, type TurnEvent } from "../loop";
import { actOf, callTool, specs } from "../catalogue";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, {});
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function turn(actor: Awaited<ReturnType<typeof company>>["actor"], message: string) {
  const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  const events: TurnEvent[] = [];
  const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: (e) => events.push(e) });
  return { ...r, threadId: s.threadId };
}
const row = (seq: number, price: string | null, extra: object = {}) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price, currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: seq > 1 ? [1] : [], phase: "build", ...extra });
async function plan(co: { id: string }, p: { id: string }, rows: object[]) {
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Ship it", state: "draft", rows: JSON.stringify(rows) }).execute();
  return id;
}
const atOf = async (id: string) => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at).toISOString();
const priceOf = async (id: string, seq: number) => ((await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { seq: number; price: string | null }[]).find((r) => r.seq === seq)!.price;

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

describe("boardOf", () => {
  it("counts jobs, unpriced, posted, phases and references the way the canvas did", () => {
    const rows = [row(1, "100000"), row(2, null), row(3, "200000", { postedJobId: uuidv7(), dependsOn: [1] }), row(4, null, { phase: "ship", dependsOn: [2, 3] })].map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const b = boardOf({ id: "p", objective: "Ship it", state: "draft", updated_at: new Date(0), rows, estimate: { cost: { GBP: "300000" }, weeks: 6 } } as never, {}, {});
    expect(b).toMatchObject({ total: 4, posted: 1, ready: 1, cost: fmt(300000n + takeRate(100000n) + takeRate(200000n), "GBP"), weeks: 5, roughWeeks: true, unpriced: [2, 4] }); // the jobs' own weeks, not the stored estimate; a priced job is sized by its price (client call 2026-11-13): 0.5 + 3 + 1 along 1 → 2 → 4
    expect(b.phases).toEqual([{ phase: "ground", n: 0 }, { phase: "build", n: 3 }, { phase: "verify", n: 0 }, { phase: "ship", n: 1 }]);
    expect(b.bricks[3]!.after).toEqual([{ seq: 2, title: "Step 2" }, { seq: 3, title: "Step 3" }]);
    expect(b.bricks[0]!.unlocks.map((u) => u.seq)).toEqual([2, 3]);
  });

  it("a row Pantara AI makes leaves the money and the unpriced count, costs credits, and the market's time is kept to strike through (client call 2026-11-21)", () => {
    const ai = { kind: "logo concept", what: null, aiHours: null, marketWeeks: 3 };
    const rows = [row(1, "400000", { by: "ai", ai }), row(2, "400000", { dependsOn: [1] }), row(3, null, { by: "ai", ai, dependsOn: [] })].map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const b = boardOf({ id: "p", objective: "Ship it", state: "draft", updated_at: new Date(0), rows, estimate: { cost: { GBP: "800000" }, weeks: null } } as never, {}, {}, { raiser: true, premium: false, aiCredits: 3 });
    expect(b).toMatchObject({ cost: fmt(400000n + takeRate(400000n), "GBP"), credits: 6, weeks: 2, marketWeeks: 5, unpriced: [] }); // 3 market weeks then 2, against 2 with Pantara AI
  });

  it("a plan all made by Pantara AI keeps the market's weeks to strike through, and says how many rows go to credits when their price is not known yet", () => {
    const ai = { kind: "logo concept", what: null, aiHours: null, marketWeeks: 3 };
    const rows = [row(1, null, { by: "ai", ai, dependsOn: [] })];
    const b = boardOf({ id: "p", objective: "A logo", state: "draft", updated_at: new Date(0), rows, estimate: { cost: {}, weeks: null } } as never, {}, {});
    expect(b).toMatchObject({ cost: "", weeks: null, marketWeeks: 3, aiRows: 1, unpriced: [] });
    expect(b).not.toHaveProperty("credits");
  });

  it("every brick has a rough time: settled work's weeks, else its phase's default; with no settled total the plan's time is the longest chain, marked rough (client call 2026-11-04)", () => {
    const rows = [row(1, null, { phase: "ground" }), row(2, null, { dependsOn: [1] }), row(3, null, { phase: "verify", dependsOn: [2] }), row(4, null, { phase: "ship", dependsOn: [1] })].map((r) => ({ ...r, price: null }));
    const b = boardOf({ id: "p", objective: "Ship it", state: "draft", updated_at: new Date(0), rows, estimate: { cost: {}, weeks: null, priced: { 2: { weeks: 5 } } } } as never, {}, {});
    expect(b.bricks.map((x) => [x.weeks, x.weeksFrom])).toEqual([[2, "default"], [5, "settled"], [1, "default"], [1, "default"]]);
    expect(b).toMatchObject({ weeks: 8, roughWeeks: true }); // 2 + 5 + 1 along 1 → 2 → 3
    const all = boardOf({ id: "p", objective: "x", state: "draft", updated_at: new Date(0), rows, estimate: { cost: {}, weeks: 6, priced: { 1: { weeks: 2 }, 2: { weeks: 5 }, 3: { weeks: 1 }, 4: { weeks: 1 } } } } as never, {}, {});
    expect(all).toMatchObject({ weeks: 8 }); // every job settled: the same chain, and not rough
    expect(all).not.toHaveProperty("roughWeeks");
    expect(planWeeks({ rows: rows.map((r, i) => ({ ...r, weeks: i === 1 ? 2 : null })), estimate: { priced: { 2: { weeks: 5 } } } })).toEqual({ weeks: 5, rough: true, market: 5 }); // the member's 2 weeks replace the settled 5: 2 + 2 + 1
    expect(chainWeeks([{ seq: 1, dependsOn: [2], weeks: 1 }, { seq: 2, dependsOn: [1], weeks: 2 }])).toBe(3); // a loop ends instead of recursing
  });
});

describe("show_board", () => {
  it("refuses another company's plan and bad sections, and draws a board part for the member's own", async () => {
    const mine = await company(); const other = await company();
    const id = await plan(mine.co, mine.p, [row(1, "50000"), row(2, null)]);
    const ctx = (a: typeof mine) => ({ actor: a.actor, threadId: uuidv7(), memberSaid: [] });
    const theirs = await callTool("show_board", { planId: id, sections: ["bricks"] }, ctx(other));
    expect(theirs).toMatchObject({ kind: "read", result: { thin: true } });
    expect((theirs as { result: { board?: unknown } }).result.board).toBeUndefined();
    const bad = await callTool("show_board", { planId: id, sections: ["everything"] }, ctx(mine));
    expect((bad as { result: { board?: unknown } }).result.board).toBeUndefined();
    const ok = await callTool("show_board", { planId: id, sections: ["unpriced", "bricks"], seqs: [2] }, ctx(mine)) as { result: { board: { sections: string[]; board: { unpriced: number[]; bricks: { seq: number }[] } } } };
    expect(ok.result.board.sections).toEqual(["unpriced", "bricks"]);
    expect(ok.result.board.board.unpriced).toEqual([2]);
    expect(ok.result.board.board.bricks.map((b) => b.seq)).toEqual([2]);
  });

  it("'show me the bricks' on an eight-row plan is a board part with all eight, not text", async () => {
    const { p, co, actor } = await company();
    const id = await plan(co, p, Array.from({ length: 8 }, (_, i) => row(i + 1, "50000")));
    setEngineForTests(model(async (req) => { await req.call("show_board", { planId: id, sections: ["bricks"] }); return "Here are the bricks."; }));
    const r = await turn(actor, "show me the bricks");
    const part = r.parts.find((x) => x.type === "board") as Extract<Part, { type: "board" }>;
    expect(part.sections).toEqual(["bricks"]);
    expect(part.board.bricks).toHaveLength(8);
    expect(part.board.cost).toBe((await planById(id, co.id).then((x) => boardOf(x!, {}, {}))).cost);
  });
});

describe("after a plan edit", () => {
  const said = "make job 1 cost 100 and rename job 2";
  const edit = (id: string, set: object[]) => model(async (req) => { await req.call("studio_editRows", { planId: id, at: await atOf(id), set, intent: said }); return "Saved."; });

  it("leaves a compact summary strip that matches the stored plan", async () => {
    const { p, co, actor } = await company();
    const id = await plan(co, p, [row(1, "50000"), row(2, null)]);
    setEngineForTests(edit(id, [{ seq: 1, price: "100" }]));
    const r = await turn(actor, said);
    const strip = r.parts.find((x) => x.type === "board") as Extract<Part, { type: "board" }>;
    expect(strip).toMatchObject({ compact: true, sections: ["summary"], board: { total: 2, bricks: [] } });
    expect(strip.board.unpriced.length).toBe(boardOf((await planById(id, co.id))!, {}, {}).unpriced.length);
  });

  it("undo puts the rows back; a plan changed since refuses it and writes nothing", async () => {
    const { p, co, actor } = await company();
    const id = await plan(co, p, [row(1, "50000"), row(2, "70000")]);
    setEngineForTests(edit(id, [{ seq: 1, price: "100", title: "Renamed" }]));
    const r = await turn(actor, said);
    const did = r.parts.find((x) => x.type === "did" && x.undo) as Extract<Part, { type: "did" }>;
    expect(did.undo).toBeTruthy();
    expect(await priceOf(id, 1)).toBe("10000");
    expect((await confirmProposal(did.undo!, actor, actOf)).ok).toBe(true);
    expect(await priceOf(id, 1)).toBe("50000");
    const title = (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { title: string }[];
    expect(title[0]!.title).toBe("Step 1");

    setEngineForTests(edit(id, [{ seq: 2, price: "200" }]));
    const r2 = await turn(actor, said);
    const undo2 = (r2.parts.find((x) => x.type === "did" && x.undo) as Extract<Part, { type: "did" }>).undo!;
    await db().updateTable("studio_plans").set({ updated_at: new Date(Date.now() + 5000) }).where("id", "=", id).execute(); // someone changed the plan since
    expect(await confirmProposal(undo2, actor, actOf)).toMatchObject({ ok: false, code: "stale" });
    expect(await priceOf(id, 2)).toBe("20000");
  });

  it("the post card carries the rows about to go live as bricks", async () => {
    const { p, co, actor } = await company();
    const id = await plan(co, p, [row(1, "50000", { dependsOn: [] })]);
    setEngineForTests(edit(id, [{ seq: 1, title: "Build it now" }]));
    const r = await turn(actor, said);
    const card = r.parts.find((x) => x.type === "proposal") as Extract<Part, { type: "proposal" }>;
    expect(card.bricks?.map((b) => b.seq)).toEqual([1]);
  });
});

async function settledFe(p: { id: string }, actor: Awaited<ReturnType<typeof company>>["actor"]) {
    const hp = await makePerson(); const hc = await makeCompany(hp.id, {});
    for (const person of [hp.id, p.id]) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: person, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const holder = await actorFor(hp.id, hc.id, "owner");
    for (const price of ["100000", "200000", "300000"]) {
      const j = shows(await post({ title: "A dashboard", description: "", fieldId: "FE", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
      await acceptNow({ jobId: j.jobId }, { actor: holder }); await deliver({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor });
    }
}

describe("Undo writes exactly the old values", () => {
  const storedRow = async (id: string, seq: number) => ((await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as Record<string, unknown>[]).find((r) => r.seq === seq)!;

  it("a field change is put back with its type and its gap flag", async () => {
    const { p, co, actor } = await company();
    const id = await plan(co, p, [row(1, "50000", { gap: true, dependsOn: [] })]);
    const out = shows(await editRows({ planId: id, at: await atOf(id), set: [{ seq: 1, fieldId: "FE" }] }, { actor })) as { at: string; before: object[] };
    expect(out.before[0]).toMatchObject({ seq: 1, fieldId: "PR", typeCode: null, gap: true });
    expect((await storedRow(id, 1)).gap).toBeUndefined();
    await editRows({ planId: id, at: out.at, __exact: true, set: out.before as never }, { actor });
    expect(await storedRow(id, 1)).toMatchObject({ fieldId: "PR", gap: true });
  });

  it("a price that was empty stays empty on Undo even where settled work could suggest one", async () => {
    const { p, co, actor } = await company();
    await settledFe(p, actor);
    const id = await plan(co, p, [row(1, null, { fieldId: "FE", dependsOn: [] })]);
    const out = shows(await editRows({ planId: id, at: await atOf(id), set: [{ seq: 1, price: "100" }] }, { actor })) as { at: string; before: object[] };
    expect(out.before[0]).toMatchObject({ seq: 1, price: null });
    const control = shows(await editRows({ planId: id, at: out.at, set: [{ seq: 1, price: null }] }, { actor })) as { at: string };
    expect(await priceOf(id, 1)).not.toBeNull(); // an ordinary save takes the suggestion
    await editRows({ planId: id, at: control.at, __exact: true, set: [{ seq: 1, price: null }] }, { actor });
    expect(await priceOf(id, 1)).toBeNull();
  });

  it("a price of 0 is put back as 0, not as no price", async () => {
    const { co, p, actor } = await company();
    const id = await plan(co, p, [row(1, "0", { dependsOn: [] })]);
    const out = shows(await editRows({ planId: id, at: await atOf(id), set: [{ seq: 1, price: "100" }] }, { actor })) as { at: string; before: object[] };
    expect(out.before[0]).toMatchObject({ seq: 1, price: "0.00" });
    const back = shows(await editRows({ planId: id, at: out.at, __exact: true, set: out.before as never }, { actor })) as { at: string };
    expect(await priceOf(id, 1)).toBe("0");
    expect(await editRows({ planId: id, at: back.at, set: [{ seq: 1, price: "0" }] }, { actor })).toMatchObject({ ok: false, code: "bad-price" }); // typed by a member, 0 is still no price
  });

  it("a gap flag sent without __exact changes nothing", async () => {
    const { co, p, actor } = await company();
    const id = await plan(co, p, [row(1, "50000", { dependsOn: [] })]);
    await editRows({ planId: id, at: await atOf(id), set: [{ seq: 1, gap: true, title: "Step one" }] }, { actor });
    expect(await storedRow(id, 1)).toMatchObject({ title: "Step one" });
    expect((await storedRow(id, 1)).gap).toBeUndefined();
  });

  it("a model-supplied __exact is not in its tool schema and is ignored", async () => {
    const { p, co, actor } = await company();
    expect(JSON.stringify(specs().find((t) => t.name === "studio_editRows")!.input_schema)).not.toContain("__exact");
    await settledFe(p, actor);
    const id = await plan(co, p, [row(1, "50000", { fieldId: "FE", dependsOn: [] })]);
    const said = "clear the price on job 1";
    const c = await callTool("studio_editRows", { planId: id, at: await atOf(id), set: [{ seq: 1, price: null }], __exact: true, intent: said }, { actor, threadId: uuidv7(), memberSaid: [said] });
    expect(c).toMatchObject({ kind: "did", outcome: { ok: true } });
    expect(await priceOf(id, 1)).not.toBeNull();
  });
});
