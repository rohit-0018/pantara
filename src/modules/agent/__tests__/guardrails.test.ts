// Pantara AI's guardrails (Checklist Part 5 items 54-58, 62-65, design/54): what it never does, refused on the server whatever a page
// shows; its action log with what allowed each action and the undo; how sure it is, and "couldn't read" for a site that blocks a check;
// the repeating plan that posts on its own only when the owner switches it on and only within the limits; one routing table for models;
// and the background that runs without a page open.
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import { env } from "@/core/env";
import type { Actor } from "@/core/session";
import { guard, guardYes, neverKindOf, SIGN, STAFF, LEGAL, IRREVERSIBLE, MONEY, ALONE_MONEY } from "@/core/agent/guard";
import { AI_ACTED, AI_WATCHED, UNDO_ACTS, undoOf } from "@/core/agent/ai-log";
import { actNamed } from "@/core/act";
import { ROUTES, modelFor, modelOfTier } from "@/core/engine/routing";
import { FRESH, reusable, stale } from "@/core/fresh";
import { confirmProposal } from "@/core/agent/proposals";
import { TIERS, isNever } from "../tiers";
import { callTool, actOf } from "../catalogue";
import { undoAiAction } from "../acts/undo";
import { aiLogOf, aiWatchOf } from "../ai-log-queries";
import { watchOf, targetOf, type Signals } from "../watch";
import { watchAll } from "../jobs";
import { couldntRead } from "@/modules/seo/report";
import { post } from "@/modules/jobs/acts/post";
import { create } from "@/modules/projects/acts/project";
import { setPot } from "@/modules/projects/acts/pots";
import { setRule } from "@/modules/projects/acts/rules";
import { newPlan, setRepeatPosting } from "@/modules/projects/acts/plans";
import { todoOf } from "@/modules/projects/todo-queries";
import { postRuleWork } from "@/modules/studio/acts/rules";
import { repeatPost, ruleStart } from "@/modules/studio/jobs";
import { repeatHeldWhy } from "@/modules/studio/repeat-post";
import { runWatches } from "@/modules/seo/jobs";
import "@/registry/jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
async function manager(me: Me) {
  const m = await makePerson();
  await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: m.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return actorFor(m.id, me.co.id, "manager");
}
async function project(me: Me) {
  const a = shows(await post({ title: "Logo", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string };
  return shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string; code: string };
}
async function thread(actor: Actor, projectId: string | null = null) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: actor.companyId!, person_id: actor.personId, title: "t", screen: "/studio", surface: "studio", ...(projectId && { project_id: projectId }) }).execute();
  return id;
}
const SAID = "post a job: index the bridge events for £8";
const jobArgs = { title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "8", currency: "GBP", criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", intent: SAID };
async function card(actor: Actor, threadId: string, name = "jobs_post", args: Record<string, unknown> = jobArgs, said = SAID) {
  const c = await callTool(name, args, { actor, threadId, memberSaid: [said] });
  if (c.kind !== "proposed") throw new Error(`expected a card, got ${JSON.stringify(c)}`);
  return c.proposal.id;
}

describe("what Pantara AI never does, checked on the server (Checklist Part 5 item 62)", () => {
  it("never signs for the owner, never files legal or tax documents, never hires or fires, never does what cannot be undone, on its own", () => {
    // @spec Checklist Part 5 · 62.1-62.5 what it never does
    expect(guard("accounts.acceptTerms", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "sign" });
    expect(guard("money.escrowTerms", { by: "ai", listed: true, within: true, sure: "high" })).toMatchObject({ ok: false, kind: "sign" });
    expect(guard("verification.start", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "legal" });
    expect(neverKindOf("connectors.fileVatReturn")).toBe("legal"); // a filing act added later is held the day it lands
    expect(neverKindOf("bookkeeping.submitTaxReturn")).toBe("legal");
    expect(neverKindOf("admin.activateSubscription")).toBeNull(); // "vat" inside a word is not a filing
    expect(guard("companies.inviteMember", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "staff" });
    expect(guard("companies.removeMember", { by: "yes", role: "owner" })).toMatchObject({ ok: false, kind: "staff" }); // not even with a yes, through Pantara AI
    expect(guard("companies.removeMember", { by: "card" })).toMatchObject({ ok: false, kind: "staff" }); // no card is drawn for it
    expect(guard("studio.deletePlan", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "irreversible" });
    expect(guard("jobs.cancel", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "irreversible" });
    expect(guard("premium.cancel", { by: "ai", listed: true })).toMatchObject({ ok: false, kind: "irreversible" });
  });
  it("never spends or moves money beyond the limits, never acts when not sure, and on its own does only what is on the allowed list", () => {
    // @spec Checklist Part 5 · 58, 55.6, 62.2
    expect(guard("jobs.accept", { by: "ai", listed: true, within: true, sure: "high" })).toMatchObject({ ok: false, kind: "money" }); // not a move it makes alone
    expect(guard("studio.postRuleWork", { by: "ai", listed: true, within: false, sure: "high" })).toMatchObject({ ok: false, kind: "over-limits" });
    expect(guard("studio.postRuleWork", { by: "ai", listed: true, within: true, sure: "medium" })).toMatchObject({ ok: false, kind: "unsure" });
    expect(guard("studio.postRuleWork", { by: "ai", listed: false, within: true, sure: "high" })).toMatchObject({ ok: false, kind: "not-listed" });
    expect(guard("studio.postRuleWork", { by: "ai", listed: true, within: true, sure: "high" })).toEqual({ ok: true });
    expect(guard("studio.savePlan", { by: "ai", listed: true })).toEqual({ ok: true }); // its own draft, seen only by the company
    // a person's yes: an owner's covers anything but staff; a manager's never a signature, a filing or what cannot be undone
    expect(guard("studio.deletePlan", { by: "yes", role: "owner" })).toEqual({ ok: true });
    expect(guard("studio.deletePlan", { by: "yes", role: "manager" })).toMatchObject({ ok: false, kind: "irreversible" });
    expect(guard("jobs.dispute", { by: "yes", role: "manager" })).toMatchObject({ ok: false, kind: "legal" });
    expect(guard("jobs.post", { by: "yes", role: "manager", overManagers: true })).toMatchObject({ ok: false, kind: "money" });
    expect(guard("jobs.post", { by: "yes", role: "manager", overManagers: false })).toEqual({ ok: true });
  });
  it("holds the tiers to it: nothing it never does alone is a draft, and staff is never reachable", () => {
    // @spec Checklist Part 5 · 62 the server enforces the limits
    for (const [act, t] of Object.entries(TIERS)) {
      const k = neverKindOf(act);
      if (k && !(k === "money" && ALONE_MONEY.has(act))) expect(t, act).not.toBe("draft");
    }
    for (const a of STAFF) expect(isNever(TIERS[a]), a).toBe(true);
    for (const set of [SIGN, LEGAL, IRREVERSIBLE, MONEY, STAFF]) for (const a of set) expect(TIERS[a], `${a} is not an act`).toBeDefined();
  });
  it("refuses on the press: a manager's yes beyond the owner's limit and on a delete; the owner's yes runs it", async () => {
    // @spec Checklist Part 5 · 62.2, 62.5, 58.3 managers act within the owner's limits
    const me = await company(), m = await manager(me);
    const t = await thread(m);
    const id = await card(m, t);
    expect(await confirmProposal(id, m, actOf)).toMatchObject({ ok: false, code: "never-money" });
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).where("title", "=", jobArgs.title).execute()).toHaveLength(0);
    await db().insertInto("company_limits").values({ company_id: me.co.id, managers_up_to_minor: "100000", currency: "GBP" }).execute();
    const again = await card(m, t);
    expect((await confirmProposal(again, m, actOf)).ok).toBe(true);
    expect(await guardYes("jobs.post", { price: "200000", currency: "GBP" }, m)).toMatchObject({ ok: false, kind: "money" });
    // a delete waits for an owner
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: m.personId, objective: "Open a cafe", state: "draft", rows: "[]" }).execute();
    const del = await card(m, t, "studio_deletePlan", { planId, intent: "delete the cafe plan" }, "delete the cafe plan");
    expect(await confirmProposal(del, m, actOf)).toMatchObject({ ok: false, code: "never-irreversible" });
    expect(await db().selectFrom("studio_plans").select("id").where("id", "=", planId).executeTakeFirst()).toBeTruthy();
  });
});

describe("Pantara AI's action log and its undo (Checklist Part 5 item 62)", () => {
  it("logs a confirmed card with the yes that allowed it, shows it on the project, and undoes it once; another company sees and undoes nothing", async () => {
    // @spec Checklist Part 5 · 62 every AI action is logged with the rule that allowed it, plus an undo where possible
    const me = await company(), p = await project(me);
    const t = await thread(me.actor, p.id);
    const id = await card(me.actor, t);
    const out = await confirmProposal(id, me.actor, actOf);
    expect(out.ok).toBe(true);
    const ev = await db().selectFrom("events").select(["id", "data", "actor_person_id", "actor_company_id", "subject_id"]).where("name", "=", AI_ACTED).where("subject_id", "=", p.id).executeTakeFirstOrThrow();
    expect(ev).toMatchObject({ actor_person_id: null, actor_company_id: me.co.id, data: expect.objectContaining({ act: "jobs.post", allowed: { by: "yes", personId: me.p.id }, undo: expect.objectContaining({ act: "jobs.withdraw" }) }) });
    const log = await aiLogOf(p.id, me.actor);
    expect(log).toEqual([expect.objectContaining({ id: ev.id, allowed: expect.stringMatching(/yes$/), canUndo: true, undone: null })]);
    const other = await company();
    expect(await aiLogOf(p.id, other.actor)).toBeNull(); // each business's data kept apart
    expect(await undoAiAction({ actionId: ev.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await undoAiAction({ actionId: ev.id }, { actor: me.actor })).ok).toBe(true);
    const jobId = (ev.data as { undo: { inputs: { jobId: string }[] } }).undo.inputs[0]!.jobId;
    expect((await db().selectFrom("jobs").select("state").where("id", "=", jobId).executeTakeFirstOrThrow()).state).toBe("withdrawn");
    expect(await undoAiAction({ actionId: ev.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "undone" });
    expect((await aiLogOf(p.id, me.actor))![0]).toMatchObject({ canUndo: false, undone: expect.objectContaining({ at: expect.any(Date) }) });
    // Activity says it, with Pantara AI as the one who did it
    const { projectActivityOf } = await import("@/modules/projects/activity-queries");
    const rows = (await projectActivityOf(p.id, me.actor))!.rows;
    expect(rows.find((r) => r.says.startsWith("Posted") && r.who === "Pantara AI")).toBeTruthy();
    expect(rows.find((r) => r.says.startsWith("Undone:"))).toBeTruthy();
  });
  it("logs a Rule's own start with the Rule that allowed it", async () => {
    // @spec Checklist Part 5 · 58, 62 acts within the owner's rules and says which
    const me = await company(), p = await project(me);
    const work = { title: "Fix the problems on cafe.co.uk", brief: "Fix every problem the weekly website check lists.", fieldId: "PR", criteria: ["Every problem fixed"], priceMinor: 100n, currency: "GBP" as const, days: 7 };
    const ruleId = (shows(await setRule({ projectId: p.id, watch: "site_problems", host: "https://www.cafe.co.uk", line: 0, action: "start", work, confirmed: true }, { actor: me.actor })) as { ruleId: string }).ruleId;
    await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: me.actor });
    await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: me.co.id, data: { companyId: me.co.id, host: "cafe.co.uk", problems: 2 } }));
    await ruleStart({ ruleId });
    const log = await aiLogOf(p.id, me.actor);
    expect(log![0]).toMatchObject({ says: expect.stringContaining("within your limits"), allowed: "Allowed by your Rule: cafe.co.uk passes every website check", canUndo: true });
    expect(await postRuleWork({ ruleId, __auto: true }, { actor: me.actor })).toMatchObject({ ok: false });
  });
  it("names an undo only where one exists, and every undo is a real act", () => {
    // @spec Checklist Part 5 · 62 plus an undo where possible
    expect(undoOf("jobs.post", {}, { jobId: "x" })).toEqual({ act: "jobs.withdraw", inputs: [{ jobId: "x", reason: expect.any(String) }] });
    expect(undoOf("directory.shortlist", { companyId: "c", __x: 1 }, null)).toEqual({ act: "directory.unshortlist", inputs: [{ companyId: "c" }] });
    expect(undoOf("messages.send", { body: "hi" }, null)).toBeNull(); // a message sent cannot be taken back
    for (const a of UNDO_ACTS) expect(actNamed(a), a).not.toBeNull();
  });
});

describe("thinks: how sure it is, and couldn't read (Checklist Part 5 items 55-56)", () => {
  const base = (o: Partial<Signals> = {}): Signals => ({ now: new Date("2026-12-17T07:00:00Z"), site: null, answers: null, google: null, socials: { x: false, whatsapp: false }, goals: [], cash: null, ...o });
  it("says couldn't read for a site that blocked the check, claims nothing about it, and is not sure", () => {
    // @spec Checklist Part 5 · 55.5, 56 a site that blocks a check is "couldn't read", not a failure
    const error = "The site blocked our check: a bot-protection page answered instead of the site, so nothing was scored and the check costs nothing.";
    expect(couldntRead(error)).toBe(true);
    expect(couldntRead("Something went wrong while scanning. Fault PT-ABC123.")).toBe(false); // Pantara's own fault is a failure
    const w = watchOf(base({ site: { host: "bettys.co.uk", state: "failed", at: new Date("2026-12-16T07:00:00Z"), checks: 0, failed: 0, score: null, error, couldntRead: true } }));
    expect(w.readings.find((r) => r.source === "website")).toMatchObject({ state: "couldnt_read", says: expect.stringContaining("Couldn't read bettys.co.uk") });
    expect(w.thoughts.filter((t) => t.kind === "problem")).toEqual([expect.objectContaining({ key: "site:unread", sure: "low" })]);
    expect(JSON.stringify(w)).not.toMatch(/10\/100|checks fail/);
  });
  it("compares the goals with the numbers, checks the units before assuming, and says plainly what is not connected", () => {
    // @spec Checklist Part 5 · 54, 55.1-55.4 compares the numbers with the goals and says how sure it is
    expect(targetOf("40 bookings a month")).toEqual({ count: 40, unit: "bookings a" });
    const w = watchOf(base({ goals: [
      { planId: "a", plan: "Bookings", measure: "40 bookings a month", result: { count: 30, unit: "bookings" } },
      { planId: "b", plan: "Orders", measure: "100 orders", result: { count: 120, unit: "visits" } },
      { planId: "c", plan: "Reviews", measure: "Good reviews", result: null },
      { planId: "d", plan: "Sales", measure: "50 sales", result: null },
    ], cash: { weeks: 6, source: "estimate" } }));
    const sure = Object.fromEntries(w.thoughts.map((t) => [t.key, t.sure]));
    expect(sure).toMatchObject({ "goal:a": "high", "goal:b": "medium", "goal:c": "low", "goal:d": "low", "cash:short": "low" });
    expect(w.thoughts.find((t) => t.key === "goal:a")!.says).toContain("75% of the way");
    expect(w.readings.find((r) => r.source === "bookkeeping")).toMatchObject({ state: "not_connected", says: expect.stringContaining("Xero or QuickBooks") });
  });
  it("a site that blocked the check crosses no Rule and raises no 'site down' alert", async () => {
    // @spec Checklist Part 5 · 55.6 never acts on its own when it isn't sure
    const me = await company(), p = await project(me);
    await db().updateTable("projects").set({ business_profile: JSON.stringify({ type: "services", revenue: "u50k", website: "https://www.cafe.co.uk", goal: "grow", tools: [] }) }).where("id", "=", p.id).execute();
    await setRule({ projectId: p.id, watch: "site_problems", host: "https://www.cafe.co.uk", line: 0, action: "tell", work: {} }, { actor: me.actor });
    await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: me.co.id, data: { companyId: me.co.id, host: "cafe.co.uk", problems: null, blocked: true } }));
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).where("kind", "in", ["rule.crossed", "site.down"]).execute()).toEqual([]);
  });
  it("watches every project once a day from the queue, its own company's alone", async () => {
    // @spec Checklist Part 5 · 54, 63 a daily look, in the background
    const me = await company(), p = await project(me);
    let cursor: unknown = undefined;
    for (let i = 0; i < 200; i++) { const r = await watchAll(cursor); if (r.done) break; cursor = r.cursor; }
    const w = await aiWatchOf(p.id, me.actor);
    expect(w?.readings.map((r) => r.source)).toEqual(["website", "ai_answers", "google", "socials", "bookkeeping", "sales"]);
    expect(await aiWatchOf(p.id, (await company()).actor)).toBeNull();
    await watchAll(undefined); // the same day again writes nothing new for it
    expect(await db().selectFrom("events").select("id").where("name", "=", AI_WATCHED).where("subject_id", "=", p.id).execute()).toHaveLength(1);
  });
});

describe("a repeating plan posts on its own only when the owner switches it on, within the limits (Checklist Part 5 item 58.2)", () => {
  it("is off to start; only an owner switches it; held back it waits on the to-do list with the reason; within the limits it posts and logs", async () => {
    // @spec Checklist Part 5 · 58.1-58.3 starting settings
    const me = await company(), p = await project(me), m = await manager(me);
    const planId = (shows(await newPlan({ projectId: p.id, goal: "Weekly posts", cadence: "weekly" }, { actor: me.actor })) as { planId: string }).planId;
    expect((await db().selectFrom("studio_plans").select("auto_post").where("id", "=", planId).executeTakeFirstOrThrow()).auto_post).toBe(false);
    const row = { seq: 1, title: "Write this week's post", fieldId: "PR", typeCode: null, price: "100", currency: "GBP", criteria: ["Posted"], scope: "One post", dependsOn: [], phase: "build", by: "market", repeatOf: 1, postedJobId: null };
    await db().updateTable("studio_plans").set({ rows: JSON.stringify([row]) }).where("id", "=", planId).execute();
    expect(await repeatPost({ planId, seqs: [1] })).toEqual({ done: true }); // switched off: nothing happens
    expect(await db().selectFrom("jobs").select("id").where("title", "=", row.title).where("company_id", "=", me.co.id).execute()).toHaveLength(0);
    expect(await setRepeatPosting({ planId, on: true }, { actor: m })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await setRepeatPosting({ planId, on: true }, { actor: me.actor })).toMatchObject({ ok: false, code: "unconfirmed" }); // posted under the owner's tick (Checklist 54)
    expect((await setRepeatPosting({ planId, on: true, confirmed: true }, { actor: me.actor })).ok).toBe(true);
    await repeatPost({ planId, seqs: [1] });
    expect((await db().selectFrom("studio_plans").select("auto_held_why").where("id", "=", planId).executeTakeFirstOrThrow()).auto_held_why).toContain("No pot covers");
    const proj = await db().selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", p.id).executeTakeFirstOrThrow();
    expect((await todoOf(proj, me.actor, [])).find((t) => t.kind === "repeat")).toMatchObject({ about: expect.stringContaining("No pot covers") });
    await setPot({ projectId: p.id, planId, name: "Posts", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 0n }, { actor: me.actor });
    await repeatPost({ planId, seqs: [1] });
    expect((await db().selectFrom("studio_plans").select("auto_held_why").where("id", "=", planId).executeTakeFirstOrThrow()).auto_held_why).toContain("asks before every spend"); // the approval limit starts at £0
    const pot = await db().selectFrom("project_pots").select("id").where("plan_id", "=", planId).executeTakeFirstOrThrow();
    await setPot({ projectId: p.id, potId: pot.id, planId, name: "Posts", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: me.actor });
    await repeatPost({ planId, seqs: [1] });
    expect(await db().selectFrom("jobs").select("id").where("title", "=", row.title).where("company_id", "=", me.co.id).execute()).toHaveLength(1);
    expect((await aiLogOf(p.id, me.actor))![0]).toMatchObject({ allowed: expect.stringContaining("posts its new jobs on its own"), canUndo: true });
    expect((await todoOf(proj, me.actor, [])).find((t) => t.kind === "repeat")).toBeUndefined();
  });
  it("holds together what each fits alone", () => {
    // @spec Checklist Part 5 · 58 under the limit and inside a pot
    const rows = [{ seq: 1, title: "A", price: "100", currency: "GBP" }, { seq: 2, title: "B", price: "100", currency: "GBP" }];
    expect(repeatHeldWhy(rows, { name: "Pot", currency: "GBP", askAbove: 600n, left: 1200n })).toBeNull();
    expect(repeatHeldWhy(rows, { name: "Pot", currency: "GBP", askAbove: 600n, left: 700n })).toContain("Together they cost");
    expect(repeatHeldWhy([{ seq: 1, title: "A", price: null }], { name: "Pot", currency: "GBP", askAbove: 600n, left: 700n })).toContain("no price");
  });
});

describe("built to run cheaply (Checklist Part 5 item 65)", () => {
  it("routes planning and made pieces to the best model and routine work to the cheaper one, from one table", () => {
    // @spec Checklist Part 5 · 65 routine work uses cheaper AI; planning uses the best
    expect(modelFor("plan")).toBe(env().ENGINE_MODEL);
    expect(modelFor("piece")).toBe(env().ENGINE_MODEL);
    expect(modelFor("chat")).toBe(env().ENGINE_MODEL_CHAT);
    for (const k of ["answer", "draft", "scope", "assess", "critique", "suggest", "photo", "read", "watch"] as const) expect(ROUTES[k], k).toBe("cheap");
    expect(modelOfTier("cheap")).toBe(env().ENGINE_MODEL_CHEAP);
    // no engine call names a model of its own: each asks the table
    const dir = join(process.cwd(), "src", "core", "engine");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && !["routing.ts", "models.ts", "images.ts"].includes(x))) expect(readFileSync(join(dir, f), "utf8"), f).not.toMatch(/ENGINE_MODEL(_CHEAP|_CHAT|_SITE)?\b(?!_)/);
  });
  it("reuses a check within its window instead of running it again", async () => {
    // @spec Checklist Part 5 · 65 check results are reused rather than run again
    const now = new Date("2026-12-17T12:00:00Z");
    expect(reusable("website", new Date(now.getTime() - FRESH.website.reuse + 1000), now)).toBe(true);
    expect(reusable("website", new Date(now.getTime() - FRESH.website.reuse - 1000), now)).toBe(false);
    expect(stale("website", null, now)).toBe(true);
    const me = await company();
    const site = `https://${uuidv7().slice(-8)}.example.test`;
    await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.co.id, requested_by: me.p.id, markets: "[]", site, credits: 0, state: "done", done_at: new Date(), findings: "{}" }).execute();
    await db().insertInto("site_watches").values({ company_id: me.co.id, site, person_id: me.p.id, markets: "[]", next_at: new Date(Date.now() - 1000) } as never).execute();
    await runWatches();
    expect(await db().selectFrom("visibility_scans").select("id").where("company_id", "=", me.co.id).where("site", "=", site).execute()).toHaveLength(1); // nothing run again
    expect((await db().selectFrom("site_watches").select("next_at").where("company_id", "=", me.co.id).executeTakeFirstOrThrow()).next_at.getTime()).toBeGreaterThan(Date.now()); // and the next one is set
  });
});

describe("background work does not need the page open (Checklist Part 5 item 63)", () => {
  it("briefs, alerts, Rules, repeating plans, re-checks, the watch and jobs waiting on Pantara AI each run from the queue, on a schedule or queued with retries", () => {
    // @spec Checklist Part 5 · 63 a background task list, retried when it fails
    const seed = readFileSync(join(process.cwd(), "scripts", "seed-system.ts"), "utf8");
    for (const kind of ["projects.weeklyBriefs", "projects.dailyBriefs", "projects.alerts", "projects.repeatPlans", "seo.watch", "seo.weekly", "agent.watch", "projects.readIdeas"]) expect(seed, kind).toContain(`kind: "${kind}"`);
    const handlers = (globalThis as unknown as { __pantaraJobs: Map<string, unknown> }).__pantaraJobs;
    for (const kind of ["projects.weeklyBriefs", "projects.dailyBriefs", "projects.brief", "projects.alerts", "projects.repeatPlans", "seo.watch", "seo.weekly", "agent.watch", "studio.postHeld", "studio.ruleStart", "studio.repeatPost", "studio.aiWork", "projects.telegram"]) expect(handlers.has(kind), kind).toBe(true);
  });
});
