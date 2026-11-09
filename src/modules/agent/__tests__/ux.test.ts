// Inline edit on a brick and conversation search (design/29 §Inline edit, §Search).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { editBrick } from "../brick-edit";
import { confirmProposal } from "@/core/agent/proposals";
import { actOf } from "../catalogue";
import { searchThreads, searchStudio, projectThreads, spokenThread } from "../queries";
import { openProject } from "../acts/open";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, {});
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
const row = (seq: number, price: string | null, extra: object = {}) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price, currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: seq > 1 ? [1] : [], phase: "build", ...extra });
async function plan(me: Me, rows: object[]) {
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective: "Ship it", state: "draft", rows: JSON.stringify(rows) }).execute();
  return id;
}
async function thread(me: Me, title: string, body?: string) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: me.co.id, person_id: me.p.id, title, screen: "/studio", surface: "studio" }).execute();
  if (body) await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: id, role: "member", body, parts: "[]", sources: "[]", credits: 0 }).execute();
  return id;
}
const atOf = async (id: string) => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at).toISOString();
const rowsOf = async (id: string) => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { seq: number; title: string; price: string | null; dependsOn: number[] }[];

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
});

describe("inline edit on a brick", () => {
  it("saves a price and a title through editRows, leaves an Undo and a turn in the thread", async () => {
    const me = await company(); const id = await plan(me, [row(1, "100000"), row(2, null)]); const tid = await thread(me, "t");
    const out = await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 1, field: "price", value: "1,250.50", threadId: tid });
    expect(out).toMatchObject({ ok: true, undo: expect.any(String), board: { total: 2 } });
    expect((await rowsOf(id)).find((r) => r.seq === 1)!.price).toBe("125050");
    const named = await editBrick(me.actor, { planId: id, at: out.ok ? out.board!.at : "", seq: 2, field: "title", value: "Write the brief", threadId: tid });
    expect(named.ok).toBe(true);
    expect((await rowsOf(id)).find((r) => r.seq === 2)!.title).toBe("Write the brief");
    const turns = await db().selectFrom("assistant_turns").select("parts").where("thread_id", "=", tid).execute();
    expect(turns).toHaveLength(2);
    expect(JSON.stringify(turns.map((t) => t.parts))).toContain('"undo"');
  });

  it("edits a brick's time, scope, field, phase and what it waits on; the board takes the member's weeks into its total (client 2026-11-05)", async () => {
    const me = await company(); const tid = await thread(me, "t");
    const id = await plan(me, [row(1, "100"), row(2, "200"), row(3, "300", { dependsOn: [] })]);
    const value = JSON.stringify({ weeks: 5, scope: "Only the lobby screen", fieldId: "FE", phase: "verify", dependsOn: [1, 3] });
    const out = await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 2, field: "details", value, threadId: tid });
    expect(out.ok).toBe(true);
    expect((await rowsOf(id)).find((r) => r.seq === 2)).toMatchObject({ weeks: 5, scope: "Only the lobby screen", fieldId: "FE", phase: "verify", dependsOn: [1, 3], typeCode: null });
    const b = out.ok ? out.board! : null;
    expect(b!.bricks.find((x) => x.seq === 2)).toMatchObject({ weeks: 5, weeksFrom: "member" });
    expect(b!.weeks).toBeGreaterThanOrEqual(5); // job 2 waits on 1 and 3, so the chain runs through its 5 weeks
    expect(await editBrick(me.actor, { planId: id, at: b!.at, seq: 2, field: "details", value: JSON.stringify({ weeks: 500 }), threadId: tid })).toMatchObject({ ok: false, code: "input" });
    expect(await editBrick(me.actor, { planId: id, at: b!.at, seq: 1, field: "details", value: JSON.stringify({ dependsOn: [2] }), threadId: tid })).toMatchObject({ ok: false, code: "cycle" }); // 1 → 2 → 1 is a loop
    expect(await editBrick(me.actor, { planId: id, at: b!.at, seq: 2, field: "details", value: "{not json", threadId: tid })).toMatchObject({ ok: false, code: "input" });
    expect(await editBrick(me.actor, { planId: id, at: b!.at, seq: 2, field: "details", value: JSON.stringify({ price: "1" }), threadId: tid })).toMatchObject({ ok: false, says: "Nothing to change." }); // only the details' own keys pass
  });

  // @spec §The Studio · 4 (client call 2026-11-03: the member can change the suggested order)
  it("moves a brick: the rows take the new order with their numbers kept, the board follows, and Undo puts the old order back", async () => {
    const me = await company(); const tid = await thread(me, "t");
    const id = await plan(me, [row(1, "100"), row(2, "200"), row(3, "300", { dependsOn: [] }), row(4, null, { dependsOn: [3] })]);
    const out = await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 3, field: "order", value: "3,1,2,4", threadId: tid });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("the order is now #3, #1, #2, #4"), undo: expect.any(String) });
    expect((await rowsOf(id)).map((r) => r.seq)).toEqual([3, 1, 2, 4]);
    expect(out.ok && out.board!.bricks.map((b) => b.seq)).toEqual([3, 1, 2, 4]);
    expect((await rowsOf(id)).find((r) => r.seq === 4)).toMatchObject({ title: "Step 4", dependsOn: [3] }); // nothing else on a row moves
    expect((await confirmProposal(out.ok ? out.undo! : "", me.actor, actOf)).ok).toBe(true);
    expect((await rowsOf(id)).map((r) => r.seq)).toEqual([1, 2, 3, 4]);
  });

  it("refuses an order that puts a brick before one it waits on, one that leaves a row out or names one twice, and the same order again", async () => {
    const me = await company(); const tid = await thread(me, "t");
    const id = await plan(me, [row(1, "100"), row(2, "200"), row(3, "300")]);
    const move = async (value: string) => editBrick(me.actor, { planId: id, at: await atOf(id), seq: 2, field: "order", value, threadId: tid });
    expect(await move("2,1,3")).toMatchObject({ ok: false, code: "order", says: expect.stringContaining("Row 2 waits on row 1, so it can't come before it") });
    expect(await move("1,3")).toMatchObject({ ok: false, code: "input", says: expect.stringContaining("leaves out row 2") });
    expect(await move("1,3,3,2")).toMatchObject({ ok: false, code: "dup-seq" });
    expect(await move("1,2,9")).toMatchObject({ ok: false, code: "not-found" });
    expect(await move("1,x,3")).toMatchObject({ ok: false, code: "input" });
    expect(await move("1,2,3")).toMatchObject({ ok: false, code: "empty" });
    expect(await move("1,3,2")).toMatchObject({ ok: true }); // 2 and 3 both wait only on 1
    expect((await rowsOf(id)).map((r) => r.seq)).toEqual([1, 3, 2]);
  });

  it("edits what done means as one check a line, dropping blanks and bullets; refuses none at all and a posted row", async () => {
    const me = await company(); const id = await plan(me, [row(1, "100000"), row(2, "5000", { postedJobId: uuidv7() })]); const tid = await thread(me, "t");
    const out = await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 1, field: "criteria", value: "- Tests pass\n\n• Deployed to staging \n  Docs updated", threadId: tid });
    expect(out.ok).toBe(true);
    const crit = async () => ((await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { seq: number; criteria: string[] }[]).find((r) => r.seq === 1)!.criteria;
    expect(await crit()).toEqual(["Tests pass", "Deployed to staging", "Docs updated"]);
    expect(await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 1, field: "criteria", value: " \n - \n", threadId: tid })).toMatchObject({ ok: false, code: "input" });
    expect(await editBrick(me.actor, { planId: id, at: await atOf(id), seq: 2, field: "criteria", value: "New check", threadId: tid })).toMatchObject({ ok: false, code: "posted-row" });
    expect(await crit()).toEqual(["Tests pass", "Deployed to staging", "Docs updated"]);
  });

  it("refuses a bad figure, a posted row, a stale plan and another person's conversation, changing nothing", async () => {
    const me = await company(); const other = await company();
    const id = await plan(me, [row(1, "100000"), row(2, "5000", { postedJobId: uuidv7() })]); const tid = await thread(me, "t");
    const at = await atOf(id);
    for (const [seq, value, code] of [[1, "twelve", "bad-price"], [2, "300", "posted-row"]] as const) {
      expect(await editBrick(me.actor, { planId: id, at, seq, field: "price", value, threadId: tid }), `${seq}`).toMatchObject({ ok: false, code });
    }
    expect(await editBrick(me.actor, { planId: id, at: new Date(0).toISOString(), seq: 1, field: "price", value: "300", threadId: tid })).toMatchObject({ ok: false, code: "stale" });
    expect(await editBrick(other.actor, { planId: id, at, seq: 1, field: "price", value: "300", threadId: tid })).toMatchObject({ ok: false });
    expect(await rowsOf(id)).toMatchObject([{ price: "100000" }, { price: "5000" }]);
    expect(await db().selectFrom("assistant_turns").select("id").where("thread_id", "=", tid).execute()).toHaveLength(0);
  });
});

describe("conversation search", () => {
  it("matches a title or a turn, only the person's own studio threads, and takes % and _ literally", async () => {
    const me = await company(); const other = await company();
    const a = await thread(me, "Garden shed quote"); const b = await thread(me, "Other", "Need a 50% deposit_plan"); const c = await thread(me, "Plain", "nothing here");
    const theirs = await thread(other, "Garden shed quote", "Need a 50% deposit_plan");
    const assistantOne = uuidv7();
    await db().insertInto("assistant_threads").values({ id: assistantOne, company_id: me.co.id, person_id: me.p.id, title: "Garden elsewhere", screen: "/home", surface: "dock" }).execute();
    const ids = async (q: string, who = me) => (await searchThreads(who.actor, q)).map((t) => t.id);
    expect(await ids("garden SHED")).toEqual([a]);
    expect(await ids("50% deposit_")).toEqual([b]);
    expect(await ids("%")).toEqual([b]);
    expect(await ids("_")).toEqual([b]);
    expect(await ids("5_% d")).toEqual([]);
    expect(await ids("   ")).toEqual([]);
    expect(await ids("shed", other)).toEqual([theirs]);
    expect(await ids("nothing")).toEqual([c]);
  });
});

describe("one search for everything, and a project's conversations", () => {
  const project = async (me: Me, title: string) => {
    const id = uuidv7();
    await db().insertInto("projects").values({ id, code: `P-T${id.slice(-5).toUpperCase()}`, company_id: me.co.id, title, objective: "" }).execute();
    return id;
  };
  const job = async (me: Me, title: string, held: Me | null, projectId: string | null = null) => {
    const id = uuidv7();
    await db().insertInto("jobs").values({ id, code: `J-T${id.slice(-6).toUpperCase()}`, company_id: me.co.id, title, field_id: "PR", price: 100000n, currency: "GBP", holder_company_id: held?.co.id ?? null, project_id: projectId } as never).execute();
    return id;
  };

  it("finds the company's projects, posted and held jobs and plans, and the person's own conversations, never another company's", async () => {
    const me = await company(); const other = await company();
    const pr = await project(me, "Harbour bridge"); await project(other, "Harbour bridge");
    const posted = await job(me, "Harbour survey", null, pr); const held = await job(other, "Harbour lights", me); await job(other, "Harbour secret", null);
    const pl = await plan(me, [row(1, null)]); await db().updateTable("studio_plans").set({ objective: "Harbour plan" }).where("id", "=", pl).execute();
    const th = await thread(me, "About the harbour");
    const f = await searchStudio(me.actor, "harbour");
    expect(f.projects.map((x) => x.id)).toEqual([pr]);
    expect(f.jobs.map((x) => [x.id, x.held]).sort()).toEqual([[held, true], [posted, false]].sort());
    expect(f.jobs.find((x) => x.id === posted)!.projectId).toBe(pr);
    expect(f.plans.map((x) => x.id)).toEqual([pl]);
    expect(f.threads.map((x) => x.id)).toEqual([th]);
    expect(await searchStudio(me.actor, "h")).toEqual({ threads: [], projects: [], jobs: [], plans: [] });
  });

  it("opens the project's conversation last talked in, or a new one when asked; lists them last talked in first", async () => {
    const me = await company(); const other = await company();
    const pr = await project(me, "Ship it");
    const older = uuidv7(); const newer = uuidv7();
    for (const id of [older, newer]) await db().insertInto("assistant_threads").values({ id, company_id: me.co.id, person_id: me.p.id, title: "t", screen: "/studio", surface: "studio", project_id: pr }).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: older, role: "member", body: "latest words", parts: "[]", sources: "[]", credits: 0 }).execute();
    const shown = async (o: Awaited<ReturnType<typeof openProject>>) => (o.ok ? (o.shows as { threadId: string }).threadId : null);
    expect(await shown(await openProject({ projectId: pr }, { actor: me.actor }))).toBe(older);
    const fresh = await shown(await openProject({ projectId: pr, fresh: true }, { actor: me.actor }));
    expect(fresh).not.toBeNull(); expect([older, newer]).not.toContain(fresh);
    const listed = await projectThreads(pr, me.actor);
    expect(listed[0]).toMatchObject({ id: older, last_said: "latest words" });
    expect(listed).toHaveLength(3);
    expect(await projectThreads(pr, other.actor)).toEqual([]);
    expect((await openProject({ projectId: pr }, { actor: other.actor })).ok).toBe(false);
  });
});

describe("coming back to the Studio", () => {
  it("returns only to a conversation of the person's own with something said in it", async () => {
    const me = await company(); const other = await company();
    const empty = await thread(me, "Opened from a job, nothing said"); const said = await thread(me, "Talked", "Price the pool");
    expect(await spokenThread(said, me.actor)).toBe(true);
    expect(await spokenThread(empty, me.actor)).toBe(false);
    expect(await spokenThread(said, other.actor)).toBe(false);
    expect(await spokenThread("not-a-uuid", me.actor)).toBe(false);
  });
});
