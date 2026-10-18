// premium.expire — daily: an active subscription whose period ended goes past_due and the company drops to Standard
// until the next payment is confirmed (SCOPE §08.1 Premium; nothing on the account moves without a payment). One the owner cancelled
// ends as cancelled instead, having kept its paid month (25 T-24). Either way the credits come down to Standard's grant.
import "./events";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notify } from "@/core/notify";
import { settleCreditsToPlan } from "@/core/ports/engine";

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
      const people = await t.selectFrom("memberships").select("person_id").where("company_id", "=", s.company_id).where("removed_at", "is", null).where("role", "=", "owner").execute();
      const name = `${s.plan_code.charAt(0).toUpperCase()}${s.plan_code.slice(1)}`;
      for (const p of people) await notify(t, { personId: p.person_id, companyId: s.company_id, category: "money", kind: "plan.expired", title: `${name} ended; you are on Standard`, body: asked ? "The month you paid for is over, as you asked when you cancelled. Standard's caps and credits apply from now." : "Confirm the next payment to carry on; caps apply from now.", href: "/premium", eventId: ev.id });
    });
  }
});
