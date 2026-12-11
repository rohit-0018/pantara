// @spec SCOPE p4 "Held funds"; design/08 §A payee's Stripe account. Runs only with a Stripe test key and STRIPE_LIVE_TEST=true: real test-mode
// money on api.stripe.com from the card to the payee's account, the way back, and a bank pulling it back.
// `STRIPE_LIVE_TEST=true STRIPE_SECRET_KEY=sk_test_… npx vitest run src/modules/money/__tests__/stripe-connect-live.test.ts`
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { env } from "@/core/env";
import { db } from "@/core/db/client";
import { encrypt } from "@/core/secret";
import { runOnce } from "@/core/jobs";
import { stripeApi, stripeRail, setRailForTests } from "@/core/ports/rail";
import { setPayeeAccountsForTests, stripeAccounts } from "@/core/ports/connect";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { withdraw } from "@/modules/jobs/acts/post";
import { decideDispute } from "../acts/settle";
import { availableBalance } from "../acts/payouts";
import { storeWebhook } from "../acts/webhooks";
import { processWebhook } from "../jobs";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

// eslint-disable-next-line no-restricted-syntax -- the test's own switch, as the escrow's live test has; not the app's
const on = (env().STRIPE_SECRET_KEY ?? "").startsWith("sk_test_") && process.env.STRIPE_LIVE_TEST === "true";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Co = Awaited<ReturnType<typeof company>>;
let account = "";

/** A UK test account that can already be paid, filled in here. A member's own is filled in on Stripe's pages, which ask for a person. */
async function payableAccount() {
  const res = await fetch("https://api.stripe.com/v2/core/accounts", {
    method: "POST", headers: { authorization: `Bearer ${env().STRIPE_SECRET_KEY}`, "stripe-version": "2026-11-18.endive", "content-type": "application/json" },
    body: JSON.stringify({
      contact_email: "payee@example.test", display_name: "Live test payee", dashboard: "none",
      identity: { country: "GB", entity_type: "individual", attestations: { terms_of_service: { account: { date: new Date().toISOString(), ip: "172.0.0.1" } } },
        individual: { given_name: "Test", surname: "Payee", email: "payee@example.test", phone: "0000000000", date_of_birth: { day: 1, month: 1, year: 1901 }, address: { line1: "address_full_match", city: "London", postal_code: "WC2B 6NH", country: "GB" } } },
      defaults: { currency: "gbp", profile: { business_url: "https://accessible.stripe.com" }, responsibilities: { fees_collector: "application", losses_collector: "application" } },
      configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
    }),
  });
  const a = (await res.json()) as { id: string; error?: unknown };
  if (!res.ok) throw new Error(JSON.stringify(a.error));
  for (let i = 0; i < 20 && !(await stripeAccounts.ready(a.id)); i++) await new Promise((r) => setTimeout(r, 2000));
  return a.id;
}
/** Posted for £100 with the money held from posting, and the card charged by Stripe as its payment page would. */
async function funded(poster: Co, card = "pm_card_visa") {
  const { jobId } = shows(await post({ title: "Write the launch copy", description: "Five pages.", fieldId: "PR", price: "10000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Five pages" }], paymentTerms: { hold: "on_post", kinds: ["fiat"] } }, { actor: poster.actor }));
  const h = await db().selectFrom("holds").select(["id", "amount"]).where("job_id", "=", jobId).executeTakeFirstOrThrow();
  await db().updateTable("holds").set({ rail: "stripe" }).where("id", "=", h.id).execute();
  const pi = await stripeApi("/payment_intents", { amount: h.amount.toString(), currency: "gbp", payment_method: card, "automatic_payment_methods[enabled]": "true", "automatic_payment_methods[allow_redirects]": "never", confirm: "true", transfer_group: `hold:${h.id}`, "metadata[hold_id]": h.id });
  await told("payment_intent.succeeded", pi);
  return { jobId, holdId: h.id, pi: String(pi.id) };
}
async function told(type: string, object: unknown) { const id = `evt_${crypto.randomUUID()}`; await processWebhook((await storeWebhook("stripe", id, type, JSON.stringify({ id, type, data: { object } }))).id); }
const hold = (id: string) => db().selectFrom("holds").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
const drain = async () => { for (let i = 0; i < 10; i++) await runOnce(); };
const free = (c: Co) => db().transaction().execute((t) => availableBalance(t, c.co.id, "GBP"));
const payee = async (c: Co) => { await db().insertInto("payout_destinations").values({ id: crypto.randomUUID(), company_id: c.co.id, rail: "stripe", label: "Stripe, United Kingdom", masked: "…", rail_ref: encrypt(account), currency: "GBP" }).execute(); };

describe.skipIf(!on)("stripe, test-mode money end to end", () => {
  beforeAll(async () => {
    setRailForTests(stripeRail); setPayeeAccountsForTests(stripeAccounts); account = await payableAccount();
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  }, 90_000);
  afterAll(() => { setRailForTests(null); setPayeeAccountsForTests(undefined); });

  it("£112 held from the card, £100 sent to the holder's own account, £12 kept, and nothing left to pay out twice", async () => {
    const poster = await company(), holder = await company(); await payee(holder);
    const j = await funded(poster);
    expect(await hold(j.holdId)).toMatchObject({ state: "held", amount: "11200", rail_ref: j.pi });
    expect((await acceptNow({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true);
    await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
    await drain();
    const h = await hold(j.holdId);
    expect(h.rail_release_ref).toMatch(/^tr_/);
    expect(await stripeApi(`/transfers/${h.rail_release_ref}`, null)).toMatchObject({ amount: 10000, currency: "gbp", destination: account });
    expect((await db().selectFrom("jobs").select("state").where("id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("paid");
    expect(await free(holder)).toBe(0n);
    expect(await db().selectFrom("payouts").select(["amount", "state", "rail_ref"]).where("company_id", "=", holder.co.id).execute()).toEqual([{ amount: "10000", state: "settled", rail_ref: h.rail_release_ref }]);
    const again = await stripeRail.release({ id: j.holdId, amount: 11200n, currency: "GBP", jobCode: "x", payerCompanyId: "x", payeeCompanyId: "y", railRef: j.pi }, { payeeMinor: 10000n, feeMinor: 1200n, payeeDestinationRef: account });
    expect(again).toMatchObject({ status: "done", ref: h.rail_release_ref }); // asked again, the same transfer
  }, 90_000);

  it("a job withdrawn before anyone takes it sends the whole £112 back to the card", async () => {
    const poster = await company(); const j = await funded(poster);
    expect((await withdraw({ jobId: j.jobId, reason: "Not needed any more" }, { actor: poster.actor })).ok).toBe(true);
    await drain();
    const h = await hold(j.holdId);
    expect(h).toMatchObject({ state: "refunded" });
    expect(await stripeApi(`/refunds/${h.rail_release_ref}`, null)).toMatchObject({ amount: 11200, payment_intent: j.pi });
  }, 60_000);

  it("a dispute split 60 to 40 pays the holder £60 and returns £44.80 to the card, its part of the fee with it", async () => {
    const poster = await company(), holder = await company(); await payee(holder); const op = await makePerson({ operator: true });
    const j = await funded(poster); await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor });
    expect((await dispute({ jobId: j.jobId, reason: "Two of the five pages are missing." }, { actor: poster.actor })).ok).toBe(true);
    expect((await decideDispute({ holdId: j.holdId, decision: "split", payeeMinor: "6000", reason: "Three of five pages were delivered." }, { actor: await actorFor(op.id) })).ok).toBe(true);
    await drain();
    expect(await stripeApi(`/transfers/${(await hold(j.holdId)).rail_release_ref}`, null)).toMatchObject({ amount: 6000 });
    expect((await stripeApi(`/refunds?payment_intent=${j.pi}`, null)).data).toMatchObject([{ amount: 4480 }]);
    expect([await free(holder), await free(poster)]).toEqual([0n, 0n]);
    const charge = await stripeApi(`/charges/${String((await stripeApi(`/payment_intents/${j.pi}`, null)).latest_charge)}`, null);
    await told("charge.refunded", charge); // Stripe tells us of the part refund too: it is not the hold's refund
    expect((await hold(j.holdId)).state).toBe("split");
  }, 90_000);

  it("the bank pulls a payment back: Stripe's dispute names only the payment, and the hold it funded is found and closed", async () => {
    const poster = await company(); const j = await funded(poster, "pm_card_createDispute");
    let d: Record<string, unknown> | undefined;
    for (let i = 0; i < 20 && !d; i++) { d = ((await stripeApi(`/disputes?payment_intent=${j.pi}`, null)).data as Record<string, unknown>[])[0]; if (!d) await new Promise((r) => setTimeout(r, 1500)); }
    expect(d!.metadata).toEqual({});
    await told("charge.dispute.created", d);
    expect(await hold(j.holdId)).toMatchObject({ state: "refunded", rail_release_ref: `chargeback:${String(d!.id)}` });
  }, 90_000);
});
