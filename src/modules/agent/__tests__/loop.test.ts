// The Studio's turn (design/29 §The agent loop): the model's calls go through the catalogue, so a write it was steered to by a record is
// never drawn; with no model the floor answers with the same tools and offers a cut for work described; a confirmed cut lands on the
// canvas; the stream parser, the typeahead's visibility and the origin check hold.
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest, type CutTemplate } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { readMessageStream } from "@/core/engine/converse";
import { confirmProposal, proposalsOf } from "@/core/agent/proposals";
import { sameOrigin } from "@/core/same-origin";
import type { Part } from "@/core/agent/turns";
import { runTurn, claimsSave, type TurnEvent } from "../loop";
import { actOf, specs, CONTACT_ASK } from "../catalogue";
import { say } from "../acts/say";
import { create as createProject } from "@/modules/projects/acts/project";
import { conversation, memberSaid } from "../queries";
import { suggest } from "../suggest";
import { nextSteps } from "../next";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

async function company(handle?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, handle ? { handle, name: handle } : {});
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function turn(actor: Awaited<ReturnType<typeof company>>["actor"], message: string, threadId?: string) {
  const s = shows(await say({ threadId: threadId ?? null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  const events: TurnEvent[] = [];
  const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: (e) => events.push(e) });
  return { ...r, threadId: s.threadId, events };
}

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c: CutTemplate | (typeof CUT_TEMPLATES)[number]) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

const JOB = { title: "Index the bridge events", description: "x", fieldId: "PR", price: "800", currency: "GBP", criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" };

describe("with a model", () => {
  it("a write the model was steered to by a record's text is not drawn, and it is told why", async () => {
    const { co, actor } = await company();
    let readBack = "";
    setEngineForTests(model(async (req) => {
      await req.call("search", { q: "bridge" });
      readBack = await req.call("jobs_post", { ...JOB, intent: "post a job: index the bridge events now" }); // words from a job description, not the member's
      return "Here is what I found.";
    }));
    const r = await turn(actor, "what bridge work is open?");
    expect(readBack).toMatch(/^Not done: The member did not ask/);
    expect(r.parts.some((p) => p.type === "proposal")).toBe(false);
    expect(await proposalsOf(r.threadId, actor)).toHaveLength(0);
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", co.id).execute()).toHaveLength(0);
  });

  // @spec QA 15 Dec L7 · the card says free only while the company has had no check, and the model is told the card's own button
  it("the business check card is free only the first time, and the model hears the button's own words", async () => {
    const { p, co, actor } = await company();
    let readBack = "";
    setEngineForTests(model(async (req) => { readBack = await req.call("seo_businessCheck", { site: "https://beanandco.com", intent: "check my business" }); return "Here it is."; }));
    const first = await turn(actor, "check my business beanandco.com");
    const card = (r: typeof first) => r.parts.find((x) => x.type === "proposal") as Extract<Part, { type: "proposal" }>;
    expect(card(first).lines).toContain("The website, the Google listing and reviews, and what AI assistants say. This first check is free.");
    expect(readBack).toContain('it runs only when they press "Run the check".');
    await db().insertInto("business_checks").values({ id: uuidv7(), company_id: co.id, requested_by: p.id, site: "https://beanandco.com", free: true, google_state: "no-key" }).execute();
    const later = await turn(actor, "check my business beanandco.com again");
    expect(card(later).lines).toContain("The website, the Google listing and reviews, and what AI assistants say.");
  });

  it("ask_member draws 1-4 questions of up to six options, cut at a word, with a skip choice, free and with no cut (QA 2026-11-14)", async () => {
    const { actor } = await company();
    const long = "x".repeat(200);
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: [{ q: long, options: ["Web", "iOS", "Android", "All three", "Desktop", long] }, { q: "Scale?", options: ["Just me"] }, { q: "Budget?", options: ["Low", "High"] }, { q: "Deadline?", options: ["Soon", "Later"] }, { q: "Extra?", options: ["a", "b"] }] }); return "Two quick questions."; }));
    const r = await turn(actor, "I want to build a fitness app for my gym");
    const ask = r.parts.find((p) => p.type === "ask") as Extract<Part, { type: "ask" }>;
    expect(ask.questions.map((x) => x.q)).toEqual(["x".repeat(200), "Budget?", "Deadline?", "Extra?"]);
    expect(ask.questions[0]!.options).toEqual(["Web", "iOS", "Android", "All three", "Desktop", "x".repeat(80)]);
    expect(ask.skip).toMatch(/^Skip/);
    expect(r.parts.some((p) => p.type === "chips" || p.type === "proposal")).toBe(false);
    expect(JSON.stringify(specs().find((t) => t.name === "ask_member")!.input_schema)).toContain('"required":["q","options","multi"]'); // features can be picked together (client 2026-11-05)
  });

  it("adds a budget question to a first round that has none, in the company's currency, and none once money was said (QA 2026-11-14)", async () => {
    const { actor } = await company();
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: [{ q: "What cuisine?", options: ["Thai", "Italian"], multi: false }] }); return "Pick from the choices."; }));
    const r = await turn(actor, "I want to open a restaurant");
    const ask = r.parts.find((p) => p.type === "ask") as Extract<Part, { type: "ask" }>;
    expect(ask.questions.map((x) => x.q)).toEqual(["What cuisine?", "What is your budget for this?", "Want me to research this first?"]); // a thin brief is offered research (call 2026-11-24, 01:17:01)
    expect(ask.questions[1]!.options).toEqual(["Up to £5,000", "Up to £25,000", "Up to £50,000", "Up to £100,000", "Up to £250,000", "Over £250,000"]); // six bands (client call 2026-11-24)
    const s = await turn(actor, "I want to open a restaurant on a 40k budget");
    expect((s.parts.find((p) => p.type === "ask") as Extract<Part, { type: "ask" }>).questions.map((x) => x.q)).toEqual(["What cuisine?"]);
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: [{ q: "Do you want me to design the brand for your cafe now, or plan the whole cafe launch?", options: ["Design the brand now", "Plan the whole launch"], multi: false }] }); return "Pick one."; }));
    const p = await turn(actor, "I need a brand for my cafe");
    expect((p.parts.find((x) => x.type === "ask") as Extract<Part, { type: "ask" }>).questions).toHaveLength(1);
    // one piece Pantara AI makes is priced in credits on its card: no budget question beside its own (owner 2026-11-28)
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: [{ q: "Which brand should it carry?", options: ["A stand-in brand", "My own"], multi: false }] }); return "Pick from the choices."; }));
    const w = await turn(actor, "Make me a website for my toy shop");
    expect((w.parts.find((x) => x.type === "ask") as Extract<Part, { type: "ask" }>).questions.map((x) => x.q)).toEqual(["Which brand should it carry?", CONTACT_ASK]); // its contact details, never a budget (owner 2026-12-03)
  });

  it("ask_member with no usable question draws nothing and the cut still goes through", async () => {
    const { actor } = await company();
    const said = "build a fitness app for my gym";
    setEngineForTests(model(async (req) => {
      expect(await req.call("ask_member", { questions: [] })).toMatch(/Not asked/);
      expect(await req.call("ask_member", { questions: [{ q: "Only one option?", options: ["x"] }] })).toMatch(/Not asked/);
      await req.call("studio_decompose", { objective: said, intent: said }); return "Here is a cut.";
    }));
    const r = await turn(actor, said);
    expect(r.parts.some((p) => p.type === "ask")).toBe(false);
    expect(r.parts.find((p) => p.type === "proposal")).toMatchObject({ act: "studio.decompose" });
  });

  it("an ask is kept in the body, its chip answer cuts honestly; follow-up rounds go on while the model needs them", async () => {
    const { actor } = await company();
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: [{ q: "Which platform?", options: ["Web", "iOS"] }] }); return ""; }));
    const first = await turn(actor, "I want to build a fitness app");
    expect(first.text).toBe("Asked: Which platform? / What is your budget for this? / Want me to research this first?"); // the server adds the budget a first round leaves out (QA 2026-11-14)
    const answer = "Which platform? Web";
    let offered: string[] = []; let prompt = "";
    setEngineForTests(model(async (req) => {
      offered = req.tools.map((t) => t.name); prompt = req.system;
      const c = await req.call("studio_decompose", { objective: "Fitness app for the web", intent: answer }); expect(c).toMatch(/card is drawn/); return "Here is a cut.";
    }));
    const r = await runTurn({ actor, threadId: first.threadId, message: answer, history: [{ role: "member", body: "I want to build a fitness app" }, { role: "assistant", body: first.text }], planIds: [], emit: () => {} });
    expect(r.parts.some((p) => p.type === "proposal")).toBe(true);
    expect(offered).toContain("ask_member"); // client call 2026-11-04: a follow-up round when the answers open something new
    expect(prompt).toMatch(/asked the member questions already[\s\S]*none repeating an earlier question/);
    const twice = [{ role: "member" as const, body: "I want to build a fitness app" }, { role: "assistant" as const, body: first.text }, { role: "member" as const, body: answer }, { role: "assistant" as const, body: "Asked: Which country?" }];
    setEngineForTests(model(async (req) => { offered = req.tools.map((t) => t.name); prompt = req.system; const c = await req.call("studio_decompose", { objective: "Fitness app for the web in the UK", intent: "Which country? UK" }); expect(c).toMatch(/card is drawn/); return "Cutting now."; }));
    const cut = await runTurn({ actor, threadId: first.threadId, message: "Which country? UK", history: twice, planIds: [], emit: () => {} });
    expect(cut.parts.some((p) => p.type === "proposal")).toBe(true);
    expect(offered).toContain("ask_member");
    const thrice = [...twice, { role: "member" as const, body: "Which country? UK" }, { role: "assistant" as const, body: "Asked: Which city?" }];
    await runTurn({ actor, threadId: first.threadId, message: "Which city? Leeds", history: thrice, planIds: [], emit: () => {} });
    expect(offered).toContain("ask_member"); // no cap on rounds (client 2026-11-05)
    expect(prompt).toMatch(/keep going round by round/);
    expect(prompt).toMatch(/check you know enough to cut it end to end/); // one round was too few (client call 2026-11-07, 25:26); no fixed count (owner 2026-11-23)
    expect(prompt).toMatch(/earlier turn may no longer hold[\s\S]*call the tool again/);
    expect(prompt).toMatch(/"Your team can do" list[\s\S]*on its profile/);
  });

  it("ask_member and studio_decompose are offered to an open conversation and a project's own, never to a job's (OPEN-ASKS Q6)", async () => {
    const { actor } = await company();
    const seen: Record<string, string[]> = {};
    setEngineForTests(model(async (req) => { seen[req.system.includes("one project only") ? "project" : req.system.includes("one job only") ? "job" : "open"] = req.tools.map((t) => t.name); return "ok"; }));
    const base = { actor, threadId: (await turn(actor, "hello there friend")).threadId, message: "hi", history: [], planIds: [], emit: () => {} };
    await runTurn(base);
    await runTurn({ ...base, project: { id: uuidv7(), code: "P1", title: "P" } });
    await runTurn({ ...base, job: { id: uuidv7(), code: "J1", title: "J" } });
    expect(seen.open).toContain("ask_member");
    expect(seen.project).toContain("ask_member"); // a project's conversation cuts new work into the project (2026-11-11)
    expect(seen.project).toContain("studio_decompose");
    expect(seen.job).not.toContain("ask_member");
    expect(seen.job).not.toContain("studio_decompose");
  });

  it("a project's own conversation cuts new work into that project: Confirm makes a plan that belongs to it (OPEN-ASKS Q6)", async () => {
    const { actor } = await company();
    const pr = shows(await createProject({ title: "Audit and launch", jobIds: [] }, { actor }));
    let card: Part | undefined;
    setEngineForTests(model(async (req) => { await req.call("studio_decompose", { objective: "Get my smart contracts audited and shipped to production", intent: "cut it" }); return "Here is a cut."; }));
    const base = { actor, threadId: (await turn(actor, "hello there friend")).threadId, history: [], planIds: [], emit: (e: TurnEvent) => { if (e.type === "part" && e.part.type === "proposal") card = e.part; } };
    const r = await runTurn({ ...base, message: "cut it", project: { id: pr.id, code: pr.code, title: "Audit and launch" } });
    card ??= r.parts.find((p) => p.type === "proposal");
    expect(card).toMatchObject({ act: "studio.decompose" });
    expect((await confirmProposal((card as { id: string }).id, actor, actOf)).ok).toBe(true);
    const plan = await db().selectFrom("studio_plans").select("project_id").where("company_id", "=", actor.companyId!).orderBy("created_at", "desc").executeTakeFirstOrThrow();
    expect(plan.project_id).toBe(pr.id);
    // another company's project is refused, whatever the input says
    const other = await company();
    const out = await actOf("studio.decompose")!({ objective: "Get my smart contracts audited and shipped to production", projectId: pr.id }, { actor: other.actor });
    expect(out).toMatchObject({ ok: false, code: "not-found" });
  });

  it("a write the member asked for is a card in the turn, streamed as a part, and nothing runs", async () => {
    const { co, actor } = await company();
    const said = "post a job to index the bridge events for £800";
    setEngineForTests(model(async (req) => { const back = await req.call("jobs_post", { ...JOB, intent: said }); expect(back).toMatch(/card is drawn/); return "Here it is to confirm."; }));
    const r = await turn(actor, said);
    const card = r.parts.find((p) => p.type === "proposal");
    expect(card).toMatchObject({ type: "proposal", act: "jobs.post", tier: "commit" });
    expect(r.events.some((e) => e.type === "part" && e.part.type === "proposal")).toBe(true);
    expect(r.events.filter((e) => e.type === "text").map((e) => (e as { delta: string }).delta).join("")).toContain("Here it is to confirm.");
    expect(r.parts.some((p) => p.type === "chips")).toBe(false); // a card waiting is the next step; no chips beside it
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", co.id).execute()).toHaveLength(0);
  });

  it("a draft the member asked for runs at once and is said as done", async () => {
    const { actor } = await company();
    const said = "save a draft of the bridge indexing job";
    setEngineForTests(model(async (req) => { await req.call("jobs_saveDraft", { body: { title: "Index the bridge events" }, intent: said }); return "Saved."; }));
    const r = await turn(actor, said);
    expect(r.parts.find((p) => p.type === "did")).toMatchObject({ ok: true, act: "jobs_saveDraft" });
  });

  it("the history the model reads is this conversation's, and the member's earlier words count as intent", async () => {
    const { actor } = await company();
    setEngineForTests(model(async () => "Noted."));
    const first = await turn(actor, "we want to post a job to index the bridge events later");
    let back = "";
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: first.threadId, role: "assistant", body: "Noted." }).execute(); // the route keeps the answer; here by hand
    setEngineForTests(model(async (req) => { expect(req.history.map((h) => h.role)).toEqual(["member", "assistant"]); back = await req.call("jobs_post", { ...JOB, intent: "post a job to index the bridge events" }); return "Drawn."; }));
    await turn(actor, "go ahead", first.threadId);
    expect(back).toMatch(/card is drawn/);
  });
});

describe("with no model (the floor)", () => {
  it("work described is offered as a cut to confirm; Confirm makes the plan and puts it on the conversation's canvas", async () => {
    const { actor } = await company();
    setEngineForTests(rulesEngine);
    const r = await turn(actor, "Get my smart contracts audited and shipped to production");
    expect(r.by).toBe("floor");
    const card = r.parts.find((p) => p.type === "proposal");
    expect(card).toMatchObject({ act: "studio.decompose" });
    const out = await confirmProposal((card as { id: string }).id, actor, actOf);
    expect(out.ok).toBe(true);
    const c = await conversation(r.threadId, actor);
    expect(c!.plan_ids).toHaveLength(1);
    expect(c!.turns.at(-1)).toMatchObject({ role: "assistant", body: expect.stringMatching(/^Done: /) });
    expect(c!.proposals[(card as { id: string }).id]).toMatchObject({ state: "done" });
    // the next steps come from that plan: its real fields, its unpriced steps; the same every time, never a fixed list (Rohit 2026-10-27)
    const steps = await nextSteps(actor, { planId: c!.plan_ids[0]! });
    const fields = (await db().selectFrom("fields").select("name").execute()).map((f) => f.name);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((x) => fields.some((f) => x.includes(f)) || /step/.test(x))).toBe(true);
    expect(await nextSteps(actor, { planId: c!.plan_ids[0]! })).toEqual(steps);
    expect(await nextSteps(actor, { planId: null, parts: [] })).toEqual([]); // nothing changed, nothing suggested
  });

  it("a question the rules know reads its tool and shows the working; one they do not is a plain refusal, not a cut", async () => {
    const { actor } = await company();
    setEngineForTests(rulesEngine);
    const owed = await turn(actor, "What am I owed?");
    expect(owed.parts.find((p) => p.type === "tool")).toMatchObject({ name: "my_money" });
    const odd = await turn(actor, "why is the sky blue?");
    expect(odd.parts.some((p) => p.type === "proposal")).toBe(false);
    expect(odd.text).toMatch(/describe what you want built/);
  });
});

describe("the member's turn (agent.say)", () => {
  it("opens a Studio conversation, and another person's conversation is not there", async () => {
    const a = await company(), b = await company();
    const s = shows(await say({ message: "hello there" }, { actor: a.actor })) as { threadId: string };
    expect((await db().selectFrom("assistant_threads").select("surface").where("id", "=", s.threadId).executeTakeFirstOrThrow()).surface).toBe("studio");
    expect(await say({ threadId: s.threadId, message: "mine now" }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await conversation(s.threadId, b.actor)).toBeNull();
  });
  it("many turns at once in one conversation are all kept, in order of arrival", async () => {
    const { actor } = await company();
    const s = shows(await say({ message: "first" }, { actor })) as { threadId: string };
    await Promise.all(Array.from({ length: 12 }, (_, i) => say({ threadId: s.threadId, message: `turn ${i}` }, { actor })));
    expect((await conversation(s.threadId, actor))!.turns.filter((t) => t.role === "member")).toHaveLength(13);
  });
});

describe("the typeahead", () => {
  it("finds listed companies by @, only this company's jobs by J-, and fields and trades by #", async () => {
    const a = await company(`kestrel-${Date.now() % 100000}`);
    const other = await company();
    await db().updateTable("companies").set({ in_directory: true }).where("id", "=", a.co.id).execute();
    const hidden = await company(`kestrel-hidden-${Date.now() % 100000}`);
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", hidden.co.id).execute();
    const at = await suggest("compare @kestrel", other.actor);
    expect(at.some((s) => s.hint?.startsWith(`@${a.co.handle}`))).toBe(true);
    expect(at.some((s) => s.hint?.startsWith(`@${hidden.co.handle}`))).toBe(false);
    expect(at[0]!.fill.startsWith("compare @")).toBe(true);
    await db().insertInto("jobs").values({ id: uuidv7(), code: "J-PRZZZ99", company_id: a.co.id, field_id: "PR", title: "Their job", price: 100n, currency: "GBP", state: "open" } as never).execute().catch(() => {});
    expect((await suggest("where is J-PRZZ", other.actor)).some((s) => s.hint?.startsWith("J-PRZZZ99"))).toBe(false);
    const hash = await suggest("#audit", other.actor);
    expect(hash.length).toBeGreaterThan(0);
    expect(await suggest("", other.actor)).toEqual([]); // an empty box offers nothing; "/" lists what the Studio can do
    expect(await suggest("", other.actor, 8, { slash: true })).not.toHaveLength(0);
  });
  it("a question already asked in the conversation is not offered again; the plan's next field is (tester 2026-10-29)", async () => {
    const { p, co, actor } = await company();
    const id = uuidv7(); const posted = "00000000-0000-4000-8000-0000000000aa";
    const r = (seq: number, fieldId: string, price: string) => ({ seq, title: `Job ${seq}`, fieldId, price, currency: "GBP", criteria: ["x"], dependsOn: [], postedJobId: posted });
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Build a video player", state: "posted", rows: JSON.stringify([r(1, "FE", "800000"), r(2, "DS", "600000"), r(3, "FE", "100000")]) }).execute();
    expect(await nextSteps(actor, { planId: id })).toEqual(["Who has delivered work in Websites?"]);
    expect(await nextSteps(actor, { planId: id, asked: ["  who has delivered work in websites? "] })).toEqual(["Who has delivered work in Brand and logo?"]);
    expect(await nextSteps(actor, { planId: id, asked: ["Who has delivered work in Websites?", "Who has delivered work in Brand and logo?"] })).toEqual([]);
    // an action is not a question answered: "Post the plan" declined with "Not now" comes back
    const draft = uuidv7();
    await db().insertInto("studio_plans").values({ id: draft, company_id: co.id, person_id: p.id, objective: "Ship it", state: "draft", rows: JSON.stringify([{ ...r(1, "FE", "1000"), postedJobId: null }]) }).execute();
    setEngineForTests(model(async () => ""));
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests();
    try { expect(await nextSteps(actor, { planId: draft, asked: ["Post the plan"] })).toContain("Post the plan"); }
    finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });
  // @spec QA 15 Dec Q15-17 · the owner's own job is never priced, so it is never "a step with no price"
  it("counts no You job, nor Pantara AI's, among the steps to price", async () => {
    const { p, co, actor } = await company();
    const id = uuidv7();
    const rows = [{ seq: 1, title: "Website", fieldId: "FE", price: "100000", currency: "GBP", criteria: ["x"], dependsOn: [] }, { seq: 2, title: "Open a business bank account", fieldId: "GN", price: null, currency: "GBP", criteria: ["x"], dependsOn: [], by: "you" }, { seq: 3, title: "Brand guide", fieldId: "DS", price: null, currency: "GBP", criteria: ["x"], dependsOn: [], by: "ai", ai: { kind: "brand identity", what: null, aiHours: 0.1, marketWeeks: null } }];
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify(rows) }).execute();
    setEngineForTests(model(async () => ""));
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests();
    try {
      const steps = await nextSteps(actor, { planId: id });
      expect(steps.some((s) => /with no price yet|What does .* pay\?/.test(s))).toBe(false);
      expect(steps).toContain("Post the plan");
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });
  // @spec QA 16 Dec B · the owner's own job is not a step to post; done, what waits on it can start
  it("counts no You job among the steps to post, and a done one lets what waits on it start", async () => {
    const { p, co, actor } = await company();
    const id = uuidv7();
    const row = (seq: number, title: string, dependsOn: number[], more = {}) => ({ seq, title, fieldId: "FE", price: "100000", currency: "GBP", criteria: ["x"], dependsOn, ...more });
    const rows = (done: boolean) => JSON.stringify([row(1, "Website", []), row(2, "Open a business bank account", [], { fieldId: "GN", price: null, by: "you", ...(done && { doneAt: new Date().toISOString() }) }), row(3, "Card payments on the site", [2]), row(4, "Shop launch", [1])]);
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a shop", state: "draft", rows: rows(false) }).execute();
    setEngineForTests(model(async () => ""));
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests();
    try {
      const before = await nextSteps(actor, { planId: id });
      expect(before).toContain("Post the plan");
      expect(before).toContain("Post only the 1 step that can start now");
      await db().updateTable("studio_plans").set({ rows: rows(true) }).where("id", "=", id).execute();
      expect(await nextSteps(actor, { planId: id })).toContain("Post only the 2 steps that can start now");
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });
  it("a turn and a Confirm read the same member's own words, and nobody else's", async () => {
    const me = await company(); const other = await company();
    const t = await turn(me.actor, "Who has delivered work in Front End?");
    expect(await memberSaid(t.threadId, me.actor)).toEqual(["Who has delivered work in Front End?"]);
    expect(await memberSaid(t.threadId, other.actor)).toEqual([]);
    expect(await memberSaid("not-a-uuid", me.actor)).toEqual([]);
  });
  it("a change the model asked for and was refused is shown, never ended as if it were saved (prod 2026-10-29)", async () => {
    const { actor } = await company();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId: uuidv7(), at: new Date().toISOString(), set: [{ seq: 1, price: "100" }], intent: "words nobody said" }); req.onText("Saving them now."); return { outcome: "answered", text: "Saving them now." }; } });
    const r = await turn(actor, "ok save it");
    expect(r.parts.find((p) => p.type === "did")).toMatchObject({ ok: false, act: "studio_editRows", says: expect.stringMatching(/^Not done: it wasn't tied to your own words/) });
  });
  it("a refused change does not let the model's \"done\" stand: the server says nothing was saved", async () => {
    const { actor } = await company();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId: uuidv7(), at: new Date().toISOString(), set: [{ seq: 5, price: "100" }], intent: "words nobody said" }); req.onText("Done: row 5 now has four done criteria."); return { outcome: "answered", text: "Done: row 5 now has four done criteria." }; } });
    const r = await turn(actor, "The same job fifth on which we were working. and that only add this");
    expect(r.text).toMatch(/Nothing was saved in this turn/);
  });
  it("a plan change that went through carries cards for the changed rows only; a refused one carries none; typeCode round-trips", async () => {
    const { p, co, actor } = await company();
    const row = (seq: number) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price: "50000", currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: seq > 1 ? [1] : [], phase: "build" });
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Ship", state: "draft", rows: JSON.stringify([row(1), row(2), row(3)]) }).execute();
    const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at).toISOString();
    const said = "make job 2 a code review type and add a check";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId, at: await at(), set: [{ seq: 2, typeCode: "code_review", criteria: ["Done", "Signed off by the BA as well"] }], intent: said }); req.onText("Saved."); return { outcome: "answered", text: "Saved." }; } });
    const ok = await turn(actor, said);
    const cards = ok.parts.filter((x) => x.type === "tool" && x.plan);
    expect(cards).toHaveLength(1);
    const plan = (cards[0] as Extract<Part, { type: "tool" }>).plan!;
    expect(plan.map((c) => c.seq)).toEqual([2]);
    expect(plan[0]).toMatchObject({ typeCode: "code_review", criteria: ["Done", "Signed off by the BA as well"] });
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId, at: "2020-01-01T00:00:00.000Z", set: [{ seq: 1, price: "10" }], intent: said }); req.onText("Saved."); return { outcome: "answered", text: "Saved." }; } });
    const stale = await turn(actor, said);
    expect(stale.parts.some((x) => x.type === "tool" && x.plan)).toBe(false);
  });
  it("after rows changed, a post card is offered for the complete changed rows only, and nothing is posted", async () => {
    const { p, co, actor } = await company();
    const row = (seq: number, price: string | null) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price, currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: [], phase: "build" });
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Ship", state: "draft", rows: JSON.stringify([row(1, "50000"), row(2, null)]) }).execute();
    const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at).toISOString();
    const said = "rename job 1 and job 2";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId, at: await at(), set: [{ seq: 1, title: "Build it" }, { seq: 2, title: "Test it" }], intent: said }); req.onText("Renamed."); return { outcome: "answered", text: "Renamed." }; } });
    const r = await turn(actor, said);
    const card = r.parts.find((x) => x.type === "proposal") as Extract<Part, { type: "proposal" }>;
    expect(card).toMatchObject({ act: "studio.postPlan", yes: "Post this job now" });
    expect(card.lines.join(" ")).toContain("Rows 1");
    expect(card.lines.join(" ")).not.toContain("1, 2");
    expect((await db().selectFrom("jobs").select("id").where("company_id", "=", co.id).execute())).toHaveLength(0);
  });
  it("offers one post card per turn; the member's next message passes the old one over and a fresh one is offered", async () => {
    const { p, co, actor } = await company();
    const row = (seq: number) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price: "50000", currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: [], phase: "build" });
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Ship", state: "draft", rows: JSON.stringify([row(1), row(2)]) }).execute();
    const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at).toISOString();
    const said = "rename job 1 then job 2";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId, at: await at(), set: [{ seq: 1, title: "One" }], intent: said }); await req.call("studio_editRows", { planId, at: await at(), set: [{ seq: 2, title: "Two" }], intent: said }); req.onText("Renamed."); return { outcome: "answered", text: "Renamed." }; } });
    const r = await turn(actor, said);
    expect(r.parts.filter((x) => x.type === "proposal")).toHaveLength(1);
    const again = "rename job 1 once more";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("studio_editRows", { planId, at: await at(), set: [{ seq: 1, title: "Uno" }], intent: again }); req.onText("Renamed."); return { outcome: "answered", text: "Renamed." }; } });
    expect((await turn(actor, again, r.threadId)).parts.filter((x) => x.type === "proposal")).toHaveLength(1);
    const states = (await db().selectFrom("agent_proposals").select("state").where("thread_id", "=", r.threadId).where("act", "=", "studio.postPlan").execute()).map((x) => x.state).sort();
    expect(states).toEqual(["declined", "pending"]);
  });
  it("a model that says it saved what no tool saved is corrected beside its words (free model, 2026-10-29)", async () => {
    const { actor } = await company();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { const t = "All job prices are set to 100."; req.onText(t); return { outcome: "answered", text: t }; } });
    const r = await turn(actor, "change the price of all jobs to 100");
    expect(r.text).toBe("All job prices are set to 100.\n\n(Nothing was saved in this turn: no change went through. Ask again, or make it on the board.)");
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { const t = "Row 4 costs 100 now."; req.onText(t); return { outcome: "answered", text: t }; } });
    expect((await turn(actor, "what does row 4 cost")).text).toBe("Row 4 costs 100 now."); // a plain answer is left alone
    for (const [asked, said] of ([["which steps are priced?", "3 steps are priced and 4 are not."], ["how is the price worked out", "The price is set by settled work in the field."], ["list the jobs", "Prices are updated when you save."]] as const)) {
      setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { req.onText(said); return { outcome: "answered", text: said }; } });
      expect((await turn(actor, asked)).text, said).toBe(said);
    }
  });
  it.each([
    "All job prices are set to 100.", "Done. The 5 unpriced rows are now €1,000 each.", "I've updated the prices.", "I’ve updated the prices.",
    "The prices have been updated.", "All jobs now cost 100.", "Each job now costs £1,250.", "All set — every job is £100.", "Changes applied.",
    "I went ahead and priced the remaining rows.", "Row 7 has been taken out.",
    "I've repriced rows 4 to 8.", "I raised step 2 to £2,000.", "I took row 7 out.", "I have made the changes.", "That’s done.", "Saved.", "I've created a plan to break down your app.",
  ])("reads %s as a claim that something was saved", (said) => expect(claimsSave(said)).toBe(true));
  it.each([
    "3 steps are priced and 4 are not.", "The price is set by settled work in the field.", "Prices are updated when you save.",
    "I can set them to 100 if you like.", "Shall I create a plan for it?", "Shall I set all jobs to 100?", "Should I raise step 2?", "Do I set a price for row 4?", "I haven't saved anything yet.", "I'll update the prices once you confirm.",
    "Nothing was saved.", "Row 4 costs 100 now.", "I took a look at the plan: rows 5 to 8 have no price.", "Rows 2 to 4 are priced at £1,325.", "The new total is £480.", "Here is the updated plan you asked about:", "I've added up the costs: £480.",
  ])("reads %s as no claim", (said) => expect(claimsSave(said)).toBe(false));
  it("asked for a change and none went through, the server says so whatever the model wrote, and the next turn reads it back (review 2026-10-29)", async () => {
    const { actor } = await company();
    const planIds = [uuidv7()];
    const run = async (message: string, reply: string) => {
      setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { req.onText(reply); return { outcome: "answered", text: reply }; } });
      const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
      return runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds, emit: () => {} });
    };
    for (const [message, reply] of [["change the price of all jobs to 100", "Prices are all 100 now."], ["ok save it", "Saving them now."], ["ok.. go ahead", "Good to go."]] as const) {
      const r = await run(message, reply);
      expect(r.parts.filter((p) => p.type === "did"), message).toEqual([{ type: "did", act: "studio_editRows", says: "No change was made to the plan this turn.", ok: false }]);
      expect(r.text, message).toBe(`${reply}\n\nNot done: No change was made to the plan this turn.`); // kept as the turn's words, so the next turn reads it
    }
    for (const [message, reply] of [["which steps are priced?", "3 are priced."], ["we could add a mobile app later", "A good idea for later."], ["thanks", "Glad to help."], ["ok thanks", "Any time."], ["ok", "Noted."], ["let's update the price of 3rd job", "What price should the 3rd job be?"]] as const) {
      expect((await run(message, reply)).parts.some((p) => p.type === "did"), message).toBe(false); // a question, talk, or thanks asks for nothing
    }
    expect((await run("let's update the price of 3rd job", "What price should the 3rd job be?")).parts.some((p) => p.type === "chips")).toBe(false); // the member answers; no unrelated suggestions beside the question
    expect((await run("change the price of job 3 to 250", "Done: job 3 is now £250. Anything else?")).parts.some((p) => p.type === "did")).toBe(true); // a claim that ends in a question is still caught
    // a bare "ok" after the Studio said what it would do is a go-ahead (the tester's own turn: "I'm saving them now at £1,000 each" → "ok")
    const s = shows(await say({ threadId: null, message: "ok" }, { actor })) as { threadId: string };
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { req.onText("Done."); return { outcome: "answered", text: "Done." }; } });
    const after = await runTurn({ actor, threadId: s.threadId, message: "ok", history: [{ role: "member", body: "price the rest at 1000" }, { role: "assistant", body: "I'm saving them now at £1,000 each." }], planIds, emit: () => {} });
    expect(after.parts.filter((p) => p.type === "did")).toHaveLength(1); // one line, never the note beside it
    expect(after.text).toBe("Done.\n\nNot done: No change was made to the plan this turn.");
  });
  it("a model turn that comes back with nothing says so", async () => {
    const { actor } = await company();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse() { return { outcome: "answered", text: "" }; } });
    const r = await turn(actor, "ok save it");
    expect(r.text).toBe("No answer came back this time, and nothing was changed or charged. Ask again.");
  });
  it("a turn that drew a card of jobs and said nothing stands as the card alone (review 2026-11-13)", async () => {
    const { actor, co } = await company();
    await db().insertInto("jobs").values({ id: uuidv7(), code: `J-PR${Date.now().toString(36).slice(-5).toUpperCase()}`, company_id: co.id, field_id: "PR", title: "Audit the vault", price: 100n, currency: "GBP", state: "open", posted_at: new Date() } as never).execute();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("my_jobs", {}); return { outcome: "answered", text: "" }; } });
    const r = await turn(actor, "show my ongoing jobs");
    expect(r.parts.some((p) => p.type === "tool" && !!p.jobs?.length)).toBe(true);
    expect(r.text).not.toContain("No answer came back");
  });
  it("a model turn that saved a draft and said nothing never says nothing was changed (review 2026-11-17)", async () => {
    const { actor, co } = await company();
    const ask = "draft a job: a security review of our staking contract";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("draft_job", { brief: "a security review of our staking contract", intent: ask }); return { outcome: "answered", text: "" }; } });
    const r = await turn(actor, ask);
    expect(await db().selectFrom("job_drafts").select("id").where("company_id", "=", co.id).execute()).toHaveLength(1);
    expect(r.text).not.toContain("nothing was changed");
  });
  it("a model turn that only read the record and said nothing says so too (live 2026-11-12, a competition ask)", async () => {
    const { actor } = await company();
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req) { await req.call("search", { q: "developer" }); return { outcome: "answered", text: "" }; } });
    const r = await turn(actor, "make a competition for the best developer");
    expect(r.parts.some((p) => p.type === "tool")).toBe(true);
    expect(r.text).toBe("No answer came back this time, and nothing was changed or charged. Ask again.");
    expect(r.outcome).toBe("refused"); // refused, so the metered wrapper gives the credits back (prod 2026-12-01)
  });
});

describe("the stream and the door", () => {
  it("reads a streamed message: text deltas as they come, a tool call's input split across chunks", async () => {
    const frames = [
      { type: "message_start", message: { usage: { input_tokens: 10, cache_read_input_tokens: 5 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Let me " } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "look." } },
      { type: "content_block_stop", index: 0 },
      { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "tu_1", name: "search" } },
      { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: '{"q":"bri' } },
      { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: 'dge"}' } },
      { type: "content_block_stop", index: 1 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 7 } },
    ].map((f) => `event: ${f.type}\ndata: ${JSON.stringify(f)}\n\n`).join("");
    const bytes = new TextEncoder().encode(frames);
    const body = new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += 17) c.enqueue(bytes.slice(i, i + 17)); c.close(); } });
    const deltas: string[] = [];
    const m = await readMessageStream(body, (d) => deltas.push(d));
    expect(deltas.join("")).toBe("Let me look.");
    expect(m.content).toEqual([{ type: "text", text: "Let me look." }, { type: "tool_use", id: "tu_1", name: "search", input: { q: "bridge" } }]);
    expect(m.stop).toBe("tool_use");
    expect(m.usage).toMatchObject({ input: 11, output: 7 }); // a cache read is billed at a tenth
  });
  it("takes a turn only from Pantara's own pages", () => {
    const req = (h: Record<string, string>) => new Request("http://localhost:3000/api/studio/turn", { method: "POST", headers: h });
    expect(sameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.example", host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});
