// Long work always finishes (client checklist 2026-12-14, item 34): a piece that fails tries again on its own before the member sees an error,
// and a text piece that still fails keeps what it wrote.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type WorkResult } from "@/core/ports/engine";
import { doAiWork } from "../jobs";
import { AI_WORK_TRIES, AI_WORK_TIMEOUT_MS } from "../ai-work";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));

/** An engine whose first `failures` tries come back with an error, after writing a little of the piece. */
function flaky(failures: number) {
  const seen = { tries: 0 };
  const engine: DecisionEngine = { name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; },
    async work(r): Promise<WorkResult> {
      seen.tries++;
      r.onText?.(`# Draft ${seen.tries}\nThe first part of the research.`);
      await new Promise((ok) => setTimeout(ok, 1600)); // past the live-text pause, so the words so far are saved
      r.onText?.(`# Draft ${seen.tries}\nThe first part of the research, and some more.`);
      return seen.tries <= failures ? { outcome: "error", reason: "overloaded" } : { outcome: "answered", title: "Market research made", body: "Made.", svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } };
    } };
  return { engine, seen };
}

async function piece() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  const plan = uuidv7(), work = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "Open a bakery", state: "draft", rows: JSON.stringify([{ seq: 1, title: "Market research", fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind: "research", what: "A report" } }]) }).execute();
  await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: "text", title: "Market research", state: "running" }).execute();
  const row = () => db().selectFrom("studio_ai_works").select(["state", "body", "error"]).where("id", "=", work).executeTakeFirstOrThrow();
  return { work, row };
}

describe("a piece that fails", () => {
  it("has no short cut-off: a researching piece gets twenty minutes, not three", () => {
    // @spec client checklist 2026-12-14 · 34.1 there's no 3-minute cut-off
    expect(AI_WORK_TIMEOUT_MS).toBeGreaterThanOrEqual(20 * 60_000);
  });

  it("tries again on its own and finishes, with no error shown", async () => {
    // @spec client checklist 2026-12-14 · 34.3 if a piece fails, it tries again on its own before showing an error
    const f = flaky(2); setEngineForTests(f.engine);
    const s = await piece();
    expect(await doAiWork(s.work)).toEqual({ done: true });
    expect(f.seen.tries).toBe(3);
    expect(await s.row()).toMatchObject({ state: "done", body: "Made.", error: null });
  });

  it("after every try fails, says so and keeps what it wrote", async () => {
    // @spec client checklist 2026-12-14 · 34.5 if something still fails, say what was saved, and never lose work
    const f = flaky(AI_WORK_TRIES); setEngineForTests(f.engine);
    const s = await piece();
    await doAiWork(s.work);
    expect(f.seen.tries).toBe(AI_WORK_TRIES);
    const r = await s.row();
    expect(r.state).toBe("failed");
    expect(r.error).toContain(`Pantara AI tried this piece ${AI_WORK_TRIES} times`);
    expect(r.error).toContain("What it wrote before it stopped is kept here.");
    expect(r.body).toContain(`# Draft ${AI_WORK_TRIES}`);
  });
});
