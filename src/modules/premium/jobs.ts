// premium.expire — daily: an active subscription whose period ended goes past_due and the company drops to Free
// until the next payment is confirmed (SCOPE §08.1 Premium; nothing on the account moves without a payment). One the owner cancelled
// ends as cancelled instead, having kept its paid month (25 T-24). Either way the credits come down to Free's grant.
import "./events";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { settleCreditsToPlan } from "@/core/ports/engine";
import { openAccess } from "@/core/plans";
import { env } from "@/core/env";

registerJob("premium.expire", async () => {
  const due = await db().selectFrom("subscriptions").select(["id", "company_id", "plan_code", "period_end", "cancelled_at"]).where("state", "=", "active").where("period_end", "<", new Date()).execute();
  for (const s of due) {
    await tx(async (t) => {
      const asked = !!s.cancelled_at; // cancelled by the owner during the month: it ends, nothing is owed
      const r = await t.updateTable("subscriptions").set({ state: asked ? "cancelled" : "past_due" }).where("id", "=", s.id).where("state", "=", "active").executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) return; // somebody else moved it first
      await t.updateTable("companies").set({ plan: "standard" }).where("id", "=", s.company_id).execute();
      await settleCreditsToPlan(t, s.company_id, "standard");
      const ev = await emitEvent(t, null, { name: "plan.expired", subjectType: "company", subjectId: s.company_id, data: { subscriptionId: s.id, was: s.plan_code, periodEnd: s.period_end, cancelled: asked } });
      const name = `${s.plan_code.charAt(0).toUpperCase()}${s.plan_code.slice(1)}`;
      await notifyCompany(t, s.company_id, { category: "money", kind: "plan.expired", title: `${name} ended; you are on Free`, body: asked ? "The month you paid for is over, as you asked when you cancelled. Free's caps and credits apply from now." : "Confirm the next payment to carry on; caps apply from now.", href: "/premium", eventId: ev.id }, { roles: ["owner"] }); // owners only, on purpose (26 N-22)
    });
  }
  await expireInvestorPlans();
});

// The investor plans (0091) end the same way, on their own track: past its period, an active one goes past_due (or cancelled, if the owner
// cancelled) and the company has no investor plan until the next payment is confirmed; the Capital tab locks unless testing is open.
async function expireInvestorPlans() {
  const due = await db().selectFrom("investor_subscriptions").select(["id", "company_id", "plan_code", "cancelled_at"]).where("state", "=", "active").where("period_end", "<", new Date()).execute();
  for (const s of due) {
    await tx(async (t) => {
      const asked = !!s.cancelled_at;
      const r = await t.updateTable("investor_subscriptions").set({ state: asked ? "cancelled" : "past_due" }).where("id", "=", s.id).where("state", "=", "active").executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) return;
      await t.updateTable("companies").set({ investor_plan: null }).where("id", "=", s.company_id).where("investor_plan", "=", s.plan_code).execute();
      const ev = await emitEvent(t, null, { name: "investor_plan.expired", subjectType: "company", subjectId: s.company_id, data: { subscriptionId: s.id, was: s.plan_code, cancelled: asked } });
      const name = s.plan_code === "investor_pro" ? "Investor Pro" : "Investor";
      await notifyCompany(t, s.company_id, { category: "money", kind: "investor_plan.expired", title: `${name} ended`, body: asked ? "The period you paid for is over, as you asked when you cancelled." : "The period you paid for is over and no new payment was confirmed. Choose the plan again on Plans to keep seeing raises.", href: "/premium", eventId: ev.id }, { roles: ["owner"] });
    });
  }
}

// premium.openAccess — hourly, and once at each release: while testing is open every company on Free is on House (OPEN_ACCESS). One a
// lapsed subscription just put back on Free goes back up within the hour. Off, it does nothing.
registerJob("premium.openAccess", async () => {
  if (!env().OPEN_ACCESS) return;
  const free = await db().selectFrom("companies").select("id").where("plan", "=", "standard").limit(5000).execute();
  for (const c of free) await tx((t) => openAccess(t, c.id));
});
