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
  it("a Free company hitting a cap is refused with the cap named; a confirmed plan change lifts it on the next act; cancel returns to Free", async () => {
    // design/06 §20 tests; SCOPE §08.1
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company();
    expect((await premiumOf(me.co.id)).plan).toMatchObject({ code: "standard", caps: { open_jobs: 3 } });
    for (let i = 0; i < 3; i++) expect((await post(body(), { actor: me.actor })).ok).toBe(true);
    const capped = await post(body(), { actor: me.actor });
    expect(capped).toMatchObject({ ok: false, code: "cap" });
    if (!capped.ok) { expect(capped.says).toContain("Free allows 3 open jobs"); expect(capped.says).not.toContain("/premium"); } // the page links Premium; the sentence carries no path
    expect(await subscribe({ plan: "standard" }, { actor: me.actor })).toMatchObject({ ok: false, code: "same-plan" });
    const sub = await subscribe({ plan: "operator" }, { actor: me.actor });
    expect(sub.ok).toBe(true);
    const { subscriptionId } = shows(sub) as { subscriptionId: string };
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard"); // nothing moves until the payment is confirmed
    expect((await pendingSubscriptions()).map((s) => s.id)).toContain(subscriptionId);
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await activateSubscription({ subscriptionId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await tx((t) => creditBalance(t, me.co.id))).toBe(50); // Free's 50 once, to try, and no monthly grant (Plans p1)
    expect((await activateSubscription({ subscriptionId, reference: "BANK-1" }, { actor: op })).ok).toBe(true);
    expect(await creditsAvailable(db(), me.co.id)).toBe(1050); // the upgrade tops the month up to Operator's 1,000 (design/22 E9); the 50 once stay
    const after = await premiumOf(me.co.id);
    expect(after.plan.code).toBe("operator");
    expect((await post(body(), { actor: await actorFor(me.p.id, me.co.id, "owner") })).ok).toBe(true); // the cap lifted on the next act, no cache
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("plan.changed");
    // cancelling keeps the paid month: the plan runs to the end of its period, then Free, with Free's credits (25 T-24)
    const cancelled = await cancel({ subscriptionId }, { actor: me.actor });
    expect(cancelled.ok).toBe(true);
    expect(cancelled.says).toMatch(/^Cancelled\. You keep Operator until .+, the end of the month you paid for; then you are on Free/);
    expect((await premiumOf(me.co.id)).plan.code).toBe("operator");
    expect(await cancel({ subscriptionId }, { actor: me.actor })).toMatchObject({ ok: false, code: "already-cancelled" });
    await db().insertInto("credit_ledger").values({ id: crypto.randomUUID(), company_id: me.co.id, delta: -2, balance_after: 1048, reason: "spend:test" }).execute(); // two questions asked on Operator
    expect(await creditsAvailable(db(), me.co.id)).toBe(1048);
    await db().updateTable("subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", subscriptionId).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect((await premiumOf(me.co.id)).plan.code).toBe("standard");
    expect((await db().selectFrom("subscriptions").select("state").where("id", "=", subscriptionId).executeTakeFirstOrThrow()).state).toBe("cancelled"); // ended as asked, not owed
    const after2 = await premiumOf(me.co.id);
    expect(after2.credits).toBe(48); // the month's Operator grant goes back; the 50 given once stay, less the two spent, never 1048 on Free
    expect(after2.credits).toBeLessThanOrEqual(after2.plan.creditsOnce);
  });

  it("a manager is told the plan is the owner's, in those words (26 Q-2)", async () => {
    // @spec §People inside a company: a manager posts, accepts and messages
    const me = await company();
    const manager = await actorFor(me.p.id, me.co.id, "manager");
    expect(await subscribe({ plan: "operator" }, { actor: manager })).toMatchObject({ ok: false, code: "not-allowed", says: "Only an owner can change the plan." });
    const sub = shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string };
    expect(await cancel({ subscriptionId: sub.subscriptionId }, { actor: manager })).toMatchObject({ ok: false, code: "not-allowed", says: "Only an owner can change the plan." });
  });

  it("choosing Free mid-month is a cancel: the paid month runs out first; a second upgrade the same month tops the credits up again (25 T-24)", async () => {
    const me = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const first = (shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string }).subscriptionId;
    shows(await activateSubscription({ subscriptionId: first, reference: "BANK-A" }, { actor: op }));
    const back = await subscribe({ plan: "standard" }, { actor: me.actor });
    expect(back.says).toContain("You keep Operator until");
    expect((await premiumOf(me.co.id)).plan.code).toBe("operator");
    await db().updateTable("subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", first).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect(await premiumOf(me.co.id)).toMatchObject({ plan: { code: "standard" }, credits: 50 });
    const second = (shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string }).subscriptionId;
    shows(await activateSubscription({ subscriptionId: second, reference: "BANK-B" }, { actor: op }));
    expect(await creditsAvailable(db(), me.co.id)).toBe(1050);
  });

  it("a Stripe checkout for a plan activates it through the webhook; a period that ends unpaid goes past due and the company is back on Free", async () => {
    // SCOPE §08.1 Premium; design/08 §Plans
    const me = await company();
    const { subscriptionId } = shows(await subscribe({ plan: "operator" }, { actor: me.actor })) as { subscriptionId: string };
    const payload = JSON.stringify({ id: "evt_plan_1", type: "checkout.session.completed", data: { object: { id: "cs_plan_1", payment_status: "paid", payment_intent: "pi_plan_1", metadata: { hold_id: subscriptionId } } } });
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
    expect(await creditsAvailable(db(), me.co.id)).toBeLessThanOrEqual(50); // back on Free: the month's Operator grant given back (25 T-24)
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
  it("a company back on Free holding the month's Operator grant is brought to Free's by settleCreditsToPlan, which scripts/settle-credits.ts applies", async () => {
    const me = await company();
    const month = new Date().toISOString().slice(0, 7);
    // the ledger an expiry before the fix left: Free's grant, the upgrade's top-up, three credits spent, plan back to Free
    await db().insertInto("credit_ledger").values([
      { id: crypto.randomUUID(), company_id: me.co.id, delta: 360, balance_after: 360, reason: `grant:${month}` },
      { id: crypto.randomUUID(), company_id: me.co.id, delta: 1640, balance_after: 2000, reason: `grant:${month}:operator` },
      { id: crypto.randomUUID(), company_id: me.co.id, delta: -3, balance_after: 1997, reason: "spend:assistant" },
    ]).execute();
    await db().insertInto("subscriptions").values({ id: crypto.randomUUID(), company_id: me.co.id, plan_code: "operator", rail: "manual", state: "cancelled", cancelled_at: new Date() }).execute();
    expect(await creditsAvailable(db(), me.co.id)).toBe(1997 + 50); // and Free's 50 once, not yet written
    // Free gives nothing a month now (0075): the whole month's grant goes back, never more than is held; the 50 once are never taken
    expect(await tx((t) => settleCreditsToPlan(t, me.co.id, "standard"))).toBe(0);
    expect(await creditsAvailable(db(), me.co.id)).toBe(50);
    expect(await tx((t) => settleCreditsToPlan(t, me.co.id, "standard"))).toBe(0); // a second run gives nothing more back
  });
});

describe("the Plans doc's prices (Pantara-Plans.pdf, 0075)", () => {
  it("Free £0 with 50 credits once; Operator £49 or £269 for six months with 1,000 a month; House £199 or £1,099 with 5,000; SEO & GEO in House only", async () => {
    const rows = await db().selectFrom("plans").select(["code", "name", "monthly_minor", "six_months_minor", "credits_monthly", "credits_once", "features"]).orderBy("monthly_minor").execute();
    expect(rows.map((r) => [r.code, r.name, String(r.monthly_minor), r.six_months_minor === null ? null : String(r.six_months_minor), r.credits_monthly, r.credits_once, (r.features as { seo_scan?: boolean }).seo_scan])).toEqual([
      ["standard", "Free", "0", null, 0, 50, false], ["operator", "Operator", "4900", "26900", 1000, 0, false], ["house", "House", "19900", "109900", 5000, 0, true],
    ]);
  });

  it("Free's 50 come once in a company's life: never again next month, never taken back on a move down", async () => {
    const me = await company();
    expect(await tx((t) => creditBalance(t, me.co.id))).toBe(50);
    expect(await tx((t) => creditBalance(t, me.co.id))).toBe(50); // read twice, given once
    await db().insertInto("credit_ledger").values({ id: crypto.randomUUID(), company_id: me.co.id, delta: -50, balance_after: 0, reason: "spend:test" }).execute();
    await db().updateTable("credit_ledger").set({ reason: "grant:2000-01" }).where("company_id", "=", me.co.id).where("reason", "like", "grant:2___-__").execute(); // as if this month's grant were long ago
    expect(await creditsAvailable(db(), me.co.id)).toBe(0); // a new month on Free adds nothing, and the once is spent
    expect(await tx((t) => creditBalance(t, me.co.id))).toBe(0);
    expect((await db().selectFrom("credit_ledger").select("id").where("company_id", "=", me.co.id).where("reason", "=", "grant:once").execute()).length).toBe(1);
  });

  it("six months are one payment at the six-month price for 182 days; Free has none; the same plan for the other length waits behind the first", async () => {
    const me = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await subscribe({ plan: "standard", months: 6 }, { actor: me.actor })).toMatchObject({ ok: false, code: "same-plan" });
    const six = await subscribe({ plan: "operator", months: 6 }, { actor: me.actor });
    expect(six.ok && six.says).toContain("Operator is £269 for six months");
    const { subscriptionId } = shows(six) as { subscriptionId: string };
    expect(await subscribe({ plan: "operator", months: 1 }, { actor: me.actor })).toMatchObject({ ok: false, code: "pending" });
    shows(await activateSubscription({ subscriptionId, reference: "BANK-6" }, { actor: op }));
    const s = await db().selectFrom("subscriptions").select(["months", "period_start", "period_end"]).where("id", "=", subscriptionId).executeTakeFirstOrThrow();
    expect(s.months).toBe(6);
    expect(Math.round((new Date(s.period_end!).getTime() - new Date(s.period_start).getTime()) / 86400_000)).toBe(182);
    expect(await creditsAvailable(db(), me.co.id)).toBe(1050); // Free's 50, written before the move, and Operator's month
    const month = await company();
    const one = await subscribe({ plan: "house" }, { actor: month.actor });
    expect(one.ok && one.says).toContain("House is £199 a month");
    await db().updateTable("plans").set({ six_months_minor: null }).where("code", "=", "house").execute();
    try {
      const other = await company();
      expect(await subscribe({ plan: "house", months: 6 }, { actor: other.actor })).toMatchObject({ ok: false, code: "no-six-months" });
    } finally { await db().updateTable("plans").set({ six_months_minor: 109900 }).where("code", "=", "house").execute(); }
  });
});
