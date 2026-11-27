// Reply chips (design/29 §Reply chips): likely answers that fill the box; the price in one is the server's, from the plan's own estimate.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { intentHeard } from "@/core/agent/proposals";
import { decompose, savePlan } from "@/modules/studio/acts/plan";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { runTurn, systemFor } from "../loop";
import { answerMessage } from "../ask";
import { askOf, repliesOf, replyChips, specs } from "../catalogue";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
const passed = (person: string) => db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: person, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
const terms = { hold: "none", kinds: ["fiat"], upfrontPct: 0 } as const;
const job = (price: string) => ({ title: "A dashboard", description: "", fieldId: "FE", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: terms, visibility: "public" }) as const;

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

/** A company with a plan of two rows: 1 in Front End (three settled jobs there), 2 in Security & Audit (none, so thin). */
async function planned() {
  const me = await makePerson(); const co = await makeCompany(me.id); const hp = await makePerson(); const hc = await makeCompany(hp.id);
  await passed(me.id); await passed(hp.id);
  const actor = await actorFor(me.id, co.id, "owner"); const holder = await actorFor(hp.id, hc.id, "owner");
  const held: string[] = [];
  for (const price of ["100000", "200000", "300000"]) {
    const j = shows(await post(job(price), { actor })); held.push(j.jobId);
    await acceptNow({ jobId: j.jobId }, { actor: holder }); await deliver({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor });
  }
  const { planId } = shows(await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor }));
  await savePlan({ planId, rows: [{ seq: 1, title: "A staking dashboard", fieldId: "FE", typeCode: "FE.APP.SURFACE", price: null, currency: "GBP", criteria: ["Live"], dependsOn: [] }, { seq: 2, title: "Full review", fieldId: "SC", typeCode: "SEC.AUDIT.FULL", price: null, currency: "GBP", criteria: ["Report"], dependsOn: [1] }] }, { actor });
  const link = async (seq: number, postedJobId: string) => {
    const p = await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow();
    await db().updateTable("studio_plans").set({ rows: JSON.stringify((p.rows as { seq: number }[]).map((r) => r.seq === seq ? { ...r, postedJobId } : r)) }).where("id", "=", planId).execute();
  };
  return { actor, planId, held, link };
}

describe("suggest_replies", () => {
  it("keeps 2-4 distinct replies of at most 80 characters, and none when fewer than two are usable", () => {
    expect(repliesOf({ replies: ["  a  ", "b", "b", "c", "d", "e", "x".repeat(200)] })).toEqual(["a", "b", "c", "d"]);
    expect(repliesOf({ replies: ["x".repeat(200), "y"] })[0]).toHaveLength(80);
    expect(repliesOf({ replies: ["only one", " "] })).toEqual([]);
    expect(repliesOf({ replies: "nope" })).toEqual([]);
    // a member's own figure is theirs to pick; a job's price is still only the server's (user 2026-11-26)
    expect(repliesOf({ question: "Rent ceiling?", replies: ["Up to £3,000 a month", "Up to £60,000 a year", "Set job 2 to £500"] })).toEqual(["Up to £3,000 a month", "Up to £60,000 a year"]);
  });

  it("is offered in every kind of conversation", () => {
    for (const scope of [false, true, "job"] as const) expect(specs(scope).map((s) => s.name)).toContain("suggest_replies");
  });

  it("a price chip carries the plan's own figure, replaces the model's numbers, and is absent for a thin row", async () => {
    const { actor, planId } = await planned();
    const chips = await replyChips({ replies: ["Set job 1 to £9,999", "Leave it unpriced", "Ask me later"], planId, seq: 1 }, actor);
    expect(chips[0]).toBe("Set job 1 to £2,000 (what settled Front End work pays)");
    expect(chips.slice(1)).toEqual(["Leave it unpriced", "Ask me later"]);
    expect(await replyChips({ replies: ["Set job 2 to £500", "Leave it unpriced", "Ask me later"], planId, seq: 2 }, actor)).toEqual(["Leave it unpriced", "Ask me later"]);
    expect(await replyChips({ replies: ["Set job 1 to £500", "Leave it unpriced"], planId: "not-an-id", seq: 1 }, actor)).toEqual([]); // under two left, and no server chip
    expect(await replyChips({ replies: ["Keep job 1 unpriced", "Within 2 weeks", "650", "1,000"], planId, seq: "1" }, actor)).toEqual(["Set job 1 to £2,000 (what settled Front End work pays)", "Keep job 1 unpriced", "Within 2 weeks"]);
    expect(await replyChips({ replies: ["Keep job 1 unpriced", "Within 2 weeks", "Set it to £650"] }, actor)).toEqual(["Keep job 1 unpriced", "Within 2 weeks"]); // no price from the model, plan row or not
  });

  it("a posted job gets the price chip only while it is open with no holder", async () => {
    const { actor, planId, held, link } = await planned();
    const open = shows(await post(job("50000"), { actor })).jobId;
    const ask = { replies: ["Keep the price", "Leave it"], planId, seq: 1 };
    await link(1, held[0]!);
    expect(await replyChips(ask, actor)).toEqual(["Keep the price", "Leave it"]);
    await link(1, open);
    expect((await replyChips(ask, actor))[0]).toMatch(/^Set job 1 to £2,000/);
  });

  it("is drawn beside the question while the generic next steps are not, and a sent fill passes the intent check", async () => {
    const { actor, planId } = await planned();
    const text = "What price should job 1 be?";
    setEngineForTests(model(async (req) => { await req.call("suggest_replies", { question: "What price should job 1 be?", replies: ["Set job 1 to £1", "Leave it"], planId, seq: 1 }); return text; }));
    const message = "let's update the price of the first job";
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [planId], emit: () => {} });
    const replies = r.parts.find((p) => p.type === "replies");
    expect(replies).toEqual({ type: "replies", items: ["Set job 1 to £2,000 (what settled Front End work pays)", "Leave it"], q: "What price should job 1 be?" });
    expect(r.parts.some((p) => p.type === "chips")).toBe(false);
    expect(r.parts.some((p) => p.type === "tool" && p.name === "suggest_replies")).toBe(false);
    const sent = (replies as { items: string[] }).items[0]!;
    expect(intentHeard(sent, [message, sent])).toBe(true);
  });
});

describe("ask_member multi", () => {
  it("keeps the multi flag only where the model set it, and the answers join into one message", () => {
    const qs = askOf({ questions: [{ q: "What features?", options: ["One-on-one calls", "Group calls", "Screen recording"], multi: true }, { q: "Platform?", options: ["Web app", "iOS"], multi: false }, { q: "Budget?", options: ["Low", "High"] }] });
    expect(qs.map((x) => x.multi)).toEqual([true, undefined, undefined]);
    expect(answerMessage(qs, { 0: ["Screen recording", "One-on-one calls", "Group calls"], 1: ["Web app"], 2: ["Low"] })).toBe("What features?\nOne-on-one calls, Group calls, Screen recording\n\nPlatform?\nWeb app\n\nBudget?\nLow");
    // an answer typed in a question's Other box goes with it, after its picks (client call 2026-11-04)
    expect(answerMessage(qs, { 0: ["Group calls"], 1: [], 2: ["Low"] }, { 0: " Whiteboard ", 1: "Android" })).toBe("What features?\nGroup calls, Whiteboard\n\nPlatform?\nAndroid\n\nBudget?\nLow");
  });

  it("contradicting picks draw one reply per option and no cut; combinable picks join as before", async () => {
    const { actor } = await planned();
    expect(systemFor(actor, [])).toMatch(/contradict each other[\s\S]*do not call studio_decompose this turn/);
    setEngineForTests(model(async (req) => { await req.call("suggest_replies", { replies: ["Use React", "Use Angular"] }); return "React and Angular are both frameworks for the same front end, so pick one."; }));
    const message = "Which framework? React, Angular; Budget? Low";
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} });
    expect(r.parts.find((p) => p.type === "replies")).toEqual({ type: "replies", items: ["Use React", "Use Angular"] });
    expect(r.parts.some((p) => p.type === "proposal")).toBe(false);
    expect(answerMessage([{ q: "Stack?", options: ["React", "TypeScript"], multi: true }, { q: "Framework?", options: ["React", "Angular", "Vue"] }], { 0: ["TypeScript", "React"], 1: ["Angular"] })).toBe("Stack?\nReact, TypeScript\n\nFramework?\nAngular");
  });
});
