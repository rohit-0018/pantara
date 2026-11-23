// What a company owes Pantara itself, outside any hold (Take-Rate §5.8; Capital Tab): the fee on a job paid outside Pantara, and the flat
// raise fee. Each is an invoice issued to the company, due 14 days later, recorded paid by an operator when the transfer arrives. An
// overdue one pauses posting until it is paid, so the fee cannot be skipped by choosing "paid outside".
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { db } from "@/core/db/client";

export const OWED_DAYS = 14;
const DAY = 86400_000;
export const dueFrom = (issued: Date) => new Date(issued.getTime() + OWED_DAYS * DAY);

/** The company's first invoice to Pantara past its due date: posting waits on it. */
export async function overdueOwed(q: Kysely<DB>, companyId: string) {
  return q.selectFrom("invoices").select(["number", "amount", "currency", "due_at"]).where("to_company_id", "=", companyId).where("state", "=", "issued").where("hold_id", "is", null)
    .where("due_at", "<", new Date()).orderBy("due_at").executeTakeFirst();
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
    .select(["i.id", "i.number", "i.kind", "i.amount", "i.currency", "i.due_at", "i.issued_at", "j.code", "c.name", "c.handle"])
    .where("i.state", "=", "issued").where("i.hold_id", "is", null).orderBy("i.due_at").limit(200).execute();
  const now = Date.now();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount), overdue: !!r.due_at && r.due_at.getTime() < now }));
}
