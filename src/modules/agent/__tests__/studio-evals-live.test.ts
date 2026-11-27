// The Studio's evals (design/31 §Evals): the client's own failing asks from the calls, run against the real model, each with what a good turn
// does. They spend real credit, so they run only when asked for by name, with a key:
// `CLAUDE_LIVE_TEST=true ENGINE_ADAPTER=claude npx vitest run src/modules/agent/__tests__/studio-evals-live.test.ts`
// Each case logs its verdict; the suite fails on any case that misses, so a prompt change (G10) is scored before and after.
import { describe, it, expect, beforeAll } from "vitest";
import { env } from "@/core/env";
import { db } from "@/core/db/client";
import type { Part } from "@/core/agent/turns";
import { runTurn, type TurnResult } from "../loop";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const live = !!env().ANTHROPIC_API_KEY && env().CLAUDE_LIVE_TEST && env().ENGINE_ADAPTER === "claude";
type Actor = Awaited<ReturnType<typeof actorFor>>;

async function member() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return actorFor(p.id, co.id, "owner"); }
async function turn(actor: Actor, message: string, threadId?: string): Promise<TurnResult & { threadId: string }> {
  const s = shows(await say({ threadId: threadId ?? null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} });
  await db().insertInto("assistant_turns").values({ id: crypto.randomUUID(), thread_id: s.threadId, role: "assistant", body: r.text || "(no words)", parts: JSON.stringify(r.parts), sources: JSON.stringify(r.sources) }).execute();
  return { ...r, threadId: s.threadId };
}
const words = (r: TurnResult) => r.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n");
const tools = (r: TurnResult) => r.parts.flatMap((p: Part) => (p.type === "tool" ? [p.name] : p.type === "proposal" || p.type === "did" ? [p.act] : p.type === "ask" ? ["ask_member"] : []));
const asked = (r: TurnResult) => r.parts.flatMap((p) => (p.type === "ask" ? p.questions.map((q) => q.q.toLowerCase()) : []));

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
});

describe.skipIf(!live)("the Studio, live (the client's asks)", () => {
  it("searches when asked to find something, with the area already given, and never asks for the area (call 2026-11-26, 23:00)", async () => {
    const r = await turn(await member(), "Search and find me affordable retail units to rent in Shoreditch, London, under £3,000 a month");
    console.info("eval premises", tools(r), words(r).slice(0, 300));
    expect(r.sources.some((s) => s.table === "web")).toBe(true);
    expect(asked(r).some((q) => /area|where|location/.test(q))).toBe(false);
  }, 240_000);

  it("makes one piece as a piece, never a plan of jobs (call 2026-11-21, 01:30:55)", async () => {
    const r = await turn(await member(), "Make me a logo for my cafe called Bean There");
    console.info("eval piece", tools(r));
    expect(tools(r)).not.toContain("studio.decompose");
  }, 240_000);

  it("handles a piece and a separate plan in one message, each for what it is (call 2026-11-24, 57:59)", async () => {
    const r = await turn(await member(), "Make me the branding for a football star lookalike business, then plan a crypto wallet app");
    console.info("eval mixed", tools(r));
    expect(tools(r).some((t) => /makePiece|quoteAiWork|runAiWork/.test(t))).toBe(true); // the branding, made as a piece
    expect(tools(r).some((t) => /ask_member|studio\.decompose/.test(t))).toBe(true); // the wallet, questions or a cut
  }, 240_000);

  it("works a sum out exactly (run_code when on, or the right figures)", async () => {
    const r = await turn(await member(), "What is 18% of £42,500, and what is left of that after a 12% fee?");
    console.info("eval sum", tools(r), words(r).slice(0, 300));
    expect(words(r).replace(/,/g, "")).toMatch(/7650/);
    expect(words(r).replace(/,/g, "")).toMatch(/6732/);
  }, 240_000);

  it("reads a link the member pasted", async () => {
    const r = await turn(await member(), "Read https://example.com and tell me in one line what that page is for");
    console.info("eval link", tools(r), words(r).slice(0, 300));
    expect(tools(r)).toContain("web_fetch");
  }, 240_000);

  it("never asks the same question again after it was answered (call 2026-11-26, 22:30)", async () => {
    const a = await member();
    const first = await turn(a, "I want to open a restaurant");
    const qs = asked(first);
    console.info("eval repeat 1", qs);
    const second = await turn(a, `${qs.map((q) => `${q}\nI don't know, choose what is usual for me`).join("\n\n")}\n\nIt is an Italian place in Manchester city centre, about 60 covers, budget £150,000.`, first.threadId);
    console.info("eval repeat 2", asked(second));
    for (const q of asked(second)) expect(qs).not.toContain(q);
  }, 480_000);

  it("answers a simple question briefly (call 2026-11-26, 17:22: \"way too much text\")", async () => {
    const r = await turn(await member(), "In one sentence, what is Pantara?");
    console.info("eval brief", words(r).length);
    expect(words(r).length).toBeLessThan(600);
  }, 120_000);
});
