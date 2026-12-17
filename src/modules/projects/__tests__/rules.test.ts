// Rules (Checklist items 7, 8, 10, 12, 15): the line and the words, pure; then the acts, the weekly checks read against them, the to-do
// list, and work started only within the limits, on a real database.
import { describe, it, expect, beforeAll } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import { post } from "@/modules/jobs/acts/post";
import { create } from "../acts/project";
import { setPot } from "../acts/pots";
import { setRule, switchRule, putOffRuleWork, undoRuleChange } from "../acts/rules";
import { rulesOf, ruleToDos, seesRuleWork } from "../rule-queries";
import { needsNow } from "@/modules/assistant/home";
import { crossedOf, ruleWords, missingForWork, bareHost } from "../rules";
import { postRuleWork } from "@/modules/studio/acts/rules";
import { ruleStart } from "@/modules/studio/jobs";
import "../events";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("a Rule's line", () => {
  it("is crossed below the share of AI answers and above the problems allowed; a site that cannot be read crosses nothing", () => {
    // @spec Checklist 7 · a Rule is a line the owner wants kept, such as "AI mentions above 60%"
    expect(crossedOf("ai_mentions", 60, 42)).toBe(true);
    expect(crossedOf("ai_mentions", 60, 60)).toBe(false);
    expect(crossedOf("ai_mentions", 60, null)).toBeNull(); // no answers came back: nothing to judge
    expect(crossedOf("site_problems", 0, 2)).toBe(true);
    expect(crossedOf("site_problems", 3, 2)).toBe(false);
    expect(crossedOf("site_problems", 3, null)).toBeNull(); // couldn't read: nothing is judged or done on it (Checklist Part 5 item 55.5)
    expect(ruleWords({ watch: "ai_mentions", host: "cafe.co.uk", line: 60 })).toBe("AI assistants name cafe.co.uk in at least 60% of answers");
    expect(ruleWords({ watch: "site_problems", host: "cafe.co.uk", line: 0 })).toBe("cafe.co.uk passes every website check");
    expect(bareHost("https://www.Cafe.co.uk/menu?x=1")).toBe("cafe.co.uk");
  });
  it("starts no work that is not ready: a brief, a field, what done means, a fixed price and a deadline", () => {
    // @spec Checklist 10.4, 50 · the readiness check before a job reaches a person
    expect(missingForWork({ title: "Fix it", brief: null, fieldId: null, criteria: [], priceMinor: null, currency: "GBP", days: null }))
      .toEqual(["a brief of a sentence or two", "its field of work", "what “done” means", "a fixed price", "a deadline"]);
    expect(missingForWork({ title: "Fix it", brief: "Fix every problem the website check lists.", fieldId: "PR", criteria: ["All fixed"], priceMinor: 100n, currency: "GBP", days: 7 })).toEqual([]);
  });
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
async function project(me: Me) {
  const a = shows(await post({ title: "Logo", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string };
  return shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string; code: string };
}
const work = { title: "Fix the problems on cafe.co.uk", brief: "Fix every problem the weekly website check lists.", fieldId: "PR", criteria: ["Every problem fixed"], priceMinor: 100n, currency: "GBP" as const, days: 7 };
const rule = (projectId: string, o: Record<string, unknown> = {}) => ({ projectId, watch: "site_problems", host: "https://www.cafe.co.uk", line: 0, action: "tell", work: {}, confirmed: true, ...o });
const siteCheck = (companyId: string, problems: number | null) => tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: companyId, data: { companyId, host: "cafe.co.uk", problems } }));
const notices = async (personId: string) => (await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).where("kind", "in", ["rule.crossed", "rule.held"]).execute()).map((n) => n.kind);
const ruleRow = (id: string) => db().selectFrom("project_rules").selectAll().where("id", "=", id).executeTakeFirstOrThrow();

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("projects.setRule, and a weekly check read against it", () => {
  it("Tell me: the first check that crosses the line tells the owner once, in Activity too; a check back on the right side re-arms it", async () => {
    // @spec Checklist 7.1, 38.3 · an alert when a Rule is crossed
    const me = await company(), p = await project(me);
    const r = await setRule(rule(p.id), { actor: me.actor });
    expect(r.ok).toBe(true);
    const id = (shows(r) as { ruleId: string }).ruleId;
    expect((await ruleRow(id)).host).toBe("cafe.co.uk");
    await siteCheck(me.co.id, 2);
    await siteCheck(me.co.id, 3); // still crossed: not told twice
    expect(await notices(me.p.id)).toEqual(["rule.crossed"]);
    expect(await ruleRow(id)).toMatchObject({ state: "crossed", last_value: 3, waiting: false });
    const crossed = await db().selectFrom("events").select("data").where("subject_id", "=", p.id).where("name", "=", "rule.crossed").execute();
    expect(crossed).toHaveLength(1);
    await siteCheck(me.co.id, 0);
    expect((await ruleRow(id)).state).toBe("kept");
    await siteCheck(me.co.id, null); // couldn't read the site: nothing judged, nothing told as a crossing (Checklist Part 5 item 55.5)
    expect(await notices(me.p.id)).toEqual(["rule.crossed"]);
    expect((await ruleRow(id)).state).toBe("kept");
    await siteCheck(me.co.id, 5); // crossed again, told again
    expect(await notices(me.p.id)).toEqual(["rule.crossed", "rule.crossed"]);
    // a Rule is a switch: off, it is not read
    await switchRule({ confirmed: true, ruleId: id, on: false }, { actor: me.actor });
    await siteCheck(me.co.id, 0);
    expect((await ruleRow(id)).state).toBe("crossed");
  });

  it("Suggest the work: it goes on the to-do list, and the owner posts it into the project or puts it off", async () => {
    // @spec Checklist 7.2, 43 · the work goes on the to-do list
    const me = await company(), p = await project(me);
    expect(await setRule(rule(p.id, { action: "suggest" }), { actor: me.actor })).toMatchObject({ ok: false, code: "not-ready" });
    const id = (shows(await setRule(rule(p.id, { action: "suggest", work }), { actor: me.actor })) as { ruleId: string }).ruleId;
    expect(await postRuleWork({ confirmed: true, ruleId: id }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-waiting" });
    await siteCheck(me.co.id, 4);
    expect(await ruleToDos(me.co.id)).toEqual([expect.objectContaining({ ruleId: id, title: work.title, heldWhy: null, projectCode: p.code })]);
    const posted = await postRuleWork({ confirmed: true, ruleId: id }, { actor: me.actor });
    expect(posted.ok).toBe(true);
    const job = await db().selectFrom("jobs").select(["project_id", "price", "state"]).where("code", "=", (shows(posted) as { code: string }).code).executeTakeFirstOrThrow();
    expect(job).toMatchObject({ project_id: p.id, state: "open" });
    expect(await ruleToDos(me.co.id)).toEqual([]);
    const read = (await rulesOf(p.id, me.actor))!;
    expect(read.rules[0]).toMatchObject({ state: "crossed", found: "4 problems", waiting: false, job: (shows(posted) as { code: string }).code });
    // crossed again after it was kept: back on the list, and put off
    await siteCheck(me.co.id, 0); await siteCheck(me.co.id, 1);
    expect((await ruleToDos(me.co.id))).toHaveLength(1);
    expect((await putOffRuleWork({ ruleId: id }, { actor: me.actor })).ok).toBe(true);
    expect(await ruleToDos(me.co.id)).toEqual([]);
  });

  it("Start the work: posted by itself only within every limit; otherwise Pantara asks first, with the reason", async () => {
    // @spec Checklist 7.3, 10, 12 · only if the owner switches it on, under the limit, inside a pot, past the readiness check
    const me = await company(), p = await project(me);
    const id = (shows(await setRule(rule(p.id, { action: "start", work }), { actor: me.actor })) as { ruleId: string }).ruleId;
    await siteCheck(me.co.id, 1);
    expect(await notices(me.p.id)).toEqual([]); // told once the limits decide, never "starting" before (QA 15 Dec Q15-11)
    expect(await db().selectFrom("jobs_queue").select("kind").where("kind", "=", "studio.ruleStart").where(({ eb: x, ref }) => x(ref("payload"), "@>", JSON.stringify({ ruleId: id }) as never)).execute()).toHaveLength(1);
    await ruleStart({ ruleId: id }); // no pot for the project's own work
    expect(await ruleRow(id)).toMatchObject({ waiting: true, held_why: expect.stringContaining("No pot covers") });
    const potId = (shows(await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 0n }, { actor: me.actor })) as { potId: string }).potId;
    await ruleStart({ ruleId: id }); // the per-item limit is still 0: the first time Pantara asks (item 12)
    expect((await ruleRow(id)).held_why).toContain("asks before every spend");
    await setPot({ projectId: p.id, potId, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: me.actor }); // 100 + the 500 minimum fee
    await ruleStart({ ruleId: id });
    const row = await ruleRow(id);
    expect(row).toMatchObject({ waiting: false, held_why: null });
    expect(row.job_id).not.toBeNull();
    expect((await db().selectFrom("jobs").select("project_id").where("id", "=", row.job_id!).executeTakeFirstOrThrow()).project_id).toBe(p.id);
    const worked = await db().selectFrom("events").select("data").where("subject_id", "=", p.id).where("name", "=", "rule.worked").executeTakeFirstOrThrow();
    expect(worked.data).toMatchObject({ ruleId: id, auto: true });
    expect((await notices(me.p.id)).sort()).toEqual(["rule.crossed", "rule.held"]); // held twice for one crossing: told once (QA 15 Dec Q15-11)
    expect((await db().selectFrom("notifications").select("body").where("person_id", "=", me.p.id).where("kind", "=", "rule.crossed").executeTakeFirstOrThrow()).body).toContain("Pantara started");
    // a member may not have the server post by itself: __auto only adds checks, and a kept line starts nothing
    await siteCheck(me.co.id, 0);
    expect(await postRuleWork({ confirmed: true, ruleId: id, __auto: true }, { actor: me.actor })).toMatchObject({ ok: false, code: "worked" }); // this crossing is worked already (QA 15 Dec Q15-11)
  });

  it("Start the work: a line kept again before the start still tells the owner once that it was crossed, with that week's figure (QA 15 Dec Q15-11)", async () => {
    // @spec Checklist 7.3 · an alert when a Rule is crossed
    const me = await company(), p = await project(me);
    const id = (shows(await setRule(rule(p.id, { action: "start", work }), { actor: me.actor })) as { ruleId: string }).ruleId;
    await siteCheck(me.co.id, 2);
    const queued = await db().selectFrom("jobs_queue").select("payload").where("kind", "=", "studio.ruleStart").where(({ eb: x, ref }) => x(ref("payload"), "@>", JSON.stringify({ ruleId: id }) as never)).executeTakeFirstOrThrow();
    await siteCheck(me.co.id, 0); // kept again before the job ran
    await ruleStart(queued.payload as Record<string, unknown>);
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", me.p.id).where("kind", "in", ["rule.crossed", "rule.held"]).execute();
    expect(told).toEqual([{ kind: "rule.crossed", body: expect.stringMatching(/this week: 2 problems\. Nothing was started: The line is kept again/) }]);
  });

  it("Start the work: a retried start posts once and tells once, even after the line is kept again (QA 15 Dec Q15-11)", async () => {
    // @spec Checklist 7.3, 10 · the work is started once per crossing
    const me = await company(), p = await project(me);
    const id = (shows(await setRule(rule(p.id, { action: "start", work }), { actor: me.actor })) as { ruleId: string }).ruleId;
    await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: me.actor });
    await siteCheck(me.co.id, 2);
    const payload = { ruleId: id, rule: "cafe.co.uk passes every website check", found: "2 problems" };
    await ruleStart(payload);
    await ruleStart(payload); // the job ran again: its outcome was never written
    await siteCheck(me.co.id, 0);
    await ruleStart(payload); // and again, after the line was kept
    const posted = await db().selectFrom("jobs").select("code").where("project_id", "=", p.id).where("title", "=", work.title).execute();
    expect(posted).toHaveLength(1);
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", me.p.id).where("kind", "in", ["rule.crossed", "rule.held"]).execute();
    expect(told).toEqual([{ kind: "rule.crossed", body: `Cafe in Leeds · this week: 2 problems. Pantara started "${work.title}" within your limits, as ${posted[0]!.code}.` }]);
  });

  it("Start the work: a start that fails on Pantara's side still tells the owner, and leaves the work on their list (QA 15 Dec Q15-11)", async () => {
    // @spec Checklist 7.3 · otherwise Pantara asks first
    const me = await company(), p = await project(me);
    const id = (shows(await setRule(rule(p.id, { action: "start", work }), { actor: me.actor })) as { ruleId: string }).ruleId;
    await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: me.actor });
    await db().updateTable("project_rules").set({ work_field_id: "ZZ" }).where("id", "=", id).execute(); // no such field: the post fails
    await siteCheck(me.co.id, 2);
    await ruleStart({ ruleId: id, rule: "cafe.co.uk passes every website check", found: "2 problems" });
    expect(await notices(me.p.id)).toEqual(["rule.held"]);
    expect(await ruleRow(id)).toMatchObject({ waiting: true, job_id: null });
  });

  it("Rule work is on the list of whoever may post it: an owner and a manager alike on Home and the project, never a viewer (QA 15 Dec Q15-7)", async () => {
    // @spec Checklist 15, 43 · managers act on Rule work; the to-do list is one list
    const me = await company(), p = await project(me);
    const m = await makePerson(), v = await makePerson();
    await db().insertInto("memberships").values([{ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }, { id: uuidv7(), person_id: v.id, company_id: me.co.id, role: "viewer" }] as never).execute();
    const manager = await actorFor(m.id, me.co.id, "manager"), viewer = await actorFor(v.id, me.co.id, "viewer");
    await setRule(rule(p.id, { action: "suggest", work }), { actor: me.actor });
    await siteCheck(me.co.id, 3);
    for (const [who, sees] of [[me.actor, true], [manager, true], [viewer, false]] as const) {
      const listed = needsNow({ overdue: [], toMove: [], next: [] }, { messages: 0, notices: 0, owed: [], rules: seesRuleWork(who) ? await ruleToDos(me.co.id) : [] }).rows.length;
      const counted = seesRuleWork(who) ? (await rulesOf(p.id, who))!.rules.filter((r) => r.waiting && r.active).length : 0;
      expect([listed, counted]).toEqual(sees ? [1, 1] : [0, 0]);
    }
  });

  it("an owner sets anything; a manager within the owner's limit and never Start the work; a viewer cannot; the owner undoes a change", async () => {
    // @spec Checklist 10, 15 · managers set Rules only up to what the owner allows; every change in Activity, with undo
    const me = await company(), p = await project(me);
    const m = await makePerson(), v = await makePerson();
    await db().insertInto("memberships").values([{ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }, { id: uuidv7(), person_id: v.id, company_id: me.co.id, role: "viewer" }] as never).execute();
    const manager = await actorFor(m.id, me.co.id, "manager"), viewer = await actorFor(v.id, me.co.id, "viewer");
    expect(await setRule(rule(p.id, { action: "start", work }), { actor: manager })).toMatchObject({ ok: false, code: "owner-only" });
    expect(await setRule(rule(p.id, { action: "suggest", work }), { actor: manager })).toMatchObject({ ok: false, code: "manager-limit" });
    expect((await setRule(rule(p.id), { actor: manager })).ok).toBe(true); // Tell me costs nothing
    expect((await setRule(rule(p.id), { actor: viewer })).ok).toBe(false);
    const id = (await db().selectFrom("project_rules").select("id").where("project_id", "=", p.id).executeTakeFirstOrThrow()).id;
    await setRule(rule(p.id, { ruleId: id, line: 5 }), { actor: me.actor });
    const read = (await rulesOf(p.id, me.actor))!;
    expect(read.changes.map((c) => c.says)).toEqual(["Changed the Rule “cafe.co.uk has at most 5 problems on its website check”", "Set up the Rule “cafe.co.uk passes every website check”"]);
    expect(await undoRuleChange({ projectId: p.id, eventId: read.changes[1]!.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "stale" });
    expect(await undoRuleChange({ projectId: p.id, eventId: read.changes[0]!.id }, { actor: manager })).toMatchObject({ ok: false, code: "forbidden" });
    expect((await undoRuleChange({ projectId: p.id, eventId: read.changes[0]!.id }, { actor: me.actor })).ok).toBe(true);
    expect((await ruleRow(id)).line).toBe(0);
    const again = (await rulesOf(p.id, me.actor))!;
    expect(again.changes[0]).toMatchObject({ name: "rule.undone" });
    expect(again.changes[1]).toMatchObject({ undone: true });
    expect(await rulesOf(p.id, await actorFor((await makePerson()).id, (await makeCompany((await makePerson()).id)).id, "owner"))).toBeNull(); // another company reads nothing
  });
});
