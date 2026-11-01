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
import { runTurn, claimsSave, type TurnEvent } from "../loop";
import { actOf } from "../catalogue";
import { say } from "../acts/say";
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

const JOB = { title: "Index the bridge events", description: "x", fieldId: "PR", price: "80000", currency: "GBP", criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" };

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
    expect(await suggest("", other.actor)).not.toHaveLength(0);
  });
  it("a question already asked in the conversation is not offered again; the plan's next field is (tester 2026-10-29)", async () => {
    const { p, co, actor } = await company();
    const id = uuidv7(); const posted = "00000000-0000-4000-8000-0000000000aa";
    const r = (seq: number, fieldId: string, price: string) => ({ seq, title: `Job ${seq}`, fieldId, price, currency: "GBP", criteria: ["x"], dependsOn: [], postedJobId: posted });
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Build a video player", state: "posted", rows: JSON.stringify([r(1, "FE", "800000"), r(2, "DS", "600000"), r(3, "FE", "100000")]) }).execute();
    expect(await nextSteps(actor, { planId: id })).toEqual(["Who has delivered work in Front End?"]);
    expect(await nextSteps(actor, { planId: id, asked: ["  who has delivered work in front end? "] })).toEqual(["Who has delivered work in Design?"]);
    expect(await nextSteps(actor, { planId: id, asked: ["Who has delivered work in Front End?", "Who has delivered work in Design?"] })).toEqual([]);
    // an action is not a question answered: "Post the plan" declined with "Not now" comes back
    const draft = uuidv7();
    await db().insertInto("studio_plans").values({ id: draft, company_id: co.id, person_id: p.id, objective: "Ship it", state: "draft", rows: JSON.stringify([{ ...r(1, "FE", "1000"), postedJobId: null }]) }).execute();
    setEngineForTests(model(async () => ""));
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests();
    try { expect(await nextSteps(actor, { planId: draft, asked: ["Post the plan"] })).toContain("Post the plan"); }
    finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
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
    expect(r.parts.find((p) => p.type === "did")).toMatchObject({ ok: false, act: "studio_editRows", says: expect.stringMatching(/did not ask for this/) });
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
    "I've repriced rows 4 to 8.", "I raised step 2 to £2,000.", "I took row 7 out.", "I have made the changes.", "That’s done.", "Saved.",
  ])("reads %s as a claim that something was saved", (said) => expect(claimsSave(said)).toBe(true));
  it.each([
    "3 steps are priced and 4 are not.", "The price is set by settled work in the field.", "Prices are updated when you save.",
    "I can set them to 100 if you like.", "Shall I set all jobs to 100?", "Should I raise step 2?", "Do I set a price for row 4?", "I haven't saved anything yet.", "I'll update the prices once you confirm.",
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
    for (const [message, reply] of [["which steps are priced?", "3 are priced."], ["we could add a mobile app later", "A good idea for later."], ["thanks", "Glad to help."], ["ok thanks", "Any time."], ["ok", "Noted."]] as const) {
      expect((await run(message, reply)).parts.some((p) => p.type === "did"), message).toBe(false); // a question, talk, or thanks asks for nothing
    }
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
    expect(r.text).toBe("No answer came back this time, and nothing was changed. Ask again.");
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
    expect(m.usage).toEqual({ input: 11, output: 7 }); // a cache read is billed at a tenth
  });
  it("takes a turn only from Pantara's own pages", () => {
    const req = (h: Record<string, string>) => new Request("http://localhost:3000/api/studio/turn", { method: "POST", headers: h });
    expect(sameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.example", host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});
