// @spec SCOPE p4 "Held funds"; design/08 §A payee's Stripe account (status report 2026-12-11, B01). The same on real Stripe: stripe-connect-live.test.ts
import { readFileSync } from "node:fs";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import { openSecret } from "@/core/secret";
import { manualRail, setRailForTests, type PaymentRail } from "@/core/ports/rail";
import { setPayeeAccountsForTests, type PayeeAccounts } from "@/core/ports/connect";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { cancelTogether } from "@/modules/jobs/acts/cancel";
import { connectStripe, checkStripe } from "../acts/connect";
import { addPayoutDestination, availableBalance, requestPayout } from "../acts/payouts";
import { confirmReceipt } from "../acts/fund";
import { decideDispute } from "../acts/settle";
import { storeWebhook } from "../acts/webhooks";
import { processWebhook } from "../jobs";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const opened: { companyId: string; country: string }[] = []; const live = new Set<string>(); const sent: string[] = [];
const accounts: PayeeAccounts = {
  async open(p) { opened.push(p); return `acct_${p.companyId.slice(-6)}${p.country}`; },
  async link(a, u) { return `https://stripe.test/${a}?back=${u.back}`; },
  async ready(a) { return live.has(a); },
};
const stripe: PaymentRail = {
  ...manualRail, name: "stripe",
  async release(h, s) { if (!s.payeeDestinationRef) return { status: "needs_operator", says: "no account" }; sent.push(`${s.payeeDestinationRef} ${s.payeeMinor}`); return { status: "done", ref: `tr_${h.id.slice(-6)}`, direct: true }; },
  async returnPart(h, amount) { sent.push(`card ${amount}`); return { status: "done", ref: `re_${h.id.slice(-6)}`, direct: true }; },
};
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Co = Awaited<ReturnType<typeof company>>;
/** Taken, £100 plus the £12 fee held on the Stripe rail. */
async function held() {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(), holder = await company(), op = await actorFor((await makePerson({ operator: true })).id);
  const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "10000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "on_post", kinds: ["fiat"] } }, { actor: poster.actor }));
  const { id: holdId } = await db().updateTable("holds").set({ rail: "stripe" }).where("job_id", "=", jobId).returning("id").executeTakeFirstOrThrow();
  expect((await confirmReceipt({ holdId, reference: `pi_${holdId.slice(-8)}` }, { actor: op })).ok).toBe(true);
  expect((await acceptNow({ jobId }, { actor: holder.actor })).ok).toBe(true);
  return { poster, holder, op, jobId, holdId };
}
const finish = async (j: Awaited<ReturnType<typeof held>>) => { await deliver({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.holder.actor }); await confirm({ jobId: j.jobId }, { actor: j.poster.actor }); await drain(); };
const drain = async () => { for (let i = 0; i < 6; i++) await runOnce(); };
const hold = (id: string) => db().selectFrom("holds").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
const free = (c: Co) => db().transaction().execute((t) => availableBalance(t, c.co.id, "GBP"));
const connect = (c: Co, country = "GB") => connectStripe({ country }, { actor: c.actor });
const dests = (c: Co) => db().selectFrom("payout_destinations").selectAll().where("company_id", "=", c.co.id).where("removed_at", "is", null).execute();

beforeEach(() => { opened.length = 0; sent.length = 0; live.clear(); setPayeeAccountsForTests(accounts); setRailForTests(stripe); });
afterEach(() => { setPayeeAccountsForTests(undefined); setRailForTests(null); });

describe("setting up the account", () => {
  it("opens one account, sends the owner to Stripe's page, and opens it again from where they left", async () => {
    const me = await company();
    const first = await connect(me);
    expect(first).toMatchObject({ ok: true, href: expect.stringContaining("/api/stripe/return") });
    expect((await connect(me)).ok).toBe(true);
    expect(opened).toHaveLength(1);
    const [d] = await dests(me);
    expect(d).toMatchObject({ rail: "stripe", verified_at: null, label: "Stripe, United Kingdom" });
    expect(d!.rail_ref).not.toContain("acct_"); // sealed, as bank details are
    expect((await checkStripe({}, { actor: me.actor })).ok).toBe(true);
    expect((await dests(me))[0]!.verified_at).toBeNull(); // coming back proves nothing until Stripe says so
    live.add(openSecret(d!.rail_ref)!);
    await checkStripe({}, { actor: me.actor });
    expect((await dests(me))[0]!.verified_at).toBeInstanceOf(Date);
  });
  it("another country before it is finished opens another account in its place", async () => {
    const me = await company(); await connect(me); await connect(me, "IE");
    expect(opened.map((o) => o.country)).toEqual(["GB", "IE"]);
    expect((await dests(me)).map((d) => d.label)).toEqual(["Stripe, Ireland"]);
    expect((await connect(me, "XX")).ok).toBe(false);
  });
  it("is the owner's to do; an account id cannot be typed in, and off Stripe there is nothing to set up", async () => {
    const me = await company(); const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: me.co.id, role: "viewer" }).execute();
    expect((await connectStripe({ country: "GB" }, { actor: await actorFor(viewer.id, me.co.id, "viewer") })).ok).toBe(false);
    expect((await addPayoutDestination({ rail: "stripe", label: "Mine", currency: "GBP", details: "acct_somebodyelse" }, { actor: me.actor })).ok).toBe(false);
    setPayeeAccountsForTests(null);
    expect(await connect(me)).toMatchObject({ ok: false, code: "rail-off" });
  });
});

describe("a release on Stripe", () => {
  it("waits for the holder's account, tells them once, then goes by itself and leaves nothing to pay out twice", async () => {
    const j = await held(); await finish(j);
    expect((await hold(j.holdId))).toMatchObject({ state: "released", rail_release_ref: null });
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", j.holder.p.id).where("kind", "=", "hold.needs_account").execute();
    expect(told).toHaveLength(1); expect(told[0]!.title).toContain("£100");
    await connect(j.holder); live.add(openSecret((await dests(j.holder))[0]!.rail_ref)!);
    await checkStripe({}, { actor: j.holder.actor }); await drain();
    expect((await hold(j.holdId)).rail_release_ref).toMatch(/^tr_/);
    expect(sent).toHaveLength(1);
    expect(await free(j.holder)).toBe(0n);
    const [d] = await dests(j.holder);
    expect(await requestPayout({ destinationId: d!.id, amount: "100" }, { actor: j.holder.actor })).toMatchObject({ ok: false, code: "stripe-pays" });
  });
  it("a split sends the poster's share back to the card even while the holder has no account", async () => {
    const j = await held(); await deliver({ jobId: j.jobId }, { actor: j.holder.actor });
    await dispute({ jobId: j.jobId, reason: "Two of the five pages are missing." }, { actor: j.poster.actor });
    expect((await decideDispute({ holdId: j.holdId, decision: "split", payeeMinor: "6000", reason: "Three of five came." }, { actor: j.op })).ok).toBe(true);
    await drain();
    expect(sent).toEqual(["card 4480"]);
    expect([await free(j.poster), await free(j.holder)]).toEqual([0n, 0n]);
    expect((await hold(j.holdId)).rail_release_ref).toBeNull();
    // Stripe tells us of that part refund: it is not the hold's refund, and no fault is raised
    const w = await storeWebhook("stripe", `evt_${j.holdId}`, "charge.refunded", JSON.stringify({ id: "e", type: "charge.refunded", data: { object: { id: "ch_1", payment_intent: (await hold(j.holdId)).rail_ref, metadata: { hold_id: j.holdId } } } }));
    await processWebhook(w.id);
    expect((await hold(j.holdId)).rail_release_ref).toBeNull();
    expect(await db().selectFrom("faults").select("id").where("message", "like", `%${j.holdId}%`).execute()).toEqual([]);
  });
  it("a split's card share goes back once: not again when the holder's account is ready and the release runs again", async () => {
    const j = await held(); await deliver({ jobId: j.jobId }, { actor: j.holder.actor });
    await dispute({ jobId: j.jobId, reason: "Two of the five pages are missing." }, { actor: j.poster.actor });
    expect((await decideDispute({ holdId: j.holdId, decision: "split", payeeMinor: "6000", reason: "Three of five came." }, { actor: j.op })).ok).toBe(true);
    await drain();
    expect(sent).toEqual(["card 4480"]);
    await connect(j.holder); const acct = openSecret((await dests(j.holder))[0]!.rail_ref)!; live.add(acct);
    await checkStripe({}, { actor: j.holder.actor }); await drain();
    expect(sent).toEqual(["card 4480", `${acct} 6000`]); // the holder paid, the card not refunded a second time
    expect((await hold(j.holdId)).rail_release_ref).toMatch(/^tr_/);
    await db().insertInto("jobs_queue").values({ id: crypto.randomUUID(), kind: "money.release", payload: JSON.stringify({ holdId: j.holdId }) }).execute(); await drain();
    expect(sent).toHaveLength(2);
    expect([await free(j.poster), await free(j.holder)]).toEqual([0n, 0n]);
  });
  it("a job both sides cancel sends the price back to the card and keeps the fee", async () => {
    const j = await held();
    for (const side of [j.poster, j.holder]) expect((await cancelTogether({ jobId: j.jobId, reason: "The launch moved to next year." }, { actor: side.actor })).ok).toBe(true);
    await drain();
    expect(sent).toContain("card 10000");
    expect(await free(j.poster)).toBe(0n);
  });
});

describe("a chargeback", () => {
  it("names only the payment: the hold it funded is found; one that matches none is raised for an operator", async () => {
    const j = await held(); const pi = (await hold(j.holdId)).rail_ref!;
    const said = async (id: string, payment_intent: string) => processWebhook((await storeWebhook("stripe", id, "charge.dispute.created", JSON.stringify({ id, type: "charge.dispute.created", data: { object: { id: `dp_${id}`, payment_intent, metadata: {} } } }))).id);
    await said(`evt_d${j.holdId}`, pi);
    expect(await hold(j.holdId)).toMatchObject({ state: "refunded", rail_release_ref: `chargeback:dp_evt_d${j.holdId}` });
    await expect(said("evt_stranger", "pi_stranger")).rejects.toThrow(/matches no hold yet/); // left for the queue's retries, not dropped
    expect((await db().selectFrom("rail_webhooks").select("processed_at").where("event_id", "=", "evt_stranger").executeTakeFirstOrThrow()).processed_at).toBeNull();
  });
  it("that arrives before its payment is recorded is booked once the payment is (live QA 2026-12-11)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), op = await actorFor((await makePerson({ operator: true })).id);
    const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "10000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "on_post", kinds: ["fiat"] } }, { actor: poster.actor })) as { jobId: string };
    const { id: holdId } = await db().updateTable("holds").set({ rail: "stripe" }).where("job_id", "=", jobId).returning("id").executeTakeFirstOrThrow();
    const w = await storeWebhook("stripe", "evt_early", "charge.dispute.created", JSON.stringify({ id: "evt_early", type: "charge.dispute.created", data: { object: { id: "dp_early", payment_intent: "pi_early", metadata: {} } } }));
    await expect(processWebhook(w.id)).rejects.toThrow(/matches no hold yet/);
    expect((await confirmReceipt({ holdId, reference: "pi_early" }, { actor: op })).ok).toBe(true);
    await processWebhook(w.id);
    expect(await hold(holdId)).toMatchObject({ state: "refunded", rail_release_ref: "chargeback:dp_early" });
  });
});

describe("paying by card", () => {
  it("every button that funds a job by card goes on to the payment page (it stayed put and said it was going)", () => {
    for (const f of ["src/modules/money/ui/money/Owe.tsx", "src/modules/jobs/ui/work/Moves.tsx"]) {
      const card = readFileSync(f, "utf8").split("<ActForm").filter((x) => x.includes("fundHoldAction}") && /pay by card/i.test(x));
      expect(card, f).toHaveLength(1);
      expect(card[0]).toContain('follow={h.rail === "stripe"');
    }
  });
});
