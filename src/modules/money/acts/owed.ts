// money.recordOwedPaid / money.voidOwed — an operator records a company's transfer for what it owes Pantara (the fee on a job paid outside,
// a raise fee), or voids the invoice with the reason. Neither touches a hold: there is none (money/owed.ts).
import { overdueOwed } from "../owed";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notifyCompany } from "@/core/notify";
import { fmt } from "@/core/money";
import type { Tx } from "@/core/db/client";
import { sql } from "kysely";
import { uuidv7, nextSequence } from "@/core/ids";
import { takeRate } from "@/core/money";
import { dueFrom, OWED_DAYS } from "../owed";

/** The fee on a job paid outside Pantara, invoiced to the poster when the job is taken (the moment a hold would ask for its money). Once per
 *  job; a raise pays its own flat fee instead, and a job with no price owes nothing. */
export async function chargeOutsideFee(tx: Tx, jobId: string): Promise<void> {
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "price", "currency", "field_id", "payment_terms"]).where("id", "=", jobId).executeTakeFirstOrThrow();
  if ((job.payment_terms as { hold?: string }).hold !== "none" || job.field_id === "CP" || BigInt(job.price) <= 0n) return;
  await sql`select pg_advisory_xact_lock(hashtext(${`owed:${job.id}`}))`.execute(tx);
  const had = await tx.selectFrom("invoices").select("id").where("job_id", "=", job.id).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "<>", "void").executeTakeFirst();
  if (had) return; // one fee per job: a second acceptance event never bills twice
  const fee = takeRate(BigInt(job.price));
  const now = new Date(); const year = now.getUTCFullYear();
  const number = `INV-F-${year}-${String(await nextSequence(tx, `invoices-fee:${year}`)).padStart(5, "0")}`;
  const due = dueFrom(now);
  await tx.insertInto("invoices").values({ id: uuidv7(), number, kind: "fee", job_id: job.id, hold_id: null, from_company_id: null, to_company_id: job.company_id, amount: fee, fee_minor: fee, currency: job.currency, state: "issued", issued_at: now, due_at: due }).execute();
  await notifyCompany(tx, job.company_id, { category: "money", kind: "invoice.owed", title: `Pantara's fee for ${job.code}: ${fmt(fee, job.currency)}`,
    body: `${job.code} is paid outside Pantara, so its fee is invoiced to you: pay by bank transfer quoting ${number} within ${OWED_DAYS} days. The worker keeps the whole price.`, href: "/money#owed" });
}

/** The fee goes when the work never happens (Take-Rate §5.10: "worker cancels or fails: everything goes back, fee included"). Unpaid only;
 *  a paid one an operator refunds by hand. */
export async function voidOutsideFee(tx: Tx, jobId: string, reason: string): Promise<void> {
  await tx.updateTable("invoices").set({ state: "void", void_reason: reason.slice(0, 500) }).where("job_id", "=", jobId).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "=", "issued").execute();
}

export const OwedPaidInput = z.object({ invoiceId: z.string().uuid(), reference: z.string().trim().min(2).max(200) });
export const OwedVoidInput = z.object({ invoiceId: z.string().uuid(), reason: z.string().trim().min(3).max(500) });

async function owedInvoice(tx: Tx, id: string) {
  const inv = await tx.selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").select(["i.id", "i.number", "i.state", "i.amount", "i.currency", "i.to_company_id", "i.hold_id", "i.due_at", "j.code"])
    .where("i.id", "=", id).forUpdate("i").executeTakeFirst();
  if (!inv || inv.hold_id) throw new Refused("No such invoice owed to Pantara.", "not-found");
  return inv;
}

export const recordOwedPaid = defineAct({
  name: "money.recordOwedPaid",
  input: OwedPaidInput,
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const inv = await owedInvoice(tx, input.invoiceId);
    if (inv.state === "paid") return did(`${inv.number} is already recorded paid; nothing changed.`, { href: "/ops/money#owed" });
    if (inv.state !== "issued") throw new Refused(`${inv.number} is ${inv.state}, not owed.`, "not-owed");
    await tx.updateTable("invoices").set({ state: "paid", paid_at: new Date(), paid_ref: input.reference }).where("id", "=", inv.id).execute();
    await audit(tx, actor, "money.recordOwedPaid", "invoice", inv.id, input.reference, { amount: inv.amount.toString(), currency: inv.currency });
    // nothing else overdue: the account's work acts are open again, and the company is told so (Take-Rate §5.5)
    const still = await overdueOwed(tx, inv.to_company_id);
    await notifyCompany(tx, inv.to_company_id, { category: "money", kind: "invoice.paid", title: `${inv.number} paid: thank you`, body: `${fmt(BigInt(inv.amount), inv.currency)} for ${inv.code} arrived.${inv.due_at && inv.due_at < new Date() && !still ? " Posting and taking work are open again." : ""}`, href: "/money#owed" });
    return did(`${inv.number}: ${fmt(BigInt(inv.amount), inv.currency)} recorded paid.`, { href: "/ops/money#owed" });
  },
});

export const voidOwed = defineAct({
  name: "money.voidOwed",
  input: OwedVoidInput,
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const inv = await owedInvoice(tx, input.invoiceId);
    if (inv.state !== "issued") throw new Refused(`${inv.number} is ${inv.state}; only an unpaid invoice is voided.`, "not-owed");
    await tx.updateTable("invoices").set({ state: "void", void_reason: input.reason }).where("id", "=", inv.id).execute();
    await audit(tx, actor, "money.voidOwed", "invoice", inv.id, input.reason, { amount: inv.amount.toString(), currency: inv.currency });
    await notifyCompany(tx, inv.to_company_id, { category: "money", kind: "invoice.void", title: `${inv.number} cancelled`, body: `You owe nothing for ${inv.code}: ${input.reason}`, href: "/money#owed" });
    return did(`${inv.number} voided.`, { href: "/ops/money#owed" });
  },
});
