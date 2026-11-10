// jobs: the raise fee charged when a capital job posts (Capital Tab). Called by writeJob, inside the posting act's transaction.
import { sql } from "kysely";
import type { Tx } from "@/core/db/client";
import { uuidv7, nextSequence } from "@/core/ids";
import { fmt } from "@/core/money";
import { planFor } from "@/core/plans";
import { notifyCompany } from "@/core/notify";
import { RAISE_FEE, HOUSE_FREE_RAISES } from "../raise-fee";
import { dueFrom } from "@/modules/money/owed";

/** Whether the company's next raise is free, and how many free ones it has left: read for the page before posting. */
export async function nextRaise(q: Tx, companyId: string): Promise<{ free: boolean; freeLeft: number; fee: bigint; currency: string }> {
  const plan = await planFor(q, companyId);
  const used = Number((await q.selectFrom("capital_raises").select((eb) => eb.fn.countAll<string>().as("n")).where("company_id", "=", companyId).where("free", "=", true).executeTakeFirstOrThrow()).n);
  const freeLeft = plan.code === "house" ? Math.max(0, HOUSE_FREE_RAISES - used) : 0;
  return { free: freeLeft > 0, freeLeft, fee: freeLeft > 0 ? 0n : RAISE_FEE.minor, currency: RAISE_FEE.currency };
}

/** Records the raise a capital job just posted as, and issues Pantara's invoice for its fee unless it is one of House's free ones. Under the
 *  company's lock, so two raises posted at once cannot both take the last free one. */
export async function chargeRaise(tx: Tx, companyId: string, job: { id: string; code: string; title: string }) {
  await sql`select pg_advisory_xact_lock(hashtext(${`raise:${companyId}`}))`.execute(tx);
  const plan = await planFor(tx, companyId);
  const next = await nextRaise(tx, companyId);
  let number: string | null = null; let invoiceId: string | null = null;
  if (!next.free) {
    const year = new Date().getUTCFullYear();
    number = `INV-R-${year}-${String(await nextSequence(tx, `invoices-raise:${year}`)).padStart(5, "0")}`;
    invoiceId = uuidv7();
    // owed from posting: there is no card rail yet, so an operator records it paid like any other manual payment (DEVIATIONS 2026-11-09)
    await tx.insertInto("invoices").values({ id: invoiceId, number, kind: "raise", job_id: job.id, hold_id: null, from_company_id: null, to_company_id: companyId, amount: RAISE_FEE.minor, fee_minor: RAISE_FEE.minor, currency: RAISE_FEE.currency, state: "issued", issued_at: new Date(), due_at: dueFrom(new Date()) }).execute();
  }
  await tx.insertInto("capital_raises").values({ id: uuidv7(), company_id: companyId, job_id: job.id, plan_code: plan.code, fee_minor: next.fee, currency: next.currency, free: next.free, invoice_id: invoiceId }).execute();
  await notifyCompany(tx, companyId, next.free
    ? { category: "money", kind: "raise.posted", title: `${job.code} is posted as one of House's free raises`, body: `${next.freeLeft - 1} free raise${next.freeLeft - 1 === 1 ? "" : "s"} left; after that a raise costs ${fmt(RAISE_FEE.minor, RAISE_FEE.currency)}.`, href: `/jobs/${job.code}` }
    : { category: "money", kind: "raise.posted", title: `${job.code} is posted: the ${fmt(RAISE_FEE.minor, RAISE_FEE.currency)} raise fee is due`, body: `Invoice ${number} is on your Money page. The fee is flat and never refunded on the outcome; investors' money never passes through Pantara.`, href: `/money/invoices/${number}` });
  return { free: next.free, fee: next.fee, invoiceNumber: number };
}
