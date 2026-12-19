// The project page as a business (Checklist 36-53): the plans map's status rules, ideas from what Pantara checked, repeating plans and the
// business memory's notes, pure; then the plan, idea and memory acts and the to-do list on a real database.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { create } from "../acts/project";
import { setPlan, newPlan } from "../acts/plans";
import { setPot } from "../acts/pots";
import { planCard, basicsCard, orderCards, arrowsOf, type PlanMeta } from "../plans-map";
import { ideasFromScan } from "../ideas";
import { nextPeriod, repeatRows } from "../repeat";
import { todoOf } from "../todo-queries";
import { plansMetaOf } from "../plans-queries";
import { whoOf } from "../who-queries";
import { notesOf } from "@/modules/agent/notes";
import { keepNotes, correctNote, deleteNote } from "@/modules/agent/acts/notes";
import { businessMemoryOf } from "@/modules/agent/queries";
import { doIdea, dismissIdea } from "@/modules/studio/acts/ideas";
import type { Brick } from "../workspace-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const now = new Date("2026-12-17T12:00:00Z");
const brick = (seq: number, o: Partial<Brick> = {}): Brick => ({ planId: "p1", seq, title: `Job ${seq}`, price: "10000", currency: "GBP", fieldId: "FE", fieldName: "Front End", typeName: null, typeCode: null, scope: null, criteria: ["Done"], phase: null, postedJobId: null, after: [], unlocks: [], jobState: null, jobCode: null, ...o } as Brick);
const meta = (o: Partial<PlanMeta> = {}): PlanMeta => ({ id: "p1", title: null, objective: "Open a café in Leeds. You have £40k.", cadence: "once", successMeasure: null, dueOn: null, waitsOn: [], ...o });
const opts = (o: Partial<Parameters<typeof planCard>[2]> = {}) => ({ dues: {}, takers: new Map<string, string>(), titleOf: (s: string) => s.split(".")[0]!, plansDone: new Set<string>(), now, ...o });

describe("a plan's card", () => {
  it("says the goal, how much is done, the next step and who is on it", () => {
    // @spec Checklist 40 · goal, status, done, next step, who, due date
    const c = planCard(meta(), [brick(1, { jobState: "paid", postedJobId: "j1" }), brick(2, { after: [{ seq: 1, title: "Job 1" }] }), brick(3, { yours: { done: false, ready: [], links: [] } })], opts({ takers: new Map([["j1", "Kestrel Audits"]]) }));
    expect(c).toMatchObject({ goal: "Open a café in Leeds", status: "on_track", done: 1, all: 3, next: "Job 2" });
    expect(c.who).toEqual(["Kestrel Audits", "People on the Market", "You"]);
  });
  it("is stuck on a dispute or a failed piece, or while it waits on an unfinished plan; at risk when late or its pot runs low", () => {
    // @spec Checklist 40.2 · on track, at risk or stuck
    expect(planCard(meta(), [brick(1, { jobState: "disputed", postedJobId: "j" })], opts()).status).toBe("stuck");
    expect(planCard(meta({ waitsOn: ["p0"] }), [brick(1)], opts()).status).toBe("stuck");
    expect(planCard(meta({ waitsOn: ["p0"] }), [brick(1)], opts({ plansDone: new Set(["p0"]) })).status).toBe("on_track");
    expect(planCard(meta(), [brick(1)], opts({ dues: { 1: "2026-12-01" } }))).toMatchObject({ status: "at_risk", why: '"Job 1" is past its date' });
    const figures = { size: 10000n, carried: 0n, committed: 0n, held: 8500n, spent: 0n, used: 8500n, left: 1500n, share: 0.85, warn: true, over: false, otherCurrency: 0 };
    expect(planCard(meta(), [brick(1)], opts({ pot: { name: "Marketing", currency: "GBP", figures } }))).toMatchObject({ status: "at_risk", why: "Its pot is 85% used" });
    expect(planCard(meta(), [brick(1, { jobState: "confirmed", postedJobId: "j" })], opts()).status).toBe("done");
  });
  it("marks a repeating plan, puts stuck plans first and draws arrows only between plans on the map", () => {
    // @spec Checklist 41 · arrows between plans; repeating plans marked
    const a = planCard(meta({ id: "a", cadence: "weekly" }), [brick(1)], opts());
    const b = planCard(meta({ id: "b", waitsOn: ["a", "gone"] }), [brick(1)], opts());
    expect(a.cadence).toBe("weekly");
    expect(arrowsOf([a, b])).toEqual([{ from: "b", to: "a" }]);
    const basics = basicsCard([{ key: "website", label: "Website", state: "open" }, { key: "brand", label: "Logo and brand", state: "done" }]);
    expect(basics).toMatchObject({ goal: "Set up the basics", done: 1, all: 2, next: "Website", basics: true });
    expect(orderCards([a, b, basics]).map((c) => c.planId)).toEqual(["basics", "b", "a"]);
  });
});

describe("ideas from what Pantara checked", () => {
  const scan = { site: "cafe.example", at: now, status: 200, score: 60, findings: [{ key: "title", ok: false, says: "The page has no title.", fix: "Add one", field: "GR" }, { key: "meta", ok: false, says: "No description for search.", fix: null, field: "GR" }, { key: "https", ok: true, says: "Secure", fix: null, field: "IN" }], proposed: [{ seq: 1, title: "Write the page title and description", field: "GR", criteria: ["Both set"], from: ["title", "meta"] }] };
  it("turns a finished check's failed findings into an idea with its evidence, how sure, cost, result and who", () => {
    // @spec Checklist 47 · noticed and evidence, how sure, the move, cost and result, who and why
    const [i] = ideasFromScan(scan, () => null);
    expect(i).toMatchObject({ sure: "high", move: "Write the page title and description", who: "ai", costCredits: 10, evidenceHref: "/seo/site?site=cafe.example" });
    expect(i!.evidence).toBe("Website check of cafe.example on 2026-12-17: 1 of 3 checks passed.");
    expect(i!.expected).toContain("from 60/100");
  });
  it("says nothing about a site it could not read", () => {
    // @spec Part 5 · 55.5-56 · "couldn't read" is not a failure, and never sells a fix
    expect(ideasFromScan({ ...scan, status: 403 }, () => null)).toEqual([]);
    expect(ideasFromScan({ ...scan, status: null }, () => null)).toEqual([]);
    expect(ideasFromScan(null, () => null)).toEqual([]);
  });
});

describe("repeating plans", () => {
  it("starts the next period a week or a month on, the last day of a shorter month", () => {
    // @spec Checklist 53 · bricks in repeating plans repeat
    expect(nextPeriod(new Date("2026-12-17"), "weekly").toISOString().slice(0, 10)).toBe("2026-12-24");
    expect(nextPeriod(new Date("2027-01-31"), "monthly").toISOString().slice(0, 10)).toBe("2027-02-28");
  });
  it("adds a fresh copy of each finished job, once, waiting on the copies of what it waited on", () => {
    const rows = [{ seq: 1, title: "Post", postedJobId: "j1" }, { seq: 2, title: "Report", doneAt: "2026-12-10", dependsOn: [1] }, { seq: 3, title: "Not done" }];
    const again = repeatRows(rows, (r) => r.seq !== 3);
    expect(again).toEqual([{ seq: 4, title: "Post", repeatOf: 1, postedJobId: null, dependsOn: [] }, { seq: 5, title: "Report", repeatOf: 2, postedJobId: null, dependsOn: [4] }]);
    expect(repeatRows([...rows, ...again], (r) => r.seq !== 3 && r.seq < 4)).toEqual([]); // the copies are this period's; nothing comes twice
  });
});

describe("the business memory's notes", () => {
  it("keeps rules, brand and preferences from what the owner typed, by rule", () => {
    // @spec Checklist 51 · facts, preferences, rules and brand from every conversation
    expect(notesOf("Never spend more than £200 on one job without asking me. Our colours are green and cream. I prefer local suppliers. What does it cost?")).toEqual([
      { kind: "rule", body: "Never spend more than £200 on one job without asking me.", said: "Never spend more than £200 on one job without asking me." },
      { kind: "brand", body: "Our colours are green and cream.", said: "Our colours are green and cream." },
      { kind: "preference", body: "I prefer local suppliers.", said: "I prefer local suppliers." },
    ]);
  });
});

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("plans, ideas and memory on a real database", () => {
  it("starts a plan in a project, sets it to repeat and says what it waits on, refusing a circle", async () => {
    // @spec Checklist 36, 41, 53 · a plan is one goal, one-off or repeating; arrows between plans
    const me = await company();
    const pr = shows(await create({ title: "Café in Leeds", jobIds: [] }, { actor: me.actor })) as { id: string; code: string };
    const a = shows(await newPlan({ projectId: pr.id, goal: "Fit out the café", cadence: "once" }, { actor: me.actor })) as { planId: string };
    const b = shows(await newPlan({ projectId: pr.id, goal: "Get 40 bookings a month", cadence: "monthly", successMeasure: "40 bookings a month" }, { actor: me.actor })) as { planId: string };
    expect(await setPlan({ planId: b.planId, waitsOn: [a.planId] }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await setPlan({ planId: a.planId, waitsOn: [b.planId] }, { actor: me.actor })).toMatchObject({ ok: false, code: "loop" });
    const metas = await plansMetaOf(pr.id, me.actor);
    expect(metas.find((m) => m.id === b.planId)).toMatchObject({ cadence: "monthly", successMeasure: "40 bookings a month", waitsOn: [a.planId] });
    const other = await company();
    expect(await setPlan({ planId: a.planId, cadence: "weekly" }, { actor: other.actor })).toMatchObject({ ok: false });
    expect((await whoOf({ id: pr.id, company_id: me.co.id }, me.actor)).map((w) => w.role).slice(0, 2)).toEqual(["Owner (CEO)", "Acts within your rules"]);
  });

  it("does an idea: within the plan pot's rule it is added and ready; past it, a manager's goes to the owner's to-do list", async () => {
    // @spec Checklist 48 · Do it: within the limits it runs, otherwise it goes on the to-do list
    const me = await company();
    const pr = shows(await create({ title: "Café in Leeds", jobIds: [] }, { actor: me.actor })) as { id: string; code: string };
    const plan = shows(await newPlan({ projectId: pr.id, goal: "Get found online", cadence: "once" }, { actor: me.actor })) as { planId: string };
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const idea = async (cost: bigint) => { const id = uuidv7(); await db().insertInto("project_ideas").values({ id, project_id: pr.id, key: `k-${id}`, noticed: "The page has no title.", evidence: "Website check", sure: "high", move: "Fix the page title", row_title: "Fix the page title", field_id: "PR", cost_minor: cost.toString(), currency: "GBP", expected: "The check passes", who: "people", who_why: "A developer does it" }).execute(); return id; };
    shows(await setPot({ projectId: pr.id, planId: plan.planId, name: "Online", sizeMinor: 100000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 20000n }, { actor: me.actor }));
    const small = await idea(10000n);
    expect(shows(await doIdea({ ideaId: small, planId: plan.planId }, { actor: me.actor }))).toMatchObject({ planId: plan.planId, within: true, ai: false });
    expect((await db().selectFrom("project_ideas").select("state").where("id", "=", small).executeTakeFirstOrThrow()).state).toBe("done");
    // a manager past the limit: it waits, and the owner's to-do list shows it
    const mp = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: mp.id, company_id: me.co.id, role: "manager" }).execute();
    const manager = await actorFor(mp.id, me.co.id, "manager");
    const big = await idea(50000n);
    expect(await doIdea({ ideaId: big, planId: plan.planId }, { actor: manager })).toMatchObject({ ok: true });
    expect((await db().selectFrom("project_ideas").select("state").where("id", "=", big).executeTakeFirstOrThrow()).state).toBe("waiting");
    const todos = await todoOf({ id: pr.id, code: pr.code, title: "Café in Leeds", company_id: me.co.id }, me.actor, []);
    expect(todos.map((t) => t.kind)).toContain("idea");
    expect(await dismissIdea({ ideaId: big }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await doIdea({ ideaId: big }, { actor: me.actor })).toMatchObject({ ok: false, code: "decided" });
  });

  const pastLimits = async (only: "PP3" | "PP4") => {
    const me = await company();
    const pr = shows(await create({ title: "Café in Leeds", jobIds: [] }, { actor: me.actor })) as { id: string; code: string };
    const plan = shows(await newPlan({ projectId: pr.id, goal: "Get found online", cadence: "once" }, { actor: me.actor })) as { planId: string };
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const idea = async (cost: bigint, currency = "GBP") => { const id = uuidv7(); await db().insertInto("project_ideas").values({ id, project_id: pr.id, key: `k-${id}`, noticed: "The page has no title.", evidence: "Website check", sure: "high", move: "Fix the page title", row_title: "Fix the page title", field_id: "PR", cost_minor: cost.toString(), currency, expected: "The check passes", who: "people", who_why: "A developer does it" }).execute(); return id; };
    const state = async (id: string) => (await db().selectFrom("project_ideas").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state;
    shows(await setPot({ projectId: pr.id, planId: plan.planId, name: "Online", sizeMinor: 100000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 20000n }, { actor: me.actor }));
    const mp = await makePerson(); await db().insertInto("memberships").values({ id: uuidv7(), person_id: mp.id, company_id: me.co.id, role: "manager" }).execute();
    const manager = await actorFor(mp.id, me.co.id, "manager");
    if (only === "PP3") {
      const big = await idea(50000n);
      expect(await doIdea({ ideaId: big, planId: plan.planId, approve: true }, { actor: manager })).toMatchObject({ ok: true });
      expect(await state(big)).toBe("waiting");
      return;
    }
    const usd = await idea(10000n, "USD");
    expect(await doIdea({ ideaId: usd, planId: plan.planId }, { actor: manager })).toMatchObject({ ok: true, says: expect.stringContaining("The pot Online is in GBP; the job is in USD.") });
    expect(await state(usd)).toBe("waiting");
    expect(shows(await doIdea({ ideaId: usd, planId: plan.planId }, { actor: me.actor }))).toMatchObject({ within: false });
  };
  // @spec Checklist 48 · past the limits it waits for the owner's yes
  it("a manager's yes does not take an idea past the limits (QA 18 Dec E-PP3)", () => pastLimits("PP3"));
  it("a pot in another currency covers nothing (QA 18 Dec E-PP4)", () => pastLimits("PP4"));

  it("keeps notes once, lets the owner correct and delete them, and the Studio reads only what is left", async () => {
    // @spec Checklist 51 · each item shows where it came from; the owner can correct or delete it
    const me = await company();
    await db().updateTable("persons").set({ studio_memory: true }).where("id", "=", me.p.id).execute();
    shows(await keepNotes({ notes: [{ kind: "rule", body: "Never post without asking me", said: "Never post without asking me" }, { kind: "brand", body: "Our colours are green", said: "" }] }, { actor: me.actor }));
    expect(shows(await keepNotes({ notes: [{ kind: "rule", body: "never post without asking me", said: "" }] }, { actor: me.actor }))).toEqual({ kept: 0 });
    const notes = (await businessMemoryOf(me.actor)).notes;
    expect(notes.map((n) => n.kind).sort()).toEqual(["brand", "rule"]);
    const brand = notes.find((n) => n.kind === "brand")!;
    shows(await correctNote({ id: brand.id, body: "Our colours are green and cream" }, { actor: me.actor }));
    shows(await deleteNote({ id: notes.find((n) => n.kind === "rule")!.id }, { actor: me.actor }));
    expect((await businessMemoryOf(me.actor)).notes).toMatchObject([{ kind: "brand", body: "Our colours are green and cream", source: "owner" }]);
    const other = await company();
    expect(await deleteNote({ id: brand.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
  });
});
