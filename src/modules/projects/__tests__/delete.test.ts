// Deleting a project (client call 2026-11-13: "there's no delete button"): refused while a job is held, otherwise the jobs, plans and
// conversations stay and only the project, its steps, invitations and documents go; and the project's conversation reads the whole project.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";
import { callTool } from "@/modules/agent/catalogue";
import { create } from "../acts/project";
import { deleteProject } from "../acts/delete";
import { inviteCompany, respondToInvite } from "../acts/project";
import { addDocument } from "../acts/documents";
import { readStored } from "@/core/files";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string) =>
  shows(await post({ title, description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor })) as { jobId: string; code: string };
const plan = (me: Awaited<ReturnType<typeof company>>, projectId: string, objective: string, rows: unknown[]) =>
  db().insertInto("studio_plans").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, objective, project_id: projectId, rows: JSON.stringify(rows) }).returning("id").executeTakeFirstOrThrow();

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("projects.delete", () => {
  it("removes the project and leaves its open jobs, plans and conversations standing", async () => {
    // @spec §Projects · delete
    const me = await company();
    const a = await job(me.actor, "One"), b = await job(me.actor, "Two");
    const p = shows(await create({ title: "Bridge", jobIds: [a.jobId, b.jobId] }, { actor: me.actor })) as { id: string };
    const pl = await plan(me, p.id, "Build the bridge", []);
    const th = uuidv7();
    await db().insertInto("assistant_threads").values({ id: th, company_id: me.co.id, person_id: me.p.id, surface: "studio", project_id: p.id } as never).execute();
    const out = await deleteProject({ projectId: p.id }, { actor: me.actor });
    expect(out.ok).toBe(true);
    expect(await db().selectFrom("projects").select("id").where("id", "=", p.id).executeTakeFirst()).toBeUndefined();
    expect((await db().selectFrom("jobs").select(["state", "project_id"]).where("id", "in", [a.jobId, b.jobId]).execute())).toEqual([{ state: "open", project_id: null }, { state: "open", project_id: null }]);
    expect(await db().selectFrom("project_jobs").select("job_id").where("project_id", "=", p.id).execute()).toEqual([]);
    expect((await db().selectFrom("studio_plans").select("project_id").where("id", "=", pl.id).executeTakeFirstOrThrow()).project_id).toBeNull();
    expect((await db().selectFrom("assistant_threads").select("project_id").where("id", "=", th).executeTakeFirstOrThrow()).project_id).toBeNull();
  });

  it("refuses, naming the job, while somebody holds one of its jobs, and changes nothing", async () => {
    const me = await company(), them = await company();
    const a = await job(me.actor, "One"), held = await job(me.actor, "Held");
    const p = shows(await create({ title: "Bridge", jobIds: [a.jobId, held.jobId] }, { actor: me.actor })) as { id: string };
    expect((await acceptNow({ jobId: held.jobId }, { actor: them.actor })).ok).toBe(true);
    const out = await deleteProject({ projectId: p.id }, { actor: me.actor });
    expect(out).toMatchObject({ ok: false, code: "in-progress" });
    if (!out.ok) expect(out.says).toContain(held.code);
    expect(await db().selectFrom("projects").select("id").where("id", "=", p.id).executeTakeFirst()).toBeDefined();
    expect((await db().selectFrom("jobs").select("project_id").where("id", "=", a.jobId).executeTakeFirstOrThrow()).project_id).toBe(p.id);
  });

  it("refuses, naming the job, while money is held on an open one (review 2026-11-17)", async () => {
    const me = await company(), them = await company();
    const a = await job(me.actor, "Funded");
    const p = shows(await create({ title: "Bridge", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string };
    await db().insertInto("holds").values({ id: uuidv7(), job_id: a.jobId, payer_company_id: me.co.id, payee_company_id: them.co.id, amount: 100, currency: "GBP", rail: "manual", state: "held" }).execute();
    const out = await deleteProject({ projectId: p.id }, { actor: me.actor });
    expect(out).toMatchObject({ ok: false, code: "in-progress" });
    if (!out.ok) expect(out.says).toContain(a.code);
    expect(await db().selectFrom("projects").select("id").where("id", "=", p.id).executeTakeFirst()).toBeDefined();
  });

  it("removes its documents' files and stored copies, and tells the companies invited or in it (review 2026-11-17)", async () => {
    const me = await company(), joined = await company(), asked = await company();
    const p = shows(await create({ title: "Bridge", jobIds: [] }, { actor: me.actor })) as { id: string; code: string };
    const doc = shows(await addDocument({ projectId: p.id, name: "plan.md", file: Buffer.from("Eight staff.") }, { actor: me.actor })) as { documentId: string };
    const file = await db().selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["f.id", "f.storage_key"]).where("d.id", "=", doc.documentId).executeTakeFirstOrThrow();
    expect((await inviteCompany({ projectId: p.id, companyId: joined.co.id, part: "Security review" }, { actor: me.actor })).ok).toBe(true);
    expect((await respondToInvite({ projectId: p.id, decision: "join" }, { actor: joined.actor })).ok).toBe(true);
    expect((await inviteCompany({ projectId: p.id, companyId: asked.co.id, part: "Design" }, { actor: me.actor })).ok).toBe(true);
    expect((await deleteProject({ projectId: p.id }, { actor: me.actor })).ok).toBe(true);
    expect(await db().selectFrom("files").select("id").where("id", "=", file.id).executeTakeFirst()).toBeUndefined();
    await expect.poll(() => readStored({ storage_key: file.storage_key, sealed: true }).then(() => "kept", () => "removed")).toBe("removed");
    const told = (personId: string) => db().selectFrom("notifications").select(["title", "body", "href"]).where("person_id", "=", personId).where("kind", "=", "project.deleted").execute();
    expect(await told(joined.p.id)).toEqual([{ title: `${me.actor.companyName} deleted Bridge`, body: "Your part, Security review, ended with it.", href: `/record/${me.actor.companyHandle}` }]);
    expect(await told(asked.p.id)).toEqual([{ title: `${me.actor.companyName} deleted Bridge`, body: "Its invitation is withdrawn.", href: `/record/${me.actor.companyHandle}` }]);
    expect(await told(me.p.id)).toEqual([]);
  });

  it("is the owning company's alone", async () => {
    const me = await company(), other = await company();
    const p = shows(await create({ title: "Mine", jobIds: [] }, { actor: me.actor })) as { id: string };
    expect(await deleteProject({ projectId: p.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" }); // never told apart from a project that does not exist
    expect(await db().selectFrom("projects").select("id").where("id", "=", p.id).executeTakeFirst()).toBeDefined();
    expect((await deleteProject({ projectId: uuidv7() }, { actor: me.actor })).ok).toBe(false);
  });
});

describe("a project's conversation reads the whole project (client call 2026-11-13)", () => {
  it("gives the brief and every plan, not only the latest, with the jobs", async () => {
    const me = await company();
    const a = await job(me.actor, "One");
    const p = shows(await create({ title: "Cafe", objective: "Open a second cafe", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string };
    await plan(me, p.id, "First cut: premises", [{ seq: 1, title: "Find premises", fieldId: "PR", price: "500" }]);
    await new Promise((r) => setTimeout(r, 5));
    await plan(me, p.id, "Second cut: staff", [{ seq: 1, title: "Hire a manager", fieldId: "PR", price: "300", postedJobId: a.jobId }]);
    const c = await callTool("studio_project", {}, { actor: me.actor, threadId: uuidv7(), projectId: p.id, memberSaid: [] });
    const d = JSON.parse((c as { result: { text: string } }).result.text);
    expect(d.brief.objective).toBe("Open a second cafe");
    expect(d.plans.map((x: { objective: string }) => x.objective)).toEqual(["First cut: premises", "Second cut: staff"]);
    expect(d.plans[1].rows[0]).toMatchObject({ title: "Hire a manager", posted: true });
    expect(d.jobs).toHaveLength(1);
  });
});
