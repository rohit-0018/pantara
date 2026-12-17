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
import { afterCommit } from "@/core/db/client";
import { recordFault } from "@/core/faults";
import { uuidv7, nextSequence } from "@/core/ids";
import { takeRate } from "@/core/money";
import { dueFrom, OWED_DAYS, REISSUED } from "../owed";

/** The fee on a job paid outside Pantara, invoiced to the poster when the job is taken (the moment a hold would ask for its money). Once per
 *  job; a raise pays its own flat fee instead, and a job with no price owes nothing. */
export async function chargeOutsideFee(tx: Tx, jobId: string, again?: { due: Date; replaces: string }): Promise<void> {
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "price", "currency", "field_id", "payment_terms"]).where("id", "=", jobId).executeTakeFirstOrThrow();
  if ((job.payment_terms as { hold?: string }).hold !== "none" || job.field_id === "CP" || BigInt(job.price) <= 0n) return;
  await sql`select pg_advisory_xact_lock(hashtext(${`owed:${job.id}`}))`.execute(tx);
  const had = await tx.selectFrom("invoices").select("id").where("job_id", "=", job.id).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "<>", "void").executeTakeFirst();
  if (had) return; // one fee per job: a second acceptance event never bills twice
  const fee = takeRate(BigInt(job.price));
  const now = new Date(); const year = now.getUTCFullYear();
  const number = `INV-F-${year}-${String(await nextSequence(tx, `invoices-fee:${year}`)).padStart(5, "0")}`;
  const due = again ? again.due : dueFrom(now); // QA 15 Dec R-24: issued again, an overdue fee stays overdue
  await tx.insertInto("invoices").values({ id: uuidv7(), number, kind: "fee", job_id: job.id, hold_id: null, from_company_id: null, to_company_id: job.company_id, amount: fee, fee_minor: fee, currency: job.currency, state: "issued", issued_at: now, due_at: due }).execute();
  await notifyCompany(tx, job.company_id, { category: "money", kind: "invoice.owed", title: `Pantara's fee for ${job.code}: ${fmt(fee, job.currency)}`,
    body: `${again ? `It replaces ${again.replaces}, worked out again on the price both sides agreed. ` : ""}${job.code} is paid outside Pantara, so its fee is invoiced to you: pay by bank transfer quoting ${number} ${!again ? `within ${OWED_DAYS} days` : due < now ? `now: it was due ${due.toISOString().slice(0, 10)} and is overdue` : `by ${due.toISOString().slice(0, 10)}`}. The worker keeps the whole price.`, href: "/money#owed" });
}

/** A price both sides agreed after it was taken: an unpaid fee is issued again on the new price, keeping its due date unless that has passed;
 *  a paid one is raised for an operator and the poster told (QA 15 Dec Q15-3). */
export async function repriceOutsideFee(tx: Tx, jobId: string, changeId: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtext(${`owed:${jobId}`}))`.execute(tx);
  const job = await tx.selectFrom("jobs").select(["code", "company_id", "price", "currency"]).where("id", "=", jobId).executeTakeFirstOrThrow();
  const inv = await tx.selectFrom("invoices").select(["id", "number", "amount", "state", "due_at"]).where("job_id", "=", jobId).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "<>", "void").forUpdate().executeTakeFirst();
  const fee = takeRate(BigInt(job.price));
  if (!inv || BigInt(inv.amount) === fee) return;
  if (inv.state === "paid") {
    afterCommit(tx, async () => { await recordFault({ route: "money.outsideFeeReprice", message: `${job.code}: outside fee ${inv.number} was paid at ${fmt(BigInt(inv.amount), job.currency)}; the agreed price of ${fmt(BigInt(job.price), job.currency)} (change ${changeId}) makes it ${fmt(fee, job.currency)}; settle the difference by hand` }); });
    const title = `Pantara's fee for ${job.code} is now ${fmt(fee, job.currency)}`;
    const said = await tx.selectFrom("notifications").select("title").where("company_id", "=", job.company_id).where("kind", "=", "invoice.owed").where("title", "like", `Pantara's fee for ${job.code} %`).orderBy("created_at", "desc").executeTakeFirst();
    if (said?.title !== title) await notifyCompany(tx, job.company_id, { category: "money", kind: "invoice.owed", title, body: `You paid ${inv.number} (${fmt(BigInt(inv.amount), job.currency)}) before the price both sides agreed changed it. An operator at Pantara settles the difference with you.`, href: "/money#owed" });
    return;
  }
  if (inv.state !== "issued") return;
  const voided = await tx.updateTable("invoices").set({ state: "void", void_reason: REISSUED }).where("id", "=", inv.id).where("state", "=", "issued").executeTakeFirst();
  if (voided.numUpdatedRows !== 1n) return; // QA 15 Dec R-20: recorded paid meanwhile
  await chargeOutsideFee(tx, jobId, { due: inv.due_at ?? dueFrom(new Date()), replaces: inv.number });
  if (!(await tx.selectFrom("invoices").select("id").where("job_id", "=", jobId).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "<>", "void").executeTakeFirst()))
    await notifyCompany(tx, job.company_id, { category: "money", kind: "invoice.void", title: `Pantara's fee for ${job.code} is cancelled`, body: `${inv.number} is void; ${BigInt(job.price) <= 0n ? "the agreed price leaves no fee" : "the job no longer owes a fee for work paid outside Pantara"}.`, href: "/money#owed" });
}

/** The fee goes when the work never happens (Take-Rate §5.10: "worker cancels or fails: everything goes back, fee included"). Unpaid only;
 *  a paid one an operator refunds by hand. */
export async function voidOutsideFee(tx: Tx, jobId: string, reason: string): Promise<void> {
  await tx.updateTable("invoices").set({ state: "void", void_reason: reason.slice(0, 500) }).where("job_id", "=", jobId).where("kind", "=", "fee").where("hold_id", "is", null).where("state", "=", "issued").execute();
}

export const OwedPaidInput = z.object({ invoiceId: z.string().uuid(), reference: z.string().trim().min(2).max(200),
  /** what the transfer brought, in minor units: a transfer quoting an older, smaller invoice must not settle a bigger one (QA 15 Dec R-1) */
  amount: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/, "amount: write a number with up to two decimals")]).transform((v) => BigInt(v)).refine((v) => v > 0n, "Write the amount the transfer brought.") });
export const OwedVoidInput = z.object({ invoiceId: z.string().uuid(), reason: z.string().trim().min(3).max(500) });

/** The `owed:<job>` lock a reprice takes, taken before the invoice row (the same order everywhere). */
async function lockOwed(tx: Tx, invoiceId: string) {
  const inv = await tx.selectFrom("invoices").select("job_id").where("id", "=", invoiceId).executeTakeFirst();
  if (inv?.job_id) await sql`select pg_advisory_xact_lock(hashtext(${`owed:${inv.job_id}`}))`.execute(tx);
}

async function owedInvoice(tx: Tx, id: string) {
  const inv = await tx.selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").select(["i.id", "i.number", "i.state", "i.amount", "i.currency", "i.to_company_id", "i.hold_id", "i.due_at", "i.job_id", "i.void_reason", "j.code"])
    .where("i.id", "=", id).forUpdate("i").executeTakeFirst();
  if (!inv || inv.hold_id) throw new Refused("No such invoice owed to Pantara.", "not-found");
  return inv;
}

export const recordOwedPaid = defineAct({
  name: "money.recordOwedPaid",
  input: OwedPaidInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    await lockOwed(tx, input.invoiceId); // QA 15 Dec R-20: one at a time with a reprice
    const quoted = await owedInvoice(tx, input.invoiceId);
    // QA 15 Dec Q15-3: a transfer quoting a fee invoice issued again is paid against the one that replaced it
    const inv = quoted.state !== "void" ? quoted : await tx.selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").select(["i.id", "i.number", "i.state", "i.amount", "i.currency", "i.to_company_id", "i.hold_id", "i.due_at", "i.job_id", "i.void_reason", "j.code"])
      .where("i.job_id", "=", quoted.job_id).where("i.kind", "=", "fee").where("i.hold_id", "is", null).where("i.state", "<>", "void").forUpdate("i").executeTakeFirst();
    if (!inv || (quoted.state === "void" && quoted.void_reason !== REISSUED)) {
      const why = quoted.void_reason === REISSUED ? "the price both sides agreed leaves no fee" : quoted.void_reason;
      throw new Refused(`${quoted.number} was cancelled${why ? ` (${why})` : ""} and nothing replaced it, so nothing is owed on it. If money arrived for it, return it to the company.`, "not-owed");
    }
    const owed = BigInt(inv.amount), got = input.amount, money = (v: bigint) => fmt(v, inv.currency);
    const via = inv.id === quoted.id ? "" : `${quoted.number} was replaced by ${inv.number} (${money(owed)}). `;
    if (inv.state === "paid") {
      if (via) await recordFault({ route: "money.recordOwedPaid", message: `${money(got)} quoting ${quoted.number} arrived after its replacement ${inv.number} was already paid (${inv.code}): it may be a duplicate payment; return it to the company`, once: `${money(got)} quoting ${quoted.number} arrived after` });
      return did(`${via}${inv.number} is already recorded paid; nothing changed.${via ? ` This transfer may be a second payment: return ${money(got)} to the company.` : ""}`, { href: "/ops/money#owed" });
    }
    if (inv.state !== "issued") throw new Refused(`${inv.number} is ${inv.state}, not owed.`, "not-owed");
    if (got < owed) {
      await recordFault({ route: "money.recordOwedPaid", message: `${money(got)} quoting ${quoted.number} arrived for ${inv.number} (${inv.code}), which asks ${money(owed)}: ${money(owed - got)} short; not recorded paid`, once: `${money(got)} quoting ${quoted.number} arrived for ${inv.number}` }); // QA 15 Dec round 6: once per invoice and amount
      throw new Refused(`${via}${money(got)} arrived but ${inv.number} asks ${money(owed)}: ${money(owed - got)} is still owed. Nothing is recorded paid; ask the company for the rest, then record the whole amount.`, "short");
    }
    await tx.updateTable("invoices").set({ state: "paid", paid_at: new Date(), paid_ref: via ? `${input.reference} (quoting ${quoted.number})` : input.reference }).where("id", "=", inv.id).execute();
    await audit(tx, actor, "money.recordOwedPaid", "invoice", inv.id, input.reference, { amount: inv.amount.toString(), received: got.toString(), currency: inv.currency, quoted: quoted.number });
    await emit({ name: "invoice.paid", subjectType: "invoice", subjectId: inv.id, data: { toCompanyId: inv.to_company_id, number: inv.number } }); // an unpaid invoice stops taking points off (Checklist 70)
    if (got > owed) afterCommit(tx, async () => { await recordFault({ route: "money.recordOwedPaid", message: `${money(got)} quoting ${quoted.number} arrived for ${inv.number} (${inv.code}), which asks ${money(owed)}: return the ${money(got - owed)} paid over` }); });
    // nothing else overdue: the account's work acts are open again, and the company is told so (Take-Rate §5.5)
    const still = await overdueOwed(tx, inv.to_company_id);
    await notifyCompany(tx, inv.to_company_id, { category: "money", kind: "invoice.paid", title: `${inv.number} paid: thank you`, body: `${fmt(BigInt(inv.amount), inv.currency)} for ${inv.code} arrived.${inv.due_at && inv.due_at < new Date() && !still ? " Posting and taking work are open again." : ""}`, href: "/money#owed" });
    return did(`${via}${inv.number}: ${money(owed)} recorded paid.${got > owed ? ` ${money(got - owed)} more arrived than it asks: return it to the company.` : ""}`, { href: "/ops/money#owed" });
  },
});

export const voidOwed = defineAct({
  name: "money.voidOwed",
  input: OwedVoidInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    await lockOwed(tx, input.invoiceId); // QA 15 Dec R-20: a reprice never issues again over an operator's void
    const inv = await owedInvoice(tx, input.invoiceId);
    if (inv.state !== "issued") throw new Refused(`${inv.number} is ${inv.state}; only an unpaid invoice is voided.`, "not-owed");
    await tx.updateTable("invoices").set({ state: "void", void_reason: input.reason }).where("id", "=", inv.id).execute();
    await audit(tx, actor, "money.voidOwed", "invoice", inv.id, input.reason, { amount: inv.amount.toString(), currency: inv.currency });
    await emit({ name: "invoice.voided", subjectType: "invoice", subjectId: inv.id, data: { toCompanyId: inv.to_company_id, number: inv.number } });
    await notifyCompany(tx, inv.to_company_id, { category: "money", kind: "invoice.void", title: `${inv.number} cancelled`, body: `You owe nothing for ${inv.code}: ${input.reason}`, href: "/money#owed" });
    return did(`${inv.number} voided.`, { href: "/ops/money#owed" });
  },
});
