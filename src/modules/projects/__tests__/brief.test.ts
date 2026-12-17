// A project's brief (client call 2026-11-07, P15): existing business, context, reference links, collaborators from the same company, and counts from stored rows.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import { create, updateBrief, fromPlan } from "../acts/project";
import { CreateProjectInput } from "../schema";
import { projectByCode, projectContext } from "../queries";
import { profileFacts } from "../profile";
import { projectPlanIds } from "@/modules/agent/queries";
import { briefOf, projectInsightsOf } from "../workspace-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const profile = { type: "services", revenue: "50-250k", website: "https://example.com", goal: "grow" } as const;
const colleague = async (companyId: string) => { const p = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: p.id, company_id: companyId, role: "manager" }).execute(); return p; };

describe("project brief", () => {
  it("keeps the context, the links and a colleague, and shows them to the owner", async () => {
    const me = await company(); const mate = await colleague(me.co.id);
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "One cafe in Hackney, 8 staff", profile, references: ["https://example.com/menu"], collaboratorIds: [mate.id], jobIds: [] }, { actor: me.actor }));
    const p = (await projectByCode(out.code, me.actor))!;
    const brief = await briefOf(p, true);
    expect(brief).toMatchObject({ existingBusiness: true, context: "One cafe in Hackney, 8 staff", profile, references: ["https://example.com/menu"] });
    expect(brief.collaborators.map((c) => c.personId)).toEqual([mate.id]);
    expect(brief.profile).toMatchObject({ type: "services", revenue: "50-250k", website: "https://example.com", goal: "grow", tools: [] });
  });

  it("asks an existing business for its type, revenue, website and goal, and takes allowed values only (client call 2026-11-07)", () => {
    const base = { title: "Open a second cafe", jobIds: [], existingBusiness: true };
    expect(CreateProjectInput.safeParse(base).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, profile: { type: "services", revenue: "50-250k", goal: "grow" } }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, profile: { ...profile, revenue: "a lot" } }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, profile: { ...profile, website: "javascript:alert(1)" } }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, profile: { ...profile, tools: ["shopify"] } }).success).toBe(false);
    expect(CreateProjectInput.safeParse({ ...base, profile: { ...profile, team: "", roles: "", tools: ["slack"] } }).success).toBe(true);
    expect(CreateProjectInput.safeParse({ ...base, profile: { ...profile, website: "example.com" } })).toMatchObject({ success: true, data: { profile: { website: "https://example.com" } } });
    expect(CreateProjectInput.safeParse({ title: "Open a second cafe", jobIds: [] }).success).toBe(true);
  });

  it("an existing business made before the profile step still saves edits without one; switching it on asks for the profile (review 2026-11-17)", async () => {
    const me = await company();
    const old = shows(await create({ title: "Old cafe", jobIds: [] }, { actor: me.actor }));
    await db().updateTable("projects").set({ existing_business: true, business_profile: null }).where("id", "=", old.id).execute(); // as 0084 left it
    expect((await updateBrief({ projectId: old.id, existingBusiness: true, context: "Two cafes now", references: ["https://example.com"] }, { actor: me.actor })).ok).toBe(true);
    expect(await db().selectFrom("projects").select(["existing_business", "business_context", "business_profile"]).where("id", "=", old.id).executeTakeFirstOrThrow()).toEqual({ existing_business: true, business_context: "Two cafes now", business_profile: null });
    const fresh = shows(await create({ title: "New cafe", jobIds: [] }, { actor: me.actor }));
    expect(await updateBrief({ projectId: fresh.id, existingBusiness: true }, { actor: me.actor })).toMatchObject({ ok: false, code: "input", says: "Say the type, monthly revenue, website and goal of the business." });
    expect((await updateBrief({ projectId: fresh.id, existingBusiness: true, profile }, { actor: me.actor })).ok).toBe(true);
    expect((await updateBrief({ projectId: fresh.id, existingBusiness: true }, { actor: me.actor })).ok).toBe(false); // a profile once given stays asked for
  });

  it("puts the profile in words for the Studio, and drops it with the existing business", async () => {
    expect(profileFacts({ ...profile, team: "2-5", tools: ["slack"], toolsOther: "Airtable" }).map((f) => [f.label, f.value])).toEqual([["Type of business", "Services"], ["Monthly revenue", "50k to 250k"], ["Website", "https://example.com"], ["Goal for this project", "Grow revenue"], ["Team today", "2 to 5"], ["Tools today", "Slack, Airtable"]]);
    expect(profileFacts({ type: "nonsense" })).toEqual([]);
    const me = await company();
    const made = shows(await create({ title: "Open a second cafe", existingBusiness: true, profile, jobIds: [] }, { actor: me.actor })) as { id: string };
    expect((await projectContext(me.co.id, made.id))!.brief).toMatchObject({ existingBusiness: true, business: [{ label: "Type of business", value: "Services" }, { label: "Monthly revenue", value: "50k to 250k" }, expect.anything(), expect.anything()] });
    expect((await updateBrief({ projectId: made.id, existingBusiness: false, references: [], collaboratorIds: [] }, { actor: me.actor })).ok).toBe(true);
    expect((await db().selectFrom("projects").select("business_profile").where("id", "=", made.id).executeTakeFirstOrThrow()).business_profile).toBeNull();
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
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "Ours", profile, jobIds: [] }, { actor: me.actor }));
    const id = (await projectByCode(out.code, me.actor))!.id;
    expect((await updateBrief({ projectId: id, existingBusiness: false, context: "Ours", references: [], collaboratorIds: [] }, { actor: other.actor })).ok).toBe(false);
    expect((await updateBrief({ projectId: id, existingBusiness: false, context: "Ours", references: [], collaboratorIds: [] }, { actor: me.actor })).ok).toBe(true);
    const p = (await projectByCode(out.code, me.actor))!;
    expect(await briefOf(p, true)).toMatchObject({ existingBusiness: false, context: null });
  });

  it("hides the context and the collaborators from a reader who is not the owner", async () => {
    const me = await company(); const mate = await colleague(me.co.id);
    const out = shows(await create({ title: "Open a second cafe", existingBusiness: true, context: "Private numbers", profile, collaboratorIds: [mate.id], jobIds: [] }, { actor: me.actor }));
    const p = (await projectByCode(out.code, me.actor))!;
    expect(await briefOf(p, false)).toMatchObject({ context: null, collaborators: [] });
  });

  it("counts nothing for a project with no jobs", async () => {
    expect(await projectInsightsOf(null)).toMatchObject({ posted: 0, open: 0, saved: 0, questions: 0 });
  });

  it("counts a project's views from job looks by other companies, never its own, and the offers of other terms (client call 2026-11-07, 16:18)", async () => {
    const me = await company(); const a = await company(); const b = await company();
    const projectId = uuidv7(); const jobId = uuidv7();
    await db().insertInto("fields").values({ id: "PR", name: "Print", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 20 }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("projects").values({ id: projectId, code: `P-V${projectId.slice(-5)}`, company_id: me.co.id, title: "Second cafe" }).execute();
    await db().insertInto("jobs").values({ id: jobId, code: `J-PRV${jobId.slice(-4)}`, company_id: me.co.id, title: "Shop sign", field_id: "PR", price: 1000, currency: "GBP", state: "open", posted_at: new Date() }).execute();
    await db().insertInto("project_jobs").values({ project_id: projectId, job_id: jobId }).execute();
    const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
    await db().insertInto("job_looks").values([{ job_id: jobId, company_id: a.co.id, day: day(0) }, { job_id: jobId, company_id: a.co.id, day: day(20) }, { job_id: jobId, company_id: b.co.id, day: day(1) }, { job_id: jobId, company_id: me.co.id, day: day(0) }] as never).execute();
    await db().insertInto("counter_offers").values({ id: uuidv7(), job_id: jobId, by_company_id: a.co.id, by_person_id: a.p.id, price: 900, currency: "GBP" } as never).execute();
    expect(await projectInsightsOf(projectId)).toMatchObject({ posted: 1, open: 1, views: 3, viewers: 2, viewsWeek: 2, offers: 1 });
  });

  it("leaves withdrawn jobs out of the posted count, as the project's card does (QA 2026-12-12 #47)", async () => {
    const me = await company(); const projectId = uuidv7();
    await db().insertInto("fields").values({ id: "PR", name: "Print", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 20 }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("projects").values({ id: projectId, code: `P-W${projectId.slice(-5)}`, company_id: me.co.id, title: "Third cafe" }).execute();
    const other = await company(); let gone = "";
    for (const state of ["open", "expired", "handed_back", "withdrawn"] as const) {
      const jobId = uuidv7(); if (state === "withdrawn") gone = jobId;
      await db().insertInto("jobs").values({ id: jobId, code: `J-PRW${jobId.slice(-4)}`, company_id: me.co.id, title: "Shop sign", field_id: "PR", price: 1000, currency: "GBP", state, posted_at: new Date() }).execute();
      await db().insertInto("project_jobs").values({ project_id: projectId, job_id: jobId }).execute();
    }
    await db().insertInto("job_looks").values({ job_id: gone, company_id: other.co.id, day: new Date().toISOString().slice(0, 10) } as never).execute();
    expect(await projectInsightsOf(projectId)).toMatchObject({ posted: 1, ever: 4, open: 1, views: 1, viewers: 1 });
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

  it("names a project from a plan by the objective's first sentence and keeps the assumptions in its objective", async () => {
    const me = await company();
    const id = uuidv7(); const objective = 'Open a small cafe in central London, founding the business from nothing. Assumptions where the member said "I don\'t know": a leased unit.';
    await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective, state: "draft", rows: JSON.stringify([]) } as never).execute();
    const made = shows(await fromPlan({ planId: id }, { actor: me.actor })) as { id: string };
    expect(await db().selectFrom("projects").select(["title", "objective"]).where("id", "=", made.id).executeTakeFirstOrThrow()).toEqual({ title: "Open a small cafe in central London, founding the business from nothing", objective: objective.replace("the member said", "you said") }); // said to the owner, not about them (Checklist 35)
  });
});
