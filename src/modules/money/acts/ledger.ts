// The ledger: double entry, every ref sums to zero (design/08). Only this file writes ledger_entries.
import { sql } from "kysely";
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";

export type Entry = { account: string; companyId?: string | null; amount: bigint; kind: "hold" | "release" | "fee" | "refund" | "split" | "payout" | "chargeback" | "adjustment" };

export async function book(tx: Tx, ref: string, currency: string, entries: Entry[], ctx: { jobId?: string | null; holdId?: string | null } = {}) {
  const sum = entries.reduce((a, e) => a + e.amount, 0n);
  if (sum !== 0n) throw new Error(`ledger ref ${ref} does not balance: ${sum}`);
  const existing = await tx.selectFrom("ledger_entries").select("id").where("ref", "=", ref).executeTakeFirst();
  if (existing) return; // idempotent: a ref is booked once
  await tx.insertInto("ledger_entries").values(entries.map((e) => ({
    id: uuidv7(), account: e.account, company_id: e.companyId ?? null, job_id: ctx.jobId ?? null, hold_id: ctx.holdId ?? null, amount: e.amount, currency, kind: e.kind, ref,
  }))).execute();
}

export const ACCOUNT = {
  custody: (rail: string) => `custody:${rail}`,
  company: (id: string) => `company:${id}`,
  fees: "platform:fees",
  external: (rail: string) => `external:${rail}`,
};

/** Every ref sums to zero, in every currency (the test the design demands after every money act). */
export async function ledgerBalanced(q: Tx | import("@/core/db/client").Db): Promise<{ ok: boolean; offending: { ref: string; currency: string; balance: string }[] }> {
  const rows = await sql<{ ref: string; currency: string; balance: string }>`select ref, currency, balance::text from ledger_balances where balance <> 0`.execute(q);
  return { ok: rows.rows.length === 0, offending: rows.rows };
}
