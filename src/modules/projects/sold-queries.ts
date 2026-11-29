// Bricks you sell, overviewed inside your own project (client call 2026-11-26, 40:14): the jobs your company holds that you attached to the
// project, with the money for each (paid to you, held for you, still to be paid in by the customer) and the customers who bought them.
// Read for the project's own company only: a job's money and its customer are the holder's to see.
import { sql } from "kysely";
import { db } from "@/core/db/client";

export type SoldBrick = { id: string; code: string; title: string; state: string; price: bigint; currency: string; customer: { name: string; handle: string };
  money: "paid" | "held" | "to pay in" | "not funded" | "refunded"; got: bigint };
export type SoldOverview = { bricks: SoldBrick[];
  payments: { currency: string; paid: bigint; held: bigint; toPayIn: bigint; /** taken, nothing paid in or held: paid outside or not yet */ unfunded: bigint }[];
  customers: { name: string; handle: string; jobs: number; total: { currency: string; amount: bigint }[] }[];
  /** jobs the company holds that are not in this project's list yet, newest first */ candidates: { id: string; code: string; title: string; customer: string }[] };

export async function soldOverview(projectId: string, companyId: string): Promise<SoldOverview> {
  const own = await db().selectFrom("projects").select("id").where("id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst();
  if (!own) return { bricks: [], payments: [], customers: [], candidates: [] };
  const [rows, candidates] = await Promise.all([
    db().selectFrom("project_sold_jobs as s").innerJoin("jobs as j", "j.id", "s.job_id").innerJoin("companies as c", "c.id", "j.company_id")
      .leftJoin("holds as h", (jn) => jn.onRef("h.job_id", "=", "j.id").on("h.state", "<>", "cancelled"))
      .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "c.name", "c.handle", "h.state as hold", sql<string | null>`h.payee_minor::text`.as("payee_minor")])
      .where("s.project_id", "=", projectId).where("j.holder_company_id", "=", companyId) // a job handed on since it was added is not this company's to overview
      .orderBy("s.created_at", "desc").execute(),
    db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.company_id").select(["j.id", "j.code", "j.title", "c.name"])
      .where("j.holder_company_id", "=", companyId).where("j.company_id", "<>", companyId)
      .where(({ not, exists, selectFrom }) => not(exists(selectFrom("project_sold_jobs as s").select("s.job_id").whereRef("s.job_id", "=", "j.id").where("s.project_id", "=", projectId))))
      .orderBy("j.accepted_at", (o) => o.desc().nullsLast()).limit(50).execute(),
  ]);
  const bricks: SoldBrick[] = rows.map((r) => {
    const price = BigInt(r.price);
    // a refund came back to the customer: neither paid nor still to come (design/38 #14)
    const money = r.hold === "released" || r.hold === "split" ? "paid" as const : r.hold === "held" || r.hold === "frozen" ? "held" as const : r.hold === "pending" ? "to pay in" as const : r.hold === "refunded" ? "refunded" as const : "not funded" as const;
    return { id: r.id, code: r.code, title: r.title, state: r.state, price, currency: r.currency, customer: { name: r.name, handle: r.handle }, money, got: money === "paid" ? BigInt(r.payee_minor ?? r.price) : 0n };
  });
  const pay = new Map<string, { currency: string; paid: bigint; held: bigint; toPayIn: bigint; unfunded: bigint }>();
  const cust = new Map<string, { name: string; handle: string; jobs: number; total: Map<string, bigint> }>();
  for (const b of bricks) {
    const p = pay.get(b.currency) ?? { currency: b.currency, paid: 0n, held: 0n, toPayIn: 0n, unfunded: 0n };
    // only a hold waiting to be paid in is still to come; a job never funded (paid outside, or nothing held) and a refund are not (design/38 #14)
    if (b.money === "paid") p.paid += b.got; else if (b.money === "held") p.held += b.price; else if (b.money === "to pay in") p.toPayIn += b.price; else if (b.money === "not funded") p.unfunded += b.price;
    pay.set(b.currency, p);
    const c = cust.get(b.customer.handle) ?? { ...b.customer, jobs: 0, total: new Map() };
    c.jobs++; c.total.set(b.currency, (c.total.get(b.currency) ?? 0n) + b.price); cust.set(b.customer.handle, c);
  }
  return {
    bricks,
    payments: [...pay.values()].sort((a, z) => a.currency.localeCompare(z.currency)),
    customers: [...cust.values()].sort((a, z) => z.jobs - a.jobs || a.name.localeCompare(z.name)).map((c) => ({ name: c.name, handle: c.handle, jobs: c.jobs, total: [...c.total].map(([currency, amount]) => ({ currency, amount })) })),
    candidates: candidates.map((c) => ({ id: c.id, code: c.code, title: c.title, customer: c.name })),
  };
}
