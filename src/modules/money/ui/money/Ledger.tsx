// Invoices: every one the record issued, newest first, each a door to its page and its PDF (legacy/src/components/Ledger.tsx).
import Link from "next/link";
import { Money, Chip } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { stateWord } from "@/ui/labels";
import type { MoneyBoard } from "../../money-queries";
import { Faced } from "@/ui/FaceName";
import "./money-depth.css";

export function Ledger({ invoices }: { invoices: MoneyBoard["invoices"] }) {
  return (
    <section id="invoices" aria-labelledby="invoices-h" className="grid gap-3 scroll-mt-20">
      <h2 id="invoices-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] flex items-center gap-2"><span aria-hidden className="sec-mark" />Invoices · {invoices.length}</h2>
      {invoices.length === 0 ? (
        <div className="rounded-[20px] bg-sunk px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[13.5px] text-ink-2">No invoices yet. One is issued for the work, and one to the buyer for Pantara&rsquo;s fee, when a job is paid; a raise&rsquo;s fee is invoiced when it is posted.</span>
          <ButtonLink href="/work" tone="line" size="sm">Open my work</ButtonLink>
        </div>
      ) : (
        <ul className="rounded-[20px] bg-surface px-5 grid rise-stagger">{invoices.map((i) => (
          <li key={i.id} className="m-row grid gap-x-4 gap-y-1 items-center py-3 border-b border-line-2 last:border-0 text-[13px] grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[170px_minmax(0,1fr)_auto_auto_auto]">
            <Link className="text-[13px] font-bold underline underline-offset-2 tabular-nums" href={`/money/invoices/${i.number}`}>{i.number}</Link>
            <Money minor={i.amount} currency={i.currency} size={18} weight={800} className="justify-self-end md:order-3" />
            <span className="text-ink-2 min-w-0 col-span-2 md:col-span-1 md:order-2">{i.kind === "raise" ? "Raise fee" : i.kind === "fee" ? "Platform fee" : <Link className="hover:underline" href={`/jobs/${i.code}`}>{i.title}</Link>} · billed by {i.from_name ? <Faced face={i.from_face}>{i.from_name}</Faced> : "Pantara"} to <Faced face={i.to_face}>{i.to_name}</Faced></span>{/* an arrow read as the money's way, which runs the other way */}
            <span className="hidden md:inline md:order-4"><Chip className="!min-h-6 !px-2.5 !text-[11.5px]">{stateWord("invoice", i.state)}</Chip></span>
            <a className="hidden md:inline md:order-5 text-[12.5px] font-semibold underline underline-offset-2" href={`/money/invoices/${i.number}/pdf`} download aria-label={`PDF of ${i.number}`}>PDF</a>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
