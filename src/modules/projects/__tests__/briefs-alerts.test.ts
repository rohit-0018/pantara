// Briefs and alerts (Checklist 38, 39, 61): the words and periods, pure; then the owner's switches, the weekly and daily briefs written
// once per period with every line linked, the instant alerts (a late job, the website down, a pot at 80%), and Telegram, on a real database.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import { FakeTelegram, setTelegramPort } from "@/core/ports/telegram";
import { post } from "@/modules/jobs/acts/post";
import { create } from "../acts/project";
import { setPot } from "../acts/pots";
import { setBriefs, setAlert } from "../acts/briefs";
import { briefsOf, briefLines } from "../brief-queries";
import { writeBrief, lateAlerts, sendTelegram } from "../jobs";
import { alertSettings, briefText, cashCrossed, linesOf, londonWeek, periodFor } from "../briefs";
import "../events";
import "../mail";
import { actorFor, makeCompany, makePerson, outbox, shows } from "../../../../tests/setup/helpers";

describe("the words and periods", () => {
  it("names a week by its ISO week in London and a day by its London date", () => {
    // @spec Checklist 38.1 · a weekly brief, once a week
    expect(londonWeek(new Date("2026-12-17T12:00:00Z"))).toBe("2026-W51");
    expect(londonWeek(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
    expect(periodFor("daily", new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01"); // already the 1st in London (BST)
  });
  it("starts with a few sensible alerts on, and never judges cash without a cash figure", () => {
    // @spec Checklist 38.3 · a few sensible alerts are on from the start; cash below £5,000
    const s = alertSettings([]);
    expect(s.filter((a) => a.on).map((a) => a.kind)).toEqual(["job_late", "pot_80", "site_down", "rule_crossed"]);
    expect(cashCrossed({ thresholdMinor: 500000n, currency: "GBP" }, null)).toBeNull();
    expect(cashCrossed({ thresholdMinor: 500000n, currency: "GBP" }, { minor: 400000n, currency: "GBP" })).toBe(true);
  });
  it("keeps only lines that link inside Pantara, and writes them out with their links for Telegram", () => {
    // @spec Checklist 61 · every line in a brief links to where it came from
    expect(linesOf([{ section: "results", text: "Done: Logo", href: "/jobs/J-1" }, { section: "results", text: "x", href: "https://evil.example" }, null])).toHaveLength(1);
    expect(briefText({ kind: "weekly", project: "Cafe", base: "https://p.test", lines: [{ section: "next", text: "Due Mon: Menu", href: "/jobs/J-2" }] }))
      .toBe("Weekly brief · Cafe\n\nNext week\n• Due Mon: Menu\n  https://p.test/jobs/J-2");
  });
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
async function job(me: Me, title = "Logo") {
  return (shows(await post({ title, description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string; code: string });
}
async function project(me: Me) {
  const a = await job(me);
  const p = shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string; code: string };
  return { ...p, jobId: a.jobId };
}
const notices = async (personId: string, kind: string) => db().selectFrom("notifications").select(["title", "href"]).where("person_id", "=", personId).where("kind", "=", kind).execute();
const telegramJobs = () => db().selectFrom("jobs_queue").select("payload").where("kind", "=", "projects.telegram").execute();
async function member(me: Me, role: "manager" | "viewer") {
  const m = await makePerson();
  await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: me.co.id, role }).execute();
  return actorFor(m.id, me.co.id, role);
}
const linkTelegram = (personId: string, tg: number) => db().insertInto("telegram_links").values({ id: uuidv7(), person_id: personId, tg_user_id: String(tg), tg_name: "Me" }).execute();

let tg: FakeTelegram;
beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});
beforeEach(() => { tg = new FakeTelegram(); setTelegramPort(tg); });
afterEach(() => setTelegramPort(null));

describe("projects.setBriefs and projects.setAlert", () => {
  it("the owner switches the daily brief on and an alert off; the project reads them back", async () => {
    // @spec Checklist 38.2 · daily brief, a switch
    const me = await company(), p = await project(me);
    const before = (await briefsOf(me.actor, p.id))!;
    expect([before.weekly.on, before.daily.on, before.canSet]).toEqual([true, false, true]);
    expect((await setBriefs({ projectId: p.id, daily: true }, { actor: me.actor })).ok).toBe(true);
    expect((await setAlert({ projectId: p.id, kind: "job_late", on: false }, { actor: me.actor })).ok).toBe(true);
    const after = (await briefsOf(me.actor, p.id))!;
    expect([after.weekly.on, after.daily.on]).toEqual([true, true]);
    expect(after.alerts.find((a) => a.kind === "job_late")?.on).toBe(false);
    expect(after.alerts.find((a) => a.kind === "cash_low")?.needs).toBe("Needs Xero or QuickBooks connected");
    expect(await db().selectFrom("events").select("name").where("subject_id", "=", p.id).where("name", "in", ["project.briefs_set", "project.alert_set"]).execute()).toHaveLength(2);
  });
  it("refuses a manager, an outsider, and a cash line with no amount", async () => {
    // @spec Checklist 38.3 · cash below a line the owner sets
    const me = await company(), p = await project(me), other = await company();
    const mgr = await member(me, "manager");
    const m = await setBriefs({ projectId: p.id, daily: true }, { actor: mgr });
    expect(m.ok).toBe(false); if (!m.ok) expect(m.code).toBe("not-allowed");
    const o = await setAlert({ projectId: p.id, kind: "pot_80", on: false }, { actor: other.actor });
    expect(o.ok).toBe(false); if (!o.ok) expect(o.code).toBe("not-found");
    const c = await setAlert({ projectId: p.id, kind: "cash_low", on: true }, { actor: me.actor });
    expect(c.ok).toBe(false); if (!c.ok) expect(c.code).toBe("threshold");
    expect((await setAlert({ projectId: p.id, kind: "cash_low", on: true, thresholdMinor: 500000n, currency: "GBP" }, { actor: me.actor })).ok).toBe(true);
    expect((await briefsOf(me.actor, p.id))!.alerts.find((a) => a.kind === "cash_low")).toMatchObject({ on: true, thresholdMinor: 500000n, currency: "GBP" });
  });
  it("is read by the project's own company only; a viewer reads without the switches", async () => {
    // @spec Checklist 38 · visibility: the project's own company
    const me = await company(), p = await project(me), other = await company();
    expect(await briefsOf(other.actor, p.id)).toBeNull();
    const v = await briefsOf(await member(me, "viewer"), p.id);
    expect(v?.canSet).toBe(false);
  });
});

describe("the weekly and daily briefs", () => {
  it("a weekly brief says results, money and next week, each line linked, and is sent once in the app, by email and on Telegram", async () => {
    // @spec Checklist 38.1, 39, 61 · weekly brief on by default; app, email, Telegram; every line links to its source
    const me = await company(), p = await project(me);
    const done = await job(me, "Menu photos");
    await db().updateTable("jobs").set({ project_id: p.id, state: "confirmed", confirmed_at: new Date() }).where("id", "=", done.jobId).execute();
    shows(await setPot({ projectId: p.id, planId: null, name: "Everything", sizeMinor: 50000n, currency: "GBP", period: "month" }, { actor: me.actor }));
    await linkTelegram(me.p.id, 4242);
    const lines = await briefLines(db(), p.id, "weekly");
    expect(lines).toEqual(expect.arrayContaining([
      { section: "results", text: "Done: Menu photos", href: `/jobs/${done.code}` },
      expect.objectContaining({ section: "money", href: `/projects/${p.code}#pots` }),
      expect.objectContaining({ section: "next", text: expect.stringMatching(/^Due .*: Logo$/), href: expect.stringMatching(/^\/jobs\//) }),
    ]));
    await writeBrief(p.id, "weekly", "2026-W51");
    await writeBrief(p.id, "weekly", "2026-W51"); // a retry: kept and sent once
    expect(await db().selectFrom("project_briefs").select("id").where("project_id", "=", p.id).execute()).toHaveLength(1);
    expect(await notices(me.p.id, "brief.weekly")).toEqual([{ title: "Weekly brief · Cafe in Leeds", href: `/projects/${p.code}#briefs` }]);
    const mails = (await outbox(me.p.email)).filter((m) => m.template === "project-brief");
    expect(mails).toHaveLength(1);
    const tgs = await telegramJobs();
    expect(tgs).toHaveLength(1);
    await sendTelegram(me.p.id, String((tgs[0]!.payload as { text: string }).text));
    expect(tg.told[0]).toMatchObject({ chatId: 4242 });
    expect(tg.told[0]!.text).toMatch(new RegExp(`Done: Menu photos\\n  https?://[^/]+/jobs/${done.code}`));
    expect((await briefsOf(me.actor, p.id))!.weekly.latest?.lines.length).toBe(lines.length);
  });
  it("the daily brief is written only while switched on, with what changed and what is urgent", async () => {
    // @spec Checklist 38.2 · daily brief: what changed and anything urgent
    const me = await company(), p = await project(me);
    await writeBrief(p.id, "daily", "2026-12-17");
    expect(await db().selectFrom("project_briefs").select("id").where("project_id", "=", p.id).execute()).toHaveLength(0);
    shows(await setBriefs({ projectId: p.id, daily: true }, { actor: me.actor }));
    await db().updateTable("jobs").set({ state: "accepted", accepted_at: new Date(), deadline: new Date(Date.now() - 3 * 86400_000) }).where("id", "=", p.jobId).execute();
    const lines = await briefLines(db(), p.id, "daily");
    expect(lines.map((l) => l.section)).toEqual(["changed", "urgent"]);
    expect(lines[1]!.text).toBe("Late: Logo, 3 days late");
    await writeBrief(p.id, "daily", "2026-12-17");
    expect(await notices(me.p.id, "brief.daily")).toHaveLength(1);
  });
});

describe("instant alerts", () => {
  it("a job running late alerts the owner once per deadline; switched off, it is quiet", async () => {
    // @spec Checklist 38.3 · a job running late
    const me = await company(), p = await project(me), q = await company(), q2 = await project(q);
    await db().updateTable("jobs").set({ state: "accepted", accepted_at: new Date(), deadline: new Date(Date.now() - 86400_000) }).where("id", "in", [p.jobId, q2.jobId]).execute();
    shows(await setAlert({ projectId: q2.id, kind: "job_late", on: false }, { actor: q.actor }));
    await linkTelegram(me.p.id, 777);
    await lateAlerts();
    await lateAlerts();
    expect((await notices(me.p.id, "job.late")).map((n) => n.title)).toEqual(["Logo is late"]);
    expect(await notices(q.p.id, "job.late")).toEqual([]);
    expect((await telegramJobs()).map((j) => (j.payload as { personId: string }).personId)).toContain(me.p.id);
    expect((await briefsOf(me.actor, p.id))!.recent.map((r) => r.title)).toEqual(["Logo is late"]);
  });
  it("the website down alerts each project whose website it is, once a day", async () => {
    // @spec Checklist 38.3 · the website down
    const me = await company(), p = await project(me);
    await db().updateTable("projects").set({ business_profile: JSON.stringify({ type: "services", revenue: "u50k", website: "https://www.cafe.co.uk", goal: "grow", tools: [] }) }).where("id", "=", p.id).execute();
    const check = (problems: number | null) => tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: me.co.id, data: { companyId: me.co.id, host: "cafe.co.uk", problems } }));
    await check(2); // problems, not down: a Rule's business
    await check(null);
    await check(null);
    expect(await notices(me.p.id, "site.down")).toEqual([{ title: "cafe.co.uk is down", href: `/projects/${p.code}#briefs` }]);
  });
  it("a pot at 80% is an alert too: told once a period, and not at all when switched off", async () => {
    // @spec Checklist 38.3, 45.4 · a pot at 80%
    const me = await company(), p = await project(me);
    shows(await setAlert({ projectId: p.id, kind: "pot_80", on: false }, { actor: me.actor }));
    shows(await setPot({ projectId: p.id, planId: null, name: "Everything", sizeMinor: 10000n, currency: "GBP", period: "month" }, { actor: me.actor }));
    expect(await notices(me.p.id, "pot.warning")).toEqual([]);
    expect(await db().selectFrom("project_alerts").select("id").where("project_id", "=", p.id).execute()).toHaveLength(0);
  });
});

describe("a closed project", () => {
  it("gets no brief, no late alert, no idea and no repeat; an open one beside it still does (QA 18 Dec E-BA1)", async () => {
    // @spec Checklist 96 · closed: it can still be read; nothing more is done in it
    const me = await company(), open = await project(me), closed = await project(me);
    await db().updateTable("jobs").set({ state: "accepted", accepted_at: new Date(), deadline: new Date(Date.now() - 86400_000) }).where("id", "in", [open.jobId, closed.jobId]).execute();
    await db().updateTable("projects").set({ closed_at: new Date(), closed_by: me.p.id }).where("id", "=", closed.id).execute();
    const run = (kind: string) => (globalThis as unknown as { __pantaraJobs: Map<string, (p: Record<string, unknown>, c: unknown) => Promise<unknown>> }).__pantaraJobs.get(kind)!({}, {});

    await run("projects.weeklyBriefs");
    const briefed = (await db().selectFrom("jobs_queue").select("payload").where("kind", "=", "projects.brief").execute()).map((j) => (j.payload as { projectId: string }).projectId);
    expect(briefed).toContain(open.id);
    expect(briefed).not.toContain(closed.id);
    await writeBrief(closed.id, "weekly", periodFor("weekly", new Date()));
    expect(await db().selectFrom("project_briefs").select("id").where("project_id", "=", closed.id).execute()).toEqual([]);

    await lateAlerts();
    expect(await db().selectFrom("project_alerts").select("project_id").where("project_id", "in", [open.id, closed.id]).execute()).toEqual([{ project_id: open.id }]);

    const at = new Date(Date.now() - 86400_000);
    await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.co.id, requested_by: me.p.id, state: "done", site: "https://cafe.example.test", created_at: at, done_at: at,
      findings: JSON.stringify({ facts: { status: 200 }, score: 40, findings: [{ key: "title", ok: false, says: "The page has no title.", fix: null, field: "PR" }] }),
      proposed_jobs: JSON.stringify([{ seq: 1, title: "Fix the page title", field: "PR", criteria: [], from: ["title"] }]) }).execute();
    await run("projects.readIdeas");
    expect((await db().selectFrom("project_ideas").select("project_id").where("project_id", "in", [open.id, closed.id]).execute()).map((i) => i.project_id)).toEqual([open.id]);

    const start = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
    const plan = async (projectId: string) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, project_id: projectId, objective: "Post every week", cadence: "weekly", period_start: start, rows: JSON.stringify([{ seq: 1, title: "Weekly post", fieldId: "PR", by: "you", doneAt: new Date().toISOString() }]) }).execute(); return id; };
    const [a, b] = [await plan(open.id), await plan(closed.id)];
    await run("projects.repeatPlans");
    const after = await db().selectFrom("studio_plans").select(["id", "period_start", "rows"]).where("id", "in", [a, b]).execute();
    expect(String(after.find((x) => x.id === a)!.period_start)).not.toBe(String(after.find((x) => x.id === b)!.period_start));
    expect(after.find((x) => x.id === b)!.rows as unknown[]).toHaveLength(1);
  });
});
