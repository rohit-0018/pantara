// The ledger: every invoice the record issued, each a door to its page and its PDF (legacy/src/components/Ledger.tsx).
import Link from "next/link";
import { H, Money, Chip, Empty } from "@/ui/proto";
import { stateWord } from "@/ui/labels";
import type { MoneyBoard } from "../../money-queries";

export function Ledger({ invoices }: { invoices: MoneyBoard["invoices"] }) {
  return (
    <section id="invoices" className="grid gap-4 scroll-mt-20">
      <H sub="An invoice for the work and one for the fee, issued when a job settles.">The ledger</H>
      {invoices.length === 0 ? <Empty title="No invoices yet">Issued automatically when a job settles.</Empty> : (
        <ul className="rounded-[20px] bg-surface px-5 py-2 grid">{invoices.map((i) => (
          <li key={i.id} className="grid gap-x-4 gap-y-1 items-center py-3 border-b border-line-2 last:border-0 text-[13px] grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[150px_minmax(0,1fr)_auto_auto]">
            <Link className="font-mono text-[12.5px] font-semibold underline underline-offset-2" href={`/money/invoices/${i.number}`}>{i.number}</Link>
            <span className="text-ink-2 min-w-0 order-3 md:order-none col-span-2 md:col-span-1">{i.kind === "fee" ? "platform fee" : i.code} · {i.from_name ?? "Pantara"} → {i.to_name}</span>
            <Money minor={i.amount} currency={i.currency} size={14} weight={800} className="justify-self-end" />
            <span className="hidden md:inline"><Chip className="!min-h-6 !px-2.5 !text-[11.5px]">{stateWord("invoice", i.state)}</Chip></span>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
