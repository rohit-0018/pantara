import { db } from "@/core/db/client";
import { creditsAvailable } from "@/core/ports/engine";
import { ttlCache } from "@/core/ttl-cache";
import { planFor, openProjectsOf } from "@/core/plans";

export async function plans() {
  return (await db().selectFrom("plans").selectAll().orderBy("monthly_minor").execute()).map((p) => ({ ...p, monthly_minor: BigInt(p.monthly_minor) }));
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
export async function pendingSubscriptions() {
  return db().selectFrom("subscriptions as s").innerJoin("companies as c", "c.id", "s.company_id").select(["s.id", "s.plan_code", "s.rail", "s.rail_ref", "s.created_at", "c.name"]).where("s.state", "=", "pending").orderBy("s.created_at").execute();
}
/** The ring's credits: left against the plan's grant, the plan name, and net spend since the 1st (UTC). */
export async function creditsLeft(companyId: string, now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [left, plan, shared] = await Promise.all([
    creditsAvailable(db(), companyId), planFor(db(), companyId),
    ttlCache(`credits-ring:${companyId}:${from.getTime()}`, async () => {
      const [net, prices, mine] = await Promise.all([
        db().selectFrom("credit_ledger").select(["reason", (eb) => eb.fn.sum<number>("delta").as("n"), (eb) => eb.fn.countAll<number>().as("c")]).where("company_id", "=", companyId).where("at", ">=", from)
          .where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).groupBy("reason").execute(),
        db().selectFrom("credit_prices").select(["kind", "credits"]).where("kind", "in", ["answer", "decompose"]).execute(),
        planFor(db(), companyId),
      ]);
      const higher = await db().selectFrom("plans").select("code").where("monthly_minor", ">", String(mine.monthlyMinor)).limit(1).execute();
      const of = (k: string) => prices.find((p) => p.kind === k)?.credits ?? 0;
      const by = new Map<string, { n: number; times: number }>();
      for (const r of net) {
        const kind = r.reason.slice(r.reason.indexOf(":") + 1); const k = by.get(kind) ?? { n: 0, times: 0 };
        by.set(kind, { n: k.n - Number(r.n), times: k.times + (r.reason.startsWith("spend:") ? 1 : -1) * Number(r.c) });
      }
      const kinds = [...by].filter(([, k]) => k.n > 0).map(([kind, k]) => ({ kind, n: k.n, times: Math.max(1, k.times) })).sort((a, z) => z.n - a.n);
      return { used: kinds.reduce((t, k) => t + k.n, 0), kinds: kinds.slice(0, 3), top: higher.length === 0, turn: of("answer"), cut: of("decompose") };
    }),
  ]);
  return { left, monthly: plan.creditsMonthly, plan: plan.name, ...shared };
}

/** What each kind of credit spend is called on a page; a kind not named here is said as its own word. */
export const SPEND_WORDS: Record<string, string> = { answer: "Questions", draft: "Job drafts", decompose: "Cuts", visibility: "SEO scans", search: "Searches", suggestion: "Suggestions" };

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
  return { kinds, used: kinds.reduce((t, k) => t + k.n, 0), left, monthly: plan.creditsMonthly, seoIncluded: plan.features.seo_scan, prices: prices.map((p) => ({ ...p, label: SPEND_WORDS[p.kind] ?? p.kind })) };
}
