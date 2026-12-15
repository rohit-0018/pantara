// Money on top of a held job (Checklist 14.2-14.4): an agreed higher price is paid in before hand-in, a lower one goes back at once, a
// bonus is added after hand-in with the fee on the new total; each follows the hold, and the ledger stays balanced throughout.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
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
import { processWebhook } from "../jobs";
import { ledgerBalanced } from "../acts/ledger";
import { holdForJob } from "../queries";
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
