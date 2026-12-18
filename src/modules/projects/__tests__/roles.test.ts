// Project roles (Checklist 96-97, design/58): one owner; managers run it day to day; members work on the bricks given to them and see prices
// only on those; viewers read what the owner shares and comment; an invited company sees what is shared with it and its own bricks and adds
// its own people to them. People hired from the Market are not members. Every action shows in Activity with who did it.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import { post } from "@/modules/jobs/acts/post";
import { create, addJob, inviteCompany, respondToInvite } from "../acts/project";
import { newPlan } from "../acts/plans";
import { deleteProject } from "../acts/delete";
import { addPerson, removePerson, share, handOver, close, reopen, handBrick, editBrick, suggestJob, decideSuggestion, comment } from "../acts/roles";
import { roleIn } from "../role-queries";
import { projectByCode } from "../queries";
import { peoplePanelOf } from "../people-queries";
import { todoOf } from "../todo-queries";
import { projectActivityOf } from "../activity-queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, name ? { name } : {});
  await db().updateTable("persons").set({ name: name ? `${name} owner` : "Owner" }).where("id", "=", p.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
/** A second person on the owner's company, as a manager or a viewer of the company. */
async function teammate(companyId: string, role: "manager" | "viewer", name: string) {
  const p = await makePerson(); await db().updateTable("persons").set({ name }).where("id", "=", p.id).execute();
  await db().insertInto("memberships").values({ id: uuidv7(), person_id: p.id, company_id: companyId, role } as never).execute();
  return { p, actor: await actorFor(p.id, companyId, role) };
}
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, price: string) => shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
/** A plan in the project with two bricks, as the Studio would have cut it. */
async function plan(projectId: string, companyId: string, personId: string) {
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: companyId, person_id: personId, project_id: projectId, objective: "Open the bakery", state: "draft", path: "manual",
    rows: JSON.stringify([{ seq: 1, title: "Shop fit-out", fieldId: "PR", currency: "GBP", price: "500000", criteria: ["Done"], dependsOn: [], by: "market" }, { seq: 2, title: "Opening flyers", fieldId: "PR", currency: "GBP", price: "20000", criteria: ["Printed"], dependsOn: [], by: "market" }]) } as never).execute();
  return id;
}

async function world() {
  await fields();
  const own = await company("Bakehouse");
  const mgr = await teammate(own.co.id, "manager", "Mona Manager");
  const p = shows(await create({ title: "The bakery", jobIds: [] }, { actor: own.actor }));
  const memberP = await makePerson(); await db().updateTable("persons").set({ name: "Mel Member" }).where("id", "=", memberP.id).execute();
  const memberCo = await makeCompany(memberP.id); const member = await actorFor(memberP.id, memberCo.id, "owner");
  const viewerP = await makePerson(); await db().updateTable("persons").set({ name: "Vic Viewer" }).where("id", "=", viewerP.id).execute();
  const viewerCo = await makeCompany(viewerP.id); const viewer = await actorFor(viewerP.id, viewerCo.id, "owner");
  return { own, mgr, p, member: { p: memberP, actor: member }, viewer: { p: viewerP, actor: viewer } };
}

describe("project roles", () => {
  it("one owner per project: the company owner who started it; a company manager runs it as a manager; a stranger is not on it", async () => {
    // @spec Checklist 96.1 · Owner (one per project)
    const w = await world();
    expect((await roleIn(w.p.id, w.own.actor))?.role).toBe("owner");
    expect((await roleIn(w.p.id, w.mgr.actor))?.role).toBe("manager");
    expect((await roleIn(w.p.id, w.member.actor))?.role).toBeNull();
    expect(await db().selectFrom("project_roles").select("person_id").where("project_id", "=", w.p.id).where("role", "=", "owner").execute()).toEqual([{ person_id: w.own.p.id }]);
    // a stranger cannot add people to a project it is not on, and is not told it exists
    expect(await addPerson({ projectId: w.p.id, email: (await db().selectFrom("persons").select("email").where("id", "=", w.viewer.p.id).executeTakeFirstOrThrow()).email, role: "viewer" }, { actor: w.member.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("only the owner hands over, closes, deletes, shares and adds or removes managers; a manager is refused each with the owner named", async () => {
    // @spec Checklist 96.1 · only the owner changes payment methods, raises limits, adds or removes managers, and hands over or closes the project
    // @spec Checklist 96.2 · a manager can't change payment methods, raise limits or remove the owner
    const w = await world();
    const mgrEmail = (await db().selectFrom("persons").select("email").where("id", "=", w.mgr.p.id).executeTakeFirstOrThrow()).email;
    expect(await close({ projectId: w.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "not-allowed", says: expect.stringMatching(/Only the project's owner/) });
    expect(await handOver({ projectId: w.p.id, personId: w.mgr.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await deleteProject({ projectId: w.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await addPerson({ projectId: w.p.id, email: mgrEmail, role: "manager" }, { actor: w.mgr.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/Only the project's owner adds or removes managers/) });
    expect(await removePerson({ projectId: w.p.id, personId: w.own.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false });
    // the owner names the manager, and only the owner takes a manager down
    expect(await addPerson({ projectId: w.p.id, email: mgrEmail, role: "manager" }, { actor: w.own.actor })).toMatchObject({ ok: true });
    const m2 = await teammate(w.own.co.id, "manager", "Max Manager");
    const m2Email = (await db().selectFrom("persons").select("email").where("id", "=", m2.p.id).executeTakeFirstOrThrow()).email;
    expect(await addPerson({ projectId: w.p.id, email: m2Email, role: "manager" }, { actor: w.own.actor })).toMatchObject({ ok: true });
    expect(await removePerson({ projectId: w.p.id, personId: m2.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/owner adds or removes managers/) });
    expect(await removePerson({ projectId: w.p.id, personId: m2.p.id }, { actor: w.own.actor })).toMatchObject({ ok: true });
    // a manager must be an owner or a manager of the company: someone from outside is a member, never a manager
    expect(await addPerson({ projectId: w.p.id, email: (await db().selectFrom("persons").select("email").where("id", "=", w.member.p.id).executeTakeFirstOrThrow()).email, role: "manager" }, { actor: w.own.actor })).toMatchObject({ ok: false, code: "not-company" });
  });

  it("a manager runs it day to day: adds members and viewers, starts plans, gives bricks out and answers suggestions; a member and a viewer cannot", async () => {
    // @spec Checklist 96.2 · Manager creates plans and bricks, answers the to-do list, invites members, viewers and companies
    // @spec Checklist 96.3 · Member can't post or spend · 96.4 Viewer changes nothing
    const w = await world();
    const email = async (id: string) => (await db().selectFrom("persons").select("email").where("id", "=", id).executeTakeFirstOrThrow()).email;
    expect(await addPerson({ projectId: w.p.id, email: await email(w.member.p.id), role: "member" }, { actor: w.mgr.actor })).toMatchObject({ ok: true, says: "Mel Member added as a member." });
    expect(await addPerson({ projectId: w.p.id, email: await email(w.viewer.p.id), role: "viewer" }, { actor: w.mgr.actor })).toMatchObject({ ok: true });
    expect((await roleIn(w.p.id, w.member.actor))?.role).toBe("member");
    expect((await roleIn(w.p.id, w.viewer.actor))?.role).toBe("viewer");
    // the person added is told, by name of the project
    expect(await db().selectFrom("notifications").select("title").where("person_id", "=", w.member.p.id).where("kind", "=", "project.person_added").execute()).toEqual([{ title: "You are a member on The bakery" }]);
    expect(await addPerson({ projectId: w.p.id, email: await email(w.mgr.p.id), role: "viewer" }, { actor: w.member.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/Only the owner or a manager invites/) });
    expect((await newPlan({ projectId: w.p.id, goal: "Sell online" }, { actor: w.mgr.actor })).ok).toBe(true);
    // a company manager named a member on this project does not run it, whatever their company role
    const named = await teammate(w.own.co.id, "manager", "Nia Named");
    expect(await addPerson({ projectId: w.p.id, email: await email(named.p.id), role: "member" }, { actor: w.own.actor })).toMatchObject({ ok: true });
    expect(await newPlan({ projectId: w.p.id, goal: "Run a pop-up" }, { actor: named.actor })).toMatchObject({ ok: false, code: "not-allowed", says: expect.stringMatching(/A member works on the bricks given to them/) });
    const a = await job(w.own.actor, "Shop sign", "30000");
    expect(await addJob({ projectId: w.p.id, jobId: a.jobId }, { actor: named.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    // the viewer comments and changes nothing
    expect(await comment({ projectId: w.p.id, body: "Looks good from here." }, { actor: w.viewer.actor })).toMatchObject({ ok: true });
    expect(await suggestJob({ projectId: w.p.id, title: "A website" }, { actor: w.viewer.actor })).toMatchObject({ ok: false, code: "not-allowed" });
  });

  it("a member edits the drafts and checklists of the bricks given to them only, and suggests jobs that wait on the to-do list", async () => {
    // @spec Checklist 96.3 · Member works on the bricks given to them, edits those bricks' drafts and checklists, suggests new jobs, which go on the to-do list
    const w = await world();
    const planId = await plan(w.p.id, w.own.co.id, w.own.p.id);
    const email = async (id: string) => (await db().selectFrom("persons").select("email").where("id", "=", id).executeTakeFirstOrThrow()).email;
    await addPerson({ projectId: w.p.id, email: await email(w.member.p.id), role: "member" }, { actor: w.own.actor });
    await addPerson({ projectId: w.p.id, email: await email(w.viewer.p.id), role: "viewer" }, { actor: w.own.actor });
    expect(await handBrick({ projectId: w.p.id, planId, seq: 1, personId: w.member.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: true, says: '"Shop fit-out" is given to Mel Member.' });
    expect(await handBrick({ projectId: w.p.id, planId, seq: 2, personId: w.viewer.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "viewer" });
    expect(await handBrick({ projectId: w.p.id, planId, seq: 2, personId: w.member.p.id }, { actor: w.member.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await editBrick({ projectId: w.p.id, planId, seq: 1, scope: "Counters, shelves and the till; not the ovens.", criteria: ["Counters fitted", "Till working"] }, { actor: w.member.actor })).toMatchObject({ ok: true });
    const rows = (await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { seq: number; scope?: string; criteria: string[] }[];
    expect(rows[0]).toMatchObject({ scope: "Counters, shelves and the till; not the ovens.", criteria: ["Counters fitted", "Till working"] });
    expect(await editBrick({ projectId: w.p.id, planId, seq: 2, title: "Better flyers" }, { actor: w.member.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/not given to you/) });
    expect(await editBrick({ projectId: w.p.id, planId, seq: 1, title: "Viewer's title" }, { actor: w.viewer.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/A viewer reads and comments/) });
    // a suggestion waits on the owner's to-do list; taking it makes a brick on the plan, and the member hears
    const s = await suggestJob({ projectId: w.p.id, title: "A loyalty card", why: "Regulars ask for one." }, { actor: w.member.actor });
    expect(s).toMatchObject({ ok: true, says: expect.stringMatching(/waits on the to-do list/) });
    const todo = (await todoOf({ ...w.p, title: "The bakery", company_id: w.own.co.id }, w.own.actor, []));
    const item = todo.find((t) => t.kind === "suggested")!;
    expect(item).toMatchObject({ title: "A loyalty card", about: "Mel Member suggests this job: Regulars ask for one." });
    expect(await decideSuggestion({ suggestionId: item.key.slice("suggested:".length), decision: "take" }, { actor: w.member.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await decideSuggestion({ suggestionId: item.key.slice("suggested:".length), decision: "take" }, { actor: w.mgr.actor })).toMatchObject({ ok: true });
    const after = (await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { seq: number; title: string }[];
    expect(after.map((r) => r.title)).toEqual(["Shop fit-out", "Opening flyers", "A loyalty card"]);
    expect(await db().selectFrom("notifications").select("title").where("person_id", "=", w.member.p.id).where("kind", "=", "project.suggestion_decided").execute()).toEqual([{ title: "Your suggestion is in The bakery" }]);
    expect((await todoOf({ ...w.p, title: "The bakery", company_id: w.own.co.id }, w.own.actor, [])).some((t) => t.kind === "suggested")).toBe(false);
  });

  it("prices are dropped in the read: a member sees them only on their own bricks; a viewer only once the owner shares the money", async () => {
    // @spec Checklist 96.3 · Member sees prices only on their own bricks · 96.4 Viewer reads what the owner shares
    const w = await world();
    const planId = await plan(w.p.id, w.own.co.id, w.own.p.id);
    const a = await job(w.own.actor, "Shop sign", "30000"), b = await job(w.own.actor, "Window lettering", "12000");
    await addJob({ projectId: w.p.id, jobId: a.jobId }, { actor: w.own.actor }); await addJob({ projectId: w.p.id, jobId: b.jobId }, { actor: w.own.actor });
    const email = async (id: string) => (await db().selectFrom("persons").select("email").where("id", "=", id).executeTakeFirstOrThrow()).email;
    await addPerson({ projectId: w.p.id, email: await email(w.member.p.id), role: "member" }, { actor: w.own.actor });
    await addPerson({ projectId: w.p.id, email: await email(w.viewer.p.id), role: "viewer", sections: ["plans"] }, { actor: w.own.actor });
    await handBrick({ projectId: w.p.id, jobId: a.jobId, personId: w.member.p.id }, { actor: w.own.actor });
    await handBrick({ projectId: w.p.id, planId, seq: 1, personId: w.member.p.id }, { actor: w.own.actor });
    const asMember = (await projectByCode(w.p.code, w.member.actor))!;
    expect(asMember.role).toBe("member");
    expect(asMember.jobs.map((j) => [j.title, j.priceHidden, j.price])).toEqual([["Shop sign", false, 30000n], ["Window lettering", true, 0n]]);
    expect(asMember.totals.cost).toEqual({ GBP: 30000n });
    expect((await projectByCode(w.p.code, w.own.actor))!.totals.cost).toEqual({ GBP: 42000n }); // the owner sees every price
    const panel = (await peoplePanelOf(w.p.id, w.member.actor))!;
    expect(panel.plans![0]!.bricks.map((x) => [x.title, x.price])).toEqual([["Shop fit-out", "£5,000"], ["Opening flyers", null]]);
    expect(panel.handed.map((h) => h.title).sort()).toEqual(["Shop fit-out", "Shop sign"]);
    // the viewer reads the plans the owner shared, with no prices; the owner shares the money and they show
    let asViewer = (await projectByCode(w.p.code, w.viewer.actor))!;
    expect(asViewer.jobs.every((j) => j.priceHidden)).toBe(true);
    expect((await peoplePanelOf(w.p.id, w.viewer.actor))!.plans![0]!.bricks.every((x) => x.price === null)).toBe(true);
    expect(await share({ projectId: w.p.id, personId: w.viewer.p.id, sections: ["plans", "money"] }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await share({ projectId: w.p.id, personId: w.viewer.p.id, sections: ["plans", "money"] }, { actor: w.own.actor })).toMatchObject({ ok: true, says: "Vic Viewer now sees Plans, Money." });
    asViewer = (await projectByCode(w.p.code, w.viewer.actor))!;
    expect(asViewer.jobs.some((j) => j.priceHidden)).toBe(false);
    // a viewer with nothing shared reads no plans in the panel at all
    await share({ projectId: w.p.id, personId: w.viewer.p.id, sections: [] }, { actor: w.own.actor });
    expect((await peoplePanelOf(w.p.id, w.viewer.actor))!.plans).toBeNull();
  });

  it("an invited company works on its own bricks, adds its own people to them, and nothing else; Market hires are not on the project", async () => {
    // @spec Checklist 96.5 · Invited company sees only the sections shared with it and its own bricks, and can add its own people to those bricks
    // @spec Checklist 97 · People hired from the Market aren't project members
    const w = await world();
    const planId = await plan(w.p.id, w.own.co.id, w.own.p.id);
    const partner = await company("Ovenworks");
    const partnerStaff = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: partnerStaff.id, company_id: partner.co.id, role: "manager" } as never).execute();
    await inviteCompany({ projectId: w.p.id, companyId: partner.co.id, part: "Ovens" }, { actor: w.own.actor });
    await respondToInvite({ projectId: w.p.id, decision: "join" }, { actor: partner.actor });
    expect((await roleIn(w.p.id, partner.actor))?.role).toBe("company");
    expect(await handBrick({ projectId: w.p.id, planId, seq: 1, companyId: partner.co.id }, { actor: w.mgr.actor })).toMatchObject({ ok: true });
    expect(await handBrick({ projectId: w.p.id, planId, seq: 1, personId: partnerStaff.id }, { actor: partner.actor })).toMatchObject({ ok: true }); // its own person, its own brick
    expect(await handBrick({ projectId: w.p.id, planId, seq: 2, personId: partnerStaff.id }, { actor: partner.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/only to its own bricks/) });
    expect(await handBrick({ projectId: w.p.id, planId, seq: 1, personId: w.member.p.id }, { actor: partner.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/its own people/) });
    expect(await editBrick({ projectId: w.p.id, planId, seq: 1, scope: "Two deck ovens." }, { actor: partner.actor })).toMatchObject({ ok: true });
    expect(await newPlan({ projectId: w.p.id, goal: "Theirs" }, { actor: partner.actor })).toMatchObject({ ok: false });
    // what is not shared stays unread: no plans, and the activity only once shared
    expect((await peoplePanelOf(w.p.id, partner.actor))!.plans).toBeNull();
    expect(await projectActivityOf(w.p.id, partner.actor)).toBeNull();
    await share({ projectId: w.p.id, companyId: partner.co.id, sections: ["activity"] }, { actor: w.own.actor });
    expect(await projectActivityOf(w.p.id, partner.actor)).not.toBeNull();
    // a company that took a job from the Market holds the job, not a place on the project
    const hired = await company("Signs Ltd");
    const a = await job(w.own.actor, "Shop sign", "30000");
    await addJob({ projectId: w.p.id, jobId: a.jobId }, { actor: w.own.actor });
    await acceptNow({ jobId: a.jobId }, { actor: hired.actor });
    expect((await roleIn(w.p.id, hired.actor))?.role).toBeNull();
    expect(await comment({ projectId: w.p.id, body: "Hi" }, { actor: hired.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("the owner hands over and stays on as a manager; a closed project reads and changes nothing until opened again", async () => {
    // @spec Checklist 96.1 · the owner hands over or closes the project
    const w = await world();
    expect(await handOver({ projectId: w.p.id, personId: w.mgr.p.id }, { actor: w.own.actor })).toMatchObject({ ok: true, says: "Mona Manager owns The bakery now. You stay on as a manager." });
    expect((await roleIn(w.p.id, w.mgr.actor))?.role).toBe("owner");
    expect((await roleIn(w.p.id, w.own.actor))?.role).toBe("manager");
    expect(await close({ projectId: w.p.id }, { actor: w.own.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await close({ projectId: w.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: true });
    expect((await projectByCode(w.p.code, w.own.actor))!.closed).toBe(true);
    expect(await newPlan({ projectId: w.p.id, goal: "After closing" }, { actor: w.own.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/closed/) });
    expect(await comment({ projectId: w.p.id, body: "Too late?" }, { actor: w.own.actor })).toMatchObject({ ok: false, says: expect.stringMatching(/closed/) });
    expect(await reopen({ projectId: w.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: true });
    expect((await newPlan({ projectId: w.p.id, goal: "Open again" }, { actor: w.own.actor })).ok).toBe(true);
    // work in hand keeps a project open
    const hired = await company("Signs Ltd");
    const a = await job(w.own.actor, "Shop sign", "30000");
    await addJob({ projectId: w.p.id, jobId: a.jobId }, { actor: w.own.actor });
    await acceptNow({ jobId: a.jobId }, { actor: hired.actor });
    expect(await close({ projectId: w.p.id }, { actor: w.mgr.actor })).toMatchObject({ ok: false, code: "in-progress" });
  });

  it("every action shows in Activity with who did it", async () => {
    // @spec Checklist 97 · Every action shows in Activity with who did it
    const w = await world();
    const planId = await plan(w.p.id, w.own.co.id, w.own.p.id);
    await addPerson({ projectId: w.p.id, email: (await db().selectFrom("persons").select("email").where("id", "=", w.member.p.id).executeTakeFirstOrThrow()).email, role: "member" }, { actor: w.mgr.actor });
    await handBrick({ projectId: w.p.id, planId, seq: 1, personId: w.member.p.id }, { actor: w.mgr.actor });
    await editBrick({ projectId: w.p.id, planId, seq: 1, criteria: ["Counters fitted"] }, { actor: w.member.actor });
    await suggestJob({ projectId: w.p.id, title: "A loyalty card" }, { actor: w.member.actor });
    const rows = (await projectActivityOf(w.p.id, w.own.actor))!.rows.map((r) => [r.says, r.who]);
    expect(rows).toEqual(expect.arrayContaining([
      ["Mel Member added as a member", "Mona Manager"], ['"Shop fit-out" given to Mel Member', "Mona Manager"],
      ['"Shop fit-out" edited: its checklist', "Mel Member"], ["Job suggested: A loyalty card", "Mel Member"],
    ]));
    // a member reads no Activity unless it is shared
    expect(await projectActivityOf(w.p.id, w.member.actor)).toBeNull();
  });

  it("a manager cannot take down an unnamed company manager, who reads as a manager (QA 18 Dec E-CR1)", async () => {
    // @spec Checklist 96.2 · only the owner adds or removes managers
    const w = await world();
    const other = await teammate(w.own.co.id, "manager", "Max Manager");
    await db().updateTable("persons").set({ email: "max-e-cr1@example.test" }).where("id", "=", other.p.id).execute();
    expect((await roleIn(w.p.id, other.actor))?.role).toBe("manager");
    expect(await addPerson({ projectId: w.p.id, email: "max-e-cr1@example.test", role: "viewer", sections: [] }, { actor: w.mgr.actor })).toMatchObject({ ok: false });
    expect((await roleIn(w.p.id, other.actor))?.role).toBe("manager");
    expect((await addPerson({ projectId: w.p.id, email: "max-e-cr1@example.test", role: "viewer", sections: [] }, { actor: w.own.actor })).ok).toBe(true);
  });

  it("an owner who left the company is no owner: the company's owners own it again and can hand it over (QA 18 Dec E-CR2)", async () => {
    // @spec Checklist 96.1 · one owner per project
    const w = await world();
    const boss = await teammate(w.own.co.id, "manager", "Bea Boss");
    shows(await handOver({ projectId: w.p.id, personId: boss.p.id }, { actor: w.own.actor }));
    expect((await roleIn(w.p.id, w.own.actor))?.role).toBe("manager");
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", boss.p.id).where("company_id", "=", w.own.co.id).execute();
    expect((await roleIn(w.p.id, w.own.actor))).toMatchObject({ role: "owner", ownerId: null }); // named a manager at the hand-over
    expect((await roleIn(w.p.id, w.mgr.actor))?.role).toBe("manager");
    expect((await handOver({ projectId: w.p.id, personId: w.mgr.p.id }, { actor: w.own.actor })).ok).toBe(true);
    expect((await roleIn(w.p.id, w.mgr.actor))?.role).toBe("owner");
  });
});
