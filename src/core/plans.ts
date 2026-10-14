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

/** Refuse with the cap and the plan named (design/06 §20 tests). */
export async function underCap(q: Kysely<DB>, companyId: string, cap: keyof Caps, current: number, what: string): Promise<void> {
  const plan = await planFor(q, companyId);
  if (current >= plan.caps[cap]) throw new Refused(`${plan.name} allows ${plan.caps[cap]} ${what}; you have ${current}. A bigger plan lifts the cap: /premium.`, "cap");
}
