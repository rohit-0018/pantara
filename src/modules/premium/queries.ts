import { db } from "@/core/db/client";
import { creditsAvailable } from "@/core/ports/engine";
import { ttlCache } from "@/core/ttl-cache";
import { isHouse } from "@/core/plan-shape";
import { planFor, openProjectsOf } from "@/core/plans";
import { investorTier } from "@/core/trust";
import { creditStanding } from "@/core/switch-credits";

export async function plans() {
  return (await db().selectFrom("plans").selectAll().orderBy("monthly_minor").execute()).map((p) => ({ ...p, monthly_minor: BigInt(p.monthly_minor), six_months_minor: p.six_months_minor === null ? null : BigInt(p.six_months_minor) }));
}
export async function premiumOf(companyId: string) {
  const [plan, subs, credits, usage] = await Promise.all([
    planFor(db(), companyId),
    db().selectFrom("subscriptions").selectAll().where("company_id", "=", companyId).orderBy("created_at", "desc").limit(10).execute(),
    creditsAvailable(db(), companyId),
    Promise.all([
      db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("state", "=", "open").executeTakeFirst(),
      openProjectsOf(db(), companyId).then((n) => ({ n })), // open blocks: a project with a job still open (Plans p1)
      db().selectFrom("society_members").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirst(), // joined or created (Plans p3)
    ]),
  ]);
  return { plan, subscriptions: subs, credits, usage: { open_jobs: Number(usage[0]?.n ?? 0), projects: Number(usage[1]?.n ?? 0), rooms: Number(usage[2]?.n ?? 0) } };
}
/** The investor plans as the Plans page lists them (Capital Tab "Investors: two plans"; 0091): price a month and for six months, and the
 *  largest raise each sees (null: every raise). */
export async function investorPlans() {
  return (await db().selectFrom("investor_plans").selectAll().orderBy("position").execute()).map((p) => ({ ...p, monthly_minor: BigInt(p.monthly_minor), six_months_minor: p.six_months_minor === null ? null : BigInt(p.six_months_minor), raise_cap_minor: p.raise_cap_minor === null ? null : BigInt(p.raise_cap_minor) }));
}
/** The company's investor plan now, what it reads as (Pro while testing is open), whether it shows the badge, and its recent subscriptions. */
export async function investorOf(companyId: string) {
  const [co, tier, subs] = await Promise.all([
    db().selectFrom("companies").select(["investor_plan", "show_investor_badge"]).where("id", "=", companyId).executeTakeFirstOrThrow(),
    investorTier(db(), companyId),
    db().selectFrom("investor_subscriptions").selectAll().where("company_id", "=", companyId).orderBy("created_at", "desc").limit(10).execute(),
  ]);
  return { plan: co.investor_plan, readsAs: tier, openAccess: !co.investor_plan && !!tier, showBadge: co.show_investor_badge, subscriptions: subs };
}
/** The plan badge shown beside a company's name (Plans doc: "Plan badge + profile effects next to the name"): Operator and House only. */
export async function planBadgeOf(companyId: string): Promise<{ code: string; name: string } | null> {
  const p = await planFor(db(), companyId).catch(() => null);
  return p && (p.code === "operator" || p.code === "house") ? { code: p.code, name: p.name } : null;
}

export async function pendingSubscriptions() {
  return db().selectFrom("subscriptions as s").innerJoin("companies as c", "c.id", "s.company_id").select(["s.id", "s.plan_code", "s.rail", "s.rail_ref", "s.created_at", "c.name"]).where("s.state", "=", "pending").orderBy("s.created_at").execute();
}
/** The ring's credits: left against the plan's grant, the plan name, and net spend since the 1st (UTC). */
export async function creditsLeft(companyId: string, now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [left, plan, shared] = await Promise.all([
    creditsAvailable(db(), companyId), planFor(db(), companyId),
    ttlCache(`credits-ring:${companyId}:${from.getTime()}`, async () => {
      const [net, prices, mine, topPlan] = await Promise.all([
        db().selectFrom("credit_ledger").select(["reason", (eb) => eb.fn.sum<number>("delta").as("n"), (eb) => eb.fn.countAll<number>().as("c")]).where("company_id", "=", companyId).where("at", ">=", from)
          .where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).groupBy("reason").execute(),
        db().selectFrom("credit_prices").select(["kind", "credits"]).where("kind", "in", ["answer", "decompose", "ai_work"]).execute(),
        planFor(db(), companyId),
        db().selectFrom("plans").select(["name", "credits_monthly"]).orderBy("monthly_minor", "desc").limit(1).executeTakeFirst(),
      ]);
      const higher = await db().selectFrom("plans").select("code").where("monthly_minor", ">", String(mine.monthlyMinor)).limit(1).execute();
      const of = (k: string) => prices.find((p) => p.kind === k)?.credits ?? 0;
      const by = new Map<string, { n: number; times: number }>();
      for (const r of net) {
        const kind = r.reason.slice(r.reason.indexOf(":") + 1); const k = by.get(kind) ?? { n: 0, times: 0 };
        by.set(kind, { n: k.n - Number(r.n), times: k.times + (r.reason.startsWith("spend:") ? 1 : -1) * Number(r.c) });
      }
      const kinds = [...by].filter(([, k]) => k.n > 0).map(([kind, k]) => ({ kind, n: k.n, times: Math.max(1, k.times) })).sort((a, z) => z.n - a.n);
      return { used: kinds.reduce((t, k) => t + k.n, 0), kinds: kinds.slice(0, 3), top: higher.length === 0, turn: of("answer"), cut: of("decompose"), work: of("ai_work"), perk: topPlan ? { name: topPlan.name, monthly: topPlan.credits_monthly } : null };
    }),
  ]);
  return { left, monthly: plan.creditsMonthly, once: plan.creditsOnce, plan: plan.name, code: plan.code, paid: plan.monthlyMinor > 0n, house: isHouse(plan.code), ...shared };
}

/** What each kind of credit spend is called on a page; a kind not named here is said as its own word. */
export const SPEND_WORDS: Record<string, string> = { answer: "Questions", answer_doc: "Files read", draft: "Job drafts", decompose: "Cuts", visibility: "SEO scans", search: "Searches", suggestion: "Suggestions", ai_work: "Pantara AI work", ai_work_small: "Pantara AI work, short", ai_work_std: "Pantara AI work, full", ai_change_small: "Pantara AI tweaks", ai_change_big: "Pantara AI changes" };

/** One pool and what came out of it this month (legacy/src/app/analyst "One pool, and what has come out of it"): the ledger's spends less
 *  their refunds since the first of the month (UTC, the grant's own month), by kind, biggest first; what is left; and each kind's price. */
export async function creditUse(companyId: string, now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [rows, left, plan, prices] = await Promise.all([
    db().selectFrom("credit_ledger").select(["reason", (eb) => eb.fn.sum<number>("delta").as("n")]).where("company_id", "=", companyId).where("at", ">=", from)
      .where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).groupBy("reason").execute(),
    creditsAvailable(db(), companyId),
    planFor(db(), companyId),
    db().selectFrom("credit_prices").select(["kind", "credits"]).orderBy("credits").execute(),
  ]);
  const net = new Map<string, number>();
  for (const r of rows) { const kind = r.reason.slice(r.reason.indexOf(":") + 1); net.set(kind, (net.get(kind) ?? 0) - Number(r.n)); }
  const kinds = [...net].filter(([, n]) => n > 0).map(([kind, n]) => ({ kind, label: SPEND_WORDS[kind] ?? kind, n })).sort((a, z) => z.n - a.n || a.kind.localeCompare(z.kind));
  return { kinds, used: kinds.reduce((t, k) => t + k.n, 0), left, monthly: plan.creditsMonthly, once: plan.creditsOnce, seoIncluded: plan.features.seo_scan, prices: prices.map((p) => ({ ...p, label: SPEND_WORDS[p.kind] ?? p.kind })) };
}

/** What Pantara AI's work costs in credits, for a reader with no company: the Plans page signed out. */
export async function creditPrices() {
  return (await db().selectFrom("credit_prices").select(["kind", "credits"]).orderBy("credits").execute()).map((p) => ({ ...p, label: SPEND_WORDS[p.kind] ?? p.kind }));
}

/** What happens at 80% of the month's credits (Checklist 43.3): the owner's top-up setting, and where the company stands this month. */
export async function topUpOf(companyId: string, now = new Date()) {
  const [r, s] = await Promise.all([
    db().selectFrom("company_credit_settings").select(["auto_top_up", "top_up_cap"]).where("company_id", "=", companyId).executeTakeFirst(),
    creditStanding(db(), companyId, now),
  ]);
  return { on: !!r?.auto_top_up, cap: r?.top_up_cap ?? 0, share: s.share, over: s.over, paused: s.paused, requested: s.topUpRequested, resumes: s.resumes, allowance: s.allowance };
}
