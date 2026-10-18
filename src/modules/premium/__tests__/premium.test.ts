import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { creditBalance, creditsAvailable, settleCreditsToPlan } from "@/core/ports/engine";
import { subscribe, cancel, activateSubscription, updatePlan } from "../acts/plans";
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
const body = () => ({ title: "Cap test job", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });

describe("premium", () => {
  it("a Standard company hitting a cap is refused with the cap named; a confirmed plan change lifts it on the next act; cancel returns to Standard", async () => {
    // design/06 §20 tests; SCOPE §08.1
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company();
    expect((await premiumOf(me.co.id)).plan).toMatchObject({ code: "standard", caps: { open_jobs: 10 } });
    for (let i = 0; i < 10; i++) expect((await post(body(), { actor: me.actor })).ok).toBe(true);
    const capped = await post(body(), { actor: me.actor });
    expect(capped).toMatchObject({ ok: false, code: "cap" });
    if (!capped.ok) { expect(capped.says).toContain("Standard allows 10 open jobs"); expect(capped.says).not.toContain("/premium"); } // the page links Premium; the sentence carries no path
    expect(await subscribe({ plan: "standard" }, { actor: me.actor })).toMatchObject({ ok: false, code: "same-plan" });
    const sub = await subscribe({ plan: "operator" }, { actor: me.actor });
    expect(sub.ok).toBe(true);
    const { subscriptionId } = shows(sub) as { subscriptionId: string };
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard"); // nothing moves until the payment is confirmed
    expect((await pendingSubscriptions()).map((s) => s.id)).toContain(subscriptionId);
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await activateSubscription({ subscriptionId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await tx((t) => creditBalance(t, me.co.id))).toBe(360); // this month's Standard grant, already written
    expect((await activateSubscription({ subscriptionId, reference: "BANK-1" }, { actor: op })).ok).toBe(true);
    expect(await creditsAvailable(db(), me.co.id)).toBe(2000); // the upgrade tops the month up to the new plan's grant (design/22 E9)
    const after = await premiumOf(me.co.id);
    expect(after.plan.code).toBe("operator");
    expect((await post(body(), { actor: await actorFor(me.p.id, me.co.id, "owner") })).ok).toBe(true); // the cap lifted on the next act, no cache
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.changed");
    // cancelling keeps the paid month: the plan runs to the end of its period, then Standard, with Standard's credits (25 T-24)
    const cancelled = await cancel({ subscriptionId }, { actor: me.actor });
    expect(cancelled.ok).toBe(true);
    expect(cancelled.says).toMatch(/^Cancelled\. You keep Operator until .+, the end of the month you paid for; then you are on Standard/);
    expect((await premiumOf(me.co.id)).plan.code).toBe("operator");
    expect(await cancel({ subscriptionId }, { actor: me.actor })).toMatchObject({ ok: false, code: "already-cancelled" });
    await db().insertInto("credit_ledger").values({ id: crypto.randomUUID(), company_id: me.co.id, delta: -2, balance_after: 1998, reason: "spend:test" }).execute(); // two questions asked on Operator
    expect(await creditsAvailable(db(), me.co.id)).toBe(1998);
    await db().updateTable("subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", subscriptionId).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard");
    expect((await db().selectFrom("subscriptions").select("state").where("id", "=", subscriptionId).executeTakeFirstOrThrow()).state).toBe("cancelled"); // ended as asked, not owed
    const after2 = await premiumOf(me.co.id);
    expect(after2.credits).toBe(358); // 360 less the two spent, never "1998 of 360"
    expect(after2.credits).toBeLessThanOrEqual(after2.plan.creditsMonthly);
  });

  it("a manager is told the plan is the owner's, in those words (26 Q-2)", async () => {
    // @spec §People inside a company: a manager posts, accepts and messages
    const me = await company();
    const manager = await actorFor(me.p.id, me.co.id, "manager");
    expect(await subscribe({ plan: "operator" }, { actor: manager })).toMatchObject({ ok: false, code: "not-allowed", says: "Only an owner can change the plan." });
    const sub = shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string };
    expect(await cancel({ subscriptionId: sub.subscriptionId }, { actor: manager })).toMatchObject({ ok: false, code: "not-allowed", says: "Only an owner can change the plan." });
  });

  it("choosing Standard mid-month is a cancel: the paid month runs out first; a second upgrade the same month tops the credits up again (25 T-24)", async () => {
    const me = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const first = (shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string }).subscriptionId;
    shows(await activateSubscription({ subscriptionId: first, reference: "BANK-A" }, { actor: op }));
    const back = await subscribe({ plan: "standard" }, { actor: me.actor });
    expect(back.says).toContain("You keep Operator until");
    expect((await premiumOf(me.co.id)).plan.code).toBe("operator");
    await db().updateTable("subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", first).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect(await premiumOf(me.co.id)).toMatchObject({ plan: { code: "standard" }, credits: 360 });
    const second = (shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string }).subscriptionId;
    shows(await activateSubscription({ subscriptionId: second, reference: "BANK-B" }, { actor: op }));
    expect(await creditsAvailable(db(), me.co.id)).toBe(2000);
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
    expect(await creditsAvailable(db(), me.co.id)).toBeLessThanOrEqual(360); // back on Standard's grant (25 T-24)
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.expired");
  });
  it("the operator sets a plan's caps, price and fee; a company on it feels the new cap on its next act; a member cannot", async () => {
    // SCOPE "tools to run and look after the platform"; DEVIATIONS: plan prices are the client's, set here, not in code
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await updatePlan({ code: "house", openJobs: 1 }, { actor: me.actor })).toMatchObject({ ok: false });
    const before = (await premiumOf(me.co.id)).plan.caps.open_jobs;
    const set = await updatePlan({ code: "standard", openJobs: 2, feeBps: 300, monthlyMinor: 0n }, { actor: op }); expect(set, JSON.stringify(set)).toMatchObject({ ok: true });
    expect((await premiumOf(me.co.id)).plan).toMatchObject({ caps: { open_jobs: 2 }, features: { fee_bps: 300 } });
    expect((await post(body(), { actor: me.actor })).ok).toBe(true); expect((await post(body(), { actor: me.actor })).ok).toBe(true);
    expect(await post(body(), { actor: me.actor })).toMatchObject({ ok: false, code: "cap" });
    expect((await updatePlan({ code: "standard", openJobs: before, feeBps: 250 }, { actor: op })).ok).toBe(true); // back, for the other tests
  });

});

describe("one pending plan change (27 M-8)", () => {
  it("two Subscribe presses at once make one pending change; the second hands it back; another plan waits for it to be withdrawn", async () => {
    const me = await company();
    const both = await Promise.all([subscribe({ plan: "operator" }, { actor: me.actor }), subscribe({ plan: "operator" }, { actor: me.actor })]);
    expect(both.every((r) => r.ok)).toBe(true);
    const subs = await db().selectFrom("subscriptions").select(["id", "state", "rail_ref"]).where("company_id", "=", me.co.id).execute();
    expect(subs).toEqual([expect.objectContaining({ state: "pending" })]);
    expect(both.map((r) => (shows(r) as { subscriptionId: string }).subscriptionId)).toEqual([subs[0]!.id, subs[0]!.id]);
    expect(both.some((r) => r.ok && r.says.includes("is already waiting for its payment"))).toBe(true);
    const plans = await db().selectFrom("plans").select("code").where("code", "not in", ["standard", "operator"]).execute();
    if (plans[0]) expect(await subscribe({ plan: plans[0].code }, { actor: me.actor })).toMatchObject({ ok: false, code: "pending" });
    // the database refuses a second pending change however it is written (0042)
    await expect(db().insertInto("subscriptions").values({ id: crypto.randomUUID(), company_id: me.co.id, plan_code: "operator", state: "pending", rail: "manual" }).execute()).rejects.toThrow(/subscriptions_one_pending_idx/);
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await activateSubscription({ subscriptionId: subs[0]!.id, reference: "SUB-1" }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("admin_actions").select("id").where("action", "=", "admin.activateSubscription").where("subject_id", "=", me.co.id).execute()).length).toBe(1);
  });
});

describe("credits kept from before 25 T-24 (27 R-6)", () => {
  it("a company back on Standard holding the month's Operator grant is brought to Standard's by settleCreditsToPlan, which scripts/settle-credits.ts applies", async () => {
    const me = await company();
    const month = new Date().toISOString().slice(0, 7);
    // the ledger an expiry before the fix left: Standard's grant, the upgrade's top-up, three credits spent, plan back to Standard
    await db().insertInto("credit_ledger").values([
      { id: crypto.randomUUID(), company_id: me.co.id, delta: 360, balance_after: 360, reason: `grant:${month}` },
      { id: crypto.randomUUID(), company_id: me.co.id, delta: 1640, balance_after: 2000, reason: `grant:${month}:operator` },
      { id: crypto.randomUUID(), company_id: me.co.id, delta: -3, balance_after: 1997, reason: "spend:assistant" },
    ]).execute();
    await db().insertInto("subscriptions").values({ id: crypto.randomUUID(), company_id: me.co.id, plan_code: "operator", rail: "manual", state: "cancelled", cancelled_at: new Date() }).execute();
    expect(await creditsAvailable(db(), me.co.id)).toBe(1997);
    expect(await tx((t) => settleCreditsToPlan(t, me.co.id, "standard"))).toBe(357);
    expect(await creditsAvailable(db(), me.co.id)).toBe(357);
    expect(await tx((t) => settleCreditsToPlan(t, me.co.id, "standard"))).toBe(357); // a second run gives nothing more back
  });
});
