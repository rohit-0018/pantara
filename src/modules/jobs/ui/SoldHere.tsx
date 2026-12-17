// Bricks you sell, on your own Market profile (Checklist 37.6): each job your company holds for a customer and where its money is.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { SoldLine } from "../sold-queries";

const MONEY: Record<SoldLine["money"], string> = { paid: "Paid to you", held: "Held for you", "to pay in": "Customer to pay in", refunded: "Refunded", "not funded": "No money yet" };

export function SoldHere({ sold }: { sold: { lines: SoldLine[]; paid: Record<string, bigint>; held: Record<string, bigint>; customers: number } }) {
  const sum = (m: Record<string, bigint>) => Object.entries(m).map(([c, v]) => fmt(v, c)).join(" · ");
  return (
    <section aria-labelledby="sold-h" className="grid gap-3 min-w-0">
      <h2 id="sold-h" className="text-[16px] font-semibold text-ink">Bricks you sell</h2>
      {!sold.lines.length ? <p className="text-[13px] text-ink-2">None yet. Jobs you take for customers on the Market show here with where their money is.</p> : (
        <>
          <p className="text-[12.5px] text-ink-3">{sold.lines.length} {sold.lines.length === 1 ? "job" : "jobs"} for {sold.customers} {sold.customers === 1 ? "customer" : "customers"}{Object.keys(sold.paid).length ? ` · paid ${sum(sold.paid)}` : ""}{Object.keys(sold.held).length ? ` · held ${sum(sold.held)}` : ""}</p>
          <ul className="grid gap-1.5">
            {sold.lines.map((l) => (
              <li key={l.code} className="flex items-baseline justify-between gap-3 rounded-[12px] bg-paper px-3 py-2 text-[13px] min-w-0">
                <span className="min-w-0"><Link href={`/jobs/${l.code}`} className="font-semibold text-ink hover:underline [overflow-wrap:anywhere]">{l.title}</Link><span className="block text-[12px] text-ink-3">For {l.customer.handle ? <Link href={`/record/${l.customer.handle}`} className="hover:underline">{l.customer.name}</Link> : l.customer.name}</span></span>
                <span className="shrink-0 text-right text-[12.5px]"><span className="block font-semibold">{fmt(l.price, l.currency)}</span><span className="block text-ink-3">{MONEY[l.money]}</span></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
