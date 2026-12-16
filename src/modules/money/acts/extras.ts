// Money on top of a job's hold once it is held (Checklist 14.2-14.4; design/08 §Changes to a taken job). A job has one hold, funded by one
// payment, and every page reads it; what changes after it is held is kept beside it, never by re-pricing the payment already made:
// - a price both sides raised: the extra and Pantara's fee on it, paid in (a `rise`) before the work is handed in (jobs.deliver waits);
// - a price both sides cut: the difference and the fee on it go back to the payer at once, off the newest rise first, then the hold;
// - a bonus the payer adds, also after hand-in, with the fee on it worked out on the new total.
// Each extra follows its hold: released in full to the worker when the hold is, given back to the payer when it is not (refund, split,
// cancel, chargeback). A dispute is decided on the hold; its extras go to the worker only if the worker gets the whole price.
// Card (stripe): each extra is its own payment, sent on from itself. Bank transfer (manual): an operator confirms it arrived, as for a
// hold; what is released or given back lands on the company's Pantara balance, paid out as any balance is.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { env } from "@/core/env";
import { uuidv7, nextSequence } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { notifyCompany } from "@/core/notify";
import { rail } from "@/core/ports/rail";
import { fmt, takeRate, takeRateOnPart, MAX_PRICE_MINOR } from "@/core/money";
import { sha256 } from "@/core/secret";
import type { Tx } from "@/core/db/client";
import { platformText } from "@/modules/admin/queries";
import { payerChecked } from "@/core/trust";
import { book, ACCOUNT } from "./ledger";
import { lockJobOfHold } from "./fund";

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;
type Kind = "rise" | "bonus";
const sum = (xs: { v: string | bigint }[]) => xs.reduce((a, x) => a + BigInt(x.v), 0n);
const min = (a: bigint, b: bigint) => (a < b ? a : b);
export const EXTRA_WORDS: Record<Kind, string> = { rise: "the agreed higher price", bonus: "a bonus" };

const ExtraIdInput = z.object({ extraId: z.string().uuid() });
const minor = z.union([z.bigint(), z.number().int().positive(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v));
export const AddBonusInput = z.object({
  jobId: z.string().uuid(),
  amount: minor.refine((v) => v > 0n, "The bonus must be more than zero.").refine((v) => v <= MAX_PRICE_MINOR, "That bonus is more than a job may carry."),
  note: z.string().trim().max(500).optional().nullable(),
});
const ConfirmExtraInput = z.object({ extraId: z.string().uuid(), reference: z.string().trim().min(2).max(120) });

/** The job's hold, locked; the caller holds the job's lock already (job, then hold: 24 L-15). */
async function holdOfJob(tx: Tx, jobId: string) {
  return tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id")
    .selectAll("holds").select(["jobs.code", "jobs.title", "jobs.state as job_state", "jobs.price as job_price", "jobs.holder_company_id"])
    .where("holds.job_id", "=", jobId).forUpdate("holds").executeTakeFirst();
}
type HoldRow = NonNullable<Awaited<ReturnType<typeof holdOfJob>>>;

/** What the job's money holds now: the price and Pantara's fee on it (the hold and its rises paid in), and the bonuses paid in. */
async function heldOf(tx: Tx, h: HoldRow) {
  const xs = await tx.selectFrom("hold_extras").select(["id", "kind", "price_minor", "fee_minor", "amount", "rail_ref"]).where("hold_id", "=", h.id).where("state", "=", "held").orderBy("created_at", "desc").forUpdate().execute();
  const rises = xs.filter((x) => x.kind === "rise");
  const bonuses = xs.filter((x) => x.kind === "bonus");
  return {
    price: BigInt(h.amount) - BigInt(h.fee_held_minor ?? 0) + sum(rises.map((x) => ({ v: x.price_minor }))),
    fee: BigInt(h.fee_held_minor ?? 0) + sum(rises.map((x) => ({ v: x.fee_minor }))),
    bonus: sum(bonuses.map((x) => ({ v: x.price_minor }))),
    rises,
  };
}

/** An agreed price on a held hold (money/events.ts, job.change_decided): a higher one asks for the extra, a lower one gives back at once. */
export async function priceAgreed(tx: Tx, jobId: string, changeId: string, by: string, emit: Emit) {
  const h = await holdOfJob(tx, jobId);
  if (!h || h.state !== "held" || h.fee_held_minor === null) return null;
  // an extra not paid in yet for an earlier agreed price is replaced: the new one is worked out from what is really held
  await tx.updateTable("hold_extras").set({ state: "cancelled", why: "a later agreed price replaced it" }).where("hold_id", "=", h.id).where("kind", "=", "rise").where("state", "=", "pending").execute();
  const now = await heldOf(tx, h);
  const to = BigInt(h.job_price), feeTo = takeRate(to);
  if (to > now.price) {
    const price = to - now.price, fee = feeTo > now.fee ? feeTo - now.fee : 0n;
    const id = uuidv7();
    await tx.insertInto("hold_extras").values({ id, hold_id: h.id, job_id: h.job_id, kind: "rise", change_id: changeId, price_minor: price, fee_minor: fee, amount: price + fee, currency: h.currency, rail: h.rail, created_by: by }).execute();
    const ev = await emit({ name: "extra.asked", subjectType: "job", subjectId: h.job_id, data: { code: h.code, extraId: id, kind: "rise", price: price.toString(), fee: fee.toString(), currency: h.currency } });
    await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "extra.asked", title: `Pay ${fmt(price + fee, h.currency)} for ${h.code}'s new price`, body: `${fmt(price, h.currency)} more for the work and ${fmt(fee, h.currency)} of Pantara's fee on it. The work is handed in once it is paid in.`, href: `/jobs/${h.code}#changes`, eventId: ev.id });
    return { rise: price + fee };
  }
  if (to === now.price) return null;
  // the cut: the price back, and the fee on it, worked out again on the new total; off the newest rise first, then the hold itself
  let price = now.price - to, fee = now.fee > feeTo ? now.fee - feeTo : 0n;
  const back = price + fee, card = h.rail === "stripe";
  const pieces: { id: string; ref: string | null; amount: string; extra: boolean }[] = [];
  const give = async (key: string, amount: bigint) => book(tx, `cut:${changeId}:${key}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: -amount, kind: card ? "refund" : "split" },
    card ? { account: ACCOUNT.external(h.rail), amount, kind: "refund" } : { account: ACCOUNT.company(h.payer_company_id), companyId: h.payer_company_id, amount, kind: "split" },
  ], { jobId: h.job_id, holdId: h.id });
  for (const x of now.rises) {
    const p = min(price, BigInt(x.price_minor)), f = min(fee, BigInt(x.fee_minor));
    if (p + f === 0n) continue;
    const left = BigInt(x.amount) - p - f;
    await tx.updateTable("hold_extras").set({ price_minor: BigInt(x.price_minor) - p, fee_minor: BigInt(x.fee_minor) - f, amount: left, ...(left === 0n ? { state: "refunded", why: "the agreed price came down", ...(card ? {} : { settled_at: new Date(), settle_ref: `balance:${changeId}` }) } : {}) }).where("id", "=", x.id).execute();
    await give(x.id, p + f);
    pieces.push({ id: x.id, ref: x.rail_ref, amount: (p + f).toString(), extra: true });
    price -= p; fee -= f;
  }
  if (price + fee > 0n) {
    await tx.updateTable("holds").set({ amount: BigInt(h.amount) - price - fee, fee_held_minor: BigInt(h.fee_held_minor) - fee }).where("id", "=", h.id).execute();
    await give(h.id, price + fee);
    pieces.push({ id: h.id, ref: h.rail_ref, amount: (price + fee).toString(), extra: false });
  }
  const ev = await emit({ name: "price.cut", subjectType: "job", subjectId: h.job_id, data: { code: h.code, changeId, back: back.toString(), currency: h.currency, card } });
  if (card) await enqueue("money.returnCut", { changeId, pieces }, { tx });
  await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "price.cut", title: `${fmt(back, h.currency)} ${card ? "is going back to the card that paid" : "is back on your balance"} for ${h.code}`, body: "The lower price both sides agreed, and Pantara's fee on the difference.", href: `/jobs/${h.code}#changes`, eventId: ev.id });
  return { back };
}

/** pending → held: the extra's money is in. Shared by the card webhook and the operator's receipt. */
export async function extraHeld(tx: Tx, extraId: string, ref: string, emit: Emit, self: string | null = null) {
  const x = await tx.selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").innerJoin("holds", "holds.id", "hold_extras.hold_id")
    .selectAll("hold_extras").select(["jobs.code", "holds.payer_company_id", "holds.payee_company_id", "holds.state as hold_state"]).where("hold_extras.id", "=", extraId).forUpdate("hold_extras").executeTakeFirstOrThrow();
  if (x.state === "held" && x.rail_ref === ref) return { already: true };
  if (x.state !== "pending") throw new Refused(`That payment is ${x.state}; it cannot be taken now.`, "not-pending");
  if (x.hold_state !== "held" && x.hold_state !== "frozen") throw new Refused(`The job's money has moved on (${x.hold_state}); this payment is not taken.`, "hold-moved");
  await tx.updateTable("hold_extras").set({ state: "held", held_at: new Date(), rail_ref: ref }).where("id", "=", x.id).execute();
  await book(tx, `fund:extra:${x.id}`, x.currency, [
    { account: ACCOUNT.custody(x.rail), amount: BigInt(x.amount), kind: "hold" },
    { account: ACCOUNT.external(x.rail), amount: -BigInt(x.amount), kind: "hold" },
  ], { jobId: x.job_id, holdId: x.hold_id });
  const what = x.kind === "bonus" ? `A ${fmt(x.price_minor, x.currency)} bonus` : `The ${fmt(x.price_minor, x.currency)} more for the new price`;
  const ev = await emit({ name: "extra.held", subjectType: "job", subjectId: x.job_id, data: { code: x.code, extraId: x.id, kind: x.kind, amount: x.amount.toString(), currency: x.currency } });
  if (x.payee_company_id) await notifyCompany(tx, x.payee_company_id, { category: "money", kind: "extra.held", title: `${x.code}: ${what.charAt(0).toLowerCase()}${what.slice(1)} is paid in`, body: x.kind === "bonus" ? `It is yours with the price when the job is released.${x.note ? ` "${x.note}"` : ""}` : "It is held with the rest and released with it. The work can be handed in.", href: `/jobs/${x.code}#changes`, eventId: ev.id });
  await notifyCompany(tx, x.payer_company_id, { category: "money", kind: "extra.held", title: `${what} for ${x.code} is paid in`, body: "It is released to the worker with the rest of the job's money.", href: `/jobs/${x.code}#changes`, eventId: ev.id }, { except: self });
  return { already: false };
}

/** The hold moved on: its extras follow it. `release`: the worker got the whole price, so they get the extras too; `return`: the rest. */
export async function extrasFollow(tx: Tx, holdId: string, outcome: "release" | "return", why: string) {
  const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.id", "holds.rail", "holds.payer_company_id", "holds.payee_company_id", "jobs.holder_company_id", "jobs.code"]).where("holds.id", "=", holdId).executeTakeFirst();
  if (!h) return;
  const dropped = await tx.updateTable("hold_extras").set({ state: "cancelled", why: `not paid in before ${why}` }).where("hold_id", "=", holdId).where("state", "=", "pending").returning(["kind", "price_minor", "currency"]).execute();
  for (const x of dropped.filter((d) => d.kind === "bonus")) // QA 15 Dec Q15-15
    await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "extra.dropped", title: `The ${fmt(x.price_minor, x.currency)} bonus on ${h.code} was dropped`, body: `It was not paid in before ${why}, so nothing was charged for it.`, href: `/jobs/${h.code}#extras` });
  const held = await tx.selectFrom("hold_extras").selectAll().where("hold_id", "=", holdId).where("state", "=", "held").forUpdate().execute();
  const payee = h.payee_company_id ?? h.holder_company_id;
  for (const x of held) {
    const card = x.rail === "stripe", amount = BigInt(x.amount);
    if (outcome === "release" && payee) {
      await tx.updateTable("hold_extras").set({ state: "released", why }).where("id", "=", x.id).execute();
      await book(tx, `release:extra:${x.id}`, x.currency, [
        { account: ACCOUNT.custody(x.rail), amount: -amount, kind: "release" },
        { account: ACCOUNT.company(payee), companyId: payee, amount: BigInt(x.price_minor), kind: "release" },
        ...(BigInt(x.fee_minor) > 0n ? [{ account: ACCOUNT.fees, amount: BigInt(x.fee_minor), kind: "fee" as const }] : []),
      ], { jobId: x.job_id, holdId });
    } else {
      await tx.updateTable("hold_extras").set({ state: "refunded", why }).where("id", "=", x.id).execute();
      await book(tx, `refund:extra:${x.id}`, x.currency, [
        { account: ACCOUNT.custody(x.rail), amount: -amount, kind: card ? "refund" : "split" },
        card ? { account: ACCOUNT.external(x.rail), amount, kind: "refund" } : { account: ACCOUNT.company(h.payer_company_id), companyId: h.payer_company_id, amount, kind: "split" },
      ], { jobId: x.job_id, holdId });
    }
    if (card) await enqueue("money.settleExtra", { extraId: x.id }, { tx });
    else await extraSettled(tx, x.id, `balance:${x.id}`);
  }
}

/** The extra's money left (sent to the worker, given back to the payer): its reference kept, its invoices issued, both sides told. */
export async function extraSettled(tx: Tx, extraId: string, ref: string) {
  const x = await tx.selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").innerJoin("holds", "holds.id", "hold_extras.hold_id")
    .selectAll("hold_extras").select(["jobs.code", "jobs.holder_company_id", "holds.payer_company_id", "holds.payee_company_id"]).where("hold_extras.id", "=", extraId).forUpdate("hold_extras").executeTakeFirst();
  if (!x || x.settle_ref) return;
  const now = new Date();
  await tx.updateTable("hold_extras").set({ settle_ref: ref, settled_at: now }).where("id", "=", x.id).execute();
  const card = x.rail === "stripe";
  if (x.state === "released") {
    const payee = x.payee_company_id ?? x.holder_company_id!;
    const year = now.getUTCFullYear();
    const work = `INV-${year}-${String(await nextSequence(tx, `invoices:${year}`)).padStart(5, "0")}`;
    await tx.insertInto("invoices").values({ id: uuidv7(), number: work, kind: "work", job_id: x.job_id, hold_id: x.hold_id, from_company_id: payee, to_company_id: x.payer_company_id, amount: BigInt(x.price_minor), fee_minor: 0, currency: x.currency, state: "paid", issued_at: now, paid_at: now }).execute();
    if (BigInt(x.fee_minor) > 0n) {
      const feeNo = `INV-F-${year}-${String(await nextSequence(tx, `invoices-fee:${year}`)).padStart(5, "0")}`;
      await tx.insertInto("invoices").values({ id: uuidv7(), number: feeNo, kind: "fee", job_id: x.job_id, hold_id: x.hold_id, from_company_id: null, to_company_id: x.payer_company_id, amount: BigInt(x.fee_minor), fee_minor: BigInt(x.fee_minor), currency: x.currency, state: "paid", issued_at: now, paid_at: now }).execute();
    }
    const what = x.kind === "bonus" ? "bonus" : "extra for the new price";
    await notifyCompany(tx, payee, { category: "money", kind: "extra.settled", title: `${x.code}: the ${fmt(x.price_minor, x.currency)} ${what} is yours`, body: `${card ? "Sent to your Stripe account." : "It is on your Pantara balance."} Invoice ${work} is on your Money page.`, href: `/money/invoices/${work}` });
  } else if (x.state === "refunded" && BigInt(x.amount) > 0n) {
    await notifyCompany(tx, x.payer_company_id, { category: "money", kind: "extra.settled", title: `${fmt(x.amount, x.currency)} paid on top of ${x.code} ${card ? "is going back to the card that paid" : "is back on your balance"}`, body: x.why, href: `/jobs/${x.code}#changes` });
  }
}

export const fundExtra = defineAct({
  name: "money.fundExtra",
  input: ExtraIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    // read without a lock first: the rail (a network call) is never made while the job or hold row is locked (24 L-15)
    const seen = await tx.selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").innerJoin("holds", "holds.id", "hold_extras.hold_id")
      .selectAll("hold_extras").select(["jobs.code", "holds.payer_company_id", "holds.payee_company_id", "holds.state as hold_state"]).where("hold_extras.id", "=", input.extraId).executeTakeFirst();
    if (!seen) throw new Refused("No such payment.", "not-found");
    may(actor, "job.poster", { companyId: seen.payer_company_id });
    if (seen.state !== "pending") throw new Refused(seen.state === "held" ? "It is already paid in." : `That payment is ${seen.state}.`, "not-pending");
    if (seen.hold_state !== "held") throw new Refused("The job's money has moved on, so nothing more is paid in for it.", "hold-moved");
    await payerChecked(tx, actor.personId);
    const port = rail(seen.rail);
    if (seen.rail_ref && port.checkout) {
      const open = await port.checkout(seen.rail_ref).catch(() => null);
      if (open?.open && open.href && open.amount === BigInt(seen.amount)) return did("Taking you to the payment page you opened before.", { href: open.href });
    }
    const key = `checkout-extra:${seen.id}:${seen.amount}:${seen.rail_ref ?? "new"}:${sha256(actor.email).slice(0, 8)}`;
    const r = await port.createHold({ id: seen.id, amount: BigInt(seen.amount), currency: seen.currency, jobCode: seen.code, payerCompanyId: seen.payer_company_id, payeeCompanyId: seen.payee_company_id, railRef: seen.rail_ref, extra: true },
      { returnUrl: `${env().APP_URL}/jobs/${seen.code}`, payerEmail: actor.email, idempotencyKey: key });
    await lockJobOfHold(tx, seen.hold_id);
    const x = await tx.selectFrom("hold_extras").selectAll().where("id", "=", seen.id).forUpdate().executeTakeFirst();
    if (!x || x.state !== "pending") throw new Refused(x?.state === "held" ? "It is already paid in." : `That payment is ${x?.state ?? "gone"}.`, "not-pending");
    if (BigInt(x.amount) !== BigInt(seen.amount)) throw new Refused("The amount changed while the payment page was being made. Press Pay again for the new amount.", "price-changed");
    if (r.status === "redirect") {
      await tx.updateTable("hold_extras").set({ rail_ref: r.ref }).where("id", "=", x.id).execute();
      return did("Taking you to the payment page.", { href: r.href });
    }
    if (r.status === "needs_operator") {
      if (r.ref && r.ref !== x.rail_ref) await tx.updateTable("hold_extras").set({ rail_ref: r.ref }).where("id", "=", x.id).execute();
      const bank = x.rail === "manual" ? await platformText("bank_details", tx) : null;
      return did(`${r.says}${bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference."} Once it arrives, it is held with the rest.`, { href: `/jobs/${seen.code}#changes`, shows: { reference: r.ref ?? null, bank } });
    }
    await extraHeld(tx, x.id, r.ref, emit, actor.personId);
    return did("Paid in and held with the rest.", { href: `/jobs/${seen.code}#changes` });
  },
});

export const addBonus = defineAct({
  name: "money.addBonus",
  input: AddBonusInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // its note reaches the worker
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select(["id", "code", "state", "company_id"]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "accepted" && job.state !== "delivered") throw new Refused(job.state === "confirmed" || job.state === "paid" ? "The job's money has been released; a bonus is added before you confirm." : "A bonus is added to a job someone has taken, before you confirm it.", "not-open");
    const h = await holdOfJob(tx, job.id);
    if (!h || h.state !== "held") throw new Refused(h?.state === "pending" ? "Pay in the job's price first; a bonus goes on top of money already held." : "A bonus goes on top of the job's money held through Pantara, and nothing is held for this job.", "not-held");
    if (h.rail === "usdc" || h.fee_held_minor === null) throw new Refused("A bonus on a USDC job is not paid through Pantara yet.", "usdc");
    if (await tx.selectFrom("hold_extras").select("id").where("job_id", "=", job.id).where("kind", "=", "bonus").where("state", "=", "pending").executeTakeFirst()) throw new Refused("A bonus waits to be paid in already. Pay it or drop it first.", "pending");
    const now = await heldOf(tx, h);
    const fee = takeRateOnPart(now.price + now.bonus, input.amount); // the fee on the new total (call 2026-12-14: $1,000 on $25,000 is $60 more)
    const id = uuidv7();
    await tx.insertInto("hold_extras").values({ id, hold_id: h.id, job_id: job.id, kind: "bonus", price_minor: input.amount, fee_minor: fee, amount: input.amount + fee, currency: h.currency, rail: h.rail, note: input.note || null, created_by: actor.personId }).execute();
    await emit({ name: "extra.asked", subjectType: "job", subjectId: job.id, data: { code: job.code, extraId: id, kind: "bonus", price: input.amount.toString(), fee: fee.toString(), currency: h.currency } });
    return did(`Bonus of ${fmt(input.amount, h.currency)} added. Pay ${fmt(input.amount + fee, h.currency)} with Pantara's fee on it; the worker is told once it is in.`, { href: `/jobs/${job.code}#changes`, shows: { extraId: id } });
  },
});

export const dropExtra = defineAct({
  name: "money.dropExtra",
  input: ExtraIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const seen = await tx.selectFrom("hold_extras").innerJoin("holds", "holds.id", "hold_extras.hold_id").select(["hold_extras.hold_id", "holds.payer_company_id"]).where("hold_extras.id", "=", input.extraId).executeTakeFirst();
    if (!seen) throw new Refused("No such payment.", "not-found");
    may(actor, "job.poster", { companyId: seen.payer_company_id });
    await lockJobOfHold(tx, seen.hold_id);
    const x = await tx.selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").selectAll("hold_extras").select("jobs.code").where("hold_extras.id", "=", input.extraId).forUpdate("hold_extras").executeTakeFirstOrThrow();
    if (x.kind !== "bonus") throw new Refused("The higher price was agreed by both sides; to change it, ask for another change.", "agreed");
    if (x.state !== "pending") throw new Refused(x.state === "held" ? "It is paid in already; it goes to the worker with the job's money." : `That bonus is ${x.state}.`, "not-pending");
    await tx.updateTable("hold_extras").set({ state: "cancelled", why: "the payer dropped it before paying it in" }).where("id", "=", x.id).execute();
    await emit({ name: "extra.dropped", subjectType: "job", subjectId: x.job_id, data: { code: x.code, extraId: x.id } });
    return did("Bonus dropped. Nothing was paid in.", { href: `/jobs/${x.code}#changes` });
  },
});

/** The operator saw a bank transfer for an extra arrive (manual rail), as for a hold (money.confirmReceipt). */
export const confirmExtraReceipt = defineAct({
  name: "money.confirmExtraReceipt",
  input: ConfirmExtraInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const seen = await tx.selectFrom("hold_extras").select(["hold_id"]).where("id", "=", input.extraId).executeTakeFirst();
    if (!seen) throw new Refused("No such payment.", "not-found");
    await lockJobOfHold(tx, seen.hold_id);
    await tx.selectFrom("holds").select("id").where("id", "=", seen.hold_id).forUpdate().execute();
    const r = await extraHeld(tx, input.extraId, input.reference, emit);
    const x = await tx.selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").select(["hold_extras.amount", "hold_extras.currency", "jobs.code"]).where("hold_extras.id", "=", input.extraId).executeTakeFirstOrThrow();
    if (r.already) return did(`${x.code}: that payment is already recorded with reference ${input.reference}; nothing changed.`, { href: "/ops/money" });
    await audit(tx, actor, "money.confirmExtraReceipt", "hold", seen.hold_id, input.reference, { extraId: input.extraId, amount: x.amount.toString(), currency: x.currency });
    return did(`${fmt(x.amount, x.currency)} recorded as held on top of ${x.code}.`, { href: "/ops/money#extras" });
  },
});
