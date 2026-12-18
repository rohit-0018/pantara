// Switches, not paywalls (Checklist 43, 44; design/49): each switch's rough monthly credits from what one run costs, said once before the
// first switch-on; at 80% of the month's allowance the owners are warned once; then a top-up is asked for if the owner allowed it, or
// background AI work pauses; the pause is enforced where the background run starts, never in the middle of a run.
import { describe, it, expect, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { creditBalance, setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { SWITCHES, WEEKS_A_MONTH, switchCredits, checkAllowance, switchGate, creditsLineOf, markSwitchedOn, creditStanding, creditPricesOf, companiesToCheck } from "@/core/switch-credits";
import { topUpToDo } from "../switches";
import { creditWatch } from "../jobs";
import { setAutoTopUp } from "@/modules/premium/acts/top-up";
import { setBrands, addPrompt, setWeekly, runAnswers, WEEK_MS } from "@/modules/seo/acts/ai";
import { runWeekly, runAnswersBatch } from "@/modules/seo/jobs";
import { CreditsLine, firstConfirm } from "@/ui/CreditsLine";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
const observer: DecisionEngine = { ...rulesEngine, name: "claude", async observe() { return { outcome: "answered", text: "1. Bean & Co", citations: [], retrieved: [], raw: null }; } };

async function house() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
/** Spend credits as a metered call would: this month's grant first, then the spend. */
async function spend(co: string, n: number) {
  await tx(async (t) => {
    const bal = await creditBalance(t, co);
    await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: co, delta: -n, balance_after: bal - n, reason: "spend:answer" }).execute();
  });
}
const told = (person: string, kind: string) => db().selectFrom("notifications").select(["title", "body", "emailed_at"]).where("person_id", "=", person).where("kind", "=", kind).execute();
async function brand(actor: Awaited<ReturnType<typeof actorFor>>) {
  shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor }));
  shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor }));
}

describe("the switch catalogue", () => {
  // @spec Checklist 43 · the first time a switch goes on, show roughly how many credits it will use
  it("works out each kind's monthly credits from one run's credit kinds and its runs a month, rounded up", () => {
    const prices = { ai_visibility: 1, ai_visibility_assess: 0, answer: 1, ai_work_std: 10, ai_work_small: 5 };
    expect(Object.keys(SWITCHES).sort()).toEqual(["act_within_limits", "ai_answers", "alerts", "daily_brief", "repeating_plan", "rule", "site_watch"]);
    expect(switchCredits("ai_answers", { prices, prompts: 5, surfaces: 2, repeats: 1 })).toMatchObject({ perRun: 10, monthly: 44 }); // 10 × 4.33
    expect(switchCredits("ai_answers", { prices: { ...prices, ai_visibility_assess: 1 }, prompts: 3, surfaces: 1, repeats: 2 }).perRun).toBe(12);
    expect(switchCredits("site_watch", { prices }).monthly).toBe(0); // a weekly scan is made with credits 0
    expect(switchCredits("rule", { prices }).monthly).toBe(0);
    expect(switchCredits("alerts", { prices }).monthly).toBe(0);
    expect(switchCredits("daily_brief", { prices })).toMatchObject({ perRun: 1, runs: 30, monthly: 30 });
    expect(switchCredits("repeating_plan", { prices })).toMatchObject({ perRun: 10, runs: WEEKS_A_MONTH, monthly: 44 });
    expect(switchCredits("repeating_plan", { prices, pieces: ["ai_work_std", "ai_work_small"], runs: 1 }).monthly).toBe(15); // a monthly plan of two pieces
    expect(switchCredits("act_within_limits", { prices }).monthly).toBe(48); // (1 + 10) × 4.33
  });

  it("reads the real prices the handlers charge", async () => {
    const prices = await creditPricesOf(db());
    expect(prices.ai_visibility).toBeGreaterThan(0);
    expect(prices.ai_work_std).toBeGreaterThan(0);
  });

  // @spec Checklist 43 · 43.1 shown once: going on records the first time
  it("says the monthly credits before a kind's first switch-on, and not after it", async () => {
    const s = await house();
    await brand(s.actor);
    setEngineForTests(observer);
    const before = await creditsLineOf(s.co.id, "ai_answers", { prompts: 1, surfaces: 1 });
    expect(before).toMatchObject({ first: true, monthly: 5, allowance: 5000, paused: null });
    expect(renderToStaticMarkup(<CreditsLine kind="ai_answers" line={before} />)).toMatch(/AI answers every week uses about 5 credits a month from the 5,000 your plan gives each month/);
    expect(firstConfirm(before)).toMatch(/Switch it on\?$/);
    shows(await setWeekly({ on: true, repeats: 1 }, { actor: s.actor }));
    const after = await creditsLineOf(s.co.id, "ai_answers");
    expect(after.first).toBe(false);
    expect(renderToStaticMarkup(<CreditsLine kind="ai_answers" line={after} />)).toBe("");
    expect(firstConfirm(after)).toBeUndefined();
    await tx(async (t) => { expect(await markSwitchedOn(t, s.co.id, "ai_answers", s.p.id)).toBe(false); expect(await markSwitchedOn(t, s.co.id, "daily_brief", s.p.id)).toBe(true); });
  });
});

describe("80% of the month's credits", () => {
  // @spec Checklist 43 · 43.2 at 80% of the allowance, warn once
  it("warns the owners once a month, in the app and by email; under 80% nothing", async () => {
    const s = await house();
    const manager = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), company_id: s.co.id, person_id: manager.id, role: "manager" }).execute();
    await spend(s.co.id, 3900);
    expect(await creditWatch()).toBeGreaterThanOrEqual(1);
    expect(await told(s.p.id, "credits.warned")).toEqual([]);
    await spend(s.co.id, 200); // 4,100 of 5,000: 82%
    await creditWatch();
    await checkAllowance(s.co.id);
    await switchGate(s.co.id, "ai_answers");
    const w = await told(s.p.id, "credits.warned");
    expect(w).toHaveLength(1);
    expect(w[0]!.title).toBe("You have used 82% of this month's credits");
    expect(w[0]!.body).toMatch(/paused until .*Anything you ask for yourself still runs/);
    expect(w[0]!.emailed_at).not.toBeNull();
    expect(await db().selectFrom("mail_outbox").select("id").where("template", "=", "notification").execute()).not.toHaveLength(0);
    expect(await told(manager.id, "credits.warned")).toEqual([]); // the owner's: it is about money
    expect((await creditStanding(db(), s.co.id)).warned).toBe(true);
  });

  it("the sweep pages through every spending company, however many there are (QA 18 Dec E-SW1)", async () => {
    // @spec Checklist 43 · 43.2 the sweep checks every company with a spend this month
    const cos = [await house(), await house(), await house()];
    for (const c of cos) await spend(c.co.id, 4100);
    const seen = new Set<string>();
    let page = await companiesToCheck(new Date(), 1);
    for (let i = 0; page.length && i < 50; i++) { page.forEach((id) => seen.add(id)); page = await companiesToCheck(new Date(), 1, page.at(-1)); }
    for (const c of cos) expect(seen.has(c.co.id)).toBe(true);
    await creditWatch(new Date(), 1);
    for (const c of cos) expect(await told(c.p.id, "credits.warned")).toHaveLength(1);
  });
});

describe("after 80%: top up or pause", () => {
  // @spec Checklist 43 · 43.3 otherwise, pause AI work that isn't urgent
  it("pauses background AI work when no top-up is allowed; free and urgent switches keep running; a top-up lifts it", async () => {
    const s = await house();
    await spend(s.co.id, 4500);
    const g = await switchGate(s.co.id, "ai_answers");
    expect(g).toMatchObject({ ok: false, code: "paused" });
    expect(!g.ok && g.why).toMatch(/^Paused: 80% of this month's credits are used, so background AI work waits until 1 /);
    expect(await switchGate(s.co.id, "daily_brief")).toMatchObject({ ok: false });
    expect(await switchGate(s.co.id, "alerts")).toEqual({ ok: true });
    expect(await switchGate(s.co.id, "site_watch")).toEqual({ ok: true });
    expect(await switchGate(s.co.id, "rule")).toEqual({ ok: true });
    const line = await creditsLineOf(s.co.id, "ai_answers");
    expect(renderToStaticMarkup(<CreditsLine kind="ai_answers" line={line} />)).toMatch(/Paused\..*background AI work waits/);
    // credits come back (an operator's grant, a bigger plan): the pause lifts by itself, nothing stored to undo
    await tx(async (t) => { await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: s.co.id, delta: 3000, balance_after: 3500, reason: "grant:test" }).execute(); });
    expect(await switchGate(s.co.id, "ai_answers")).toEqual({ ok: true });
  });

  // @spec Checklist 43 · 43.3 top up automatically if the owner allowed it
  it("with automatic top-up allowed, keeps running and asks for the top-up once, on the owner's to-do list", async () => {
    const s = await house();
    const manager = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), company_id: s.co.id, person_id: manager.id, role: "manager" }).execute();
    expect(await setAutoTopUp({ on: true, cap: 800 }, { actor: await actorFor(manager.id, s.co.id, "manager") })).toMatchObject({ ok: false, refused: true });
    expect(await setAutoTopUp({ on: true, cap: 0 }, { actor: s.actor })).toMatchObject({ ok: false, code: "input" });
    shows(await setAutoTopUp({ on: true, cap: 800 }, { actor: s.actor }));
    await spend(s.co.id, 4200);
    expect(await switchGate(s.co.id, "ai_answers")).toEqual({ ok: true });
    await switchGate(s.co.id, "ai_answers");
    const w = await told(s.p.id, "credits.warned");
    expect(w).toHaveLength(1);
    expect(w[0]!.body).toMatch(/automatic top-up of up to 800 credits .* cannot be bought in the app yet, so it is on your to-do list .* nothing was charged/);
    expect(await topUpToDo(s.co.id)).toEqual({ credits: 800 });
    expect((await creditStanding(db(), s.co.id)).topUpRequested).toBe(800);
  });

  it("allowed after the warning: the top-up is asked for once, with a notice of its own", async () => {
    const s = await house();
    await spend(s.co.id, 4200);
    await checkAllowance(s.co.id);
    expect(await topUpToDo(s.co.id)).toBeNull();
    shows(await setAutoTopUp({ on: true, cap: 500 }, { actor: s.actor }));
    await checkAllowance(s.co.id); await creditWatch();
    expect(await told(s.p.id, "credits.top_up_requested")).toHaveLength(1);
    expect(await told(s.p.id, "credits.warned")).toHaveLength(1);
    expect(await topUpToDo(s.co.id)).toEqual({ credits: 500 });
  });
});

describe("enforced where background work starts, never mid-task", () => {
  // @spec Checklist 43 · 43.3 the pause is checked by the job handler, not only on screen
  it("a paused company's weekly AI answers do not start: skipped, told why, nothing charged", async () => {
    const s = await house();
    await brand(s.actor);
    setEngineForTests(observer);
    shows(await setWeekly({ on: true, repeats: 1 }, { actor: s.actor }));
    await spend(s.co.id, 4600);
    await runWeekly(new Date(Date.now() + WEEK_MS + 60_000));
    expect(await db().selectFrom("ai_vis_runs").select("id").where("company_id", "=", s.co.id).execute()).toEqual([]);
    const skip = await told(s.p.id, "seo.weekly_skipped");
    expect(skip).toHaveLength(1);
    expect(skip[0]!.body).toMatch(/^Paused: .*Nothing was charged/);
    expect(await db().selectFrom("credit_ledger").select("id").where("company_id", "=", s.co.id).where("reason", "like", "%ai_visibility%").execute()).toEqual([]);
    // allowed to top up: the next week runs
    shows(await setAutoTopUp({ on: true, cap: 500 }, { actor: s.actor }));
    await runWeekly(new Date(Date.now() + 2 * WEEK_MS + 120_000));
    expect(await db().selectFrom("ai_vis_runs").select("id").where("company_id", "=", s.co.id).execute()).toHaveLength(1);
  });

  // @spec Checklist 43 · 43.4 never stop in the middle of a task
  it("a run already going finishes and is charged, even past 80%", async () => {
    const s = await house();
    await brand(s.actor);
    setEngineForTests(observer);
    const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    await spend(s.co.id, 4600); // the month crosses 80% while the run is queued
    expect((await switchGate(s.co.id, "ai_answers")).ok).toBe(false);
    for (let i = 0; i < 20; i++) {
      const r = await db().selectFrom("ai_vis_runs").select("state").where("id", "=", runId).executeTakeFirstOrThrow();
      if (!["queued", "running"].includes(r.state)) break;
      await runAnswersBatch(runId); await new Promise((res) => setTimeout(res, 25));
    }
    expect((await db().selectFrom("ai_vis_runs").select("state").where("id", "=", runId).executeTakeFirstOrThrow()).state).toBe("done");
    expect(await db().selectFrom("credit_ledger").select("id").where("company_id", "=", s.co.id).where("reason", "=", "spend:ai_visibility").execute()).not.toHaveLength(0);
  });
});
