// The company's payment links (Checklist 25), newest first: only its own, by company in SQL.
import { db } from "@/core/db/client";

export type PaymentLinkRow = { id: string; title: string; amount: bigint; currency: string; url: string; active: boolean; createdAt: Date };
export async function paymentLinksOf(companyId: string, limit = 50): Promise<PaymentLinkRow[]> {
  const rows = await db().selectFrom("payment_links").select(["id", "title", "amount", "currency", "url", "active", "created_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(limit).execute();
  return rows.map((r) => ({ id: r.id, title: r.title, amount: BigInt(r.amount), currency: r.currency, url: r.url, active: r.active, createdAt: r.created_at }));
}
