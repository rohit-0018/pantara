// @spec client call 2026-12-07 · brick routes: a project's job goes to the Market, to one company, or to one of the poster's societies
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { postPlan } from "@/modules/studio/acts/plan";
import { jobByCode, market } from "@/modules/jobs/queries";
import { goesTo } from "../ui/PostSheet";
import { actorFor, makeCompany, makePerson, makeRoom } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

const row = (seq: number) => ({ seq, title: `Job number ${seq}`, fieldId: "FE", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: null, phase: "build", dependsOn: [] });
beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
});
async function member() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
async function plan() {
  const me = await member(), id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective: "Build a video player", state: "draft", rows: JSON.stringify([row(1), row(2), row(3)]) }).execute();
  return { ...me, id };
}
const roomOf = async (companyId: string) => { const id = await makeRoom(companyId); await db().insertInto("society_members").values({ society_id: id, company_id: companyId, role: "owner" }).execute(); return id; };
const jobsOf = (companyId: string) => db().selectFrom("jobs").select(["id", "code", "title", "direct", "visibility", "society_id", "approval"]).where("company_id", "=", companyId).orderBy("title").execute();

describe("who gets a project's job", () => {
  it("one posting sends each job its own way, and only the Market's is on the market", async () => {
    const s = await plan(), them = await member(), other = await member();
    const societyId = await roomOf(s.co.id);
    const o = await postPlan({ confirmed: true, planId: s.id, __to: [{ seq: 1, companyId: them.co.id }, { seq: 2, societyId }] }, { actor: s.actor });
    expect(o).toMatchObject({ ok: true });
    const [direct, room, open] = await jobsOf(s.co.id);
    expect(direct).toMatchObject({ direct: true, visibility: "members", approval: false });
    expect(room).toMatchObject({ direct: false, visibility: "society", society_id: societyId });
    expect(open).toMatchObject({ direct: false, visibility: "public", approval: true });
    expect(o.says).toContain(`${direct!.code} is offered to `);
    expect(await db().selectFrom("job_invitations").select("company_id").where("job_id", "=", direct!.id).execute()).toEqual([{ company_id: them.co.id }]);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", them.p.id).execute()).map((n) => n.kind)).toContain("job.invited");
    expect(await jobByCode(direct!.code, them.actor)).toBeTruthy();
    expect(await jobByCode(direct!.code, other.actor)).toBeFalsy();
    expect(await jobByCode(room!.code, other.actor)).toBeFalsy();
    const seen = JSON.stringify(await market({}, other.actor), (_, v) => (typeof v === "bigint" ? String(v) : v));
    expect(seen).toContain(open!.code); expect(seen).not.toContain(direct!.code); expect(seen).not.toContain(room!.code);
  });

  it("a route that cannot be used posts nothing at all: your own company, a closed contact rule, a society you are not in", async () => {
    const s = await plan(), shut = await member(), host = await member();
    await db().updateTable("persons").set({ contact_rule: "nobody" }).where("id", "=", shut.p.id).execute();
    expect(await postPlan({ confirmed: true, planId: s.id, __to: [{ seq: 2, companyId: s.co.id }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "self" });
    expect(await postPlan({ confirmed: true, planId: s.id, __to: [{ seq: 2, companyId: shut.co.id }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "contact-rule" });
    expect(await postPlan({ confirmed: true, planId: s.id, __to: [{ seq: 2, societyId: await roomOf(host.co.id) }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect(await postPlan({ confirmed: true, planId: s.id, __to: [{ seq: 2 }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await jobsOf(s.co.id)).toEqual([]);
  });

  it("says on the folded line who gets the job", () => {
    const rooms = [{ id: "r1", name: "Builders" }];
    expect(goesTo(undefined, rooms)).toBeNull();
    expect(goesTo({ seq: 1, kind: "society", to: "r1" }, rooms)).toBe("Only Builders");
    expect(goesTo({ seq: 1, kind: "company", to: " @kestrel " }, rooms)).toBe("Only @kestrel");
    expect(goesTo({ seq: 1, kind: "company", to: "" }, rooms)).toBe("One company");
  });
});
