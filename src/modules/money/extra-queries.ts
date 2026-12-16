// Reads of the money paid on top of a held job (acts/extras.ts; Checklist 14): the job page's two sides, the invoice, the operator's queue.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { takeRateOnPart } from "@/core/money";

export type Extra = {
  id: string; kind: "rise" | "bonus"; state: string; price: bigint; fee: bigint; amount: bigint; currency: string; rail: string;
  railRef: string | null; note: string | null; why: string | null; at: Date; heldAt: Date | null; settledAt: Date | null;
  /** given back by lower agreed prices, its fee with it (the extra's own figures come down as it goes) */ back?: bigint;
};

/** The extras on a job, for its two sides only (the payer, or the company paid), in SQL; with what the payer may do now. */
export async function extrasOf(jobId: string, companyId: string) {
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id")
    .select(["holds.id", "holds.state", "holds.rail", "holds.amount", "holds.fee_held_minor", "holds.currency", "holds.payer_company_id", "jobs.state as job_state"])
    .where("holds.job_id", "=", jobId)
    .where((w) => w.or([w("holds.payer_company_id", "=", companyId), w("holds.payee_company_id", "=", companyId), w("jobs.holder_company_id", "=", companyId)]))
    .executeTakeFirst();
  if (!h) return null;
  const [rows, cuts] = await Promise.all([db().selectFrom("hold_extras").selectAll().where("hold_id", "=", h.id).orderBy("created_at", "desc").execute(),
    db().selectFrom("ledger_entries").select([sql<string>`split_part(ref, ':', 3)`.as("piece"), sql<string>`(-sum(amount))::text`.as("back")]).where("hold_id", "=", h.id).where("ref", "like", "cut:%").where("account", "like", "custody:%").groupBy(sql`split_part(ref, ':', 3)`).execute()]);
  const back = Object.fromEntries(cuts.map((c) => [c.piece, BigInt(c.back)]));
  const extras: Extra[] = rows.map((x) => ({
    id: x.id, kind: x.kind as Extra["kind"], state: x.state, price: BigInt(x.price_minor), fee: BigInt(x.fee_minor), amount: BigInt(x.amount), currency: x.currency, rail: x.rail,
    railRef: x.rail_ref, note: x.note, why: x.why, at: x.created_at, heldAt: x.held_at, settledAt: x.settled_at, back: back[x.id],
  }));
  const payer = h.payer_company_id === companyId;
  const held = h.state === "held";
  // the fee a bonus would carry, worked out on the job's total so far (price, rises and bonuses paid in)
  const total = BigInt(h.amount) - BigInt(h.fee_held_minor ?? 0) + rows.filter((x) => x.state === "held").reduce((a, x) => a + BigInt(x.price_minor), 0n);
  const canBonus = payer && held && h.rail !== "usdc" && h.fee_held_minor !== null && (h.job_state === "accepted" || h.job_state === "delivered") && !rows.some((x) => x.kind === "bonus" && x.state === "pending");
  return { extras, payer, canBonus, currency: h.currency, feeOn: (part: bigint) => takeRateOnPart(total, part), total };
}

/** Extras released to the worker, for the job's invoice: what was paid on top, and when. */
export async function paidOnTop(jobId: string) {
  return db().selectFrom("hold_extras").select(["id", "kind", "price_minor", "fee_minor", "currency", "settled_at", "note"]).where("job_id", "=", jobId).where("state", "=", "released").orderBy("created_at").execute();
}

/** For the operator: bank transfers for extras to look for (manual rail), oldest first. */
export async function extrasToConfirm() {
  return db().selectFrom("hold_extras").innerJoin("jobs", "jobs.id", "hold_extras.job_id").innerJoin("holds", "holds.id", "hold_extras.hold_id").innerJoin("companies as p", "p.id", "holds.payer_company_id")
    .select(["hold_extras.id", "hold_extras.kind", "hold_extras.amount", "hold_extras.currency", "hold_extras.rail_ref", "hold_extras.created_at", "jobs.code", "jobs.title", "p.name as payer_name"])
    .where("hold_extras.state", "=", "pending").where("hold_extras.rail", "in", ["manual"]).where("holds.state", "in", ["held", "frozen"]).orderBy("hold_extras.created_at").limit(200).execute();
}
