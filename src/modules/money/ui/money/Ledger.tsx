// Invoices: every one the record issued, newest first (legacy/src/components/Ledger.tsx). Since 2026-12-07 (the owner: "use your
// creativity") the list is a book: by month, with the invoice picked drawn as its paper beside it (InvoiceBook, in the browser). This
// reads each row into plain words for it: what it is for, who billed whom, its amount and dates as the member's settings write them.
import { fmt } from "@/core/money";
import { fmtDate, fmtMonth, type Fmt } from "@/core/when";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { stateWord } from "@/ui/labels";
import type { MoneyBoard } from "../../money-queries";
import { InvoiceBook, type InvoiceLine } from "./InvoiceBook";
import { H2 } from "./tones";

export function Ledger({ invoices, companyId, tz }: { invoices: MoneyBoard["invoices"]; /** the company reading: an invoice it issued is "sent" */ companyId: string; tz: Fmt | string }) {
  if (invoices.length === 0) return (
    <section id="invoices" aria-labelledby="invoices-h" className="grid gap-4 scroll-mt-20">
      <h2 id="invoices-h" className={H2}>Invoices</h2>
      <div className="rounded-[20px] bg-surface px-6 py-10 grid justify-items-center gap-3 text-center shadow-[inset_0_0_0_1px_var(--color-line)]">
        <span aria-hidden className="grid place-items-center size-12 rounded-[14px] bg-sunk text-ink-2"><Icon name="doc" size={20} /></span>
        <b className="text-[16px] font-semibold">No invoices yet</b>
        <ButtonLink href="/work" tone="line" size="sm">Open my work</ButtonLink>
      </div>
    </section>
  );
  const lines: InvoiceLine[] = invoices.map((i) => {
    const filed = i.issued_at ?? i.paid_at;
    return {
      id: i.id, number: i.number, state: i.state, stateWord: stateWord("invoice", i.state),
      what: i.kind === "raise" ? "Raise fee" : i.kind === "fee" ? "Platform fee" : i.title,
      line: i.kind === "raise" ? `Raise fee for ${i.title}` : i.kind === "fee" ? `Platform fee on ${i.title}` : i.title,
      label: i.kind === "raise" ? "Raise fee invoice" : i.kind === "fee" ? "Platform fee invoice" : "Invoice",
      sent: i.from_company_id === companyId,
      from: i.from_name ? { name: i.from_name, face: i.from_face } : null, to: { name: i.to_name, face: i.to_face },
      amount: fmt(i.amount, i.currency),
      issued: i.issued_at ? fmtDate(i.issued_at, tz) : null, paid: i.paid_at ? fmtDate(i.paid_at, tz) : null,
      month: filed ? fmtMonth(filed, tz, true) : "Not issued yet",
    };
  });
  return <InvoiceBook invoices={lines} />;
}
