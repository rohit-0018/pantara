// A project's brief (client call 2026-11-07, P15): existing business, context, reference links, collaborators from the same company, and counts from stored rows.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import { create, updateBrief, fromPlan } from "../acts/project";
import { CreateProjectInput } from "../schema";
import { projectByCode } from "../queries";
import { projectPlanIds } from "@/modules/agent/queries";
import { briefOf, projectInsightsOf } from "../workspace-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const colleague = async (companyId: string) => { const p = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: p.id, company_id: companyId, role: "manager" }).execute(); return p; };

describe("project brief", () => {
  it("keeps the context, the links and a colleague, and shows them to the owner", async () => {
    const me = await company(); const mate = await colleague(me.co.id);
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "One cafe in Hackney, 8 staff", references: ["https://example.com/menu"], collaboratorIds: [mate.id], jobIds: [] }, { actor: me.actor }));
    const p = (await projectByCode(out.code, me.actor))!;
    const brief = await briefOf(p, true);
    expect(brief).toMatchObject({ existingBusiness: true, context: "One cafe in Hackney, 8 staff", references: ["https://example.com/menu"] });
    expect(brief.collaborators.map((c) => c.personId)).toEqual([mate.id]);
  });

  it("refuses a collaborator from another company and writes nothing", async () => {
    const me = await company(); const other = await company();
    const out = await create({ title: "Open a second cafe", collaboratorIds: [other.p.id], jobIds: [] }, { actor: me.actor });
    expect(out).toMatchObject({ ok: false, code: "not-a-member" });
    expect(await db().selectFrom("projects").select("id").where("company_id", "=", me.co.id).execute()).toHaveLength(0);
  });

  it("takes only http and https links", () => {
    const base = { title: "Open a second cafe", jobIds: [] };
    expect(CreateProjectInput.safeParse({ ...base, references: ["javascript:alert(1)"] }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, references: ["ftp://example.com/x"] }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, references: ["https://example.com/a", "http://example.com/b"] }).success).toBe(true);
  });

  it("drops the context when the business is not existing, and only the owner may change the brief", async () => {
    const me = await company(); const other = await company();
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "Ours", jobIds: [] }, { actor: me.actor }));
    const id = (await projectByCode(out.code, me.actor))!.id;
    expect((await updateBrief({ projectId: id, existingBusiness: false, context: "Ours", references: [], collaboratorIds: [] }, { actor: other.actor })).ok).toBe(false);
    expect((await updateBrief({ projectId: id, existingBusiness: false, context: "Ours", references: [], collaboratorIds: [] }, { actor: me.actor })).ok).toBe(true);
    const p = (await projectByCode(out.code, me.actor))!;
    expect(await briefOf(p, true)).toMatchObject({ existingBusiness: false, context: null });
  });

  it("hides the context and the collaborators from a reader who is not the owner", async () => {
    const me = await company(); const mate = await colleague(me.co.id);
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "Private numbers", collaboratorIds: [mate.id], jobIds: [] }, { actor: me.actor }));
    const p = (await projectByCode(out.code, me.actor))!;
    expect(await briefOf(p, false)).toMatchObject({ context: null, collaborators: [] });
  });

  it("counts nothing for a project with no jobs", async () => {
    expect(await projectInsightsOf(null)).toMatchObject({ posted: 0, open: 0, saved: 0, questions: 0 });
  });

  it("opens a project from an unposted plan once, links it, and the workspace shows the plan", async () => {
    const me = await company(); const other = await company();
    const id = uuidv7();
    await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective: "Open a second cafe in Central London", state: "draft", rows: JSON.stringify([{ seq: 1, title: "Lease the unit", fieldId: "GN", price: null, currency: "GBP", criteria: ["Signed"], dependsOn: [] }]) }).execute();
    const a = shows(await fromPlan({ planId: id }, { actor: me.actor })) as { id: string; code: string };
    const b = shows(await fromPlan({ planId: id }, { actor: me.actor })) as { id: string; code: string };
    expect(b.code).toBe(a.code);
    expect((await db().selectFrom("studio_plans").select("project_id").where("id", "=", id).executeTakeFirstOrThrow()).project_id).toBe(a.id);
    expect(await projectPlanIds(a.id, me.actor)).toEqual([id]);
    expect(await fromPlan({ planId: id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
  });
});
