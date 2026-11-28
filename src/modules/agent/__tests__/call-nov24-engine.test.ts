// The Studio's engine asks from the client call of 2026-11-24: template offer, industry questions, context across chats, AI piece in the chat.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest, type CutTemplate } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, systemFor, TEMPLATE_LINE, ELSEWHERE_LINE } from "../loop";
import { specs, callTool } from "../catalogue";
import { partsAfter } from "../cards";
import { say } from "../acts/say";
import { elsewhere } from "../queries";
import { INDUSTRIES, industryFor, industryLine } from "../industries";
import { fitting } from "@/modules/studio/template-queries";
import { workLive } from "@/modules/studio/ai-queries";
import { madeFor } from "@/modules/studio/jobs";
import { propose } from "@/core/agent/proposals";
import { bookmarksOf } from "../bookmarks";
import { YES } from "../ask";
import { conversation } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

const SEEDED: CutTemplate[] = [...CUT_TEMPLATES, ...STARTER_TEMPLATES].map((t) => ({ ...t, source: "platform", questions: [] }) as CutTemplate);
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

async function member() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("a template offered when one fits", () => {
  it("finds the starter for a cafe and for a meme coin by their own words, and none for work no template covers", () => {
    expect(fitting("I want to open a cafe in Shoreditch", SEEDED)[0]?.label).toBe("starter-cafe");
    expect(fitting("I want to make a crypto meme coin with the face of Ronaldo", SEEDED).map((t) => t.label)).toContain("starter-meme-coin");
    expect(fitting("Translate my grandmother's letters from Polish", SEEDED)).toEqual([]);
    expect(fitting("open a bakery", SEEDED)[0]).toMatchObject({ label: "starter-bakery", title: "Open a bakery" });
  });
  it("is asked for on the first round of a new objective only, and offered outside a project or a job's conversation", () => {
    const actor = { companyName: "Kiln" } as Parameters<typeof systemFor>[0];
    expect(systemFor(actor, [])).toContain(TEMPLATE_LINE);
    expect(TEMPLATE_LINE).toMatch(/^Not for a request for one piece/); // the piece-or-plan question keeps its place (PIECE_LINE)
    expect(systemFor(actor, [], null, null, "once")).not.toContain(TEMPLATE_LINE);
    expect(systemFor(actor, [uuidv7()])).not.toContain(TEMPLATE_LINE);
    expect(specs(false).map((s) => s.name)).toContain("find_template");
    expect(specs(true).map((s) => s.name)).not.toContain("find_template");
    expect(specs("job").map((s) => s.name)).not.toContain("find_template");
  });
});

describe("questions per industry", () => {
  it("loads every pack valid and unique, and reads the one the words name most, a tie to the word said first", () => {
    expect(new Set(INDUSTRIES.map((p) => p.id)).size).toBe(INDUSTRIES.length);
    expect(industryFor("I want to open a cafe in London")?.id).toBe("food");
    expect(industryFor("I want to open a coffee shop")?.id).toBe("food");
    expect(industryFor("an online shop selling coffee")?.id).toBe("retail");
    expect(industryFor("I need a brand for my cafe")?.id).toBe("food");
    expect(industryFor("launch a meme coin on Solana")?.id).toBe("token");
    expect(industryFor("build a bar chart of my sales")).toBeNull();
    expect(industryFor("write me a poem about autumn")).toBeNull();
    expect(industryLine(INDUSTRIES.find((p) => p.id === "food")!)).toMatch(/covers or seats/);
  });
});

describe("a turn of a new objective", () => {
  it("reads the industry's questions and the member's other conversations, and find_template returns the fitting starter", async () => {
    const m = await member();
    await db().insertInto("cut_templates").values(STARTER_TEMPLATES.filter((t) => t.label === "starter-cafe").map((t) => ({ label: t.label, title: t.title, field_id: t.field, matches: t.matches, rows: JSON.stringify(t.rows), source: "platform", confidence: String(t.confidence) }))).onConflict((oc) => oc.doNothing()).execute();
    const before = shows(await say({ threadId: null, message: "Plan a launch party for my bakery" }, { actor: m.actor })) as { threadId: string };
    await db().updateTable("assistant_threads").set({ title: "Bakery launch party" }).where("id", "=", before.threadId).execute();
    let system = ""; let found = "";
    setEngineForTests(model(async (req) => { system = req.system; found = await req.call("find_template", { about: "open a cafe in Shoreditch" }); return "A few questions first."; }));
    const s = shows(await say({ threadId: null, message: "I want to open a cafe in Shoreditch" }, { actor: m.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    await runTurn({ actor: m.actor, threadId: s.threadId, message: "I want to open a cafe in Shoreditch", history: s.history, planIds: [], emit: () => {} });
    expect(system).toContain(industryLine(INDUSTRIES.find((p) => p.id === "food")!));
    expect(system).toContain(ELSEWHERE_LINE);
    expect(system).toContain("Bakery launch party");
    expect(system).toContain(TEMPLATE_LINE);
    expect(found).toContain("starter-cafe");
  });
  it("offers a fitting template as a card that opens its own questions (design/32), never one find_template would not give, never in a project", async () => {
    const m = await member();
    await db().insertInto("cut_templates").values(STARTER_TEMPLATES.filter((t) => t.label === "starter-cafe").map((t) => ({ label: t.label, title: t.title, field_id: t.field, matches: t.matches, rows: JSON.stringify(t.rows), source: "platform", confidence: String(t.confidence), questions: JSON.stringify(t.questions) }))).onConflict((oc) => oc.column("label").doUpdateSet({ questions: JSON.stringify(STARTER_TEMPLATES.find((t) => t.label === "starter-cafe")!.questions) })).execute();
    const cafe = STARTER_TEMPLATES.find((t) => t.label === "starter-cafe")!;
    let wrong = "";
    setEngineForTests(model(async (req) => {
      await req.call("find_template", { about: "open a cafe in Shoreditch" });
      wrong = await req.call("offer_template", { label: "starter-bakery-made-up", about: "open a cafe in Shoreditch" });
      await req.call("offer_template", { label: "starter-cafe", about: "open a cafe in Shoreditch" });
      return "Our cafe template fits this.";
    }));
    const s = shows(await say({ threadId: null, message: "I want to open a cafe in Shoreditch" }, { actor: m.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    // @spec design/32 §The in-conversation offer
    const out = await runTurn({ actor: m.actor, threadId: s.threadId, message: "I want to open a cafe in Shoreditch", history: s.history, planIds: [], emit: () => {} });
    expect(wrong).toContain("Not offered");
    const offers = out.parts.filter((x) => x.type === "template");
    expect(offers).toEqual([{ type: "template", label: "starter-cafe", title: cafe.title, jobs: cafe.rows.length, questions: cafe.questions.length }]);
    expect(out.parts.some((x) => x.type === "chips" || x.type === "next")).toBe(false); // the card is the next step
    expect(out.text).toContain(`(Offered the template "${cafe.title}" (starter-cafe)`); // the next turn reads what was offered
    expect(TEMPLATE_LINE).toContain("offer_template");
    expect(specs(false).map((x) => x.name)).toContain("offer_template");
    expect(specs(true).map((x) => x.name)).not.toContain("offer_template");
    expect(specs("job").map((x) => x.name)).not.toContain("offer_template");
  });
  it("holds a first round of questions once when a template fits and was not looked up, handing the model the template (live eval 2026-11-28)", async () => {
    const m = await member();
    await db().insertInto("cut_templates").values(STARTER_TEMPLATES.filter((t) => t.label === "starter-cafe").map((t) => ({ label: t.label, title: t.title, field_id: t.field, matches: t.matches, rows: JSON.stringify(t.rows), source: "platform", confidence: String(t.confidence), questions: JSON.stringify(t.questions) }))).onConflict((oc) => oc.doNothing()).execute();
    const said: string[] = [];
    setEngineForTests(model(async (req) => {
      said.push(await req.call("ask_member", { questions: [{ q: "How many seats?", options: ["20", "40"] }] }));
      said.push(await req.call("offer_template", { label: "starter-cafe", about: "I want to open a coffee shop in Bristol" }));
      return "Our coffee shop template fits.";
    }));
    const s = shows(await say({ threadId: null, message: "I want to open a coffee shop in Bristol" }, { actor: m.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    // @spec design/32 §The offer in a conversation
    const out = await runTurn({ actor: m.actor, threadId: s.threadId, message: "I want to open a coffee shop in Bristol", history: s.history, planIds: [], emit: () => {} });
    expect(said[0]).toContain("Not done yet");
    expect(said[0]).toContain("starter-cafe");
    expect(out.parts.some((x) => x.type === "ask")).toBe(false);
    expect(out.parts.some((x) => x.type === "template")).toBe(true);
    // a second ask goes through: the model's call (a piece-or-plan question, or no template fits)
    const again: string[] = [];
    setEngineForTests(model(async (req) => { again.push(await req.call("ask_member", { questions: [{ q: "Design the logo now, or plan the whole shop?", options: ["The logo now", "The whole shop"] }] })); again.push(await req.call("ask_member", { questions: [{ q: "Design the logo now, or plan the whole shop?", options: ["The logo now", "The whole shop"] }] })); return "Pick below."; }));
    const s2 = shows(await say({ threadId: null, message: "Make a logo for my coffee shop" }, { actor: m.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const out2 = await runTurn({ actor: m.actor, threadId: s2.threadId, message: "Make a logo for my coffee shop", history: s2.history, planIds: [], emit: () => {} });
    expect(again[1]).not.toContain("Not done yet");
    expect(out2.parts.some((x) => x.type === "ask")).toBe(true);
  });
  it("never reads another person's conversations, nor the one it is in", async () => {
    const a = await member(); const b = await member();
    const mine = shows(await say({ threadId: null, message: "My own idea about a podcast" }, { actor: a.actor })) as { threadId: string };
    const theirs = shows(await say({ threadId: null, message: "Their secret plan for a shoe brand" }, { actor: b.actor })) as { threadId: string };
    expect(await elsewhere(a.actor, uuidv7())).toContain("My own idea about a podcast");
    expect(await elsewhere(a.actor, uuidv7())).not.toContain("shoe brand");
    expect(await elsewhere(a.actor, mine.threadId)).not.toContain("podcast");
    const colleague = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: a.co.id, role: "manager" }).execute();
    shows(await say({ threadId: null, message: "A colleague's plan for a <record> tea room" }, { actor: await actorFor(colleague.id, a.co.id, "manager") }));
    expect(await elsewhere(a.actor, uuidv7())).not.toContain("tea room");
    expect(theirs.threadId).toBeTruthy();
  });
});

describe("Pantara AI's piece in the conversation", () => {
  it("follows a confirmed run or change, and reads to its own company only, with what it made once done", async () => {
    const m = await member(); const other = await member();
    const planId = uuidv7(); const workId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: m.co.id, person_id: m.p.id, objective: "Open a cafe", state: "draft", rows: "[]" }).execute();
    await db().insertInto("studio_ai_works").values({ id: workId, company_id: m.co.id, person_id: m.p.id, plan_id: planId, seq: 1, kind: "text", title: "Menu copy", state: "running", credits: 3 }).execute();
    for (const act of ["studio.runAiWork", "studio.changeAiWork"]) expect(await partsAfter(act, { quoteId: workId }, { workId, state: "running" }, m.actor)).toContainEqual({ type: "work", workId });
    expect(await partsAfter("studio.quoteAiWork", { planId, seq: 1 }, { workId }, m.actor)).not.toContainEqual({ type: "work", workId });
    expect(await workLive(workId, m.co.id)).toMatchObject({ state: "running", form: "text", excerpt: null, download: `/studio/${planId}/ai/${workId}/download` });
    expect(await workLive(workId, other.co.id)).toBeNull();
    expect(await workLive("------------------------------------", m.co.id)).toBeNull();
    await db().updateTable("studio_ai_works").set({ state: "done", body: "Flat white, £3.20.", finished_at: new Date() }).where("id", "=", workId).execute();
    expect(await workLive(workId, m.co.id)).toMatchObject({ state: "done", excerpt: "Flat white, £3.20.", preview: null });
  });

  it("hands a new piece the brand and finished pieces of its own conversation, never another conversation's, another company's or its own versions", async () => {
    const m = await member(); const other = await member();
    const [logoPlan, sitePlan, theirs] = [uuidv7(), uuidv7(), uuidv7()];
    await db().insertInto("studio_plans").values([logoPlan, sitePlan].map((id) => ({ id, company_id: m.co.id, person_id: m.p.id, objective: "Coin", state: "draft", rows: "[]" }))).execute();
    await db().insertInto("studio_plans").values({ id: theirs, company_id: other.co.id, person_id: other.p.id, objective: "Other", state: "draft", rows: "[]" }).execute();
    const base = { person_id: m.p.id, seq: 1, credits: 3, state: "done" };
    const site = uuidv7(); const siteV1 = uuidv7();
    await db().insertInto("studio_ai_works").values([
      { ...base, id: uuidv7(), company_id: m.co.id, plan_id: logoPlan, kind: "visual", title: "Logo", svg: "<svg/>", meta: JSON.stringify({ name: "RONALDOGE", palette: [{ name: "Gold", hex: "#d4a017" }] }), body: "Guide" },
      { ...base, id: uuidv7(), company_id: m.co.id, plan_id: logoPlan, kind: "text", title: "Tokenomics", body: "1bn supply ```json\n{}\n```" },
      { ...base, id: siteV1, company_id: m.co.id, plan_id: sitePlan, kind: "site", title: "Website", body: "Old brief", html: "<p/>" },
      { ...base, id: uuidv7(), company_id: other.co.id, person_id: other.p.id, plan_id: theirs, kind: "text", title: "Their secret", body: "Not yours" },
    ]).execute();
    expect(await madeFor({ id: site, company_id: m.co.id, plan_id: sitePlan, root_id: siteV1 })).toEqual({}); // another conversation's brand is not this one's
    await db().insertInto("assistant_threads").values({ id: uuidv7(), company_id: m.co.id, person_id: m.p.id, title: "Coin", plan_ids: [logoPlan, sitePlan] }).execute();
    const got = await madeFor({ id: site, company_id: m.co.id, plan_id: sitePlan, root_id: siteV1 });
    expect(got.brand).toMatchObject({ name: "RONALDOGE" });
    expect(got.made).toEqual([{ title: "Tokenomics", excerpt: "1bn supply" }]);
  });

  it("lists the finished versions of a piece for the panel, oldest first; a failed change is not one", async () => {
    const m = await member();
    const planId = uuidv7(); const [v1, v2, bad] = [uuidv7(), uuidv7(), uuidv7()];
    await db().insertInto("studio_plans").values({ id: planId, company_id: m.co.id, person_id: m.p.id, objective: "Open a cafe", state: "draft", rows: "[]" }).execute();
    const base = { company_id: m.co.id, person_id: m.p.id, plan_id: planId, seq: 1, kind: "text", title: "Menu copy", credits: 3 };
    await db().insertInto("studio_ai_works").values([{ ...base, id: v1, state: "done", version: 1 }, { ...base, id: v2, state: "done", version: 2, root_id: v1, from_id: v1 }, { ...base, id: bad, state: "failed", version: 3, root_id: v1, from_id: v2 }]).execute();
    expect((await workLive(v2, m.co.id, true))?.versions).toEqual([{ id: v1, version: 1 }, { id: v2, version: 2 }]);
    expect((await workLive(v2, m.co.id))?.versions).toEqual([]);
  });
});

describe("a mixed ask's piece and the bookmarks", () => {
  it("keeps a Pantara AI piece's card waiting while the member answers the plan's questions; other words pass it over", async () => {
    const m = await member();
    const s = shows(await say({ threadId: null, message: "Make a logo for my coin, then plan the launch" }, { actor: m.actor })) as { threadId: string };
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: s.threadId, role: "assistant", body: "A few questions.", parts: JSON.stringify([{ type: "ask", questions: [{ q: "What is your budget?", options: ["Up to £5,000", "Up to £25,000"] }, { q: "Which chain?", options: ["Solana", "Base"] }] }]) }).execute();
    const planId = uuidv7();
    const piece = await propose(m.actor, s.threadId, { act: "studio.runAiWork", input: { quoteId: uuidv7() }, tier: "commit", intent: "Make a logo for my coin" });
    const cut = await propose(m.actor, s.threadId, { act: "studio.decompose", input: { objective: "Plan the launch of my coin.", __opened: "Make a logo for my coin, then plan the launch" }, tier: "commit", intent: "plan" });
    await say({ threadId: s.threadId, message: "What is your budget?\nUp to £25,000\n\nWhich chain?\nSolana" }, { actor: m.actor });
    const state = async (id: string) => (await db().selectFrom("agent_proposals").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state;
    expect([await state(piece.id), await state(cut.id)]).toEqual(["pending", "declined"]);
    const quote = await propose(m.actor, s.threadId, { act: "studio.quoteAiWork", input: { planId, seq: 1 }, tier: "commit", intent: "Make a logo for my coin" });
    const c = await conversation(s.threadId, m.actor);
    expect(c?.bookmarks.map((b) => [b.kind, b.label, b.waiting])).toEqual([["piece", "Make a logo for my coin", true], ["plan", "Plan the launch of my coin.", false]]);
    expect((await conversation(s.threadId, (await member()).actor))).toBeNull();
    const again = await propose(m.actor, s.threadId, { act: "studio.quoteAiWork", input: { planId, seq: 1 }, tier: "commit", intent: "Make a blue logo for my coin" });
    expect(await state(quote.id)).toBe("expired"); // one free check waits per piece
    await say({ threadId: s.threadId, message: "actually, make it blue instead" }, { actor: m.actor });
    expect([await state(again.id), await state(piece.id)]).toEqual(["declined", "declined"]); // a change of mind leaves no card to spend on
  });
  it("keeps the newest card of each plan or piece, drops what was done or replaced, and follows a quote to its spend card", () => {
    const at = (n: number) => new Date(Date.UTC(2026, 10, 25, 10, n));
    const later = new Date(Date.UTC(2030, 0, 1));
    const row = (id: string, act: string, state: string, input: Record<string, unknown>, n: number, outcome: unknown = null, intent = "x") => ({ id, act, state, intent, input, outcome, created_at: at(n), expires_at: later });
    const marks = bookmarksOf([
      row("q1", "studio.quoteAiWork", "done", { planId: "p1", seq: 1 }, 1, { ok: true, shows: { workId: "w1" } }, "Design the cafe logo"),
      row("r1", "studio.runAiWork", "declined", { quoteId: "w1" }, 2),
      row("q2", "studio.quoteAiWork", "done", { planId: "p1", seq: 2 }, 3, { ok: true, shows: { workId: "w2" } }, "Write the menu"),
      row("r2", "studio.runAiWork", "done", { quoteId: "w2" }, 4),
      row("c1", "studio.decompose", "declined", { objective: "Open a cafe. With seats.", __opened: "open a cafe" }, 5),
      row("c2", "studio.decompose", "done", { objective: "Open a cafe, again.", __opened: "open a cafe" }, 6),
      row("c3", "studio.decompose", "expired", { objective: "Launch a wallet.", __opened: "a wallet" }, 7, { code: "replaced" }),
      row("c4", "studio.decompose", "pending", { objective: "Launch a wallet." , __opened: "a wallet" }, 8),
      row("j1", "jobs.post", "declined", {}, 9),
    ], +at(30));
    expect(marks.map((b) => [b.cardId, b.kind, b.label, b.waiting, b.planId])).toEqual([["c4", "plan", "Launch a wallet.", true, null], ["r1", "piece", "Design the cafe logo", false, "p1"]]);
    expect(bookmarksOf([row("c5", "studio.decompose", "pending", { objective: "A", __opened: "a" }, 1)], +later + 1)[0]).toMatchObject({ waiting: false });
  });
});

describe("one tap", () => {
  it("a typed yes is plain consent only", () => {
    for (const y of ["yes", "Yes!", "go ahead", "build it", "yes, make it", "confirm."]) expect(YES.test(y), y).toBe(true);
    for (const n of ["ok", "sure", "yes but make it blue", "no", "yes?", "do it later"]) expect(YES.test(n), n).toBe(false);
  });
  it("a newer credits card for the same piece replaces the one still waiting; another piece's stays", async () => {
    const m = await member();
    const s = shows(await say({ threadId: null, message: "Make a logo and a menu" }, { actor: m.actor })) as { threadId: string };
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: m.co.id, person_id: m.p.id, objective: "Cafe", state: "draft", rows: "[]" }).execute();
    const quote = async (seq: number) => { const id = uuidv7(); await db().insertInto("studio_ai_works").values({ id, company_id: m.co.id, person_id: m.p.id, plan_id: planId, seq, kind: "visual", title: "Logo", state: "quoted", credits: 5 }).execute(); return id; };
    const card = async (seq: number) => (await partsAfter("studio.quoteAiWork", { planId, seq }, { state: "quoted", quoteId: await quote(seq), credits: 5, delivers: "A logo" }, m.actor, s.threadId)).find((x) => x.type === "proposal") as { id: string };
    const first = await card(1); const menu = await card(2); const second = await card(1);
    const state = async (id: string) => (await db().selectFrom("agent_proposals").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state;
    expect([await state(first.id), await state(menu.id), await state(second.id)]).toEqual(["expired", "pending", "pending"]);
  });
});

describe("a mixed ask's plan", () => {
  it("is never folded into the piece's own plan: rows added to a piece are refused with the way on", async () => {
    const m = await member();
    const s = shows(await say({ threadId: null, message: "Make a logo for my coin and plan the launch" }, { actor: m.actor })) as { threadId: string };
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: m.co.id, person_id: m.p.id, objective: "Coin logo", state: "draft", path: "piece", rows: "[]" }).execute();
    const said = "plan the launch";
    const c = await callTool("studio_editRows", { planId, at: new Date().toISOString(), add: [{ title: "Token contract", fieldId: "GN" }], intent: said }, { actor: m.actor, threadId: s.threadId, memberSaid: [said] } as Parameters<typeof callTool>[2]);
    expect(c).toMatchObject({ kind: "refused", says: expect.stringMatching(/studio_decompose/) });
  });
});
