// premium.subscribeInvestor / cancelInvestor / showInvestorBadge, and the activation an operator or a payment makes — Pantara-Capital-Tab.pdf
// "Investors: two plans" (0091; per company, in GBP, user direction 2026-11-25). A track of its own beside the company plan: it never moves
// companies.plan, never touches credits, and the company plan's acts never touch it. companies.investor_plan moves only here and in the
// expiry job (premium/jobs.ts).
import { sql } from "kysely";
import { z } from "zod";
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
import { notifyCompany } from "@/core/notify";
import { platformText } from "@/modules/admin/queries";

export const INVESTOR_PLANS = ["investor", "investor_pro"] as const;
export const SubscribeInvestorInput = z.object({ plan: z.enum(INVESTOR_PLANS), months: z.coerce.number().pipe(z.union([z.literal(1), z.literal(6)])).default(1) });
export const InvestorSubscriptionInput = z.object({ subscriptionId: z.string().uuid() });
export const InvestorBadgeInput = z.object({ show: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()) });

/** How long a paid period runs: 30 days, or 182 for six months paid at once (as the company plans, premium/acts/plans periodDays). */
const days = (months: number) => (months === 6 ? 182 : 30);

export const subscribeInvestor = defineAct({
  name: "premium.subscribeInvestor",
  input: SubscribeInvestorInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    await sql`select pg_advisory_xact_lock(hashtext(${`investor-plan:${actor.companyId!}`}))`.execute(tx); // one press at a time (27 M-8)
    const plan = await tx.selectFrom("investor_plans").selectAll().where("code", "=", input.plan).executeTakeFirstOrThrow();
    const live = await tx.selectFrom("investor_subscriptions").select(["plan_code", "period_end", "cancelled_at"]).where("company_id", "=", actor.companyId!).where("state", "=", "active").executeTakeFirst();
    if (live?.plan_code === plan.code && !live.cancelled_at) throw new Refused(`You are already on ${plan.name}, until ${fmtDate(live.period_end, actor.settings)}.`, "same-plan");
    const pending = await tx.selectFrom("investor_subscriptions").selectAll().where("company_id", "=", actor.companyId!).where("state", "=", "pending").executeTakeFirst();
    if (pending) {
      if (pending.plan_code !== plan.code || pending.months !== input.months) throw new Refused("Another investor plan change is already waiting for its payment. Withdraw it first, then choose again.", "pending");
      return did(`Your change to ${plan.name} is already waiting for its payment${pending.rail_ref ? `, reference ${pending.rail_ref}` : ""}. It starts when the payment is confirmed.`, { href: "/premium", shows: { subscriptionId: pending.id, reference: pending.rail_ref } });
    }
    if (input.months === 6 && plan.six_months_minor === null) throw new Refused(`${plan.name} has no six-month price; choose it by the month.`, "no-six-months");
    const amount = input.months === 6 ? BigInt(plan.six_months_minor!) : BigInt(plan.monthly_minor);
    const paying = input.months === 6 ? `${fmt(amount, plan.currency)} for six months` : `${fmt(amount, plan.currency)} a month`;
    const id = uuidv7();
    const which = env().RAIL_FIAT;
    const r = await rail(which).createHold({ id, amount, currency: plan.currency, jobCode: `PLAN-${plan.code.toUpperCase()}${input.months === 6 ? "-6M" : ""}`, payerCompanyId: actor.companyId!, payeeCompanyId: null, railRef: null },
      { returnUrl: `${env().APP_URL}/premium`, payerEmail: actor.email });
    await tx.insertInto("investor_subscriptions").values({ id, company_id: actor.companyId!, plan_code: plan.code, months: input.months, state: "pending", rail: which, rail_ref: "ref" in r ? r.ref ?? null : null }).execute();
    await emit({ name: "investor_plan.requested", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: id, plan: plan.code, rail: which, months: input.months } });
    if (r.status === "redirect") return did(`Taking you to pay ${paying} for ${plan.name}.`, { href: r.href });
    if (r.status === "needs_operator") {
      const bank = which === "manual" ? await platformText("bank_details", tx) : null;
      const where = which === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.") : "";
      return did(`${plan.name} is ${paying}. ${r.says}${where} The plan starts when the payment is confirmed; nothing changes until then.`, { href: "/premium", shows: { subscriptionId: id, reference: r.ref ?? null, bank } });
    }
    return did("Paid.", { href: "/premium", shows: { subscriptionId: id } });
  },
});

export const cancelInvestor = defineAct({
  name: "premium.cancelInvestor",
  input: InvestorSubscriptionInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    const s = await tx.selectFrom("investor_subscriptions as s").innerJoin("investor_plans as p", "p.code", "s.plan_code").select(["s.id", "s.state", "s.period_end", "s.cancelled_at", "s.plan_code", "p.name"])
      .where("s.id", "=", input.subscriptionId).where("s.company_id", "=", actor.companyId!).forUpdate("s").executeTakeFirst();
    if (!s || s.state === "cancelled") throw new Refused("No live investor plan to cancel.", "not-found");
    // a paid period is kept to its end, then the expiry job takes the plan away; nothing more is charged (as the company plans, 25 T-24)
    if (s.state === "active" && s.period_end && new Date(s.period_end) > new Date()) {
      if (s.cancelled_at) throw new Refused(`Already cancelled: ${s.name} ends on ${fmtDate(s.period_end, actor.settings)}.`, "already-cancelled");
      await tx.updateTable("investor_subscriptions").set({ cancelled_at: new Date() }).where("id", "=", s.id).execute();
      await emit({ name: "investor_plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: s.id, was: s.plan_code, endsAt: s.period_end } });
      return did(`Cancelled. You keep ${s.name} until ${fmtDate(s.period_end, actor.settings)}; nothing more is charged.`, { href: "/premium" });
    }
    await tx.updateTable("investor_subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("id", "=", s.id).execute();
    if (s.state !== "pending") await tx.updateTable("companies").set({ investor_plan: null }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "investor_plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: s.id, was: s.plan_code } });
    return did(s.state === "pending" ? "The pending investor plan is withdrawn." : `${s.name} has ended.`, { href: "/premium" });
  },
});

/** Whether the company shows its investor badge (Capital Tab "Badges": shown only once the checks have passed, and only if they choose). */
export const showInvestorBadge = defineAct({
  name: "premium.showInvestorBadge",
  input: InvestorBadgeInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.updateTable("companies").set({ show_investor_badge: input.show }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "company.changed", subjectType: "company", subjectId: actor.companyId!, data: { showInvestorBadge: input.show } });
    return did(input.show ? "Your investor badge shows beside your name once your investor plan and checks are in place." : "Your investor badge is hidden.", { href: "/settings" });
  },
});

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;
/** The one place an investor plan is switched on: the operator confirming a transfer, or the rail's payment event. Null when it is not an
 *  investor subscription (the caller tries the company plan's) or is already active. */
export async function activateInvestorNow(tx: Tx, subscriptionId: string, reference: string | null, emit: Emit, actor: Actor | null): Promise<{ planCode: string; companyId: string } | "active" | null> {
  const s = await tx.selectFrom("investor_subscriptions").selectAll().where("id", "=", subscriptionId).forUpdate().executeTakeFirst();
  if (!s) return null;
  if (s.state === "active") return "active";
  if (s.state === "cancelled") throw new Refused("It was cancelled.", "cancelled");
  const now = new Date();
  const end = new Date(now.getTime() + days(s.months) * 86400_000);
  // the plan it replaces (Investor up to Pro, or back) ends now; one active investor plan per company (0091 index)
  await tx.updateTable("investor_subscriptions").set({ state: "cancelled", cancelled_at: now }).where("company_id", "=", s.company_id).where("id", "<>", s.id).where("state", "in", ["active", "past_due"]).execute();
  await tx.updateTable("investor_subscriptions").set({ state: "active", rail_ref: reference ?? s.rail_ref, period_start: now, period_end: end, cancelled_at: null }).where("id", "=", s.id).execute();
  await tx.updateTable("companies").set({ investor_plan: s.plan_code }).where("id", "=", s.company_id).execute();
  if (actor) await audit(tx, actor, "admin.activateSubscription", "company", s.company_id, reference, { investorPlan: s.plan_code, subscriptionId: s.id });
  const ev = await emit({ name: "investor_plan.changed", subjectType: "company", subjectId: s.company_id, data: { to: s.plan_code, subscriptionId: s.id, by: actor ? "operator" : s.rail } });
  const name = s.plan_code === "investor_pro" ? "Investor Pro" : "Investor";
  await notifyCompany(tx, s.company_id, { category: "money", kind: "investor_plan.changed", title: `You are on ${name} now`, body: "Until {when}; it renews when the next payment is confirmed. The Capital tab opens once your investor check has passed.", when: end, href: "/capital", eventId: ev.id }, { roles: ["owner"] });
  return { planCode: s.plan_code, companyId: s.company_id };
}

/** premium.setBadgeShown — show or hide one earned badge on the record and the Wire (client call 2026-11-26, 41:14: "you should be able to
 *  edit your badges"): verified, the plan, accredited raiser, the Race face. Hiding keeps it earned; showing brings it back. */
export const SetBadgeShownInput = z.object({ badge: z.enum(["verified", "plan", "raiser", "race"]), show: z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean()) });
export const setBadgeShown = defineAct({
  name: "premium.setBadgeShown",
  input: SetBadgeShownInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const c = await tx.selectFrom("companies").select("hidden_badges").where("id", "=", actor.companyId!).forUpdate().executeTakeFirstOrThrow();
    const next = input.show ? c.hidden_badges.filter((b) => b !== input.badge) : [...new Set([...c.hidden_badges, input.badge])];
    await tx.updateTable("companies").set({ hidden_badges: next }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "company.changed", subjectType: "company", subjectId: actor.companyId!, data: { badge: input.badge, shown: input.show } });
    return did(input.show ? "The badge shows on your record and the Wire." : "The badge is hidden on your record and the Wire; it stays earned.", { href: "/settings" });
  },
});

