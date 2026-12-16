// What a company owes Pantara itself, outside any hold (Take-Rate §5.8; Capital Tab): the fee on a job paid outside Pantara, and the flat
// raise fee. Each is an invoice issued to the company, due 14 days later, recorded paid by an operator when the transfer arrives. An
// overdue one pauses the account's work acts (posting, taking, offering, approving, accepting an invitation) until it is paid, so the fee
// cannot be skipped by choosing "paid outside" (Take-Rate §5.5). Paying in, delivering and being paid are never paused.
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { db } from "@/core/db/client";
import { Refused } from "@/core/errors";
import { fmt } from "@/core/money";

export const OWED_DAYS = 14;
/** The void reason of a fee invoice issued again on a new agreed price: a transfer quoting it is paid against its replacement (QA 15 Dec Q15-3). */
export const REISSUED = "the price both sides agreed changed; issued again on the new price";
const DAY = 86400_000;
export const dueFrom = (issued: Date) => new Date(issued.getTime() + OWED_DAYS * DAY);

/** The company's first invoice to Pantara past its due date: posting waits on it. */
export async function overdueOwed(q: Kysely<DB>, companyId: string) {
  return q.selectFrom("invoices").select(["number", "amount", "currency", "due_at"]).where("to_company_id", "=", companyId).where("state", "=", "issued").where("hold_id", "is", null)
    .where("due_at", "<", new Date()).orderBy("due_at").executeTakeFirst();
}

/** Refuses `doing` while an invoice to Pantara is overdue, saying which, how much and how it opens again (Take-Rate §5.5). */
export async function refuseWhileOwed(q: Kysely<DB>, companyId: string, doing: string): Promise<void> {
  const late = await overdueOwed(q, companyId);
  if (late) throw new Refused(`Pay ${late.number} (${fmt(BigInt(late.amount), late.currency)}, Pantara's fee) first: it was due ${late.due_at!.toISOString().slice(0, 10)}. ${doing} opens again once it is recorded paid.`, "fee-overdue", { href: "/money#owed" });
}

export type Owed = { id: string; number: string; kind: string; amount: bigint; currency: string; due_at: Date | null; code: string; title: string; overdue: boolean };
/** What the company owes Pantara, soonest due first, for Money's "Owed to Pantara". */
export async function owedOf(companyId: string): Promise<Owed[]> {
  const rows = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").select(["i.id", "i.number", "i.kind", "i.amount", "i.currency", "i.due_at", "j.code", "j.title"])
    .where("i.to_company_id", "=", companyId).where("i.state", "=", "issued").where("i.hold_id", "is", null).orderBy("i.due_at").execute();
  const now = Date.now();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount), overdue: !!r.due_at && r.due_at.getTime() < now }));
}

/** Every unpaid invoice to Pantara, for an operator recording payments; overdue first. */
export async function owedForOps() {
  const rows = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").innerJoin("companies as c", "c.id", "i.to_company_id")
    .select(["i.id", "i.number", "i.kind", "i.amount", "i.currency", "i.due_at", "i.issued_at", "j.code", "c.name", "c.handle",
      sql<string | null>`(select string_agg(v.number, ', ' order by v.created_at) from invoices v where v.job_id = i.job_id and v.kind = i.kind and v.hold_id is null and v.state = 'void' and v.void_reason = ${REISSUED})`.as("replaces")])
    .where("i.state", "=", "issued").where("i.hold_id", "is", null).orderBy("i.due_at").limit(200).execute();
  const now = Date.now();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount), overdue: !!r.due_at && r.due_at.getTime() < now }));
}
