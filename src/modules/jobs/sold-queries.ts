// Bricks you sell (Checklist 37.6): on the company's own Market profile, every job it holds for a customer, with where its money is, and
// the totals per currency and customer. Read from the jobs and their holds; the company's own view only (the record page asks for it).
import { db } from "@/core/db/client";

export type SoldLine = { code: string; title: string; state: string; price: bigint; currency: string; customer: { name: string; handle: string | null }; money: "paid" | "held" | "to pay in" | "refunded" | "not funded" };

export async function soldByCompany(companyId: string): Promise<{ lines: SoldLine[]; paid: Record<string, bigint>; held: Record<string, bigint>; customers: number }> {
  const rows = await db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.company_id")
    .leftJoin("holds as h", (jn) => jn.onRef("h.job_id", "=", "j.id").on("h.state", "<>", "cancelled"))
    .select(["j.code", "j.title", "j.state", "j.price", "j.currency", "c.id as cid", "c.name", "c.handle", "h.state as hold", "h.payee_minor"])
    .where("j.holder_company_id", "=", companyId).where("j.company_id", "<>", companyId).where("j.state", "in", ["accepted", "delivered", "disputed", "confirmed", "paid"])
    .orderBy("j.accepted_at", (o) => o.desc().nullsLast()).limit(60).execute();
  const paid: Record<string, bigint> = {}, held: Record<string, bigint> = {};
  const lines = rows.map((r): SoldLine => {
    const money = r.hold === "released" || r.hold === "split" ? "paid" : r.hold === "held" || r.hold === "frozen" ? "held" : r.hold === "pending" ? "to pay in" : r.hold === "refunded" ? "refunded" : "not funded";
    if (money === "paid") paid[r.currency] = (paid[r.currency] ?? 0n) + BigInt(r.payee_minor ?? r.price);
    if (money === "held") held[r.currency] = (held[r.currency] ?? 0n) + BigInt(r.price);
    return { code: r.code, title: r.title, state: r.state, price: BigInt(r.price), currency: r.currency, customer: { name: r.name, handle: r.handle }, money };
  });
  return { lines, paid, held, customers: new Set(rows.map((r) => r.cid)).size };
}
