// The investor plans (Pantara-Capital-Tab.pdf "Investors: two plans"; 0091; per company, in GBP): their own track beside the company plan;
// Investor sees raises of 50,000 or below, Pro every raise and who rated what and how often it was viewed; silver and gold badges shown
// only after the checks and only if chosen; a paid period ends by the expiry job.
import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { enqueue, runOnce } from "@/core/jobs";
import { investorTier } from "@/core/trust";
import { subscribeInvestor, cancelInvestor, showInvestorBadge } from "../acts/investor";
import { activateSubscription } from "../acts/plans";
import { investorOf, investorPlans } from "../queries";
import { pendingPlans } from "@/modules/admin/queries";
import { post } from "@/modules/jobs/acts/post";
import { look } from "@/modules/jobs/acts/look";
import { rateRaise } from "@/modules/jobs/acts/rate-raise";
import { raiseRatings, readsCapital } from "@/modules/jobs/market-queries";
import { jobByCode } from "@/modules/jobs/queries";
import { recordFor } from "@/modules/records/queries";
import "../jobs";
import "../events";
import { actorFor, makeCompany, makePerson, passInvestorCheck, passRaiserCheck, shows } from "../../../../tests/setup/helpers";

async function company(o: { plan?: "house" } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, o.plan ? { plan: o.plan } : {});
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const op = async () => actorFor((await makePerson({ operator: true })).id);
async function cp() {
  await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 }).onConflict((oc) => oc.doNothing()).execute();
}
const raise = (title: string, minor: number) => ({ title, description: "Seed round.", fieldId: "CP", price: String(minor), currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Round closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "members" });

describe("investor plans", () => {
  it("are priced as the document says, and run beside the company plan: subscribing, confirming and cancelling never move House", async () => {
    // @spec Pantara-Capital-Tab.pdf "Investors: two plans"
    expect((await investorPlans()).map((p) => [p.code, p.monthly_minor, p.six_months_minor, p.raise_cap_minor])).toEqual([["investor", 19900n, 109900n, 5000000n], ["investor_pro", 49900n, 274900n, null]]);
    const me = await company({ plan: "house" });
    const sub = await subscribeInvestor({ plan: "investor", months: 6 }, { actor: me.actor });
    expect(sub.ok).toBe(true);
    const { subscriptionId } = shows(sub) as { subscriptionId: string };
    expect(await investorTier(db(), me.co.id)).toBeNull(); // nothing until the payment is confirmed
    const waiting = (await pendingPlans()).find((p) => p.id === subscriptionId);
    expect(waiting).toMatchObject({ plan_code: "investor", currency: "GBP" });
    expect(BigInt(waiting!.monthly_minor)).toBe(109900n); // the six-month price is what is owed
    expect(await subscribeInvestor({ plan: "investor_pro" }, { actor: me.actor })).toMatchObject({ ok: false, code: "pending" });
    expect((await activateSubscription({ subscriptionId, reference: "BANK-9" }, { actor: await op() })).ok).toBe(true);
    expect(await investorTier(db(), me.co.id)).toBe("investor");
    expect((await db().selectFrom("companies").select("plan").where("id", "=", me.co.id).executeTakeFirstOrThrow()).plan).toBe("house");
    expect((await db().selectFrom("subscriptions").select("id").where("company_id", "=", me.co.id).execute())).toEqual([]);

    // up to Pro by a payment the rail reports: the same listener the company plans use, the Investor period ends
    const pro = shows(await subscribeInvestor({ plan: "investor_pro" }, { actor: me.actor })) as { subscriptionId: string };
    await tx((t) => emitEvent(t, null, { name: "plan.payment_received", subjectType: "subscription", subjectId: pro.subscriptionId, data: { subscriptionId: pro.subscriptionId, ref: "pi_1" } }));
    expect(await investorTier(db(), me.co.id)).toBe("investor_pro");
    expect((await db().selectFrom("investor_subscriptions").select("state").where("id", "=", subscriptionId).executeTakeFirstOrThrow()).state).toBe("cancelled");

    // cancelled: kept to the period's end, then the expiry job takes it away; House stays
    const c = await cancelInvestor({ subscriptionId: pro.subscriptionId }, { actor: me.actor });
    expect(c.says).toMatch(/^Cancelled\. You keep Investor Pro until /);
    await db().updateTable("investor_subscriptions").set({ period_end: new Date(Date.now() - 1000) }).where("id", "=", pro.subscriptionId).execute();
    await enqueue("premium.expire"); await runOnce(10_000, "test");
    expect(await investorTier(db(), me.co.id)).toBeNull();
    expect((await investorOf(me.co.id)).subscriptions[0]).toMatchObject({ state: "cancelled" });
    expect((await db().selectFrom("companies").select("plan").where("id", "=", me.co.id).executeTakeFirstOrThrow()).plan).toBe("house");
  });

  it("Investor sees and backs raises of 50,000 or below; Pro every raise; no plan, no raise", async () => {
    // @spec Pantara-Capital-Tab.pdf "Raises they can see and put money into"
    await cp();
    const raiser = await company(); await passRaiserCheck(raiser.co.id);
    const small = shows(await post(raise("Small round", 5_000_000), { actor: raiser.actor })) as { code: string; jobId: string };
    const big = shows(await post(raise("Big round", 5_000_100), { actor: raiser.actor })) as { code: string; jobId: string };
    const silver = await company(); await passInvestorCheck(silver.co.id, "investor");
    const gold = await company(); await passInvestorCheck(gold.co.id, "investor_pro");
    const none = await company(); await passInvestorCheck(none.co.id, null);
    expect(await jobByCode(small.code, silver.actor)).toBeTruthy();
    expect(await jobByCode(big.code, silver.actor)).toBeFalsy();
    await look({ jobId: big.jobId }, { actor: silver.actor }); // out of its plan: not counted, as for any raise it cannot reach
    expect(await db().selectFrom("job_looks").select("job_id").where("job_id", "=", big.jobId).where("company_id", "=", silver.co.id).execute()).toEqual([]);
    expect(await rateRaise({ jobId: big.jobId, verdict: "neutral", comment: "x" }, { actor: silver.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await jobByCode(big.code, gold.actor)).toBeTruthy();
    expect(await jobByCode(small.code, none.actor)).toBeFalsy();
    expect(await readsCapital(none.p.id, none.co.id)).toBe(false);
    expect(await readsCapital(silver.p.id, silver.co.id)).toBe(true);
  });

  it("Pro reads who gave each rating and how often the raise was viewed; Investor reads the ratings without names", async () => {
    // @spec Pantara-Capital-Tab.pdf "Which investors gave each rating" / "How many times each raise has been viewed"
    await cp();
    const raiser = await company(); await passRaiserCheck(raiser.co.id);
    const r = shows(await post(raise("Rated round", 1_000_000), { actor: raiser.actor })) as { jobId: string };
    const silver = await company(); await passInvestorCheck(silver.co.id, "investor");
    const gold = await company(); await passInvestorCheck(gold.co.id, "investor_pro");
    for (const who of [silver, gold]) expect((await look({ jobId: r.jobId }, { actor: who.actor })).ok).toBe(true);
    expect((await rateRaise({ jobId: r.jobId, verdict: "recommend", comment: "Clear numbers." }, { actor: silver.actor })).ok).toBe(true);
    const asSilver = (await raiseRatings(r.jobId, silver.actor))!;
    expect(asSilver).toMatchObject({ pro: false, views: null, recommend: 1 });
    expect(asSilver.comments[0]!.by).toBeNull();
    const asGold = (await raiseRatings(r.jobId, gold.actor))!;
    expect(asGold).toMatchObject({ pro: true, views: 2 });
    expect(asGold.comments[0]!.by).toMatchObject({ handle: silver.co.handle });
    expect((await raiseRatings(r.jobId, raiser.actor))!.comments[0]!.by).toBeNull(); // the raiser reads them without names
  });

  it("the badge: silver or gold beside the name only with a paid plan, the checks passed, and the company choosing to show it", async () => {
    // @spec Pantara-Capital-Tab.pdf "Badges"
    const me = await company();
    const badge = async () => (await recordFor(me.co.handle, me.actor))!.badges.investor;
    await db().updateTable("companies").set({ investor_plan: "investor_pro" }).where("id", "=", me.co.id).execute();
    expect(await badge()).toBeNull(); // not chosen, and no investor check yet
    expect((await showInvestorBadge({ show: true }, { actor: me.actor })).ok).toBe(true);
    expect(await badge()).toBeNull(); // chosen, but the investor check has not passed
    await passInvestorCheck(me.co.id, "investor");
    expect(await badge()).toBe("silver");
    await db().updateTable("companies").set({ investor_plan: "investor_pro" }).where("id", "=", me.co.id).execute();
    expect(await badge()).toBe("gold");
    await showInvestorBadge({ show: false }, { actor: me.actor });
    expect(await badge()).toBeNull();
  });
});
