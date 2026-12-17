// Market jobs held for a Pantara AI piece post from the server once it is done; the page need not stay open (client checklist 2026-12-14, design/35).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { postAfterAi } from "../acts/plan";
import { postHeld } from "../jobs";
import { heldNow } from "../held";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

const ai = (seq: number, title: string) => ({ seq, title, fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "build", dependsOn: [] as number[], postedJobId: null, by: "ai", ai: { kind: "research", what: "A report", aiHours: null, marketWeeks: null } });
const market = (seq: number, title: string, dependsOn: number[] = []) => ({ seq, title, fieldId: "DS", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn, postedJobId: null, by: "market" });

async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const plan = uuidv7(), work = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "Open a bakery", state: "draft", rows: JSON.stringify([ai(1, "Market research"), market(2, "Shop fit-out", [1]), market(3, "Signage", [2])]) }).execute();
  await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: "text", title: "Market research", state: "running" }).execute();
  const queued = async () => (await db().selectFrom("jobs_queue").select("payload").where("kind", "=", "studio.postHeld").execute()).map((j) => j.payload as Record<string, unknown>).filter((x) => x.planId === plan);
  const rows = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", plan).executeTakeFirstOrThrow()).rows as { seq: number; postedJobId: string | null }[];
  const jobsPosted = () => db().selectFrom("jobs").select(["title", "payment_terms"]).where("company_id", "=", co.id).orderBy("title").execute();
  const notices = () => db().selectFrom("notifications").select(["title", "body", "href"]).where("person_id", "=", p.id).where("kind", "=", "studio.held_not_posted").execute();
  const piece = (state: string) => db().updateTable("studio_ai_works").set({ state }).where("id", "=", work).execute();
  return { p, co, actor, plan, queued, rows, jobsPosted, notices, piece };
}

describe("jobs held for a Pantara AI piece", () => {
  it("are handed to the server with the hold and route confirmed, and the member is told they can leave", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    const o = await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2, 3], hold: "on_post" }, { actor: s.actor });
    expect(shows(o)).toEqual({ seqs: [2, 3] });
    expect(o.ok && o.says).toBe("Rows 2, 3 post once their Pantara AI piece is done; you can leave this page.");
    expect(await s.queued()).toEqual([expect.objectContaining({ seqs: [2, 3], hold: "on_post", personId: s.p.id, companyId: s.co.id })]);
  });

  it("waits while the piece is being made, then posts every row as the member once it is done", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    shows(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2, 3], hold: "on_post" }, { actor: s.actor }));
    const [payload] = await s.queued();
    expect(await postHeld(payload!, undefined)).toEqual({ done: false, cursor: [2, 3], delayMs: 60_000 });
    expect(await s.jobsPosted()).toEqual([]);
    await s.piece("done");
    expect(await postHeld(payload!, [2, 3])).toEqual({ done: true });
    const posted = await s.jobsPosted();
    expect(posted.map((j) => j.title)).toEqual(["Shop fit-out", "Signage"]); // the row after the held row goes too: nothing before it is being made
    expect(posted.every((j) => (j.payment_terms as { hold?: string }).hold === "on_post")).toBe(true);
    expect((await s.rows()).filter((r) => r.postedJobId).map((r) => r.seq)).toEqual([2, 3]);
    expect(await s.notices()).toEqual([]);
  });

  it("lets a row go with one notice when its piece stopped, and never tells twice", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    shows(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2] }, { actor: s.actor }));
    const [payload] = await s.queued();
    await s.piece("failed");
    expect(await postHeld(payload!, [2])).toEqual({ done: true });
    expect(await s.jobsPosted()).toEqual([]);
    const told = await s.notices();
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ title: "A job waiting on Pantara AI was not posted", href: `/studio/${s.plan}` });
    expect(told[0]!.body).toContain('"Shop fit-out" waits on a Pantara AI piece that stopped or was never started');
  });

  it("posts nothing in the name of a member who left the company", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    const m = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: s.co.id, role: "manager" }).execute();
    shows(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2] }, { actor: await actorFor(m.id, s.co.id, "manager") }));
    const [payload] = await s.queued();
    await s.piece("done");
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", m.id).where("company_id", "=", s.co.id).execute();
    expect(await postHeld(payload!, [2])).toEqual({ done: true });
    expect(await s.jobsPosted()).toEqual([]);
  });

  it("stops waiting after a day and says so", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    shows(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2] }, { actor: s.actor }));
    const [payload] = await s.queued();
    expect(await postHeld(payload!, [2], new Date(Date.now() + 25 * 3600_000))).toEqual({ done: true });
    expect((await s.notices())[0]!.body).toContain("is not done yet");
  });

  it("refuses rows that are Pantara AI's own, and another company's plan", async () => {
    // @spec design/35 · held rows post from the server (client checklist 2026-12-14)
    const s = await setUp();
    expect(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: false, code: "none" });
    const other = await makePerson(); const co = await makeCompany(other.id);
    expect(await postAfterAi({ confirmed: true, planId: s.plan, seqs: [2] }, { actor: await actorFor(other.id, co.id, "owner") })).toMatchObject({ ok: false, code: "not-found" });
    expect(await s.queued()).toEqual([]);
  });
});

describe("heldNow", () => {
  it("walks through rows not posted yet to the piece they wait on, as the map does", () => {
    const rows = [ai(1, "Market research"), market(2, "Shop fit-out", [1]), market(3, "Signage", [2]), market(4, "Lease", [])];
    expect(heldNow(rows, () => "running", [2, 3, 4, 1])).toEqual({ ready: [4], waiting: [2, 3], stalled: [], gone: [1] });
    expect(heldNow(rows, () => undefined, [3])).toEqual({ ready: [], waiting: [], stalled: [3], gone: [] });
    expect(heldNow(rows, () => "done", [2, 3])).toMatchObject({ ready: [2, 3] });
  });
});
