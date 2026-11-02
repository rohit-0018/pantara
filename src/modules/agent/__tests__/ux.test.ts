// Inline edit on a brick and conversation search (design/29 §Inline edit, §Search).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { editBrick } from "../brick-edit";
import { searchThreads } from "../queries";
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
const rowsOf = async (id: string) => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as { seq: number; title: string; price: string | null }[];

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
