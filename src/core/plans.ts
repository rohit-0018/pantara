// A company's plan, its caps and features, read fresh on every request (SCOPE §08.1 Premium; design/06 §20). Never cached.
import type { Kysely } from "kysely";
import type { DB } from "./db/types";
import { Refused } from "./errors";
import { env } from "./env";
import { topUpCreditsToPlan } from "./ports/engine";
import type { Tx } from "./db/client";
import { capsOf, featuresOf, type Caps, type Features } from "./plan-shape";

export { capsOf, featuresOf, DEFAULT_CAPS, DEFAULT_FEATURES, DEFAULT_FEE_BPS, type Caps, type Features } from "./plan-shape";
export type Plan = { code: string; name: string; monthlyMinor: bigint; sixMonthsMinor: bigint | null; currency: string; creditsMonthly: number; creditsOnce: number; caps: Caps; features: Features };

export async function planFor(q: Kysely<DB>, companyId: string): Promise<Plan> {
  const r = await q.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select(["plans.code", "plans.name", "plans.monthly_minor", "plans.six_months_minor", "plans.currency", "plans.credits_monthly", "plans.credits_once", "plans.caps", "plans.features"]).where("companies.id", "=", companyId).executeTakeFirstOrThrow();
  return { code: r.code, name: r.name, monthlyMinor: BigInt(r.monthly_minor), sixMonthsMinor: r.six_months_minor === null ? null : BigInt(r.six_months_minor), currency: r.currency, creditsMonthly: r.credits_monthly, creditsOnce: r.credits_once, caps: capsOf(r.caps), features: featuresOf(r.features) };
}

export type Adding = { n: number; say: (a: { plan: string; max: number; current: number; fit: number; bigger: string }) => string };

/** The cheapest plan that lifts a cap past `max`, by name ("move to Operator"): no plan is called Premium, that is the page (25 T-6). */
export async function biggerPlan(q: Kysely<DB>, cap: keyof Caps, max: number): Promise<string> {
  const rows = await q.selectFrom("plans").select(["name", "caps"]).orderBy("monthly_minor").execute();
  const up = rows.find((r) => capsOf(r.caps)[cap] > max);
  return up ? up.name : "a bigger plan";
}

/** The sentence a full cap says, before a form is filled in as after it is sent (25 T-6). */
export const capSays = (plan: string, max: number, what: string, current: number, bigger: string) => `${plan} allows ${max} ${what}; you have ${current}. Close one, or move to ${bigger} on Plans.`;

/** Refuse with the cap and the plan named (design/06 §20 tests). `adding` checks room for several at once (a Studio plan, a scan's
 *  picks) before any is written, and says how many it needs and how many fit. Sentences carry no paths: the page links Premium. */
/** The company's row locked for the rest of the transaction: every capped write takes it before it counts, so two at once count one after
 *  the other and a cap is never passed by sending twice (review W3-close: two posts on Free both read 2 open jobs and made 4). The same
 *  lock the seats (societies/doors seatsFull) and introductions take. */
export async function lockForCaps(q: Kysely<DB>, companyId: string): Promise<void> {
  await q.selectFrom("companies").select("id").where("id", "=", companyId).forNoKeyUpdate().execute();
}

/** `count` runs after the company is locked: pass how to count, never a number counted before (the race above). */
export async function underCap(q: Kysely<DB>, companyId: string, cap: keyof Caps, count: () => Promise<number>, what: string, adding?: Adding): Promise<void> {
  await lockForCaps(q, companyId);
  const current = await count();
  const plan = await planFor(q, companyId);
  const max = plan.caps[cap];
  if (current + (adding?.n ?? 1) <= max) return;
  const bigger = await biggerPlan(q, cap, max);
  if (adding) throw new Refused(adding.say({ plan: plan.name, max, current, fit: Math.max(0, max - current), bigger }), "cap");
  throw new Refused(capSays(plan.name, max, what, current, bigger), "cap");
}

/** "This plan posts 7 jobs; Free allows 3 open at once and you have 1 open, so 2 fit. Post fewer rows, close some, or move to Operator on Plans." */
export const openJobsNeeded = (lead: string, n: number, fewer: string): Adding => ({
  n,
  say: ({ plan, max, current, fit, bigger }) => `${lead} ${n} job${n === 1 ? "" : "s"}; ${plan} allows ${max} open at once and you have ${current} open, so ${fit === 0 ? "none fit" : fit === 1 ? "1 fits" : `${fit} fit`}. ${fewer}, close some, or move to ${bigger} on Plans.`,
});

/** How many jobs a company has open now: what the open-jobs cap counts. */
export async function openJobsOf(q: Kysely<DB>, companyId: string): Promise<number> {
  return Number((await q.selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("state", "=", "open").executeTakeFirstOrThrow()).n);
}

/** How many projects (blocks) a company has open now: those with a job still open, what the projects cap counts (Plans p1 "Open blocks at once"). */
export async function openProjectsOf(q: Kysely<DB>, companyId: string): Promise<number> {
  return Number((await q.selectFrom("projects").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId)
    .where((eb) => eb.exists(eb.selectFrom("jobs").select("jobs.id").whereRef("jobs.project_id", "=", "projects.id").where("jobs.state", "=", "open"))).executeTakeFirstOrThrow()).n);
}

/** A job going open into a project: a project counts once it has an open job, so one that had none takes a place under the cap. Checked
 *  wherever an open job reaches a project (attach, post into, re-post a step), not only when a project is made: else empty projects made
 *  first and filled after passed Free's one (review W3-close). Under the company's lock, so "has none open" is read after any other. */
export async function intoProject(q: Kysely<DB>, companyId: string, projectId: string): Promise<void> {
  await lockForCaps(q, companyId);
  const open = await q.selectFrom("jobs").select("id").where("project_id", "=", projectId).where("state", "=", "open").executeTakeFirst();
  if (open) return;
  await underCap(q, companyId, "projects", () => openProjectsOf(q, companyId), "open projects at once", openProjectsNeeded);
}

/** "Free allows 1 open project at once; you have 1. Close the jobs of one, or move to Operator on Plans." */
export const openProjectsNeeded: Adding = {
  n: 1,
  say: ({ plan, max, current, bigger }) => `${plan} allows ${max} open project${max === 1 ? "" : "s"} at once; you have ${current}. Close the jobs of one, or move to ${bigger} on Plans.`,
};

/** While testing is open (OPEN_ACCESS): a company on Free goes to House, with House's credits for the month. A paid plan, or one an
 *  operator set, is left as it is. True when it moved. Called when a company is made, and hourly by premium.openAccess. */
export async function openAccess(tx: Tx, companyId: string): Promise<boolean> {
  if (!env().OPEN_ACCESS) return false;
  // a company the operator keeps on Free while testing is open, to check the Free limits on a host (migration 0143)
  const skip = await tx.selectFrom("settings_kv").select("value").where("scope", "=", "ops").where("key", "=", "open_access_skip").executeTakeFirst();
  if (Array.isArray(skip?.value) && (skip.value as unknown[]).includes(companyId)) return false;
  const r = await tx.updateTable("companies").set({ plan: "house" }).where("id", "=", companyId).where("plan", "=", "standard").executeTakeFirst();
  if (Number(r.numUpdatedRows) === 0) return false;
  await topUpCreditsToPlan(tx, companyId, "house");
  return true;
}
