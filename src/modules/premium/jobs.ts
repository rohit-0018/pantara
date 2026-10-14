// premium.expire — daily: an active subscription whose period ended goes past_due and the company drops to Standard
// until the next payment is confirmed (SCOPE §08.1 Premium; nothing on the account moves without a payment).
import "./events";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { writeEvent } from "@/core/events";
import { notify } from "@/core/notify";

registerJob("premium.expire", async () => {
  const due = await db().selectFrom("subscriptions").select(["id", "company_id", "plan_code", "period_end"]).where("state", "=", "active").where("period_end", "<", new Date()).execute();
  for (const s of due) {
    await tx(async (t) => {
      const r = await t.updateTable("subscriptions").set({ state: "past_due" }).where("id", "=", s.id).where("state", "=", "active").executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) return; // somebody else moved it first
      await t.updateTable("companies").set({ plan: "standard" }).where("id", "=", s.company_id).execute();
      const ev = await writeEvent(t, null, { name: "plan.expired", subjectType: "company", subjectId: s.company_id, data: { subscriptionId: s.id, was: s.plan_code, periodEnd: s.period_end } }, null, null);
      const people = await t.selectFrom("memberships").select("person_id").where("company_id", "=", s.company_id).where("removed_at", "is", null).where("role", "=", "owner").execute();
      for (const p of people) await notify(t, { personId: p.person_id, companyId: s.company_id, category: "money", kind: "plan.expired", title: `${s.plan_code} ended; you are on Standard`, body: "Confirm the next payment to carry on; caps apply from now.", href: "/premium", eventId: ev.id });
    });
  }
});
