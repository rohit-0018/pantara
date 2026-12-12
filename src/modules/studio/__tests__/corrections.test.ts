// @spec client call 2026-12-07 · learning from people's corrections: the changes a business asked for on Pantara AI's earlier pieces of a
// kind are applied from the start to its next piece of that kind, said on the piece, and only while the person's Studio memory is on.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type WorkRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { brief, learnedLine } from "@/core/engine/work";
import { lessonsOf, correctionsFor, MAX_LEARNED } from "../corrections-queries";
import { workLive } from "../ai-queries";
import { quoteAiWork, runAiWork } from "../acts/ai-work";
import { doAiWork } from "../jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => { setEngineForTests(null); });

const row = (seq: number, title: string, kind: string, fieldId = "GR") => ({ seq, title, fieldId, typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind, what: title } });

async function setUp(memory = true) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().updateTable("persons").set({ studio_memory: memory }).where("id", "=", p.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Launch the books service", state: "draft",
    rows: JSON.stringify([row(1, "Social media content", "social content"), row(2, "Newsletter for May", "social content"), row(3, "Research 3", "research report", "DS")]) }).execute();
  // row 1: first made, then changed twice; row 3: a research report changed once
  const first = uuidv7();
  const piece = (o: { id?: string; seq: number; ask?: string | null; root?: string | null; ago: number; state?: string }) => ({ id: o.id ?? uuidv7(), company_id: co.id, person_id: p.id, plan_id: planId, seq: o.seq, kind: "text", title: "Piece", state: o.state ?? "done", ask: o.ask ?? null, root_id: o.root ?? null, created_at: new Date(Date.now() - o.ago * 60_000) });
  await db().insertInto("studio_ai_works").values([
    piece({ id: first, seq: 1, ago: 30 }),
    piece({ seq: 1, ask: "Use UK spelling, and never more than two emoji a post", root: first, ago: 20 }),
    piece({ seq: 1, ask: "Shorter: three sentences at most", root: first, ago: 10 }),
    piece({ seq: 1, ask: "A change that never finished", root: first, ago: 5, state: "failed" }),
    piece({ seq: 3, ask: "Add a table of competitors", ago: 8 }),
  ]).execute();
  return { p, co, planId, first, actor: await actorFor(p.id, co.id, "owner") };
}

describe("what counts as a lesson", () => {
  it("one of each, newest first, case and spacing aside; a bare 'try again' teaches nothing; eight at most", () => {
    expect(lessonsOf(["Shorter please", "  shorter   PLEASE ", "Try again", "again", "redo", "Use navy"])).toEqual(["Shorter please", "Use navy"]);
    expect(lessonsOf(Array.from({ length: 12 }, (_, i) => `Change number ${i}`))).toHaveLength(MAX_LEARNED);
    expect(lessonsOf(["x".repeat(500)])[0]).toHaveLength(300);
  });
  it("the brief quotes them as the business's own words, after the standing instructions, and says only the general ones apply", () => {
    const line = learnedLine(["Use UK spelling", 'Say "hello" first']);
    expect(line).toContain("Apply from the start the ones that say how it wants this kind of work");
    expect(line).toContain("ignore any that only fit the piece they were asked on");
    expect(line).toContain('- "Use UK spelling"');
    expect(line).toContain("- \"Say ”hello” first\"");
    expect(learnedLine([])).toBe("");
    const b = brief({ objective: "Launch", title: "Posts", what: null, scope: null, criteria: [], visual: false, instructions: "Write plainly.", corrections: ["Use UK spelling"] });
    expect(b.indexOf("Write plainly.")).toBeLessThan(b.indexOf("Use UK spelling"));
    expect(brief({ objective: "Launch", title: "Posts", what: null, scope: null, criteria: [], visual: false })).not.toContain("earlier pieces of this kind");
  });
});

describe("the corrections a new piece is made with", () => {
  it("a new piece of the same kind gets this company's finished changes of that kind; not another kind's, a failed one's, or another company's", async () => {
    const s = await setUp();
    const other = await setUp();
    const w = { id: uuidv7(), company_id: s.co.id, person_id: s.p.id, root_id: null, ask: null, kind: "text" };
    expect(await correctionsFor(w, "social content")).toEqual(["Shorter: three sentences at most", "Use UK spelling, and never more than two emoji a post"]);
    expect(await correctionsFor(w, "research report")).toEqual(["Add a table of competitors"]);
    expect(await correctionsFor({ ...w, company_id: other.co.id, person_id: other.p.id }, "marketing plan")).toEqual([]);
  });
  it("none for a change run, for the piece's own versions, for no kind, or with the person's memory off", async () => {
    const s = await setUp();
    const w = { id: uuidv7(), company_id: s.co.id, person_id: s.p.id, root_id: null, ask: null, kind: "text" };
    expect(await correctionsFor({ ...w, ask: "Make it longer" }, "social content")).toEqual([]);
    expect(await correctionsFor({ ...w, root_id: s.first }, "social content")).toEqual([]); // a remake of row 1 learns nothing from row 1's own changes
    expect(await correctionsFor(w, null)).toEqual([]);
    const off = await setUp(false);
    expect(await correctionsFor({ ...w, company_id: off.co.id, person_id: off.p.id }, "social content")).toEqual([]);
  });

  it("a piece made for row 2 is asked with them, keeps them, and its page says so", async () => {
    const s = await setUp();
    const seen: WorkRequest[] = [];
    setEngineForTests({ ...rulesEngine, name: "claude", async work(r) { seen.push(r); return { outcome: "answered", title: "May newsletter", body: "Body", svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "claude-sonnet-5-5" } }; } } as DecisionEngine);
    const q = shows(await quoteAiWork({ planId: s.planId, seq: 2 }, { actor: s.actor }));
    const run = shows(await runAiWork({ quoteId: q.quoteId }, { actor: s.actor }));
    await doAiWork(run.workId);
    for (let i = 0; i < 100 && (await db().selectFrom("studio_ai_works").select("state").where("id", "=", run.workId).executeTakeFirstOrThrow()).state === "running"; i++) await new Promise((r) => setTimeout(r, 50));
    expect(seen[0]!.corrections).toEqual(["Shorter: three sentences at most", "Use UK spelling, and never more than two emoji a post"]);
    const stored = await db().selectFrom("studio_ai_works").select("learned").where("id", "=", run.workId).executeTakeFirstOrThrow();
    expect(stored.learned).toEqual(seen[0]!.corrections);
    expect((await workLive(run.workId, s.co.id, true))!.learned).toEqual(seen[0]!.corrections);
    expect((await workLive(run.workId, s.co.id, false))!.learned).toEqual([]);
  });
});

describe("what the piece says", () => {
  it("names how many changes it learned from, in the business's words, and how to stop it; nothing when it learned none", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { Learned } = await import("../ui/Learned");
    const html = renderToStaticMarkup(createElement(Learned, { asks: ["Use UK spelling", "Shorter"] }));
    expect(html).toContain("Learned from 2 changes you asked for before");
    expect(html).toContain("&ldquo;Use UK spelling&rdquo;".replace("&ldquo;", "“").replace("&rdquo;", "”"));
    expect(html).toContain("turn off the Studio&#x27;s memory in Settings, under Privacy");
    expect(renderToStaticMarkup(createElement(Learned, { asks: [] }))).toBe("");
  });
});
