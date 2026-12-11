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
import { notifyCompany } from "@/core/notify";
import { platformText } from "@/modules/admin/queries";
import { creditBalance, settleCreditsToPlan, topUpCreditsToPlan } from "@/core/ports/engine";
import { capsOf, featuresOf } from "@/core/plan-shape";
import { SubscribeInput, SubscriptionIdInput, UpdatePlanInput } from "../schema";
import { activateInvestorNow } from "./investor";

export const subscribe = defineAct({
  name: "premium.subscribe",
  input: SubscribeInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    // one press at a time per company: two at once made two pending changes with two references, both activatable (27 M-8; 0042 backstops)
    await sql`select pg_advisory_xact_lock(hashtext(${`plan:${actor.companyId!}`}))`.execute(tx);
    const plan = await tx.selectFrom("plans").selectAll().where("code", "=", input.plan).executeTakeFirstOrThrow();
    const current = await tx.selectFrom("companies").select("plan").where("id", "=", actor.companyId!).executeTakeFirstOrThrow();
    if (current.plan === plan.code) throw new Refused(`You are already on ${plan.name}.`, "same-plan");
    if (plan.code === "standard") {
      // choosing Free is cancelling: a paid month runs to its end, as Cancel does (25 T-24)
      const live = await tx.selectFrom("subscriptions").select(["id", "period_end", "cancelled_at"]).where("company_id", "=", actor.companyId!).where("state", "=", "active").forUpdate().executeTakeFirst();
      // open access puts every Free company back on House within the hour, so a move to Free would not last (live QA 2026-12-11 #27)
      if (env().OPEN_ACCESS && !live) throw new Refused("While testing is open every company is on House at no charge, so there is no move to Free yet. Free comes back when testing ends.", "open-access");
      await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("company_id", "=", actor.companyId!).where("state", "in", ["pending", "past_due"]).execute();
      if (live?.period_end && new Date(live.period_end) > new Date()) {
        if (!live.cancelled_at) await tx.updateTable("subscriptions").set({ cancelled_at: new Date() }).where("id", "=", live.id).execute();
        await emit({ name: "plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: live.id, was: current.plan, endsAt: live.period_end } });
        return did(`Cancelled. You keep ${current.plan.charAt(0).toUpperCase()}${current.plan.slice(1)} until ${fmtDate(live.period_end, actor.settings)}, then you are on Free; nothing more is charged.`, { href: "/premium" });
      }
      await tx.updateTable("companies").set({ plan: "standard" }).where("id", "=", actor.companyId!).execute();
      await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("company_id", "=", actor.companyId!).where("state", "=", "active").execute();
      await settleCreditsToPlan(tx, actor.companyId!, "standard");
      await emit({ name: "plan.changed", subjectType: "company", subjectId: actor.companyId!, data: { to: "standard" } });
      return did("Back on Free from the next request; nothing is charged.", { href: "/premium" });
    }
    const pending = await tx.selectFrom("subscriptions").selectAll().where("company_id", "=", actor.companyId!).where("state", "=", "pending").executeTakeFirst();
    if (pending) {
      const waiting = `${pending.plan_code.charAt(0).toUpperCase()}${pending.plan_code.slice(1)}`;
      if (pending.plan_code !== plan.code) throw new Refused(`A change to ${waiting} is already waiting for its payment. Withdraw it on this page first, then choose ${plan.name}.`, "pending");
      // the same plan for another length is a different payment: never hand back the other one's page as if it were this
      if (pending.months !== input.months) throw new Refused(`${plan.name} for ${pending.months === 6 ? "six months" : "a month"} is already waiting for its payment. Withdraw it on this page first, then choose again.`, "pending");
      // the same plan pressed again (a double click, two tabs): the change already waiting is handed back, never a second beside it (27 M-8)
      const port = rail(pending.rail);
      if (pending.rail_ref && port.checkout) {
        const open = await port.checkout(pending.rail_ref).catch(() => null);
        if (open?.open && open.href) return did("Taking you to the payment page you opened before.", { href: open.href, shows: { subscriptionId: pending.id } });
      }
      const bank = pending.rail === "manual" ? await platformText("bank_details", tx) : null;
      const where = pending.rail === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.") : " If its payment page has closed, withdraw it on this page and choose the plan again.";
      return did(`Your change to ${plan.name} is already waiting for its payment${pending.rail_ref ? `, reference ${pending.rail_ref}` : ""}.${where} The plan starts when the payment is confirmed.`, { href: "/premium", shows: { subscriptionId: pending.id, reference: pending.rail_ref ?? null, bank, already: true } });
    }
    const months = input.months;
    if (months === 6 && plan.six_months_minor === null) throw new Refused(`${plan.name} has no six-month price; choose it by the month.`, "no-six-months");
    const amount = months === 6 ? BigInt(plan.six_months_minor!) : BigInt(plan.monthly_minor);
    const paying = months === 6 ? `${fmt(amount, plan.currency)} for six months` : `${fmt(amount, plan.currency)} a month`;
    const id = uuidv7();
    const which = env().RAIL_FIAT;
    const r = await rail(which).createHold({ id, amount, currency: plan.currency, jobCode: `PLAN-${plan.code.toUpperCase()}${months === 6 ? "-6M" : ""}`, payerCompanyId: actor.companyId!, payeeCompanyId: null, railRef: null }, { returnUrl: `${env().APP_URL}/premium`, payerEmail: actor.email });
    await tx.insertInto("subscriptions").values({ id, company_id: actor.companyId!, plan_code: plan.code, months, state: "pending", rail: which, rail_ref: r.status === "redirect" || r.status === "needs_operator" ? r.ref ?? null : r.status === "done" ? r.ref : null }).execute();
    await emit({ name: "plan.requested", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: id, plan: plan.code, rail: which, months } });
    if (r.status === "redirect") return did(`Taking you to pay ${paying} for ${plan.name}.`, { href: r.href });
    if (r.status === "needs_operator") {
      // a bank transfer needs the account to pay into, as for a hold (design/22 E9)
      const bank = which === "manual" ? await platformText("bank_details", tx) : null;
      const where = which === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.") : "";
      return did(`${plan.name} is ${paying}. ${r.says}${where} The plan starts when the payment is confirmed; nothing changes on your account until then.`, { href: "/premium", shows: { subscriptionId: id, reference: r.ref ?? null, bank } });
    }
    return did("Paid.", { href: "/premium", shows: { milestone: "plan" } });
  },
});

export const cancel = defineAct({
  name: "premium.cancel",
  input: SubscriptionIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    const s = await tx.selectFrom("subscriptions").selectAll().where("id", "=", input.subscriptionId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!s || s.state === "cancelled") throw new Refused("No live subscription to cancel.", "not-found");
    const name = `${s.plan_code.charAt(0).toUpperCase()}${s.plan_code.slice(1)}`;
    // a paid month is kept: the plan runs to the end of the period it was paid for, then premium.expire moves the company to Free and
    // settles its credits; nothing more is charged (25 T-24: the paid month ended at once, and the credits stayed at the bigger plan's)
    if (s.state === "active" && s.period_end && new Date(s.period_end) > new Date()) {
      if (s.cancelled_at) throw new Refused(`Already cancelled: ${name} ends on ${fmtDate(s.period_end, actor.settings)}.`, "already-cancelled");
      await tx.updateTable("subscriptions").set({ cancelled_at: new Date() }).where("id", "=", s.id).execute();
      await emit({ name: "plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: s.id, was: s.plan_code, endsAt: s.period_end } });
      return did(`Cancelled. You keep ${name} until ${fmtDate(s.period_end, actor.settings)}, the end of the month you paid for; then you are on Free and nothing more is charged.`, { href: "/premium" });
    }
    await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("id", "=", s.id).execute();
    if (s.state === "active" || s.state === "past_due") { await tx.updateTable("companies").set({ plan: "standard" }).where("id", "=", actor.companyId!).execute(); await settleCreditsToPlan(tx, actor.companyId!, "standard"); }
    await emit({ name: "plan.cancelled", subjectType: "company", subjectId: actor.companyId!, data: { subscriptionId: s.id, was: s.plan_code } });
    return did(s.state === "pending" ? "The pending change is withdrawn." : "Cancelled. You are on Free from the next request.", { href: "/premium" });
  },
});

/** How long a paid period runs: 30 days, or 182 for six months paid at once. */
export const periodDays = (months: number) => (months === 6 ? 182 : 30);

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;
/** The one place a plan is switched on: by the operator's act (manual rail) or by the rail's payment event (Stripe). */
export async function activateNow(tx: Tx, subscriptionId: string, reference: string | null, emit: Emit, actor: Actor | null): Promise<{ planCode: string; companyId: string } | null> {
  const s = await tx.selectFrom("subscriptions").selectAll().where("id", "=", subscriptionId).forUpdate().executeTakeFirst();
  if (!s) throw new Refused("No such subscription.", "not-found");
  if (s.state === "active") return null;
  if (s.state === "cancelled") throw new Refused("It was cancelled.", "cancelled");
  const now = new Date();
  const end = new Date(now.getTime() + periodDays(s.months) * 86400_000); // a month is 30 days, six months 182; each month's credits come as the month does
  await tx.updateTable("subscriptions").set({ state: "active", rail_ref: reference ?? s.rail_ref, period_start: now, period_end: end, cancelled_at: null }).where("id", "=", s.id).execute();
  await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: now }).where("company_id", "=", s.company_id).where("id", "<>", s.id).where("state", "in", ["active", "past_due"]).execute();
  // the old plan's credits are written before the plan moves: Free's 50 once are the company's from then on, whenever it first moves up
  await creditBalance(tx, s.company_id);
  await tx.updateTable("companies").set({ plan: s.plan_code }).where("id", "=", s.company_id).execute();
  // an upgrade mid-month tops the month up to the new plan's grant, never twice (review 2026-10-17 S5; core/ports/engine)
  await topUpCreditsToPlan(tx, s.company_id, s.plan_code);
  if (actor) await audit(tx, actor, "admin.activateSubscription", "company", s.company_id, reference, { plan: s.plan_code, subscriptionId: s.id });
  const ev = await emit({ name: "plan.changed", subjectType: "company", subjectId: s.company_id, data: { to: s.plan_code, subscriptionId: s.id, by: actor ? "operator" : s.rail } });
  // owners only, on purpose: the plan is what the owner pays for (26 N-22). Always from the operator or the payment rail, never the reader's
  // own act; the date in each owner's zone and format (26 N-17)
  await notifyCompany(tx, s.company_id, { category: "money", kind: "plan.changed", title: `You are on ${s.plan_code.charAt(0).toUpperCase()}${s.plan_code.slice(1)} now`, body: "Until {when}; it renews when the next payment is confirmed.", when: end, href: "/premium", eventId: ev.id }, { roles: ["owner"] });
  return { planCode: s.plan_code, companyId: s.company_id };
}

/** The operator confirms a manual-rail payment (or a webhook does, for Stripe): the plan moves, and takes effect on the next request. */
export const activateSubscription = defineAct({
  name: "admin.activateSubscription",
  input: SubscriptionIdInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    // an investor plan's payment is confirmed on the same list (0091): its own track, its own switch
    const inv = await activateInvestorNow(tx, input.subscriptionId, input.reference ?? null, emit, actor);
    if (inv === "active") return did("Already active.");
    if (inv) return did(`${inv.planCode === "investor_pro" ? "Investor Pro" : "Investor"} is active for that company.`, { href: "/ops/money" });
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
    const caps = { ...capsOf(p.caps), ...(input.openJobs !== undefined ? { open_jobs: input.openJobs } : {}), ...(input.projects !== undefined ? { projects: input.projects } : {}), ...(input.rooms !== undefined ? { rooms: input.rooms } : {}) };
    const features = { ...featuresOf(p.features), ...(input.feeBps !== undefined ? { fee_bps: input.feeBps } : {}), ...(input.seoScan !== undefined ? { seo_scan: input.seoScan } : {}) };
    await tx.updateTable("plans").set({
      name: input.name ?? p.name, monthly_minor: input.monthlyMinor ?? BigInt(p.monthly_minor), credits_monthly: input.creditsMonthly ?? p.credits_monthly,
      six_months_minor: input.sixMonthsMinor === undefined ? p.six_months_minor : input.sixMonthsMinor === 0n ? null : input.sixMonthsMinor, credits_once: input.creditsOnce ?? p.credits_once,
      caps: JSON.stringify(caps), features: JSON.stringify(features),
    }).where("code", "=", p.code).execute();
    // plans are keyed by a text code and audit/event subjects are uuids: the operator is the subject, the plan rides in the data
    await audit(tx, actor, "premium.updatePlan", "person", actor.personId, `plan ${p.code}`, { plan: p.code, caps, features, monthlyMinor: (input.monthlyMinor ?? BigInt(p.monthly_minor)).toString(), creditsMonthly: input.creditsMonthly ?? p.credits_monthly, sixMonthsMinor: input.sixMonthsMinor?.toString() ?? null, creditsOnce: input.creditsOnce ?? p.credits_once });
    await emit({ name: "plan.changed", subjectType: "person", subjectId: actor.personId, data: { plan: p.code, caps, features } });
    return did(`${input.name ?? p.name} updated. Companies on it feel it on their next act.`, { href: "/ops/settings" });
  },
});
