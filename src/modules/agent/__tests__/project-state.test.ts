// A project's own conversation carries the project as it stands, every turn (Kirill, Telegram 2026-12-07: the project's Studio offered to
// make a website it had already made; call 2026-12-07 40:05: what was settled in the Studio was lost once the plan became a project).
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, assemble, turnScope, contextFor, PROJECT_STATE_LINE } from "../loop";
import { earlierDigest } from "../context";
import { projectStateFor, STATE_CHARS } from "@/modules/projects/queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

async function withMadeSite() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  const actor = await actorFor(p.id, co.id, "owner");
  const projectId = uuidv7(); const code = `P-S${projectId.slice(-5).toUpperCase()}`;
  await db().insertInto("projects").values({ id: projectId, code, company_id: co.id, title: "Hearth & Crumb", objective: "Open a bakery in Bristol" }).execute();
  const planId = uuidv7(); const workId = uuidv7();
  const row = { seq: 1, title: "Bakery website", fieldId: "FE", typeCode: null, price: "900", currency: "GBP", criteria: ["Live"], scope: null, dependsOn: [], phase: "build", ai: { kind: "website", what: null }, by: "ai", postedJobId: null };
  const basis = { summary: "", answers: [{ answer: 1, effect: "You chose a small walk-in bakery, so the fit-out is sized for that", rows: [1] }], assumptions: [], leftOut: [] };
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, project_id: projectId, objective: "Open a bakery in Bristol", state: "draft", rows: JSON.stringify([row]), basis: JSON.stringify(basis) }).execute();
  await db().insertInto("studio_ai_works").values({ id: workId, company_id: co.id, person_id: p.id, plan_id: planId, seq: 1, kind: "site", title: "Hearth & Crumb website", state: "done", credits: 0, body: "A warm one-page site for the bakery.", version: 2 } as never).execute();
  const threadId = uuidv7();
  await db().insertInto("assistant_threads").values({ id: threadId, company_id: co.id, person_id: p.id, title: "Hearth & Crumb", screen: "/studio", surface: "studio", project_id: projectId }).execute();
  return { actor, project: { id: projectId, code, title: "Hearth & Crumb" }, threadId, workId };
}

describe("the project's state in its own conversation", () => {
  it("names the website Pantara AI made, its version and link, and the answers that shaped the plan, outside the cached rules", async () => {
    // @spec design/35 · project state card (Kirill, Telegram 2026-12-07)
    const { actor, project, threadId, workId } = await withMadeSite();
    let req: ConverseRequest | null = null;
    setEngineForTests(model(async (r) => { req = r; return "It is made."; }));
    await runTurn({ actor, threadId, message: "make me a website", history: [], planIds: [], project, emit: () => {} });
    const sent = req as unknown as ConverseRequest;
    expect(sent.system).toContain(PROJECT_STATE_LINE);
    expect(sent.system).toContain(`Pantara AI made "Hearth & Crumb website" v2, /projects/${project.code}?open=${workId}`);
    expect(sent.system).toContain("You chose a small walk-in bakery");
    expect(sent.system).toContain("never say it cannot be made here");
    expect(sent.staticChars).toBeGreaterThan(0);
    expect(sent.system.slice(0, sent.staticChars)).not.toContain("Hearth & Crumb website"); // the state changes turn to turn: never in the cached rules
  });

  it("over the cap drops whole older plans, never the newest plan's made website; another company reads nothing", async () => {
    // @spec review 2026-12-08 · the cap keeps the newest
    const { actor, project, workId } = await withMadeSite();
    const big = Array.from({ length: 30 }, (_, i) => ({ seq: i + 1, title: `Older job number ${i + 1} with a long enough title to fill`, fieldId: "FE", price: "100", by: "market", postedJobId: null }));
    for (let i = 0; i < 4; i++) await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId, project_id: project.id, objective: `Old plan ${i}`, state: "draft", rows: JSON.stringify(big), created_at: new Date(Date.now() - (i + 1) * 86_400_000) } as never).execute();
    const s = await projectStateFor(project.id, actor);
    expect(s.length).toBeLessThanOrEqual(STATE_CHARS);
    expect(s).toContain(`?open=${workId}`);
    expect(s).toMatch(/older plans? left out here/);
    const other = await makePerson();
    expect(await projectStateFor(project.id, await actorFor(other.id, (await makeCompany(other.id)).id, "owner"))).toBe("");
  });

  it("meters the next turn from the same assembly the turn sends", async () => {
    // @spec design/31 · the meter is the server's own count (Kirill, Telegram 2026-12-07)
    const { actor, project, threadId } = await withMadeSite();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "member", body: "x".repeat(4000) }).execute();
    const a = { actor, threadId, message: "", history: [{ role: "member" as const, body: "x".repeat(4000) }], planIds: [], project, job: null, goal: null, earlier: "" };
    const got = await assemble(a, await turnScope(a));
    const m = (await contextFor(threadId, actor, "anthropic/claude-sonnet-5.5"))!;
    expect(Math.abs(m.used - (got.system.length + JSON.stringify(got.tools).length + 4000) / 4)).toBeLessThan(6);
    expect(m.parts!.reduce((n, x) => n + x.tokens, 0)).toBe(m.used);
    expect(m.parts!.find((x) => x.key === "scope")!.tokens).toBeGreaterThan(got.sizes.scope / 4 - 2);
    expect(await contextFor(threadId, await actorFor((await makePerson()).id, null, null), undefined)).toBeNull(); // another person's: not theirs to meter
  });

  it("leaves a Not done a later Done made good out of the digest (call 2026-12-07, 01:03:56)", () => {
    const d = earlierDigest([{ role: "member", body: "post it" }, { role: "assistant", body: "Not done: the price is missing." }, { role: "member", body: "£500" }, { role: "assistant", body: "Done: posted." }, { role: "assistant", body: "Not done: no change." }]);
    expect(d.text).not.toContain("the price is missing");
    expect(d.text).toContain("Done: posted.");
    expect(d.text).toContain("Not done: no change."); // one after the last Done still stands
  });
});
