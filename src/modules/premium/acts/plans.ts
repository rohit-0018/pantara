// premium.subscribe / cancel; admin.activateSubscription — SCOPE §08.1 "plans users can see and purchase". The plan column moves only here.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7 } from "@/core/ids";
import { env } from "@/core/env";
import { rail } from "@/core/ports/rail";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { notify } from "@/core/notify";
import { platformText } from "@/modules/admin/queries";
import { creditBalance } from "@/core/ports/engine";
import { SubscribeInput, SubscriptionIdInput, UpdatePlanInput } from "../schema";

export const subscribe = defineAct({
  name: "premium.subscribe",
  input: SubscribeInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);
    const plan = await tx.selectFrom("plans").selectAll().where("code", "=", input.plan).executeTakeFirstOrThrow();
    const current = await tx.selectFrom("companies").select("plan").where("id", "=", actor.companyId!).executeTakeFirstOrThrow();
    if (current.plan === plan.code) throw new Refused(`You are already on ${plan.name}.`, "same-plan");
    if (plan.code === "standard") {
      await tx.updateTable("companies").set({ plan: "standard" }).where("id", "=", actor.companyId!).execute();
      await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("company_id", "=", actor.companyId!).where("state", "in", ["active", "pending", "past_due"]).execute();
      await emit({ name: "plan.changed", subjectType: "company", subjectId: actor.companyId!, data: { to: "standard" } });
      return did("Back on Standard from the next request; nothing is charged.", { href: "/premium" });
    }
    const pending = await tx.selectFrom("subscriptions").select("id").where("company_id", "=", actor.companyId!).where("state", "=", "pending").executeTakeFirst();
    if (pending) throw new Refused("A plan change is already waiting to be confirmed.", "pending");
    const id = uuidv7();
    const which = env().RAIL_FIAT;
    const r = await rail(which).createHold({ id, amount: BigInt(plan.monthly_minor), currency: plan.currency, jobCode: `PLAN-${plan.code.toUpperCase()}`, payerCompanyId: actor.companyId!, payeeCompanyId: null, railRef: null }, { returnUrl: `${env().APP_URL}/premium`, payerEmail: actor.email });
    await tx.insertInto("subscriptions").values({ id, company_id: actor.companyId!, plan_code: plan.code, state: "pending", rail: which, rail_ref: r.status === "redirect" || r.status === "needs_operator" ? r.ref ?? null : r.status === "done" ? r.ref : null }).execute();
    await emit({ name: "plan.requested", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: id, plan: plan.code, rail: which } });
    if (r.status === "redirect") return did(`Taking you to pay ${fmt(plan.monthly_minor, plan.currency)} a month for ${plan.name}.`, { href: r.href });
    if (r.status === "needs_operator") {
      // a bank transfer needs the account to pay into, as for a hold (design/22 E9)
      const bank = which === "manual" ? await platformText("bank_details", tx) : null;
      const where = which === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.") : "";
      return did(`${plan.name} is ${fmt(plan.monthly_minor, plan.currency)} a month. ${r.says}${where} The plan starts when the payment is confirmed; nothing changes on your account until then.`, { href: "/premium", shows: { subscriptionId: id, reference: r.ref ?? null, bank } });
    }
    return did("Paid.", { href: "/premium" });
  },
});

export const cancel = defineAct({
  name: "premium.cancel",
  input: SubscriptionIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);
    const s = await tx.selectFrom("subscriptions").selectAll().where("id", "=", input.subscriptionId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!s || s.state === "cancelled") throw new Refused("No live subscription to cancel.", "not-found");
    await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("id", "=", s.id).execute();
    if (s.state === "active") await tx.updateTable("companies").set({ plan: "standard" }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: s.id, was: s.plan_code } });
    return did(s.state === "active" ? "Cancelled. You are on Standard from the next request." : "The pending change is withdrawn.", { href: "/premium" });
  },
});

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;
/** The one place a plan is switched on: by the operator's act (manual rail) or by the rail's payment event (Stripe). */
export async function activateNow(tx: Tx, subscriptionId: string, reference: string | null, emit: Emit, actor: Actor | null): Promise<{ planCode: string; companyId: string } | null> {
  const s = await tx.selectFrom("subscriptions").selectAll().where("id", "=", subscriptionId).forUpdate().executeTakeFirst();
  if (!s) throw new Refused("No such subscription.", "not-found");
  if (s.state === "active") return null;
  if (s.state === "cancelled") throw new Refused("It was cancelled.", "cancelled");
  const now = new Date();
  await tx.updateTable("subscriptions").set({ state: "active", rail_ref: reference ?? s.rail_ref, period_start: now, period_end: new Date(now.getTime() + 30 * 86400_000) }).where("id", "=", s.id).execute();
  await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: now }).where("company_id", "=", s.company_id).where("id", "<>", s.id).where("state", "in", ["active", "past_due"]).execute();
  await tx.updateTable("companies").set({ plan: s.plan_code }).where("id", "=", s.company_id).execute();
  // an upgrade mid-month tops the month up to the new plan's grant: what this month already granted is counted, never granted twice;
  // the same lock metered() takes, so a model call at the same moment cannot write a second month's grant (review 2026-10-17 S5)
  await sql`select pg_advisory_xact_lock(hashtext(${s.company_id}))`.execute(tx);
  await creditBalance(tx, s.company_id); // writes this month's grant on the old plan if none yet
  const month = now.toISOString().slice(0, 7);
  const plan = await tx.selectFrom("plans").select("credits_monthly").where("code", "=", s.plan_code).executeTakeFirstOrThrow();
  const grants = await tx.selectFrom("credit_ledger").select((eb) => eb.fn.coalesce(eb.fn.sum<number>("delta"), eb.lit(0)).as("n")).where("company_id", "=", s.company_id).where("reason", "like", `grant:${month}%`).executeTakeFirstOrThrow();
  const topUp = plan.credits_monthly - Number(grants.n);
  if (topUp > 0) {
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${s.company_id}`.execute(tx); // the ledger's sum, never the newest row's
    await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: s.company_id, delta: topUp, balance_after: (sum.rows[0]?.bal ?? 0) + topUp, reason: `grant:${month}:${s.plan_code}` }).execute();
  }
  if (actor) await audit(tx, actor, "admin.activateSubscription", "company", s.company_id, reference, { plan: s.plan_code, subscriptionId: s.id });
  const ev = await emit({ name: "plan.changed", subjectType: "company", subjectId: s.company_id, data: { to: s.plan_code, subscriptionId: s.id, by: actor ? "operator" : s.rail } });
  const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", s.company_id).where("removed_at", "is", null).where("role", "=", "owner").execute();
  for (const p of people) await notify(tx, { personId: p.person_id, companyId: s.company_id, category: "money", kind: "plan.changed", title: `You are on ${s.plan_code.charAt(0).toUpperCase()}${s.plan_code.slice(1)} now`, body: `Until ${fmtDate(new Date(now.getTime() + 30 * 86400_000))}; it renews when the next payment is confirmed.`, href: "/premium", eventId: ev.id });
  return { planCode: s.plan_code, companyId: s.company_id };
}

/** The operator confirms a manual-rail payment (or a webhook does, for Stripe): the plan moves, and takes effect on the next request. */
export const activateSubscription = defineAct({
  name: "admin.activateSubscription",
  input: SubscriptionIdInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const r = await activateNow(tx, input.subscriptionId, input.reference ?? null, emit, actor);
    if (!r) return did("Already active.");
    return did(`${r.planCode} is active for that company.`, { href: "/ops/money" });
  },
});

/** The operator sets a plan's price, credits, caps and fee; companies on it feel the change on their next act (plans are read fresh). */
export const updatePlan = defineAct({
  name: "premium.updatePlan",
  input: UpdatePlanInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const p = await tx.selectFrom("plans").selectAll().where("code", "=", input.code).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such plan.", "not-found");
    const caps = { ...(p.caps as Record<string, number>), ...(input.openJobs !== undefined ? { open_jobs: input.openJobs } : {}), ...(input.projects !== undefined ? { projects: input.projects } : {}), ...(input.rooms !== undefined ? { rooms: input.rooms } : {}) };
    const features = { ...(p.features as Record<string, unknown>), ...(input.feeBps !== undefined ? { fee_bps: input.feeBps } : {}), ...(input.seoScan !== undefined ? { seo_scan: input.seoScan } : {}) };
    await tx.updateTable("plans").set({
      name: input.name ?? p.name, monthly_minor: input.monthlyMinor ?? BigInt(p.monthly_minor), credits_monthly: input.creditsMonthly ?? p.credits_monthly,
      caps: JSON.stringify(caps), features: JSON.stringify(features),
    }).where("code", "=", p.code).execute();
    // plans are keyed by a text code and audit/event subjects are uuids: the operator is the subject, the plan rides in the data
    await audit(tx, actor, "premium.updatePlan", "person", actor.personId, `plan ${p.code}`, { plan: p.code, caps, features, monthlyMinor: (input.monthlyMinor ?? BigInt(p.monthly_minor)).toString(), creditsMonthly: input.creditsMonthly ?? p.credits_monthly });
    await emit({ name: "plan.changed", subjectType: "person", subjectId: actor.personId, data: { plan: p.code, caps, features } });
    return did(`${input.name ?? p.name} updated. Companies on it feel it on their next act.`, { href: "/ops/settings" });
  },
});
