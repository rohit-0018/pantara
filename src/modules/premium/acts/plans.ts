// premium.subscribe / cancel; admin.activateSubscription — SCOPE §08.1 "plans users can see and purchase". The plan column moves only here.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7 } from "@/core/ids";
import { env } from "@/core/env";
import { rail } from "@/core/ports/rail";
import { fmt } from "@/core/money";
import { notify } from "@/core/notify";
import { SubscribeInput, SubscriptionIdInput } from "../schema";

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
    if (r.status === "needs_operator") return did(`${plan.name} is ${fmt(plan.monthly_minor, plan.currency)} a month. ${r.says} It starts when the payment is confirmed; nothing moves on your account until then.`, { href: "/premium", shows: { subscriptionId: id, reference: r.ref ?? null } });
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

/** The operator confirms a manual-rail payment (or a webhook does, for Stripe): the plan moves, and takes effect on the next request. */
export const activateSubscription = defineAct({
  name: "admin.activateSubscription",
  input: SubscriptionIdInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const s = await tx.selectFrom("subscriptions").selectAll().where("id", "=", input.subscriptionId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("No such subscription.", "not-found");
    if (s.state === "active") return did("Already active.");
    if (s.state === "cancelled") throw new Refused("It was cancelled.", "cancelled");
    await tx.updateTable("subscriptions").set({ state: "active", rail_ref: input.reference ?? s.rail_ref, period_start: new Date(), period_end: new Date(Date.now() + 30 * 86400_000) }).where("id", "=", s.id).execute();
    await tx.updateTable("subscriptions").set({ state: "cancelled", cancelled_at: new Date() }).where("company_id", "=", s.company_id).where("id", "<>", s.id).where("state", "=", "active").execute();
    await tx.updateTable("companies").set({ plan: s.plan_code }).where("id", "=", s.company_id).execute();
    await audit(tx, actor, "admin.activateSubscription", "company", s.company_id, input.reference ?? null, { plan: s.plan_code, subscriptionId: s.id });
    const ev = await emit({ name: "plan.changed", subjectType: "company", subjectId: s.company_id, data: { to: s.plan_code, subscriptionId: s.id } });
    const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", s.company_id).where("removed_at", "is", null).where("role", "=", "owner").execute();
    for (const p of people) await notify(tx, { personId: p.person_id, companyId: s.company_id, category: "money", kind: "plan.changed", title: `You are on ${s.plan_code} now`, href: "/premium", eventId: ev.id });
    return did(`${s.plan_code} is active for that company.`, { href: "/ops/money" });
  },
});
