// @spec client call 2026-12-07 · action records: what was done on a project, by whom, read on the project by its own company only
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { HISTORY } from "@/modules/jobs/history-words";
import { create } from "../acts/project";
import { projectActivityOf } from "../activity-queries";
import { ACTIVITY, activityWords, cursorFrom, cursorText } from "../activity";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function owner() { const p = await makePerson(); const co = await makeCompany(p.id); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
type Who = Awaited<ReturnType<typeof owner>>;
const event = (name: string, type: string, id: string, at: string, who: Who | null, data: object = {}) =>
  db().insertInto("events").values({ id: uuidv7(), at: new Date(at), name, subject_type: type, subject_id: id, actor_person_id: who?.p.id ?? null, actor_company_id: who?.co.id ?? null, data: JSON.stringify(data) }).execute();

async function scene() {
  const me = await owner(), maker = await owner();
  const id = shows(await create({ title: "Coffee beans", objective: "Sell coffee beans online", references: [], jobIds: [] }, { actor: me.actor })).id as string;
  await db().insertInto("fields").values({ id: "DS", name: "Design", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const plan = uuidv7(), piece = uuidv7(), job = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: me.co.id, person_id: me.p.id, project_id: id, objective: "Beans", state: "draft", path: "manual", rows: "[]" }).execute();
  await db().insertInto("studio_ai_works").values({ id: piece, company_id: me.co.id, person_id: me.p.id, plan_id: plan, seq: 1, kind: "text", title: "Market report", state: "done", finished_at: new Date("2030-01-03T10:00:00Z") } as never).execute();
  await db().insertInto("jobs").values({ id: job, code: `J-${job.slice(-8).toUpperCase()}`, company_id: me.co.id, title: "Bag design", field_id: "DS", price: 50_000, currency: "GBP", state: "delivered", posted_at: new Date() } as never).execute();
  await db().insertInto("project_jobs").values({ project_id: id, job_id: job }).execute();
  await event("studio.ai_work_started", "studio_plan", plan, "2030-01-02T10:00:00Z", me, { workId: piece });
  await event("job.delivered", "job", job, "2030-01-04T10:00:00Z", maker);
  await event("job.overdue", "job", job, "2030-01-05T10:00:00Z", null);
  await event("studio.ai_work_quoted", "studio_plan", plan, "2030-01-06T10:00:00Z", me); // bookkeeping: no words, not shown
  return { me, maker, id, job };
}

describe("a project's Activity", () => {
  it("reads members, other companies, Pantara AI and Pantara newest first, each with what it was about", async () => {
    const { me, maker, id } = await scene();
    const log = (await projectActivityOf(id, me.actor))!;
    const name = async (who: Who) => ({ person: (await db().selectFrom("persons").select("name").where("id", "=", who.p.id).executeTakeFirstOrThrow()).name, company: (await db().selectFrom("companies").select("name").where("id", "=", who.co.id).executeTakeFirstOrThrow()).name });
    const mine = await name(me), theirs = await name(maker);
    expect(log.rows.map((r) => [r.says, r.about, r.who])).toEqual([
      ["Past its deadline", "Bag design", "Pantara"],
      ["Delivered", "Bag design", theirs.company], // never the other company's person
      ["Pantara AI finished", "Market report", "Pantara AI"],
      ["Pantara AI started", "Market report", mine.person ?? mine.company],
      ["Project started", null, mine.person ?? mine.company],
    ]);
    expect(log.rows[1]!.href).toMatch(/^\/jobs\/J-/);
    expect(log.rows[2]!.href).toMatch(/^\/projects\/P-.+\?open=/);
    expect(log.older).toBeNull();
  });

  it("is the project's own company's: the maker, another company and a visitor read nothing", async () => {
    const { maker, id } = await scene();
    expect(await projectActivityOf(id, maker.actor)).toBeNull();
    expect(await projectActivityOf(id, (await owner()).actor)).toBeNull();
    expect(await projectActivityOf(id, null)).toBeNull();
  });

  it("pages twenty at a time without skipping or repeating, even for events at one moment", async () => {
    const { me, id, job } = await scene();
    for (let i = 0; i < 45; i++) await event("job.question", "job", job, "2030-02-01T10:00:00.123Z", me);
    const seen: string[] = [];
    let after: ReturnType<typeof cursorFrom> = null, pages = 0;
    do { const page = (await projectActivityOf(id, me.actor, after))!; seen.push(...page.rows.map((r) => r.id)); after = cursorFrom(page.older); pages++; } while (after);
    expect(pages).toBe(3);
    expect(seen).toHaveLength(50);
    expect(new Set(seen).size).toBe(50);
  });
});

describe("its words and its place", () => {
  it("every event a job's own History names is named here too, but the ones that are only its ticks, steps and hand-on talks", () => {
    const left = Object.keys(HISTORY).filter((n) => !ACTIVITY[n] && !/^(raise\.|project\.step_|job\.criterion_|job\.hand_on_)/.test(n));
    expect(left).toEqual([]);
    expect(activityWords("project.changed", { order: [] })).toBe("Order changed");
    expect(activityWords("project.changed", {})).toBe("Project edited");
    expect(activityWords("studio.row_by", { by: "market" })).toBe("Brick moved to the Market");
  });
  it("a cursor that is not one is the first page", () => {
    const c = { at: "2026-12-10 10:00:00.123456", id: "01a26121-5780-7dd4-8b56-95ca42bb1296" };
    expect(cursorFrom(cursorText(c))).toEqual(c);
    for (const bad of [undefined, "", "x_y", ["a"], "2026-99-99 10:00:00_01a26121-5780-7dd4-8b56-95ca42bb1296", `${cursorText(c)}'; drop`]) expect(cursorFrom(bad)).toBeNull();
  });
});
