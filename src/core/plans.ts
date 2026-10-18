// A company's plan, its caps and features, read fresh on every request (SCOPE §08.1 Premium; design/06 §20). Never cached.
import type { Kysely } from "kysely";
import type { DB } from "./db/types";
import { Refused } from "./errors";

export type Caps = { open_jobs: number; projects: number; rooms: number };
export type Features = { fee_bps: number; seo_scan: boolean; reach_depth: number };
export type Plan = { code: string; name: string; monthlyMinor: bigint; currency: string; creditsMonthly: number; caps: Caps; features: Features };

const DEFAULT_CAPS: Caps = { open_jobs: 10, projects: 3, rooms: 2 };
const DEFAULT_FEATURES: Features = { fee_bps: 250, seo_scan: false, reach_depth: 2 };

export async function planFor(q: Kysely<DB>, companyId: string): Promise<Plan> {
  const r = await q.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select(["plans.code", "plans.name", "plans.monthly_minor", "plans.currency", "plans.credits_monthly", "plans.caps", "plans.features"]).where("companies.id", "=", companyId).executeTakeFirstOrThrow();
  return { code: r.code, name: r.name, monthlyMinor: BigInt(r.monthly_minor), currency: r.currency, creditsMonthly: r.credits_monthly, caps: { ...DEFAULT_CAPS, ...(r.caps as Partial<Caps>) }, features: { ...DEFAULT_FEATURES, ...(r.features as Partial<Features>) } };
}

export type Adding = { n: number; say: (a: { plan: string; max: number; current: number; fit: number; bigger: string }) => string };

/** The cheapest plan that lifts a cap past `max`, by name ("move to Operator"): no plan is called Premium, that is the page (25 T-6). */
export async function biggerPlan(q: Kysely<DB>, cap: keyof Caps, max: number): Promise<string> {
  const rows = await q.selectFrom("plans").select(["name", "caps"]).orderBy("monthly_minor").execute();
  const up = rows.find((r) => Number((r.caps as Partial<Caps>)[cap] ?? DEFAULT_CAPS[cap]) > max);
  return up ? up.name : "a bigger plan";
}

/** The sentence a full cap says, before a form is filled in as after it is sent (25 T-6). */
export const capSays = (plan: string, max: number, what: string, current: number, bigger: string) => `${plan} allows ${max} ${what}; you have ${current}. Close one, or move to ${bigger} on Plans.`;

/** Refuse with the cap and the plan named (design/06 §20 tests). `adding` checks room for several at once (a Studio plan, a scan's
 *  picks) before any is written, and says how many it needs and how many fit. Sentences carry no paths: the page links Premium. */
export async function underCap(q: Kysely<DB>, companyId: string, cap: keyof Caps, current: number, what: string, adding?: Adding): Promise<void> {
  const plan = await planFor(q, companyId);
  const max = plan.caps[cap];
  if (current + (adding?.n ?? 1) <= max) return;
  const bigger = await biggerPlan(q, cap, max);
  if (adding) throw new Refused(adding.say({ plan: plan.name, max, current, fit: Math.max(0, max - current), bigger }), "cap");
  throw new Refused(capSays(plan.name, max, what, current, bigger), "cap");
}

/** "This plan posts 7 jobs; Standard allows 10 open at once and you have 8 open, so 2 fit. Post fewer rows, close some, or move to Operator on Plans." */
export const openJobsNeeded = (lead: string, n: number, fewer: string): Adding => ({
  n,
  say: ({ plan, max, current, fit, bigger }) => `${lead} ${n} job${n === 1 ? "" : "s"}; ${plan} allows ${max} open at once and you have ${current} open, so ${fit === 0 ? "none fit" : fit === 1 ? "1 fits" : `${fit} fit`}. ${fewer}, close some, or move to ${bigger} on Plans.`,
});

/** How many jobs a company has open now: what the open-jobs cap counts. */
export async function openJobsOf(q: Kysely<DB>, companyId: string): Promise<number> {
  return Number((await q.selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("state", "=", "open").executeTakeFirstOrThrow()).n);
}
