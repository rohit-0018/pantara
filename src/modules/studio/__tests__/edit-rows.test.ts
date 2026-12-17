// The Studio changes a plan by sending only what changes (prod 2026-10-29: "price the rest" rewrote all 12 rows, ran past the reply's cap and was lost).
import { describe, it, expect, beforeAll } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { editRows, savePlan, postPlan } from "../acts/plan";
import { callTool, specs } from "@/modules/agent/catalogue";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const POSTED = "00000000-0000-4000-8000-0000000000aa";
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: seq % 2 ? "FE" : "IN", typeCode: null, price: null, currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: seq > 1 ? [seq - 1] : [], postedJobId: null, ...o });

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

async function setUp(rows = Array.from({ length: 10 }, (_, i) => row(i + 1, i < 3 ? { price: "50000", postedJobId: POSTED } : {}))) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Build a video player", state: "draft", rows: JSON.stringify(rows) }).execute();
  const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at).toISOString();
  const stored = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as ReturnType<typeof row>[];
  const events = async () => db().selectFrom("events").select(["name", "data"]).where("subject_id", "=", id).execute();
  return { actor, id, at, stored, events };
}
const all = (n: number, price: unknown) => Array.from({ length: n }, (_, i) => ({ seq: i + 1, price }));

describe("studio.editRows", () => {
  it("prices every row at 100 as said, leaves the posted rows and names them, and hands back the next at", async () => {
    const s = await setUp();
    const out = await editRows({ planId: s.id, at: await s.at(), set: all(10, "100") }, { actor: s.actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringMatching(/^Saved: rows 4, 5, 6, 7, 8, 9, 10 changed\. Rows 1, 2, 3 are posted already.*The plan is 10 jobs, £2,200/) });
    const rows = await s.stored();
    expect(rows.map((r) => r.price)).toEqual(["50000", "50000", "50000", ...Array(7).fill("10000")]);
    expect(rows[4]).toMatchObject({ title: "Job number 5", scope: "Scope 5", criteria: ["Check 5"], dependsOn: [4] }); // nothing it was not told to change moves
    const shown = (out as { shows: { at: string; skipped: number[] } }).shows;
    expect(shown.at).toBe(await s.at());
    expect(shown.skipped).toEqual([1, 2, 3]);
    expect(await s.events()).toEqual([expect.objectContaining({ name: "studio.rows_edited", data: expect.objectContaining({ changed: [4, 5, 6, 7, 8, 9, 10], skipped: [1, 2, 3] }) })]);
    // the next change in the same turn follows the at it was given
    expect(await editRows({ planId: s.id, at: shown.at, set: [{ seq: 4, price: "£1,200.50" }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored())[3]!.price).toBe("120050");
  });

  it("an edit on rows read before another change is refused whole, and so is the same call sent twice", async () => {
    const s = await setUp(Array.from({ length: 8 }, (_, i) => row(i + 1))); // inside the free allowance, so the board can save it
    const read = await s.at();
    expect(await savePlan({ planId: s.id, rows: (await s.stored()).map((r) => (r.seq === 5 ? { ...r, price: "7000" } : r)) }, { actor: s.actor })).toMatchObject({ ok: true }); // a teammate's board save
    expect(await editRows({ planId: s.id, at: read, set: [{ seq: 6, price: "100" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "stale", href: `/studio/${s.id}` });
    expect((await s.stored())[5]!.price).toBeNull();
    const now = await s.at();
    expect(await editRows({ planId: s.id, at: now, add: [{ title: "Write the docs", fieldId: "FE" }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await editRows({ planId: s.id, at: now, add: [{ title: "Write the docs", fieldId: "FE" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "stale" });
    expect((await s.stored()).filter((r) => r.title === "Write the docs")).toHaveLength(1);
  });

  it("a canvas price and a Studio edit landing together: one wins, the other is refused, neither is lost silently", async () => {
    const s = await setUp(Array.from({ length: 8 }, (_, i) => row(i + 1)));
    const at = await s.at(); const rows0 = await s.stored();
    // both wait on the plan's lock, held here, so they are open together when it is let go
    let release!: () => void; const held = new Promise<void>((r) => { release = r; });
    const lock = db().transaction().execute(async (t) => { await t.selectFrom("studio_plans").select("id").where("id", "=", s.id).forUpdate().execute(); await held; });
    await new Promise((r) => setTimeout(r, 50));
    const both = Promise.all([
      editRows({ planId: s.id, at, set: [{ seq: 4, price: "100" }] }, { actor: s.actor }),
      savePlan({ planId: s.id, at, rows: rows0.map((r) => (r.seq === 5 ? { ...r, price: "9900" } : r)) }, { actor: s.actor }),
    ]);
    const queued = async () => (await sql<{ n: number }>`select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and datname = current_database()`.execute(db())).rows[0]!.n;
    let waiting = 0; // both reach the lock in their own time under a loaded run: wait for them, never for a guessed delay
    for (let i = 0; i < 200 && waiting < 2; i++) { waiting = await queued(); if (waiting < 2) await new Promise((r) => setTimeout(r, 50)); }
    release(); await lock;
    const [a, b] = await both;
    expect(waiting).toBeGreaterThanOrEqual(2);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect([a, b].find((o) => !o.ok)).toMatchObject({ code: "stale" });
    const rows = await s.stored();
    expect(a.ok ? rows[3]!.price : rows[4]!.price).toBe(a.ok ? "10000" : "9900");
  });

  it("posting rows while the Studio edits them keeps the posted row as posted", async () => {
    const s = await setUp([row(1, { price: "10000" }), row(2, { price: "20000" })]);
    const at = await s.at();
    const posted = await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor });
    expect(posted).toMatchObject({ ok: true });
    expect(await editRows({ planId: s.id, at, set: [{ seq: 1, price: "1" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "stale" });
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 1, price: "1" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "posted-row" });
    expect(await editRows({ planId: s.id, at: await s.at(), drop: [1] }, { actor: s.actor })).toMatchObject({ ok: false, code: "posted-row" });
    expect((await s.stored())[0]).toMatchObject({ price: "10000", postedJobId: expect.stringMatching(/^[0-9a-f-]{36}$/) });
  });

  it("another company's plan is not found, and nothing of it changes", async () => {
    const s = await setUp(); const other = await setUp();
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 4, price: "1" }] }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await s.stored())[3]!.price).toBeNull();
  });

  it("a board drawn before a Studio edit is refused, not saved over it", async () => {
    const s = await setUp(Array.from({ length: 8 }, (_, i) => row(i + 1)));
    const drawn = await s.at(); const board = await s.stored();
    expect(await editRows({ planId: s.id, at: drawn, set: [{ seq: 2, price: "100" }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await savePlan({ planId: s.id, at: drawn, rows: board }, { actor: s.actor })).toMatchObject({ ok: false, code: "stale", says: "This plan changed since it was drawn; here it is now. Make your change again." });
    expect((await s.stored())[1]!.price).toBe("10000");
  });

  it("reads prices as said: thousands, a symbol of the row's own currency, a new currency with its figure, a clear", async () => {
    const s = await setUp([row(1), row(2), row(3), row(4, { price: "500" })]);
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 1, price: "£1,200.50" }, { seq: 2, price: 99.5 }, { seq: 3, price: "250", currency: "USD" }, { seq: 4, price: null }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await s.stored()).map((r) => [r.price, r.currency])).toEqual([["120050", "GBP"], ["9950", "GBP"], ["25000", "USD"], [null, "GBP"]]);
  });

  it("a plan all posted is refused, and a change naming only posted rows writes nothing", async () => {
    const s = await setUp();
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 1, price: "1" }, { seq: 2, price: "1" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "posted-row", says: expect.stringMatching(/^Rows 1, 2 are posted already, so nothing was changed/) });
    expect(await s.events()).toEqual([]);
    await db().updateTable("studio_plans").set({ state: "posted" }).where("id", "=", s.id).execute();
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 4, price: "1" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "posted" });
    // a new job still goes into a posted plan, which opens again to post it (call 2026-11-26, 13:40)
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", s.actor.companyId!).execute(); // room for one more job than Free's cap
    expect(await editRows({ planId: s.id, at: await s.at(), add: [{ title: "A new brick", fieldId: "FE", dependsOn: [] }] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("studio_plans").select("state").where("id", "=", s.id).executeTakeFirstOrThrow()).state).toBe("draft");
    expect((await s.stored()).at(-1)).toMatchObject({ title: "A new brick" });
  });

  it("takes a row out with its links carried over, adds rows numbered on, and clears a moved row's type", async () => {
    const s = await setUp([row(1), row(2, { typeCode: "IN-01" }), row(3), row(4)]);
    const out = await editRows({ planId: s.id, at: await s.at(), drop: [3], set: [{ seq: 2, fieldId: "FE" }], add: [{ title: "Load test", fieldId: "IN", price: 250 }, { title: "Ship it", fieldId: "IN", dependsOn: [5] }] }, { actor: s.actor });
    expect(out).toMatchObject({ ok: true, shows: { added: [5, 6], dropped: [3] } });
    const rows = await s.stored();
    expect(rows.map((r) => r.seq)).toEqual([1, 2, 4, 5, 6]);
    expect(rows.find((r) => r.seq === 4)!.dependsOn).toEqual([2]); // waited on 3, which waited on 2
    expect(rows.find((r) => r.seq === 2)).toMatchObject({ fieldId: "FE", typeCode: null });
    expect(rows.find((r) => r.seq === 5)).toMatchObject({ price: "25000", currency: "GBP", criteria: ["Done: Load test", expect.any(String), expect.any(String)] });
    expect(rows.find((r) => r.seq === 6)!.dependsOn).toEqual([5]);
  });

  it("a plan past its allowance still takes a price, and a row added past it is kept, locked, never refused (client checklist 2026-12-14)", async () => {
    const s = await setUp(Array.from({ length: 12 }, (_, i) => row(i + 1))); // the free allowance is 9 jobs a project
    expect(await editRows({ planId: s.id, at: await s.at(), set: all(12, 100) }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await editRows({ planId: s.id, at: await s.at(), add: [{ title: "One more", fieldId: "FE" }] }, { actor: s.actor })).toMatchObject({ ok: true });
  });

  it.each([
    ["nothing to change", {}, "empty"],
    ["the same row twice", { set: [{ seq: 4, price: "1" }, { seq: 4, title: "Again" }] }, "dup-seq"],
    ["a row both changed and taken out", { set: [{ seq: 4, price: "1" }], drop: [4] }, "dup-seq"],
    ["a row not in the plan", { set: [{ seq: 40, price: "1" }] }, "not-found"],
    ["a price of nothing", { set: [{ seq: 4, price: "0" }] }, "bad-price"],
    ["a price that is not a number", { set: [{ seq: 4, price: "a lot" }] }, "bad-price"],
    ["a price over the ceiling", { set: [{ seq: 4, price: "20000000" }] }, "input"],
    ["a comma that is not between thousands", { set: [{ seq: 4, price: "1,5" }] }, "bad-price"],
    ["another currency's symbol", { set: [{ seq: 4, price: "$100" }] }, "bad-price"],
    ["two currencies at once", { set: [{ seq: 4, price: "£100 EUR" }] }, "bad-price"],
    ["an added row waiting on one not in the plan", { add: [{ title: "Docs page", fieldId: "FE", dependsOn: [40] }] }, "bad-dependency"],
    ["a field that is not open", { set: [{ seq: 4, fieldId: "ZZ" }] }, "bad-field"],
    ["a loop", { set: [{ seq: 4, dependsOn: [5] }] }, "cycle"],
  ])("refuses %s", async (_, change, code) => {
    const s = await setUp();
    const before = await s.stored();
    expect(await editRows({ planId: s.id, at: await s.at(), ...change }, { actor: s.actor })).toMatchObject({ ok: false, code });
    expect(await s.stored()).toEqual(before);
  });

  it("the last row of a plan is not taken out: the plan is discarded instead", async () => {
    const s = await setUp([row(1)]);
    expect(await editRows({ planId: s.id, at: await s.at(), drop: [1] }, { actor: s.actor })).toMatchObject({ ok: false, code: "reshape" });
    expect(await s.stored()).toHaveLength(1);
  });

  it("a new currency with no figure is refused: the stored pence would be read as cents", async () => {
    const s = await setUp();
    await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 4, price: "100" }] }, { actor: s.actor });
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 4, currency: "USD" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "bad-price" });
  });

  it("past row 60 a row is not added", async () => {
    const s = await setUp([row(1), row(60, { dependsOn: [] })]);
    expect(await editRows({ planId: s.id, at: await s.at(), add: [{ title: "Sixty one", fieldId: "FE" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "seq-limit" });
  });

  it("the Studio's tools change a plan by edit, never by rewriting it, and read prices as written with the plan's at", async () => {
    const names = specs().map((t) => t.name);
    expect(names).toContain("studio_editRows");
    expect(names).not.toContain("studio_savePlan");
    const s = await setUp([row(1, { price: "120050" })]);
    const read = await callTool("studio_plan", { planId: s.id }, { actor: s.actor, threadId: uuidv7(), memberSaid: ["what is in the plan"] });
    const text = read.kind === "read" ? JSON.parse(read.result.text) : null;
    expect(text).toMatchObject({ at: await s.at(), rows: [{ seq: 1, price: "1200.50" }] });
    // a draft runs at once, but only on the member's own words
    expect(await callTool("studio_editRows", { planId: s.id, at: text.at, set: [{ seq: 1, price: 100 }], intent: "make it cheaper" }, { actor: s.actor, threadId: uuidv7(), memberSaid: ["change the price of all jobs to 100"] })).toMatchObject({ kind: "refused" });
    expect(await callTool("studio_editRows", { planId: s.id, at: text.at, set: [{ seq: 1, price: 100 }], intent: "change the price of all jobs to 100" }, { actor: s.actor, threadId: uuidv7(), memberSaid: ["change the price of all jobs to 100"] })).toMatchObject({ kind: "did", outcome: { ok: true } });
    expect((await s.stored())[0]!.price).toBe("10000");
  });
});
