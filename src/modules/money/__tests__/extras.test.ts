// Money on top of a held job (Checklist 14.2-14.4): an agreed higher price is paid in before hand-in, a lower one goes back at once, a
// bonus is added after hand-in with the fee on the new total; each follows the hold, and the ledger stays balanced throughout.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { runOnce, enqueue } from "@/core/jobs";
import { fmt, takeRate, takeRateOnPart } from "@/core/money";
import { setRailForTests, manualRail, type PaymentRail } from "@/core/ports/rail";
import "../jobs";
import "@/modules/jobs/events";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { askChange, decideChange } from "@/modules/jobs/acts/changes";
import { fundHold, confirmReceipt } from "../acts/fund";
import { decideDispute } from "../acts/settle";
import { fundExtra, addBonus, dropExtra, confirmExtraReceipt } from "../acts/extras";
import { extrasOf, paidOnTop, extrasToConfirm } from "../extra-queries";
import { storeWebhook } from "../acts/webhooks";
import { processWebhook, REFUND_RETRY_MIN } from "../jobs";
import { ledgerBalanced } from "../acts/ledger";
import { holdForJob, cutsBackOf, strayPayments, straysForOps, STRAY_OPERATOR_AFTER_MS } from "../queries";
import { recordStrayRefund } from "../acts/fund";
import { strayLine } from "../ui/money/job-lines";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const inDays = (n: number) => new Date(Date.now() + n * 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const operator = async () => actorFor((await makePerson({ operator: true })).id);
const balanced = async () => expect((await ledgerBalanced(db())).offending).toEqual([]);
const balance = async (companyId: string) => BigInt((await db().selectFrom("ledger_entries").select((e) => e.fn.sum<string>("amount").as("s")).where("company_id", "=", companyId).executeTakeFirst())?.s ?? "0");
const extrasRows = (jobId: string) => db().selectFrom("hold_extras").selectAll().where("job_id", "=", jobId).orderBy("created_at").execute();

/** A taken job of `price` whose money is held: on the bank-transfer rail unless `fund` is given. */
async function heldJob(price = 100000n, opts: { currency?: string; fund?: (holdId: string) => Promise<void> } = {}) {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(); const holder = await company(); const op = await operator();
  const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: price.toString(), currency: opts.currency ?? "GBP", deadline: inDays(3), criteria: [{ text: "Indexer runs" }], paymentTerms: { hold: "on_accept", kinds: [opts.currency === "USDC" ? "usdc" : "fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string; code: string };
  const a = await acceptNow({ jobId: out.jobId }, { actor: holder.actor });
  if (!a.ok) throw new Error(a.says);
  const hold = (await holdForJob(out.jobId))!;
  if (opts.fund) await opts.fund(hold.id);
  else {
    const ref = (shows(await fundHold({ holdId: hold.id }, { actor: poster.actor })) as { reference: string }).reference;
    expect((await confirmReceipt({ holdId: hold.id, reference: ref }, { actor: op })).ok).toBe(true);
  }
  return { poster, holder, op, holdId: hold.id, ...out };
}
/** One side asks for a new price, the other agrees. */
async function agreePrice(t: Awaited<ReturnType<typeof heldJob>>, price: bigint) {
  const ask = shows(await askChange({ jobId: t.jobId, price: price.toString() }, { actor: t.holder.actor })) as { changeId: string };
  const r = await decideChange({ changeId: ask.changeId, agree: true }, { actor: t.poster.actor });
  expect(r.ok).toBe(true);
  return { changeId: ask.changeId, says: r.ok ? r.says : "" };
}

describe("a higher price on held money (Checklist 14.2)", () => {
  it("asks the payer for the extra and its fee, keeps the work from being handed in until it is paid in, then releases it with the job", async () => {
    // @spec Checklist 14.1, 14.2 · the fee is worked out again on the new total; the extra and its fee are paid in before the changed work
    const t = await heldJob(100000n);
    const { says } = await agreePrice(t, 120000n);
    const fee = takeRate(120000n) - takeRate(100000n);
    expect(says).toContain(`pays in ${fmt(20000n + fee, "GBP")} more`);
    const [x] = await extrasRows(t.jobId);
    expect(x).toMatchObject({ kind: "rise", state: "pending", currency: "GBP", rail: "manual" });
    expect([BigInt(x!.price_minor), BigInt(x!.fee_minor), BigInt(x!.amount)]).toEqual([20000n, fee, 20000n + fee]);
    expect(BigInt((await holdForJob(t.jobId))!.amount)).toBe(100000n + takeRate(100000n)); // the payment already made is never re-priced
    expect(await deliver({ jobId: t.jobId, note: "Done" } as never, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "extra-due" });
    // both sides read it; only the payer may pay it, and nobody else sees it
    expect((await extrasOf(t.jobId, t.holder.co.id))!).toMatchObject({ payer: false, extras: [{ state: "pending", kind: "rise" }] });
    expect(await extrasOf(t.jobId, (await company()).co.id)).toBeNull();
    expect(await fundExtra({ extraId: x!.id }, { actor: t.holder.actor })).toMatchObject({ ok: false });
    const ref = (shows(await fundExtra({ extraId: x!.id }, { actor: t.poster.actor })) as { reference: string }).reference;
    expect((await extrasToConfirm()).map((e) => e.id)).toContain(x!.id);
    expect((await confirmExtraReceipt({ extraId: x!.id, reference: ref }, { actor: t.op })).ok).toBe(true);
    expect((await confirmExtraReceipt({ extraId: x!.id, reference: ref }, { actor: t.op })).ok).toBe(true); // a second press changes nothing
    await balanced();
    expect((await deliver({ jobId: t.jobId, note: "Done" } as never, { actor: t.holder.actor })).ok).toBe(true);
    expect((await confirm({ jobId: t.jobId }, { actor: t.poster.actor })).ok).toBe(true);
    expect((await confirm({ jobId: t.jobId }, { actor: t.holder.actor })).ok).toBe(true);
    const [after] = await extrasRows(t.jobId);
    expect(after).toMatchObject({ state: "released", settle_ref: `balance:${x!.id}` });
    expect(await balance(t.holder.co.id)).toBe(100000n + 20000n); // the whole new price is the worker's (the hold's part once it is confirmed)
    expect((await paidOnTop(t.jobId)).map((p) => BigInt(p.price_minor))).toEqual([20000n]);
    expect((await db().selectFrom("invoices").select(["kind", "amount"]).where("job_id", "=", t.jobId).where("amount", "in", [20000n.toString(), fee.toString()]).execute()).map((i) => i.kind).sort()).toEqual(["fee", "work"]);
    await balanced();
  });
});

describe("a lower price on held money (Checklist 14.3)", () => {
  it("gives the difference and its fee back at once, off the hold, and a later rise is worked out from what is held", async () => {
    // @spec Checklist 14.3 · if it goes down, the difference and its fee go back to the payer straight away
    const t = await heldJob(100000n);
    const before = await balance(t.poster.co.id);
    const { says } = await agreePrice(t, 80000n);
    const back = 20000n + takeRate(100000n) - takeRate(80000n);
    expect(says).toContain("goes back to the payer now");
    const hold = (await holdForJob(t.jobId))!;
    expect(BigInt(hold.amount)).toBe(80000n + takeRate(80000n));
    expect(BigInt(hold.fee_held_minor!)).toBe(takeRate(80000n));
    expect(await balance(t.poster.co.id)).toBe(before + back); // bank transfer: back on the payer's Pantara balance
    await balanced();
    await agreePrice(t, 110000n);
    const [x] = await extrasRows(t.jobId);
    expect([BigInt(x!.price_minor), BigInt(x!.fee_minor)]).toEqual([30000n, takeRate(110000n) - takeRate(80000n)]);
    // a cut below a rise not paid in yet replaces it: nothing more to pay, and the hold gives back the rest
    await agreePrice(t, 70000n);
    expect((await extrasRows(t.jobId)).map((e) => e.state)).toEqual(["cancelled"]);
    expect(BigInt((await holdForJob(t.jobId))!.amount)).toBe(70000n + takeRate(70000n));
    await balanced();
  });
});

describe("a bonus (Checklist 14.4)", () => {
  it("is added after hand-in with the fee on the new total, may be dropped until paid, and goes back if the worker does not get the whole price", async () => {
    // @spec Checklist 14.4 · once handed in, the only change allowed is adding a bonus (call 2026-12-14: $1,000 on $25,000 is $60 more)
    expect(takeRateOnPart(2_500_000n, 100_000n)).toBe(6_000n);
    const t = await heldJob(2_500_000n);
    expect((await deliver({ jobId: t.jobId, note: "Done" } as never, { actor: t.holder.actor })).ok).toBe(true);
    expect(await askChange({ jobId: t.jobId, price: "2600000" }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "delivered" });
    expect(await addBonus({ jobId: t.jobId, amount: "100000" }, { actor: t.holder.actor })).toMatchObject({ ok: false }); // the payer's alone
    const first = shows(await addBonus({ jobId: t.jobId, amount: "100000", note: "Great work" }, { actor: t.poster.actor })) as { extraId: string };
    expect(await addBonus({ jobId: t.jobId, amount: "5000" }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "pending" });
    const [b] = await extrasRows(t.jobId);
    expect([b!.kind, BigInt(b!.price_minor), BigInt(b!.fee_minor), b!.note]).toEqual(["bonus", 100_000n, 6_000n, "Great work"]);
    expect((await dropExtra({ extraId: first.extraId }, { actor: t.poster.actor })).ok).toBe(true);
    const second = shows(await addBonus({ jobId: t.jobId, amount: "100000" }, { actor: t.poster.actor })) as { extraId: string };
    const ref = (shows(await fundExtra({ extraId: second.extraId }, { actor: t.poster.actor })) as { reference: string }).reference;
    expect((await confirmExtraReceipt({ extraId: second.extraId, reference: ref }, { actor: t.op })).ok).toBe(true);
    expect(await dropExtra({ extraId: second.extraId }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "not-pending" });
    // a third left unpaid is dropped when the hold moves on
    shows(await addBonus({ jobId: t.jobId, amount: "2000" }, { actor: t.poster.actor }));
    const before = await balance(t.poster.co.id);
    expect((await dispute({ jobId: t.jobId, reason: "Half of it is missing" } as never, { actor: t.poster.actor })).ok).toBe(true);
    const hold = (await holdForJob(t.jobId))!;
    expect((await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: 1_000_000n, reason: "Half of the work was delivered" } as never, { actor: t.op })).ok).toBe(true);
    expect((await extrasRows(t.jobId)).map((e) => e.state)).toEqual(["cancelled", "refunded", "cancelled"]);
    expect(await balance(t.poster.co.id) - before).toBeGreaterThanOrEqual(106_000n); // the bonus and its fee are back with the payer
    await balanced();
  });

  it("keeps a USDC job's price once held, and gives it no bonus through Pantara", async () => {
    const t = await heldJob(100000n, { currency: "USDC" });
    expect(await askChange({ jobId: t.jobId, price: "120000" }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "money-held", says: expect.stringContaining("USDC") });
    expect(await addBonus({ jobId: t.jobId, amount: "1000" }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "usdc" });
  });
});

/** A Stripe-like rail: checkouts by key, and every transfer and refund it is asked for, by its key. */
function fakeStripe() {
  const sessions = new Map<string, string>();
  const refunds: { ref: string; amount: bigint | null; key: string }[] = [];
  const transfers: { ref: string; amount: bigint; key: string }[] = [];
  const port: PaymentRail = {
    ...manualRail, name: "stripe",
    async createHold(h, o) { const key = o.idempotencyKey ?? crypto.randomUUID(); if (!sessions.has(key)) sessions.set(key, `cs_${h.extra ? "x" : "h"}${sessions.size + 1}`); const id = sessions.get(key)!; return { status: "redirect", href: `https://pay.test/${id}`, ref: id }; },
    async refundOfPayment(p) { const was = refunds.find((r) => r.key === p.key); if (!was) refunds.push({ ref: p.paymentRef, amount: p.amount, key: p.key }); return { status: "done", ref: `re_${p.key}` }; },
    async transferFromPayment(p) { if (!transfers.some((r) => r.key === p.key)) transfers.push({ ref: p.paymentRef, amount: p.amount, key: p.key }); return { status: "done", ref: `tr_${p.key}`, direct: true }; },
  };
  return { port, refunds, transfers };
}
const paid = (id: string, meta: Record<string, string>, pi: string, amount: bigint) => storeWebhook("stripe", id, "checkout.session.completed", JSON.stringify({ id, type: "checkout.session.completed", data: { object: { id: `cs_${id}`, payment_status: "paid", payment_intent: pi, amount_total: Number(amount), currency: "gbp", metadata: meta } } }));

describe("on the card rail", () => {
  it("an extra is its own payment: paid by its own webhook, given back by its own refund; a cut refunds part of the card payment once", async () => {
    // @spec Checklist 14.2, 14.3 · card payments: the extra is paid in, a cut goes back to the card that paid
    const fake = fakeStripe();
    setRailForTests(fake.port);
    try {
      const t = await heldJob(100000n, { fund: async (holdId) => {
        await db().updateTable("holds").set({ rail: "stripe" }).where("id", "=", holdId).execute();
        await processWebhook((await paid(`evt_h_${holdId}`, { hold_id: holdId }, `pi_h_${holdId}`, 100000n + takeRate(100000n))).id);
      } });
      expect((await holdForJob(t.jobId))!.state).toBe("held");
      await agreePrice(t, 130000n);
      const [x] = await extrasRows(t.jobId);
      expect(x!.rail).toBe("stripe");
      expect(shows(await fundExtra({ extraId: x!.id }, { actor: t.poster.actor }))).toBeUndefined();
      // a payment for the wrong amount stays pending for an operator; the right one holds it; a payment for the hold's own metadata is not it
      await processWebhook((await paid("evt_x_bad", { extra_id: x!.id }, "pi_x", 1n)).id);
      expect((await extrasRows(t.jobId))[0]!.state).toBe("pending");
      await processWebhook((await paid("evt_x_ok", { extra_id: x!.id }, "pi_x", BigInt(x!.amount))).id);
      expect((await extrasRows(t.jobId))[0]).toMatchObject({ state: "held", rail_ref: "pi_x" });
      // a cut comes off the rise first: 30,000 → 10,000 more; the hold's own payment is untouched
      const { changeId } = await agreePrice(t, 110000n);
      await runOnce(10_000, "test");
      const cutBack = 20000n + takeRate(130000n) - takeRate(110000n);
      expect(fake.refunds).toEqual([{ ref: "pi_x", amount: cutBack, key: `cut:${changeId}:${x!.id}` }]);
      expect(BigInt((await extrasRows(t.jobId))[0]!.amount)).toBe(BigInt(x!.amount) - cutBack);
      // a partial refund's own webhook on the hold's payment is not the hold's refund
      await balanced();
      // the job goes back to the payer: the rise's rest goes back to its card, by its own key
      const hold = (await holdForJob(t.jobId))!;
      await db().updateTable("jobs").set({ state: "disputed" }).where("id", "=", t.jobId).execute();
      await db().updateTable("holds").set({ state: "frozen" }).where("id", "=", hold.id).execute();
      expect((await decideDispute({ holdId: hold.id, decision: "refund", reason: "Nothing was delivered" } as never, { actor: t.op })).ok).toBe(true);
      await runOnce(10_000, "test");
      expect(fake.refunds.filter((r) => r.key === `extra-refund:${x!.id}`)).toEqual([{ ref: "pi_x", amount: null, key: `extra-refund:${x!.id}` }]);
      expect((await extrasRows(t.jobId))[0]).toMatchObject({ state: "refunded", settle_ref: `re_extra-refund:${x!.id}` });
      await balanced();
    } finally { setRailForTests(null); }
  });
});

describe("live QA 15 Dec", () => {
  it.each([["higher", 150000n], ["lower", 80000n]])("a checkout paid for the price before an agreed %s price is refunded and the payer told, never held (Q15-1)", async (_, to) => {
    // @spec QA 15 Dec Q15-1 · JC-03a/b: a stale £112 checkout after an agreed £150 or £80
    const refunded: string[] = [];
    setRailForTests({ ...manualRail, name: "stripe", async refundPayment(ref) { refunded.push(ref); return { status: "done", ref: `re_${ref}` }; } });
    try {
      const t = await heldJob(100000n, { fund: async (holdId) => { await db().updateTable("holds").set({ rail: "stripe", rail_ref: "cs_old" }).where("id", "=", holdId).execute(); } });
      await agreePrice(t, to);
      expect(await holdForJob(t.jobId)).toMatchObject({ amount: to + takeRate(to), rail_ref: null });
      const pi = `pi_stale_${t.holdId}`;
      await processWebhook((await paid(`evt_stale_${t.holdId}`, { hold_id: t.holdId }, pi, 112000n)).id);
      await processWebhook((await storeWebhook("stripe", `evt_stale2_${t.holdId}`, "payment_intent.succeeded", JSON.stringify({ id: `evt_stale2_${t.holdId}`, type: "payment_intent.succeeded", data: { object: { id: pi, amount_received: 112000, currency: "gbp", metadata: { hold_id: t.holdId } } } }))).id);
      expect((await holdForJob(t.jobId))!.state).toBe("pending");
      await runOnce(10_000, "test");
      expect(refunded.filter((r) => r === pi)).toEqual([pi]);
      expect((await strayPayments(t.jobId, t.poster.co.id)).map(strayLine)).toEqual([`${fmt(112000n, "GBP")} paid on an old payment page was returned to your card`]);
      await enqueue("money.refundPayment", { ref: pi, holdId: t.holdId, subjectType: "hold", subjectId: t.holdId });
      await runOnce(10_000, "test");
      expect(refunded.filter((r) => r === pi)).toEqual([pi]);
      const told = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", t.poster.p.id).where("kind", "=", "payment.unmatched").execute();
      expect(told.map((n) => n.title)).toEqual([`${fmt(112000n, "GBP")} paid for ${t.code} was not taken`]);
      expect(told[0]!.body).toBe("It was paid on a payment page made before the job's price changed, so it is being returned to the card that paid. Pay in again from the job if it still asks for money.");
      // @spec QA 17 Dec L-1 · Stripe's charge.refunded for that payment is not the hold's refund: no fault, the hold stays pending
      const faultsBefore = (await db().selectFrom("faults").select("id").execute()).length;
      await processWebhook((await storeWebhook("stripe", `evt_refunded_${t.holdId}`, "charge.refunded", JSON.stringify({ id: `evt_refunded_${t.holdId}`, type: "charge.refunded", data: { object: { id: `ch_${t.holdId}`, payment_intent: pi, refunded: true, metadata: { hold_id: t.holdId } } } }))).id);
      expect((await db().selectFrom("faults").select("id").execute()).length).toBe(faultsBefore);
      expect((await holdForJob(t.jobId))!.state).toBe("pending");
      await balanced();
    } finally { setRailForTests(null); }
  });

  it("a lower agreed price is listed in the payer's payments, and a rise given back in full keeps what went back (Q15-4, Q15-14)", async () => {
    // @spec QA 15 Dec Q15-4, Q15-14 · HP-04, HP-05
    const t = await heldJob(100000n);
    await agreePrice(t, 150000n);
    const [x] = await extrasRows(t.jobId);
    const ref = (shows(await fundExtra({ extraId: x!.id }, { actor: t.poster.actor })) as { reference: string }).reference;
    expect((await confirmExtraReceipt({ extraId: x!.id, reference: ref }, { actor: t.op })).ok).toBe(true);
    const { changeId } = await agreePrice(t, 80000n);
    const back = 150000n + takeRate(150000n) - 80000n - takeRate(80000n);
    expect((await cutsBackOf(t.poster.co.id)).map((c) => [c.change_id, c.amount, c.code])).toEqual([[changeId, back, t.code]]);
    expect(await cutsBackOf(t.holder.co.id)).toEqual([]);
    const rise = (await extrasOf(t.jobId, t.poster.co.id))!.extras[0]!;
    expect([rise.state, rise.amount, rise.back]).toEqual(["refunded", 0n, BigInt(x!.amount)]);
  });

  it("a bonus not paid in before release is dropped with its reason, and the payer is told (Q15-15)", async () => {
    // @spec QA 15 Dec Q15-15 · HP-08
    const t = await heldJob(100000n);
    expect((await deliver({ jobId: t.jobId, note: "Done" } as never, { actor: t.holder.actor })).ok).toBe(true);
    shows(await addBonus({ jobId: t.jobId, amount: "1500" }, { actor: t.poster.actor }));
    expect((await confirm({ jobId: t.jobId }, { actor: t.poster.actor })).ok).toBe(true);
    expect((await confirm({ jobId: t.jobId }, { actor: t.holder.actor })).ok).toBe(true);
    expect((await extrasRows(t.jobId)).map((e) => [e.state, e.why])).toEqual([["cancelled", "not paid in before the job was released"]]);
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", t.poster.p.id).where("kind", "=", "extra.dropped").execute();
    expect(told.map((n) => n.title)).toEqual([`The ${fmt(1500n, "GBP")} bonus on ${t.code} was dropped`]);
  });

  it("a checklist over 20 lines is refused in a plain sentence (Q15-16)", async () => {
    // @spec QA 15 Dec Q15-16 · JC-08c
    const t = await heldJob(100000n);
    const r = await askChange({ jobId: t.jobId, criteria: Array.from({ length: 21 }, (_, i) => ({ text: `Line ${i + 1}` })) } as never, { actor: t.poster.actor });
    expect(r).toMatchObject({ ok: false, says: "A checklist holds at most 20 lines." });
  });
  it("a stale payment Stripe will not refund tells the payer an operator returns it; another currency or a malformed amount is an operator's, never refunded; the price agreed back is held (Q15-1)", async () => {
    // @spec QA 15 Dec Q15-1 · round 2 review: no false promise, auto-refund only on the same currency
    const asked: string[] = [];
    setRailForTests({ ...manualRail, name: "stripe", async refundPayment(ref) { asked.push(ref); return { status: "needs_operator", says: "Stripe refused it: charge already refunded" }; } });
    try {
      const card = { fund: async (holdId: string) => { await db().updateTable("holds").set({ rail: "stripe", rail_ref: "cs_old" }).where("id", "=", holdId).execute(); } };
      const t = await heldJob(100000n, card);
      await agreePrice(t, 150000n);
      await processWebhook((await paid(`evt_r_${t.holdId}`, { hold_id: t.holdId }, `pi_r_${t.holdId}`, 112000n)).id);
      await runOnce(10_000, "test");
      expect(asked).toContain(`pi_r_${t.holdId}`);
      const told = await db().selectFrom("notifications").select("title").where("person_id", "=", t.poster.p.id).where("kind", "=", "payment.unmatched").orderBy("created_at").execute();
      expect(told.map((n) => n.title)).toEqual([`${fmt(112000n, "GBP")} paid for ${t.code} was not taken`, `${fmt(112000n, "GBP")} paid for ${t.code} could not be returned automatically`]);

      const u = await heldJob(100000n, card);
      await agreePrice(u, 150000n);
      const other = (id: string, object: Record<string, unknown>) => storeWebhook("stripe", id, "checkout.session.completed", JSON.stringify({ id, type: "checkout.session.completed", data: { object: { id: `cs_${id}`, payment_status: "paid", metadata: { hold_id: u.holdId }, ...object } } }));
      await processWebhook((await other(`evt_usd_${u.holdId}`, { payment_intent: `pi_usd_${u.holdId}`, amount_total: 112000, currency: "usd" })).id);
      await processWebhook((await other(`evt_odd_${u.holdId}`, { payment_intent: `pi_odd_${u.holdId}`, amount_total: "11.2e4", currency: "gbp" })).id);
      expect((await holdForJob(u.jobId))!.state).toBe("pending");
      expect(await db().selectFrom("events").select("id").where("name", "=", "payment.unmatched").where("subject_id", "=", u.holdId).execute()).toHaveLength(0);
      expect((await db().selectFrom("faults").select("message").where("message", "like", `%${u.holdId}%left pending for an operator%`).execute()).length).toBe(2);
      expect(await db().selectFrom("notifications").select("id").where("person_id", "=", u.poster.p.id).where("kind", "=", "payment.unmatched").execute()).toHaveLength(0);
      await processWebhook((await storeWebhook("stripe", `evt_usd2_${u.holdId}`, "payment_intent.succeeded", JSON.stringify({ id: `evt_usd2_${u.holdId}`, type: "payment_intent.succeeded", data: { object: { id: `pi_usd_${u.holdId}`, amount_received: 112000, currency: "usd", metadata: { hold_id: u.holdId } } } }))).id);
      expect(await db().selectFrom("faults").select("id").where("message", "like", `%payment pi_usd_${u.holdId} %`).execute()).toHaveLength(1);
      const checking = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", u.poster.p.id).where("kind", "=", "payment.checking").orderBy("created_at").execute();
      expect(checking).toEqual([
        { title: `${fmt(112000n, "USD")} paid for ${u.code} is being checked`, body: "It came in a different currency from the job's, so an operator at Pantara checks it and returns it or puts it to the job. Do not pay in again until then." },
        { title: `A payment paid for ${u.code} is being checked`, body: "It came in an amount Pantara could not read, so an operator at Pantara checks it and returns it or puts it to the job. Do not pay in again until then." },
      ]);

      const v = await heldJob(100000n, card);
      await agreePrice(v, 150000n);
      await agreePrice(v, 100000n);
      await processWebhook((await paid(`evt_back_${v.holdId}`, { hold_id: v.holdId }, `pi_back_${v.holdId}`, 112000n)).id);
      expect(await holdForJob(v.jobId)).toMatchObject({ state: "held", rail_ref: `pi_back_${v.holdId}` });
      await balanced();
    } finally { setRailForTests(null); }
  });

  it("a refund that keeps failing is asked again later, then handed to an operator with the payer told (Q15-1, R-24)", async () => {
    // @spec QA 15 Dec Q15-1, R-24 · money.refundPayment's retry path
    setRailForTests({ ...manualRail, name: "stripe", async refundPayment() { throw new Error("stripe 500: try again"); } });
    try {
      const t = await heldJob(100000n, { fund: async (holdId) => { await db().updateTable("holds").set({ rail: "stripe", rail_ref: "cs_old" }).where("id", "=", holdId).execute(); } });
      await agreePrice(t, 150000n);
      const pi = `pi_fail_${t.holdId}`;
      await processWebhook((await paid(`evt_fail_${t.holdId}`, { hold_id: t.holdId }, pi, 112000n)).id);
      const queued = () => db().selectFrom("jobs_queue").select(["id", "payload", "run_at", "done_at"]).where("kind", "=", "money.refundPayment").where(sql<boolean>`payload->>'ref' = ${pi}`).orderBy("created_at").execute();
      await runOnce(10_000, "test");
      const [first, again] = await queued();
      expect(first!.done_at).not.toBeNull();
      expect((again!.payload as { tries: number }).tries).toBe(1);
      expect(again!.run_at.getTime()).toBeGreaterThan(Date.now() + 30_000);
      await db().updateTable("jobs_queue").set({ payload: JSON.stringify({ ...(again!.payload as object), tries: 5 }), run_at: sql<Date>`now() - interval '1 minute'` }).where("id", "=", again!.id).execute();
      await runOnce(10_000, "test");
      expect((await queued()).filter((q) => !q.done_at)).toHaveLength(0);
      const told = await db().selectFrom("notifications").select("title").where("person_id", "=", t.poster.p.id).where("kind", "=", "payment.unmatched").orderBy("created_at").execute();
      expect(told.map((n) => n.title)).toEqual([`${fmt(112000n, "GBP")} paid for ${t.code} was not taken`, `${fmt(112000n, "GBP")} paid for ${t.code} could not be returned automatically`]);
      expect(await db().selectFrom("faults").select("id").where("route", "=", "job:money.refundPayment").where("message", "like", `%payment ${pi} for ${t.code} (hold ${t.holdId}, /jobs/${t.code})%`).execute()).toHaveLength(1);
      expect((await strayPayments(t.jobId, t.poster.co.id)).map(strayLine)).toEqual([`${fmt(112000n, "GBP")} paid on an old payment page could not be returned automatically; an operator returns it to you`]);
      expect(await strayPayments(t.jobId, t.holder.co.id)).toEqual([]);
      expect(REFUND_RETRY_MIN.reduce((a, b) => a + b, 0)).toBe(30);
      expect((await straysForOps()).rows.map((x) => x.ref)).toContain(pi);
      expect(await recordStrayRefund({ ref: pi, reference: "re_by_hand_1" }, { actor: t.op })).toMatchObject({ ok: true, says: `${fmt(112000n, "GBP")} recorded as returned for ${pi}.` });
      expect(await recordStrayRefund({ ref: pi, reference: "re_by_hand_2" }, { actor: t.op })).toMatchObject({ ok: true, says: `${pi} is already recorded as returned (re_by_hand_1); nothing changed.` });
      expect(await recordStrayRefund({ ref: pi, reference: "re_x" }, { actor: t.poster.actor })).toMatchObject({ ok: false });
      expect((await strayPayments(t.jobId, t.poster.co.id)).map(strayLine)).toEqual([`${fmt(112000n, "GBP")} paid on an old payment page was returned to your card`]);
      expect((await straysForOps()).rows.map((x) => x.ref)).not.toContain(pi);
      const back = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", t.poster.p.id).where("kind", "=", "payment.refunded").execute();
      expect(back).toEqual([{ title: `${fmt(112000n, "GBP")} paid for ${t.code} was returned to you`, body: "An operator at Pantara returned it, reference re_by_hand_1." }]);
    } finally { setRailForTests(null); }
  });

  it("a payment whose return never settled reads as an operator's after the retry window, never 'being returned' for ever (round 5)", async () => {
    // @spec QA 15 Dec round 5 item 5
    const t = await heldJob(100000n, { fund: async (holdId) => { await db().updateTable("holds").set({ rail: "stripe", rail_ref: "cs_old" }).where("id", "=", holdId).execute(); } });
    await agreePrice(t, 150000n);
    const pi = `pi_aged_${t.holdId}`;
    await processWebhook((await paid(`evt_aged_${t.holdId}`, { hold_id: t.holdId }, pi, 112000n)).id);
    await db().updateTable("jobs_queue").set({ done_at: new Date() }).where("kind", "=", "money.refundPayment").where(sql<boolean>`payload->>'ref' = ${pi}`).execute();
    expect((await strayPayments(t.jobId, t.poster.co.id)).map((x) => x.state)).toEqual(["returning"]);
    await db().updateTable("events").set({ at: new Date(Date.now() - STRAY_OPERATOR_AFTER_MS - 60_000) }).where("name", "=", "payment.unmatched").where(sql<boolean>`data->>'ref' = ${pi}`).execute();
    expect((await strayPayments(t.jobId, t.poster.co.id)).map((x) => x.state)).toEqual(["operator"]);
    expect((await straysForOps()).rows.map((x) => x.ref)).toContain(pi);
  });
});
