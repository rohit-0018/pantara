// Routing (Checklist 49-51) and bringing your own people (Checklist 55): which step a job takes, the 48-hour move, the owner's to-do,
// licence gating, the owner changing the route, team work without a fee or a score, blocks released when the step before finishes, and a
// supplier invited by email who joins and takes the job privately.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import "../mail";
import "../events";
import "@/modules/money/events";
import "@/modules/projects/events";
import { post, withdraw, repost } from "../acts/post";
import { accept } from "../acts/accept";
import { reroute, setRouting, setWorksIn, takeForTeam, teamDone } from "../acts/route";
import { inviteSupplier, claimSupplier } from "../acts/supplier";
import { routeSteps, brickRoute, routeLine, isBounty, ROUTE_WAIT_MS } from "../route";
import { knownFor, routeOfJob, linksOf } from "../route-queries";
import { jobByCode, market, realJob } from "../queries";
import { create as createProject, setDependency } from "@/modules/projects/acts/project";
import { todoOf } from "@/modules/projects/todo-queries";
import { computeScore } from "@/modules/records/score";
import { actorFor, makeCompany, makePerson, shows, outbox, passRaiserCheck } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 5 * 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 },
    { id: "LE", name: "Legal", requires_licence_kind: "sra", hue_solid: "#27408b", hue_room: "#e2e7f3", hue_deep: "#1a2b5c", position: 6 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
async function company(email?: string) {
  const p = await makePerson(email ? { email } : {});
  const co = await makeCompany(p.id, { plan: "house", knownFirst: true });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
/** Settled work between two companies in a field: the second "worked with" the first, and works in that field. */
async function workedTogether(poster: string, holder: string, field = "PR") {
  await db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-${field}${crypto.randomUUID().slice(0, 5).toUpperCase()}`, company_id: poster, holder_company_id: holder, field_id: field, title: "Earlier work together", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }).execute();
}
const jobRow = (id: string) => db().selectFrom("jobs").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
const invited = async (jobId: string) => (await db().selectFrom("job_invitations").select(["company_id", "state"]).where("job_id", "=", jobId).execute());
async function teammate(owner: { co: { id: string } }, fieldsIn: string[], ownerActor: Actor) {
  const t = await makePerson();
  await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: owner.co.id, person_id: t.id, role: "manager" }).execute();
  shows(await setWorksIn({ personId: t.id, fields: fieldsIn }, { actor: ownerActor }));
  return { p: t, actor: await actorFor(t.id, owner.co.id, "manager") };
}
async function moveDue(jobId: string) {
  await db().updateTable("jobs").set({ route_until: new Date(Date.now() - 1000) }).where("id", "=", jobId).execute();
  await enqueue("jobs.routeMove"); await runOnce(10_000, "test");
}

describe("the order of steps (pure)", () => {
  it("the first step that fits wins; the owner's choice starts at step 6; a pick skips the steps before it", () => {
    // @spec Checklist 49 · 1-7
    const base = { teamFirst: true, knownFirst: true, team: false, known: 0, chosen: false };
    expect(routeSteps({ ...base, capital: true, team: true })).toEqual(["capital"]);
    expect(routeSteps({ ...base, contest: true, known: 3 })).toEqual(["contest"]);
    expect(routeSteps({ ...base, team: true, known: 2 })).toEqual(["team", "known", "market"]);
    expect(routeSteps({ ...base, known: 2 })).toEqual(["known", "market"]);
    expect(routeSteps({ ...base, teamFirst: false, knownFirst: false, team: true, known: 2 })).toEqual(["market"]);
    expect(routeSteps({ ...base, team: true, known: 2, chosen: true })).toEqual(["chosen", "market"]);
    expect(routeSteps({ ...base, team: true, known: 2, pick: "known" })).toEqual(["known", "market"]);
    expect(routeSteps({ ...base, team: true, heldOnPost: true })).toEqual(["market"]); // team work is not paid through Pantara
    expect(routeSteps({ ...base, team: true, pick: "market" })).toEqual(["market"]);
  });
  it("steps 1-3 for a brick: a raise, a You job and Pantara AI's piece are never offered", () => {
    // @spec Checklist 49 · 1, 2, 3
    expect(brickRoute({ fieldId: "CP", by: "market" })).toBe("capital");
    expect(brickRoute({ fieldId: "PR", by: "you" })).toBe("owner");
    expect(brickRoute({ fieldId: "PR", by: "ai", aiFull: true })).toBe("in_house");
    expect(brickRoute({ fieldId: "PR", by: "ai", aiFull: false })).toBeNull();
    expect(brickRoute({ fieldId: "PR", by: "market" })).toBeNull();
  });
  it("a bounty goes out as a contest, never in steps", () => {
    // @spec Checklist 50 · 1
    expect(isBounty("Bug bounty for the token contract")).toBe(true);
    expect(isBounty("Bug bounty page")).toBe(false);
    expect(isBounty("Audit the token contract")).toBe(false);
    expect(routeSteps({ teamFirst: true, knownFirst: true, team: true, known: 4, chosen: false, contest: true })).toEqual(["contest"]);
  });
  it("the job says its wait and what comes after it", () => {
    // @spec Checklist 50
    const until = new Date(Date.now() + ROUTE_WAIT_MS);
    const j = { route: "known", route_next: ["market"], route_until: until, route_moves_on: true, route_waiting_at: null, route_held: false };
    expect(routeLine(j, () => "Thu 14:00")).toBe("People you know until Thu 14:00. If nobody takes it, it goes to the Market by itself.");
    expect(routeLine({ ...j, route_moves_on: false }, () => "Thu")).toContain("comes back to you to decide");
    expect(routeLine({ ...j, route_until: null, route_waiting_at: new Date() }, () => "x")).toContain("nobody took it in 48 hours");
    expect(routeLine({ ...j, route_until: null, route_held: true }, () => "x")).toContain("the step before it finishes");
  });
});

describe("routing a posted job", () => {
  it("step 7: with nobody on the team and nobody known in the field, it goes straight to the Market", async () => {
    // @spec Checklist 49 · 7
    await fields();
    const poster = await company();
    const j = shows(await post(body(), { actor: poster.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ route: "market", route_next: [], route_until: null, direct: false });
    expect((await market({}, null)).rows.map((r) => r.code)).toContain(j.code);
  });

  it("step 1: a capital job goes to the Capital tab only, and only an accepted raiser posts it", async () => {
    // @spec Checklist 49 · 1
    await fields();
    const poster = await company();
    expect(await post(body({ fieldId: "CP", title: "Seed round for the bakery" }), { actor: poster.actor })).toMatchObject({ ok: false, code: "capital-locked" });
    await passRaiserCheck(poster.co.id);
    const j = shows(await post(body({ fieldId: "CP", title: "Seed round for the bakery" }), { actor: poster.actor }));
    expect((await jobRow(j.jobId)).route).toBe("capital");
  });

  it("step 5: people the owner knows in the field are offered it privately first, and only they can see and take it", async () => {
    // @spec Checklist 49 · 5; Checklist 50
    await fields();
    const poster = await company(), known = await company(), stranger = await company();
    await workedTogether(poster.co.id, known.co.id);
    expect((await knownFor(db(), poster.co.id, "PR")).map((k) => k.id)).toEqual([known.co.id]);
    const out = await post(body(), { actor: poster.actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("first, for 48 hours") });
    const j = shows(out);
    const row = await jobRow(j.jobId);
    expect(row).toMatchObject({ route: "known", route_next: ["market"], direct: true });
    expect(row.route_until!.getTime()).toBeGreaterThan(Date.now() + ROUTE_WAIT_MS - 60_000);
    expect(await invited(j.jobId)).toEqual([{ company_id: known.co.id, state: "sent" }]);
    expect(await jobByCode(j.code, stranger.actor)).toBeFalsy(); // private: not on the Market yet
    expect((await routeOfJob(j.jobId, poster.actor))?.offered.map((o) => o.name)).toHaveLength(1);
    const took = await accept({ jobId: j.jobId }, { actor: known.actor }); // an offer made privately takes the job at once
    expect(took.ok).toBe(true);
    expect((await jobRow(j.jobId)).holder_company_id).toBe(known.co.id);
  });

  it("step 6: a company the owner names is offered it first, then the Market", async () => {
    // @spec Checklist 49 · 6
    await fields();
    const poster = await company(), named = await company(), known = await company();
    await workedTogether(poster.co.id, known.co.id);
    const j = shows(await post(body({ inviteCompanyId: named.co.id }), { actor: poster.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ route: "chosen", route_next: ["market"], direct: true });
    expect((await invited(j.jobId)).map((i) => i.company_id)).toEqual([named.co.id]);
    expect(await post(body({ inviteCompanyId: named.co.id, route: { pick: "team" } }), { actor: poster.actor })).toMatchObject({ ok: false, code: "route-chosen" });
  });

  it("the company's switches turn steps 4 and 5 off; a job's own boxes override them", async () => {
    // @spec Checklist 50 "Steps 4 and 5 are on by default"
    await fields();
    const poster = await company(), known = await company();
    await workedTogether(poster.co.id, known.co.id);
    expect((await db().selectFrom("companies").select(["route_team_first", "route_known_first", "route_moves_on"]).where("id", "=", poster.co.id).executeTakeFirstOrThrow())).toEqual({ route_team_first: true, route_known_first: true, route_moves_on: true });
    shows(await setRouting({ teamFirst: true, knownFirst: false, movesOn: true }, { actor: poster.actor }));
    expect((await jobRow(shows(await post(body(), { actor: poster.actor })).jobId)).route).toBe("market");
    expect((await jobRow(shows(await post(body({ route: { knownFirst: true } }), { actor: poster.actor })).jobId)).route).toBe("known");
    const viewer = await actorFor(poster.p.id, poster.co.id, "viewer");
    expect(await setRouting({ teamFirst: false, knownFirst: false, movesOn: false }, { actor: viewer })).toMatchObject({ ok: false });
  });
});

describe("the 48-hour wait", () => {
  // @spec Checklist 50 (QA 18 Dec E-RT2) · a direct offer re-posted says that it moves on to the Market after its 48 hours, and it does
  it("a re-posted direct offer says it reaches the Market after its wait unless someone takes it, or that it waits on the owner's to-do list", async () => {
    await fields();
    const poster = await company(), named = await company();
    const j = shows(await post(body({ inviteCompanyId: named.co.id }), { actor: poster.actor }));
    shows(await withdraw({ jobId: j.jobId, reason: "Wrong week" }, { actor: poster.actor }));
    const r = await repost({ jobId: j.jobId }, { actor: poster.actor });
    expect(r).toMatchObject({ ok: true, says: expect.stringContaining("if nobody takes it within 48 hours, it moves on to the Market by itself") });
    const again = shows(r) as { jobId: string };
    await moveDue(again.jobId);
    expect(await jobRow(again.jobId)).toMatchObject({ route: "market", direct: false });
    shows(await setRouting({ teamFirst: true, knownFirst: true, movesOn: false }, { actor: poster.actor }));
    const j2 = shows(await post(body({ inviteCompanyId: named.co.id }), { actor: poster.actor }));
    shows(await withdraw({ jobId: j2.jobId, reason: "Wrong week" }, { actor: poster.actor }));
    expect(await repost({ jobId: j2.jobId }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.stringContaining("if nobody takes it within 48 hours, it waits for you on your to-do list") });
  });
  it("nobody taking it, it moves on by itself to the next step: the private offer ends and it is on the Market", async () => {
    // @spec Checklist 50 "it moves on by itself if the owner allowed that"
    await fields();
    const poster = await company(), known = await company(), stranger = await company();
    await workedTogether(poster.co.id, known.co.id);
    const j = shows(await post(body(), { actor: poster.actor }));
    await enqueue("jobs.routeMove"); await runOnce(10_000, "test");
    expect((await jobRow(j.jobId)).route).toBe("known"); // not yet: its 48 hours are not over
    await moveDue(j.jobId);
    expect(await jobRow(j.jobId)).toMatchObject({ route: "market", route_next: [], route_until: null, direct: false, approval: true });
    expect(await invited(j.jobId)).toEqual([{ company_id: known.co.id, state: "withdrawn" }]);
    expect(await jobByCode(j.code, stranger.actor)).toBeTruthy();
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", j.jobId).where("name", "=", "job.route_moved").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ from: "known", to: "market", why: "time" });
  });

  it("not allowed to move on, it waits on the owner and goes on the project's to-do list; the owner moves it on", async () => {
    // @spec Checklist 50 "if not, it goes on the to-do list"
    await fields();
    const poster = await company(), known = await company();
    await workedTogether(poster.co.id, known.co.id);
    const j = shows(await post(body({ route: { movesOn: false } }), { actor: poster.actor }));
    const p = shows(await createProject({ title: "Bridge analytics", jobIds: [j.jobId] }, { actor: poster.actor })) as { id: string; code: string };
    await moveDue(j.jobId);
    const row = await jobRow(j.jobId);
    expect(row.route).toBe("known");
    expect(row.route_waiting_at).not.toBeNull();
    const todo = await todoOf({ id: p.id, code: p.code, title: "Bridge analytics", company_id: poster.co.id }, poster.actor, []);
    expect(todo.find((t) => t.kind === "route")).toMatchObject({ title: 'Nobody took "Index the bridge events" in 48 hours', answers: [expect.objectContaining({ href: `/jobs/${j.code}#route` }), expect.anything()] });
    expect(shows(await reroute({ jobId: j.jobId, to: "market" }, { actor: poster.actor }))).toMatchObject({ step: "market" });
    expect(await jobRow(j.jobId)).toMatchObject({ route: "market", route_waiting_at: null, direct: false });
    expect((await todoOf({ id: p.id, code: p.code, title: "Bridge analytics", company_id: poster.co.id }, poster.actor, [])).some((t) => t.kind === "route")).toBe(false);
  });
});

describe("licences", () => {
  it("a field that needs a licence is offered only to people whose licence has been checked", async () => {
    // @spec Checklist 51
    await fields();
    const poster = await company(), firm = await company(), other = await company();
    await workedTogether(poster.co.id, firm.co.id, "LE");
    expect(await knownFor(db(), poster.co.id, "LE")).toEqual([]); // no checked licence: never offered
    const j = shows(await post(body({ fieldId: "LE", title: "Check the lease" }), { actor: poster.actor }));
    expect((await jobRow(j.jobId)).route).toBe("market");
    // checked by a company it worked with, the licence counts, and the next job is offered to the firm privately
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: firm.co.id, kind: "sra", number: "SRA-1", confirmed_at: new Date(), confirmed_by_person_id: poster.p.id, confirmed_by_company_id: poster.co.id }).execute();
    expect((await knownFor(db(), poster.co.id, "LE")).map((k) => k.id)).toEqual([firm.co.id]);
    const k = shows(await post(body({ fieldId: "LE", title: "Check the lease again" }), { actor: poster.actor }));
    expect((await jobRow(k.jobId)).route).toBe("known");
    // the owner may not hand it to a company with no checked licence
    expect(await reroute({ jobId: k.jobId, to: "chosen", companyId: other.co.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "licence" });
    // the job shows the gating
    expect((await routeOfJob(k.jobId, poster.actor))?.requires_licence_kind).toBe("sra");
  });
});

describe("the owner changes the route", () => {
  it("to one company, to the Market; refused for a step nobody is at, and once somebody holds it", async () => {
    // @spec Checklist 51 "The owner can change the route on any job before it's posted, and the job shows which route it took"
    await fields();
    const poster = await company(), named = await company(), taker = await company();
    const j = shows(await post(body(), { actor: poster.actor }));
    expect(await reroute({ jobId: j.jobId, to: "team" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "route-no-team" });
    expect(await reroute({ jobId: j.jobId, to: "known" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "route-no-known" });
    expect(await reroute({ jobId: j.jobId, to: "chosen" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "route-no-choice" });
    expect(await reroute({ jobId: j.jobId, to: "market" }, { actor: named.actor })).toMatchObject({ ok: false });
    shows(await reroute({ jobId: j.jobId, to: "chosen", companyId: named.co.id, movesOn: false }, { actor: poster.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ route: "chosen", route_next: ["market"], direct: true, route_moves_on: false, visibility: "members" });
    expect(await jobByCode(j.code, taker.actor)).toBeFalsy();
    expect(await jobByCode(j.code, named.actor)).toBeTruthy();
    expect((await routeOfJob(j.jobId, named.actor))?.route).toBe("chosen"); // the company it is offered to sees the route too
    shows(await reroute({ jobId: j.jobId, to: "market" }, { actor: poster.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ route: "market", direct: false });
    expect(await invited(j.jobId)).toEqual([{ company_id: named.co.id, state: "withdrawn" }]);
    shows(await accept({ jobId: j.jobId }, { actor: named.actor })); // asks to take it, as on the Market
  });
});

describe("step 4: the company's own team", () => {
  it("offered to a teammate who works in the field; taken and done with no fee, and it counts in no score", async () => {
    // @spec Checklist 49 · 4 "Team work has no Pantara fee. It also doesn't count towards the company's own trust score"
    await fields();
    const poster = await company();
    const t = await teammate(poster, ["PR"], poster.actor);
    const out = await post(body(), { actor: poster.actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("your team first") });
    const j = shows(out);
    expect(await jobRow(j.jobId)).toMatchObject({ route: "team", route_next: ["market"], direct: true });
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", t.p.id).where("kind", "=", "job.routed").executeTakeFirst()).toBeTruthy();
    const outsider = await makePerson(); await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: poster.co.id, person_id: outsider.id, role: "manager" }).execute();
    expect(await takeForTeam({ jobId: j.jobId }, { actor: await actorFor(outsider.id, poster.co.id, "manager") })).toMatchObject({ ok: false, code: "not-in-field" });
    shows(await takeForTeam({ jobId: j.jobId }, { actor: t.actor }));
    await moveDue(j.jobId); // taken by the team: its wait is over and it stays
    expect(await jobRow(j.jobId)).toMatchObject({ route: "team", team_person_id: t.p.id, state: "open" });
    expect(await reroute({ jobId: j.jobId, to: "market" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "team-taken" });
    shows(await teamDone({ jobId: j.jobId }, { actor: t.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ state: "confirmed", holder_company_id: null });
    expect(await db().selectFrom("holds").select("id").where("job_id", "=", j.jobId).executeTakeFirst()).toBeUndefined(); // no money held, no fee
    expect(await db().selectFrom("invoices").select("id").where("job_id", "=", j.jobId).executeTakeFirst()).toBeUndefined();
    const s = await computeScore(db(), poster.co.id);
    expect(s.trace.paying.map((x) => x.jobId)).not.toContain(j.jobId);
    expect((await db().selectFrom("jobs").select("id").where("id", "=", j.jobId).where(realJob).executeTakeFirst())).toBeUndefined(); // no figure counts it
  });

  it("a job paid in at posting skips the team; a field needing a licence reaches the team only with the company's licence checked", async () => {
    // @spec Checklist 49 · 4; Checklist 51
    await fields();
    const poster = await company();
    await teammate(poster, ["PR", "LE"], poster.actor);
    expect((await jobRow(shows(await post(body({ paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 } }), { actor: poster.actor })).jobId)).route).toBe("market");
    expect((await jobRow(shows(await post(body({ fieldId: "LE", title: "Check the lease" }), { actor: poster.actor })).jobId)).route).toBe("market");
  });
});

describe("blocks: each brick is offered when the one before it finishes", () => {
  it("a held step is offered, and its 48 hours start, once the step it waits on is done", async () => {
    // @spec Checklist 50 · 2
    await fields();
    const poster = await company(), known = await company();
    const t = await teammate(poster, ["PR"], poster.actor);
    const a = shows(await post(body({ title: "First step" }), { actor: poster.actor }));
    shows(await setRouting({ teamFirst: false, knownFirst: true, movesOn: true }, { actor: poster.actor }));
    const b = shows(await post(body({ title: "Second step" }), { actor: poster.actor }));
    const p = shows(await createProject({ title: "Two steps", jobIds: [a.jobId, b.jobId] }, { actor: poster.actor })) as { id: string };
    shows(await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: poster.actor }));
    await workedTogether(poster.co.id, known.co.id);
    await db().updateTable("jobs").set({ route: "known", route_next: ["market"], route_held: true, route_until: null, direct: true }).where("id", "=", b.jobId).execute(); // as postPlan holds it
    await moveDue(b.jobId);
    await db().updateTable("jobs").set({ route_until: null }).where("id", "=", b.jobId).execute();
    expect(await jobRow(b.jobId)).toMatchObject({ route: "known", route_held: true }); // held: the wait has not started
    shows(await takeForTeam({ jobId: a.jobId }, { actor: t.actor }));
    shows(await teamDone({ jobId: a.jobId }, { actor: t.actor }));
    const after = await jobRow(b.jobId);
    expect(after).toMatchObject({ route: "known", route_held: false });
    expect(after.route_until).not.toBeNull();
    expect(await invited(b.jobId)).toEqual([{ company_id: known.co.id, state: "sent" }]);
  });
});

describe("bring your own people", () => {
  it("a supplier invited by email at posting joins, takes the job privately, and counts as one the owner brought in", async () => {
    // @spec Checklist 55
    await fields();
    const poster = await company();
    const email = `supplier-${crypto.randomUUID().slice(0, 8)}@example.test`;
    // the mail is held unsent so its row keeps the sealed token; a sent mail drops it (mailer.ts withoutSecrets), and the send races the read
    const { setMailerForTests } = await import("@/core/ports/mailer");
    setMailerForTests({ name: "held", async send() { throw new Error("held for the test"); } });
    const out = await post(body({ supplier: { email, name: "Ana" } }), { actor: poster.actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining(`${email} is invited by email`) });
    const j = shows(out);
    expect(await jobRow(j.jobId)).toMatchObject({ route: "chosen", direct: true });
    const mail = (await outbox(email)).find((m) => m.template === "supplier-invite");
    expect(mail).toBeTruthy();
    const token = await db().selectFrom("supplier_invites").select("id").where("job_id", "=", j.jobId).executeTakeFirstOrThrow();
    expect(token.id).toBeTruthy();
    // the link's token is sealed in the outbox; the act takes it from the mail the supplier opens
    const { render } = await import("@/core/ports/mailer");
    const raw = /\/supplier\/([A-Za-z0-9_-]+)/.exec(render({ to: email, template: "supplier-invite", data: mail!.data as Record<string, unknown> }).text)![1]!;
    setMailerForTests(null);
    const wrong = await company();
    expect(await claimSupplier({ token: raw }, { actor: wrong.actor })).toMatchObject({ ok: false, code: "wrong-person" });
    const supplier = await company(email);
    expect(await jobByCode(j.code, supplier.actor)).toBeFalsy();
    shows(await claimSupplier({ token: raw }, { actor: supplier.actor }));
    expect(await claimSupplier({ token: raw }, { actor: supplier.actor })).toMatchObject({ ok: false, code: "claimed" });
    expect(await jobByCode(j.code, supplier.actor)).toBeTruthy();
    shows(await accept({ jobId: j.jobId }, { actor: supplier.actor }));
    expect((await jobRow(j.jobId)).holder_company_id).toBe(supplier.co.id);
    expect(await linksOf(poster.actor, [supplier.co.id])).toEqual({ [supplier.co.id]: "brought" });
  });

  // @spec Checklist 49 · 4, 55 (QA 18 Dec E-RT1) · a supplier is paid through Pantara and builds a record, so the job leaves the team step
  it("a supplier invited to a job at its team step moves it to the owner's choice, so the work counts once it is done", async () => {
    await fields();
    const poster = await company();
    await teammate(poster, ["PR"], poster.actor);
    const j = shows(await post(body(), { actor: poster.actor }));
    expect((await jobRow(j.jobId)).route).toBe("team");
    shows(await inviteSupplier({ jobId: j.jobId, email: `sup-${crypto.randomUUID().slice(0, 8)}@example.test` }, { actor: poster.actor }));
    expect(await jobRow(j.jobId)).toMatchObject({ route: "chosen", route_next: ["market"], direct: true });
    expect(await db().selectFrom("jobs").select("id").where("id", "=", j.jobId).where(realJob).executeTakeFirst()).toBeTruthy();
  });

  // @spec Checklist 51, 55 (QA 18 Dec E-RT3) · the invite still works once the job is on the Market, and says where it is
  it("a supplier who joins after the job moved to the Market is told it is on the Market, not offered privately", async () => {
    await fields();
    const poster = await company();
    const email = `sup-${crypto.randomUUID().slice(0, 8)}@example.test`;
    const { setMailerForTests, render } = await import("@/core/ports/mailer");
    setMailerForTests({ name: "held", async send() { throw new Error("held for the test"); } });
    const j = shows(await post(body({ supplier: { email } }), { actor: poster.actor }));
    shows(await reroute({ jobId: j.jobId, to: "market" }, { actor: poster.actor }));
    const mail = (await outbox(email)).find((m) => m.template === "supplier-invite")!;
    const raw = /\/supplier\/([A-Za-z0-9_-]+)/.exec(render({ to: email, template: "supplier-invite", data: mail.data as Record<string, unknown> }).text)![1]!;
    setMailerForTests(null);
    const supplier = await company(email);
    expect(await claimSupplier({ token: raw }, { actor: supplier.actor })).toMatchObject({ ok: true, says: expect.stringContaining("is on the Market now; take it from there") });
    shows(await accept({ jobId: j.jobId }, { actor: supplier.actor }));
  });

  it("an owner invites a supplier from a posted job; refused for an address on their own team and twice for one address", async () => {
    // @spec Checklist 55
    await fields();
    const poster = await company();
    const j = shows(await post(body(), { actor: poster.actor }));
    expect(await inviteSupplier({ jobId: j.jobId, email: poster.p.email }, { actor: poster.actor })).toMatchObject({ ok: false, code: "own-team" });
    shows(await inviteSupplier({ jobId: j.jobId, email: "lawyer@example.test" }, { actor: poster.actor }));
    expect(await inviteSupplier({ jobId: j.jobId, email: "Lawyer@example.test" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-invited" });
    const other = await company();
    expect(await inviteSupplier({ jobId: j.jobId, email: "x@example.test" }, { actor: other.actor })).toMatchObject({ ok: false });
    expect((await routeOfJob(j.jobId, poster.actor))?.suppliers.map((s) => s.email)).toEqual(["lawyer@example.test"]);
  });
});
