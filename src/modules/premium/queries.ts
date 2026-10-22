import { db } from "@/core/db/client";
import { creditsAvailable } from "@/core/ports/engine";
import { planFor } from "@/core/plans";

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
      db().selectFrom("projects").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).executeTakeFirst(),
      db().selectFrom("societies").select((eb) => eb.fn.countAll<number>().as("n")).where("owner_company_id", "=", companyId).executeTakeFirst(),
    ]),
  ]);
  return { plan, subscriptions: subs, credits, usage: { open_jobs: Number(usage[0]?.n ?? 0), projects: Number(usage[1]?.n ?? 0), rooms: Number(usage[2]?.n ?? 0) } };
}
export async function pendingSubscriptions() {
  return db().selectFrom("subscriptions as s").innerJoin("companies as c", "c.id", "s.company_id").select(["s.id", "s.plan_code", "s.rail", "s.rail_ref", "s.created_at", "c.name"]).where("s.state", "=", "pending").orderBy("s.created_at").execute();
}
/** The rail's credits ring: what is left this month against the plan's monthly grant (the same figure as Plans' meter). */
export async function creditsLeft(companyId: string) {
  const [left, plan] = await Promise.all([creditsAvailable(db(), companyId), planFor(db(), companyId)]);
  return { left, monthly: plan.creditsMonthly };
}
