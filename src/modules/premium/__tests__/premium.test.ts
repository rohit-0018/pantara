import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { subscribe, cancel, activateSubscription } from "../acts/plans";
import { premiumOf, pendingSubscriptions } from "../queries";
import { post } from "@/modules/jobs/acts/post";
import { enqueue, runOnce } from "@/core/jobs";
import { storeWebhook } from "@/modules/money/acts/webhooks";
import { processWebhook } from "@/modules/money/jobs";
import "../jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const body = () => ({ title: "Cap test job", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });

describe("premium", () => {
  it("a Standard company hitting a cap is refused with the cap named; a confirmed plan change lifts it on the next act; cancel returns to Standard", async () => {
    // design/06 §20 tests; SCOPE §08.1
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company();
    expect((await premiumOf(me.co.id)).plan).toMatchObject({ code: "standard", caps: { open_jobs: 10 } });
    for (let i = 0; i < 10; i++) expect((await post(body(), { actor: me.actor })).ok).toBe(true);
    const capped = await post(body(), { actor: me.actor });
    expect(capped).toMatchObject({ ok: false, code: "cap" });
    if (!capped.ok) expect(capped.says).toContain("Standard allows 10 open jobs");
    expect(await subscribe({ plan: "standard" }, { actor: me.actor })).toMatchObject({ ok: false, code: "same-plan" });
    const sub = await subscribe({ plan: "operator" }, { actor: me.actor });
    expect(sub.ok).toBe(true);
    const { subscriptionId } = shows(sub) as { subscriptionId: string };
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard"); // nothing moves until the payment is confirmed
    expect((await pendingSubscriptions()).map((s) => s.id)).toContain(subscriptionId);
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await activateSubscription({ subscriptionId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await activateSubscription({ subscriptionId, reference: "BANK-1" }, { actor: op })).ok).toBe(true);
    const after = await premiumOf(me.co.id);
    expect(after.plan.code).toBe("operator");
    expect((await post(body(), { actor: await actorFor(me.p.id, me.co.id, "owner") })).ok).toBe(true); // the cap lifted on the next act, no cache
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.changed");
    expect((await cancel({ subscriptionId }, { actor: me.actor })).ok).toBe(true);
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard");
  });

  it("a Stripe checkout for a plan activates it through the webhook; a period that ends unpaid goes past due and the company is back on Standard", async () => {
    // SCOPE §08.1 Premium; design/08 §Plans
    const me = await company();
    const { subscriptionId } = shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string };
    const payload = JSON.stringify({ id: "evt_plan_1", type: "checkout.session.completed", data: { object: { id: "cs_plan_1", payment_intent: "pi_plan_1", metadata: { hold_id: subscriptionId } } } });
    const w = await storeWebhook("stripe", "evt_plan_1", "checkout.session.completed", payload);
    await processWebhook(w.id);
    await processWebhook(w.id); // once
    expect((await premiumOf(me.co.id)).plan.code).toBe("operator");
    expect(await db().selectFrom("subscriptions").select(["state", "rail_ref"]).where("id", "=", subscriptionId).executeTakeFirst()).toMatchObject({ state: "active", rail_ref: "pi_plan_1" });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.changed");
    await db().updateTable("subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", subscriptionId).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard");
    expect((await db().selectFrom("subscriptions").select("state").where("id", "=", subscriptionId).executeTakeFirstOrThrow()).state).toBe("past_due");
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.expired");
  });
});
