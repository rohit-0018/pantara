// A project's own conversation carries the project as it stands, every turn (Kirill, Telegram 2026-12-07: the project's Studio offered to
// make a website it had already made; call 2026-12-07 40:05: what was settled in the Studio was lost once the plan became a project).
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, assemble, turnScope, contextFor, PROJECT_STATE_LINE, OTHER_PROJECT_LINE } from "../loop";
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
    const big = Array.from({ length: 30 }, (_, i) => ({ seq: i + 1, title: `Older job number ${i + 1} with a long enough title to fill`, fieldId: "FE", price: "100", currency: "GBP", criteria: ["Done"], dependsOn: [], by: "market", postedJobId: null }));
    for (let i = 0; i < 4; i++) await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId, project_id: project.id, objective: `Old plan ${i}`, state: "draft", rows: JSON.stringify(big), created_at: new Date(Date.now() - (i + 1) * 86_400_000) } as never).execute();
    const s = await projectStateFor(project.id, actor);
    expect(s.length).toBeLessThanOrEqual(STATE_CHARS);
    expect(s).toContain(`?open=${workId}`);
    expect(s).toMatch(/older plans? left out here/);
    expect(s).toContain("1. Bakery website · Pantara AI · 9.00 GBP"); // prices as written, as jobs_edit takes them (QA 2026-12-14 review)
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

  it("counts made and posted as the page does: an older plan's piece the page does not show is not made, every posted job is named", async () => {
    // @spec QA 2026-12-10 #4 · the chat's "what have we made" agrees with the page and links each piece
    const { actor, project, workId } = await withMadeSite();
    const old = uuidv7();
    await db().insertInto("studio_plans").values({ id: old, company_id: actor.companyId!, person_id: actor.personId, project_id: project.id, objective: "Open a bakery in Bristol", state: "draft", rows: JSON.stringify([{ seq: 1, title: "Old logo", fieldId: "BR", price: "300", currency: "GBP", criteria: ["Done"], dependsOn: [], by: "market", postedJobId: null }]), created_at: new Date(Date.now() - 86_400_000) } as never).execute();
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId, plan_id: old, seq: 1, kind: "site", title: "Old logo", state: "done", credits: 0, body: "A logo.", version: 1 } as never).execute();
    await db().insertInto("fields").values({ id: "PR", name: "Print", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 20 }).onConflict((oc) => oc.doNothing()).execute();
    for (let i = 1; i <= 9; i++) {
      const id = uuidv7();
      await db().insertInto("jobs").values({ id, code: `J-QA${String(i).padStart(4, "0")}`, company_id: actor.companyId!, title: `Market job ${i}`, field_id: "PR", price: 1000, currency: "GBP", state: i === 9 ? "withdrawn" : "open", posted_at: new Date() } as never).execute();
      await db().insertInto("project_jobs").values({ project_id: project.id, job_id: id }).execute();
    }
    const s = await projectStateFor(project.id, actor);
    expect(s).toContain(`Made for this project (1): "Bakery website" /projects/${project.code}?open=${workId}`);
    expect(s).toContain("Posted to the Market (9):");
    for (let i = 1; i <= 9; i++) expect(s).toContain(`J-QA${String(i).padStart(4, "0")}`);
  });

  it("links a project named in a conversation that is not its own", async () => {
    const { actor } = await withMadeSite();
    const threadId = uuidv7();
    await db().insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: "Chat", screen: "/studio", surface: "studio" }).execute();
    let req: ConverseRequest | null = null;
    setEngineForTests(model(async (r) => { req = r; return "Open it."; }));
    await runTurn({ actor, threadId, message: "how is my soy candle project?", history: [], planIds: [], project: null, emit: () => {} });
    expect((req as unknown as ConverseRequest).system).toContain(OTHER_PROJECT_LINE);
  });
});
