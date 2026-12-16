// money.fundHold (payer) / money.confirmReceipt (operator, manual rail) — SCOPE p4 "Held funds"; design/08 §The lifecycle
import { platformText } from "@/modules/admin/queries";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { env } from "@/core/env";
import { notifyCompany } from "@/core/notify";
import { rail, type RailHold } from "@/core/ports/rail";
import { escrow } from "@/core/ports/chain";
import type { Tx } from "@/core/db/client";
import { fmt } from "@/core/money";
import { sha256 } from "@/core/secret";
import { sql } from "kysely";
import { z } from "zod";
import { payerChecked, NEED_IDENTITY } from "@/core/trust";
export { payerChecked, NEED_IDENTITY };
import { HoldIdInput, RecordRefInput } from "../schema";
import { book, ACCOUNT } from "./ledger";
import { releaseIntent, refundIntent } from "./settle";

export function railHold(h: { id: string; amount: string | bigint; currency: string; payer_company_id: string; payee_company_id: string | null; rail_ref: string | null }, jobCode: string): RailHold {
  return { id: h.id, amount: BigInt(h.amount), currency: h.currency, jobCode, payerCompanyId: h.payer_company_id, payeeCompanyId: h.payee_company_id, railRef: h.rail_ref };
}

/** Locks the hold's job row, before the hold is locked: every job act locks job then hold, and money takes them in the same order so the
 *  two never wait on each other (24 L-15). */
export async function lockJobOfHold(tx: Tx, holdId: string) {
  await sql`select j.id from jobs j where j.id = (select h.job_id from holds h where h.id = ${holdId}) for update of j`.execute(tx);
}

/** pending → held: the rail has the money. Shared by the operator's receipt and the Stripe webhook. A hold already held under the same
 *  reference comes back with `already`; under another reference it is refused, never confirmed twice (24 L-21). `self`: the member whose own
 *  press funded it, who saw it on screen and is not told again (26 N-23). */
export async function markHeld(tx: Tx, holdId: string, railRef: string, emit: (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>, self: string | null = null) {
  await lockJobOfHold(tx, holdId);
  const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code", "jobs.holder_company_id", "jobs.state as job_state"]).where("holds.id", "=", holdId).forUpdate("holds").executeTakeFirst();
  if (!h) throw new Refused("No such hold.", "not-found");
  if (h.state === "held") {
    if (h.rail_ref === railRef) return { ...h, already: true, released: false, frozen: false };
    throw new Refused(`It is already recorded as held, with reference ${h.rail_ref ?? "none"}; nothing changed.`, "already-held");
  }
  // the same payment told again after it already moved the hold on (released or frozen at once, 27 M-1, M-2): already, not a refusal (27 R2-3)
  if (h.held_at && h.rail_ref === railRef) return { ...h, already: true, released: false, frozen: false };
  if (h.state !== "pending") throw new Refused(`That hold is ${h.state}; it cannot be funded now.`, "not-pending");
  const now = new Date();
  await tx.updateTable("holds").set({ state: "held", held_at: now, rail_ref: railRef, payee_company_id: h.payee_company_id ?? h.holder_company_id }).where("id", "=", h.id).execute();
  await book(tx, `fund:${h.id}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: BigInt(h.amount), kind: "hold" },
    { account: ACCOUNT.external(h.rail), amount: -BigInt(h.amount), kind: "hold" }, // paid in from outside: the payer's own balance is untouched
  ], { jobId: h.job_id, holdId: h.id });
  // money landing on a job that already moved on goes where the job is, never sits in custody with no way out (27 M-1, M-2):
  // disputed → frozen at once, so the operator can decide it; confirmed by both → released at once, as the confirmation would have
  const disputed = h.job_state === "disputed", confirmed = h.job_state === "confirmed";
  if (disputed) await tx.updateTable("holds").set({ state: "frozen" }).where("id", "=", h.id).execute();
  const ev = await emit({ name: "hold.held", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: h.amount.toString(), currency: h.currency, rail: h.rail, railRef, ...(disputed ? { frozen: true } : {}) } });
  const after = disputed ? { payer: "The job is disputed, so it stays frozen until an operator decides.", payee: "The job is disputed, so it stays frozen until an operator decides." }
    : confirmed ? { payer: "Both sides already confirmed the work, so it is released to the holder now.", payee: "Both sides already confirmed the work, so it is released to you now." }
    : { payer: "It releases when both sides confirm the work.", payee: "Deliver, and it releases when both sides confirm." };
  await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.held", title: `${fmt(h.amount, h.currency)} is held for ${h.code}`, body: after.payer, href: `/jobs/${h.code}`, eventId: ev.id }, { except: self });
  const payee = h.payee_company_id ?? h.holder_company_id;
  if (payee) await notifyCompany(tx, payee, { category: "money", kind: "hold.held", title: `${h.code} is funded: ${fmt(h.amount, h.currency)} held`, body: after.payee, href: `/jobs/${h.code}`, eventId: ev.id });
  if (confirmed) await releaseIntent(tx, h.id, emit);
  return { ...h, already: false, released: confirmed, frozen: disputed };
}

export const fundHold = defineAct({
  name: "money.fundHold",
  input: HoldIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    // read without a lock first: the rail (a network call) is never made while the job or hold row is locked (24 L-15)
    const seen = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code", "jobs.state as job_state"]).where("holds.id", "=", input.holdId).executeTakeFirst();
    if (!seen) throw new Refused("No such hold.", "not-found");
    may(actor, "job.poster", { companyId: seen.payer_company_id });
    if (seen.state !== "pending") throw new Refused(seen.state === "held" ? "It is already funded." : `That hold is ${seen.state}.`, "not-pending");
    await payerChecked(tx, actor.personId);
    if (seen.rail === "usdc" && escrow()) throw new Refused("This job is paid into the escrow from your own wallet: use Fund from wallet.", "use-wallet"); // ADR-016
    // paying in after both sides confirmed is still owed to the holder: it is taken, and released the moment it is in (27 M-1)
    const late = seen.job_state === "confirmed" ? " Both sides already confirmed the work, so it goes to the holder as soon as it is in." : seen.job_state === "disputed" ? " The job is disputed, so it stays frozen until an operator decides." : "";
    const port = rail(seen.rail);
    // a checkout still open for this amount is handed out again, never a second one beside it that could be paid too (24 L-3)
    if (seen.rail_ref && port.checkout) {
      const open = await port.checkout(seen.rail_ref).catch(() => null);
      if (open?.open && open.href && open.amount === BigInt(seen.amount)) return did("Taking you to the payment page you opened before.", { href: open.href });
    }
    // the same press twice (a double click, two tabs) makes one session: the key names the hold, its amount and the checkout it replaces
    const key = `checkout:${seen.id}:${seen.amount}:${seen.rail_ref ?? "new"}:${sha256(actor.email).slice(0, 8)}`;
    const r = await port.createHold(railHold(seen, seen.code), { returnUrl: `${env().APP_URL}/money`, payerEmail: actor.email, idempotencyKey: key });
    // then job, then hold, the order every job act locks them in (24 L-15); what was read above is checked again under the lock
    await lockJobOfHold(tx, seen.id);
    const h = await tx.selectFrom("holds").selectAll().where("id", "=", seen.id).forUpdate().executeTakeFirst();
    if (!h || h.state !== "pending") throw new Refused(h?.state === "held" ? "It is already funded." : `That hold is ${h?.state ?? "gone"}.`, "not-pending");
    if (BigInt(h.amount) !== BigInt(seen.amount) || h.currency !== seen.currency) throw new Refused("The price changed while the payment page was being made. Press Fund again for the new amount.", "price-changed");
    if (r.status === "redirect" && h.rail_ref !== seen.rail_ref && h.rail_ref !== r.ref) throw new Refused("A payment page for this hold was opened a moment ago, in another tab or by a colleague. Press Fund again to go to that one.", "checkout-open");
    if (r.status === "redirect") {
      await tx.updateTable("holds").set({ rail_ref: r.ref }).where("id", "=", h.id).execute();
      await emit({ name: "hold.checkout_opened", subjectType: "hold", subjectId: h.id, data: { rail: h.rail, ref: r.ref } });
      return did("Taking you to the payment page.", { href: r.href });
    }
    if (r.status === "needs_operator") {
      if (r.ref && r.ref !== h.rail_ref) await tx.updateTable("holds").set({ rail_ref: r.ref }).where("id", "=", h.id).execute();
      await emit({ name: "hold.instructions_given", subjectType: "hold", subjectId: h.id, data: { rail: h.rail, ref: r.ref ?? null } });
      // a bank transfer needs an account to pay into, not only a reference (QA row 37): the operator publishes it on /ops/settings
      const bank = h.rail === "manual" ? await platformText("bank_details", tx) : null;
      const usdc = h.rail === "usdc" ? env().USDC_TREASURY_ADDRESS || await platformText("usdc_address", tx) : null;
      const where = h.rail === "manual" ? (bank ? ` Pay into: ${bank}.` : " The account to pay into has not been published yet; ask support for it, quoting the reference.")
        : h.rail === "usdc" ? (usdc ? ` Send to: ${usdc}.` : " The address to send to has not been published yet; ask support for it, quoting the memo.") : "";
      return did(`${r.says}${where} Once confirmed, the money shows as held.${late}`, { href: "/money", shows: { reference: r.ref ?? null, bank, usdc } });
    }
    const m = await markHeld(tx, h.id, r.ref, emit, actor.personId);
    return did(m.released ? "Funded. Both sides had already confirmed the work, so it is released to the holder." : m.frozen ? "Funded and held. The job is disputed, so it stays frozen until an operator decides." : "Funded and held.", { href: "/money" });
  },
});

/** The payer says the transfer is on its way. A claim, never money: the hold stays pending, and only an operator's receipt holds it. It is
 *  what tells "not sent yet" from "sent, not arrived" on Money, the job and the operator's queue. Saying it twice changes nothing. */
export const markSent = defineAct({
  name: "money.markSent",
  input: HoldIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    await lockJobOfHold(tx, input.holdId);
    const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code"]).where("holds.id", "=", input.holdId).forUpdate("holds").executeTakeFirst();
    if (!h) throw new Refused("No such hold.", "not-found");
    may(actor, "job.poster", { companyId: h.payer_company_id });
    if (h.state !== "pending") throw new Refused(h.state === "held" ? "It already arrived and is held." : `That hold is ${h.state}.`, "not-pending");
    if (h.rail !== "manual" && h.rail !== "usdc") throw new Refused("A card payment is seen as it is made; there is nothing to say.", "not-transfer");
    if (h.rail === "usdc" && escrow()) throw new Refused("This job is paid into the escrow from your own wallet, and the chain shows when it lands: use Fund from wallet.", "use-wallet"); // ADR-016
    if (!h.rail_ref) throw new Refused("Get the payment details first: the transfer has to carry its reference.", "no-reference");
    if (h.payer_sent_at) return did("Already noted. An operator confirms when it arrives.", { href: "/money" });
    await tx.updateTable("holds").set({ payer_sent_at: new Date() }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "hold.payer_sent", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: h.amount.toString(), currency: h.currency, rail: h.rail, railRef: h.rail_ref } });
    const payee = h.payee_company_id;
    if (payee) await notifyCompany(tx, payee, { category: "money", kind: "hold.payer_sent", title: `${h.code}: the payer says ${fmt(h.amount, h.currency)} is on its way`, body: "Nothing is held until an operator sees it arrive; you are told when it is.", href: `/jobs/${h.code}`, eventId: ev.id });
    return did(`Noted. An operator looks for ${h.rail_ref} and confirms when it arrives; then the money shows as held.`, { href: "/money" });
  },
});

/** Taken back: the payer had not sent it after all (a press too early, or the wrong job). Only while nothing arrived; the holder, told it was
 *  on its way, is told it is not, so nobody counts on money that is not coming. */
export const unmarkSent = defineAct({
  name: "money.unmarkSent",
  input: HoldIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    await lockJobOfHold(tx, input.holdId);
    const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code"]).where("holds.id", "=", input.holdId).forUpdate("holds").executeTakeFirst();
    if (!h) throw new Refused("No such hold.", "not-found");
    may(actor, "job.poster", { companyId: h.payer_company_id });
    if (h.state !== "pending") throw new Refused(h.state === "held" ? "It already arrived and is held; there is nothing to take back." : `That hold is ${h.state}.`, "not-pending");
    if (!h.payer_sent_at) return did("It was not marked as sent; nothing changed.", { href: "/money" });
    await tx.updateTable("holds").set({ payer_sent_at: null }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "hold.payer_unsent", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code } });
    if (h.payee_company_id) await notifyCompany(tx, h.payee_company_id, { category: "money", kind: "hold.payer_unsent", title: `${h.code}: the payer has not sent ${fmt(h.amount, h.currency)} yet after all`, body: "They took back saying it was sent. Nothing is held; you are told when it arrives.", href: `/jobs/${h.code}`, eventId: ev.id });
    return did("Taken back: it shows as not sent yet. Say it is sent once the transfer has gone.", { href: "/money" });
  },
});

/** A transfer the payer said was sent, on a job that ended before it arrived (the hold was cancelled). It arrived: the operator records it as
 *  paid in, and it is owed straight back (held → refunded), so it lands in Refunds to send. Never released to anybody. */
export const receiveLate = defineAct({
  name: "money.receiveLate",
  input: RecordRefInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    await lockJobOfHold(tx, input.holdId);
    const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code"]).where("holds.id", "=", input.holdId).forUpdate("holds").executeTakeFirst();
    if (!h) throw new Refused("No such hold.", "not-found");
    if (h.state !== "cancelled" || !h.payer_sent_at) throw new Refused(`That hold is ${h.state}${h.payer_sent_at ? "" : " and nobody said it was sent"}; this is only for a transfer that arrived after its job ended.`, "not-late");
    await tx.updateTable("holds").set({ state: "held", held_at: new Date(), rail_ref: input.reference }).where("id", "=", h.id).execute();
    await book(tx, `fund:${h.id}`, h.currency, [
      { account: ACCOUNT.custody(h.rail), amount: BigInt(h.amount), kind: "hold" },
      { account: ACCOUNT.external(h.rail), amount: -BigInt(h.amount), kind: "hold" },
    ], { jobId: h.job_id, holdId: h.id });
    await emit({ name: "hold.arrived_late", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: h.amount.toString(), currency: h.currency, railRef: input.reference } });
    await refundIntent(tx, h.id, emit, "arrived after the job ended; sent back to the payer");
    await audit(tx, actor, "money.receiveLate", "hold", h.id, input.reference, { amount: h.amount.toString(), currency: h.currency });
    await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.arrived_late", title: `${fmt(h.amount, h.currency)} for ${h.code} arrived after the job ended`, body: "It is being sent back to you; you are told when it has gone.", href: `/jobs/${h.code}` });
    return did(`${h.code}: recorded as arrived and owed back to the payer; it is now under Refunds to send.`, { href: "/ops/money#refunds" });
  },
});

/** The same, when nothing arrived: the claim is cleared, the payer is told to reach support if they did send it. */
export const dismissLate = defineAct({
  name: "money.dismissLate",
  input: HoldIdInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    await lockJobOfHold(tx, input.holdId);
    const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code"]).where("holds.id", "=", input.holdId).forUpdate("holds").executeTakeFirst();
    if (!h) throw new Refused("No such hold.", "not-found");
    if (h.state !== "cancelled" || !h.payer_sent_at) throw new Refused("There is no late transfer to clear on that hold.", "not-late");
    await tx.updateTable("holds").set({ payer_sent_at: null }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "hold.late_dismissed", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code } });
    await audit(tx, actor, "money.dismissLate", "hold", h.id, null, { amount: h.amount.toString(), currency: h.currency });
    await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.late_dismissed", title: `No transfer for ${h.code} arrived`, body: `Pantara found no ${fmt(h.amount, h.currency)} quoting ${h.rail_ref ?? "its reference"}. If you did send it, reach a person from the foot of any page with your bank's confirmation.`, href: `/jobs/${h.code}`, eventId: ev.id });
    return did(`${h.code}: cleared; the payer is told nothing arrived.`, { href: "/ops/money" });
  },
});

export const confirmReceipt = defineAct({
  name: "money.confirmReceipt",
  input: RecordRefInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const h = await markHeld(tx, input.holdId, input.reference, emit);
    if (h.already) return did(`${h.code}: that payment is already recorded with reference ${input.reference}; nothing changed.`, { href: "/ops/money" }); // a second operator's press: no second audit row (24 L-21)
    await audit(tx, actor, "money.confirmReceipt", "hold", h.id, input.reference, { amount: h.amount.toString(), currency: h.currency });
    return did(`${fmt(h.amount, h.currency)} recorded as held for ${h.code}.${h.released ? " Both sides had already confirmed the work, so it is released to the holder; confirm the release under Releases." : h.frozen ? " The job is disputed, so it is frozen for your decision." : ""}`, { href: "/ops/money" });
  },
});

export const StrayRefundInput = z.object({ ref: z.string().trim().regex(/^[A-Za-z0-9_:-]{3,120}$/, "Write the payment's reference as it shows."), reference: z.string().trim().min(2).max(200) });
/** A payment that came for nothing and was returned by a person (Stripe refused, or no payment intent): recorded so the payer reads it
 *  as returned (QA 15 Dec R-5). Once per payment. */
export const recordStrayRefund = defineAct({
  name: "money.recordStrayRefund",
  input: StrayRefundInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    await sql`select pg_advisory_xact_lock(hashtext(${`stray:${input.ref}`}))`.execute(tx);
    const came = await tx.selectFrom("events").select(["subject_type", "subject_id", "data"]).where("name", "=", "payment.unmatched").where(sql<boolean>`data->>'ref' = ${input.ref}`).orderBy("at", "desc").executeTakeFirst();
    if (!came) throw new Refused(`No payment ${input.ref} waits to be returned.`, "not-found");
    const done = await tx.selectFrom("events").select("data").where("name", "=", "payment.refunded").where("subject_id", "=", came.subject_id).where(sql<boolean>`data->>'ref' = ${input.ref}`).executeTakeFirst();
    const was = done?.data as { refundRef?: string; byHand?: boolean } | undefined;
    if (was && !was.byHand) throw new Refused(`${input.ref} was returned automatically (${was.refundRef ?? ""}); nothing to record.`, "already-returned"); // QA 15 Dec round 6
    if (was) return did(`${input.ref} is already recorded as returned (${was.refundRef ?? ""}); nothing changed.`, { href: "/ops/money#strays" });
    const d = came.data as { paidMinor?: string | null; currency?: string | null };
    const ev = await emit({ name: "payment.refunded", subjectType: came.subject_type, subjectId: came.subject_id, data: { ref: input.ref, refundRef: input.reference, byHand: true } });
    await audit(tx, actor, "money.recordStrayRefund", came.subject_type, came.subject_id, input.reference, { ref: input.ref });
    const payer = came.subject_type === "hold" ? await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.payer_company_id as company", "jobs.code as what"]).where("holds.id", "=", came.subject_id).executeTakeFirst()
      : came.subject_type === "subscription" ? await tx.selectFrom("subscriptions").select(["company_id as company", sql<string>`'your plan'`.as("what")]).where("id", "=", came.subject_id).executeTakeFirst()
      : came.subject_type === "investor_subscription" ? await tx.selectFrom("investor_subscriptions").select(["company_id as company", sql<string>`'your investor plan'`.as("what")]).where("id", "=", came.subject_id).executeTakeFirst() : undefined;
    const amount = d.paidMinor && d.currency ? fmt(BigInt(d.paidMinor), d.currency) : "A payment";
    if (payer) await notifyCompany(tx, payer.company, { category: "money", kind: "payment.refunded", title: `${amount} paid for ${payer.what} was returned to you`, body: `An operator at Pantara returned it, reference ${input.reference}.`, href: came.subject_type === "hold" ? `/jobs/${payer.what}` : came.subject_type === "investor_subscription" ? "/premium?for=investor" : "/premium", eventId: ev.id });
    return did(`${amount} recorded as returned for ${input.ref}.`, { href: "/ops/money#strays" });
  },
});
