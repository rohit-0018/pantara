// client call 2026-11-21 (38:02): one notice when Pantara AI finishes a project's run, not one per brick.
import { describe, it, expect, afterEach } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type WorkResult } from "@/core/ports/engine";
import { create } from "@/modules/projects/acts/project";
import { doAiWork } from "../jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const engine = (fails: string[] = []): DecisionEngine => ({ name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; },
  async work(r): Promise<WorkResult> { return fails.includes(r.title) ? { outcome: "error", reason: "down" } : { outcome: "answered", title: `${r.title} made`, body: "Made.", svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; } });
afterEach(() => setEngineForTests(null));

const row = (seq: number, title: string) => ({ seq, title, fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind: "research", what: "A report" } });

async function setUp(project: boolean, title = "Palm") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const proj = project ? shows(await create({ title, jobIds: [] }, { actor })) : null;
  const plan = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, project_id: proj?.id ?? null, objective: "Open Palm", state: "draft", rows: JSON.stringify([row(1, "Brand"), row(2, "Menu"), row(3, "Research")]) }).execute();
  const works = [1, 2, 3].map(() => uuidv7());
  await db().insertInto("studio_ai_works").values(works.map((id, i) => ({ id, company_id: co.id, person_id: p.id, plan_id: plan, seq: i + 1, kind: "text", title: ["Brand", "Menu", "Research"][i]!, state: "running" }))).execute();
  const notices = () => db().selectFrom("notifications").select(["kind", "title", "href"]).where("person_id", "=", p.id).where("kind", "like", "studio.ai_%").execute();
  return { works, proj, notices, plan, p, co };
}

describe("Pantara AI finishing a project's bricks", () => {
  it("tells the member once, when the run's last brick lands, with a link to the project's map", async () => {
    setEngineForTests(engine());
    const s = await setUp(true);
    await doAiWork(s.works[0]!); await doAiWork(s.works[1]!);
    expect(await s.notices()).toEqual([]);
    await doAiWork(s.works[2]!);
    expect(await s.notices()).toEqual([{ kind: "studio.ai_run_done", title: "3 bricks of project Palm were completed by Pantara AI", href: `/projects/${s.proj!.code}?tab=map` }]);
  });

  it("counts only the bricks made when the last one fails", async () => {
    setEngineForTests(engine(["Research"]));
    const s = await setUp(true);
    for (const w of s.works) await doAiWork(w);
    expect((await s.notices()).map((n) => n.title)).toEqual(["2 bricks of project Palm were completed by Pantara AI"]);
  });

  it("keeps one notice per piece for a plan in no project", async () => {
    setEngineForTests(engine());
    const s = await setUp(false);
    for (const w of s.works) await doAiWork(w);
    expect((await s.notices()).map((n) => n.kind)).toEqual(["studio.ai_work_done", "studio.ai_work_done", "studio.ai_work_done"]);
  });

  it("says a finished piece in the conversation that holds its plan, and nowhere else (audit 2026-11-26)", async () => {
    setEngineForTests(engine(["Menu"]));
    const s = await setUp(false);
    const thread = uuidv7(); const other = uuidv7();
    await db().insertInto("assistant_threads").values([{ id: thread, company_id: s.co.id, person_id: s.p.id, title: "palm", screen: "/studio", surface: "studio", plan_ids: [s.plan] }, { id: other, company_id: s.co.id, person_id: s.p.id, title: "x", screen: "/studio", surface: "studio" }] as never).execute();
    await doAiWork(s.works[0]!); await doAiWork(s.works[1]!);
    const said = await db().selectFrom("assistant_turns").select(["thread_id", "body"]).where("thread_id", "in", [thread, other]).execute();
    expect(said).toContainEqual({ thread_id: thread, body: 'Pantara AI made "Brand made". It is ready above to open, download or change.' });
    // the one that failed is said there too, so the card's "Started" is never the last word (design/38 #3); nothing in the other thread
    expect(said.filter((x) => x.thread_id === thread && x.body.endsWith("Open the piece to try again."))).toHaveLength(1);
    expect(said.every((x) => x.thread_id === thread)).toBe(true);
  });

  it("tells once when every brick of the run failed", async () => {
    setEngineForTests(engine(["Brand", "Menu", "Research"]));
    const s = await setUp(true);
    for (const w of s.works) await doAiWork(w);
    expect(await s.notices()).toEqual([{ kind: "studio.ai_run_done", title: "3 bricks of project Palm could not be made by Pantara AI", href: `/projects/${s.proj!.code}?tab=map` }]);
  });

  it("counts a run as the pieces started in one write, not ones started before it", async () => {
    setEngineForTests(engine());
    const s = await setUp(true);
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: s.co.id, person_id: s.p.id, plan_id: s.plan, seq: 1, kind: "text", title: "Brand", state: "running", created_at: new Date(Date.now() - 10_000) }).execute();
    for (const w of s.works) await doAiWork(w);
    expect((await s.notices()).map((n) => n.title)).toEqual(["3 bricks of project Palm were completed by Pantara AI"]);
  });

  it("keeps the piece made when its notice fails", async () => {
    setEngineForTests(engine());
    const s = await setUp(true, "Boom notice");
    await sql`create or replace function test_notice_fails() returns trigger language plpgsql as $$ begin if new.title like '%Boom notice%' then raise exception 'notice down'; end if; return new; end $$`.execute(db());
    await sql`create trigger test_notice_fails before insert on notifications for each row execute function test_notice_fails()`.execute(db());
    try {
      for (const w of s.works) await doAiWork(w);
    } finally {
      await sql`drop trigger test_notice_fails on notifications`.execute(db());
    }
    expect((await db().selectFrom("studio_ai_works").select("state").where("plan_id", "=", s.plan).execute()).map((w) => w.state)).toEqual(["done", "done", "done"]);
    expect(await s.notices()).toEqual([]);
  });
});
