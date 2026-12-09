// A website whose later pass fails keeps the page already written, and a piece run from a project's map is said in the project's own
// conversation (Kirill, Telegram 2026-12-07: a website "Did not finish"; the project's Studio did not know a piece was made).
import { describe, it, expect, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { _resetEnvForTests } from "@/core/env";
import { setEngineForTests, type DecisionEngine, type WorkRequest, type WorkResult } from "@/core/ports/engine";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

vi.mock("@/core/engine/site-photos", async (orig) => ({ ...(await orig<typeof import("@/core/engine/site-photos")>()), fillPhotos: vi.fn(async () => { throw new Error("photo provider down"); }) }));
const { doAiWork } = await import("../jobs");

const fake = (work: (r: WorkRequest) => Promise<WorkResult>): DecisionEngine => ({ name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; }, work });
afterEach(() => { setEngineForTests(null); vi.unstubAllEnvs(); _resetEnvForTests(); });

async function siteInProject() {
  const p = await makePerson(); const co = await makeCompany(p.id); await actorFor(p.id, co.id, "owner");
  const projectId = uuidv7();
  await db().insertInto("projects").values({ id: projectId, code: `P-W${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Hearth & Crumb", objective: "Open a bakery" }).execute();
  const planId = uuidv7();
  const row = { seq: 1, title: "Payroll software website", fieldId: "FE", typeCode: null, price: null, currency: "GBP", criteria: ["Live"], scope: null, dependsOn: [], phase: "build", ai: { can: true, kind: "website", what: "A one-page site" }, by: "ai" };
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, project_id: projectId, objective: "Open a bakery", state: "draft", rows: JSON.stringify([row]) }).execute();
  const threadId = uuidv7(); // the project's own conversation, which never held the plan
  await db().insertInto("assistant_threads").values({ id: threadId, company_id: co.id, person_id: p.id, title: "Hearth & Crumb", screen: "/studio", surface: "studio", project_id: projectId }).execute();
  await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "member", body: "hello" }).execute();
  const workId = uuidv7();
  await db().insertInto("studio_ai_works").values({ id: workId, company_id: co.id, person_id: p.id, plan_id: planId, seq: 1, kind: "site", title: "Website", state: "running", credits: 0 } as never).execute();
  return { workId, threadId };
}

describe("a website's later passes", () => {
  it("keeps the written page when the photographs pass throws, and says it in the project's conversation", async () => {
    vi.stubEnv("SITE_POLISH", "off"); _resetEnvForTests();
    setEngineForTests(fake(async () => ({ outcome: "answered", title: "Hearth & Crumb site", body: "## Pages", svg: null, html: "<section><h1>Hearth &amp; Crumb</h1><p>Bread every morning.</p></section>", sources: [] })));
    const { workId, threadId } = await siteInProject();
    await doAiWork(workId);
    const w = await db().selectFrom("studio_ai_works").selectAll().where("id", "=", workId).executeTakeFirstOrThrow();
    expect(w).toMatchObject({ state: "done", error: null });
    expect(w.html).toContain("Bread every morning.");
    const said = await db().selectFrom("assistant_turns").select("body").where("thread_id", "=", threadId).where("role", "=", "assistant").execute();
    expect(said.map((x) => x.body)).toEqual([expect.stringContaining('Pantara AI made "Hearth & Crumb site"')]);
  });

  it("says a piece that did not finish in the project's conversation too", async () => {
    setEngineForTests(fake(async () => ({ outcome: "error", reason: "engine error" })));
    const { workId, threadId } = await siteInProject();
    await doAiWork(workId);
    expect(await db().selectFrom("studio_ai_works").select("state").where("id", "=", workId).executeTakeFirstOrThrow()).toMatchObject({ state: "failed" });
    const said = await db().selectFrom("assistant_turns").select("body").where("thread_id", "=", threadId).where("role", "=", "assistant").execute();
    expect(said.map((x) => x.body)).toEqual([expect.stringContaining("Open the piece to try again")]);
  });
});
