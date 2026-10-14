import type { Metadata } from "next";
import { fmtLong } from "@/core/when";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { invoiceByNumber } from "@/modules/money/queries";
import { Room, Display, Meta, Mono, ButtonLink } from "@/ui/prim";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const { number } = await params;
  const actor = await viewer();
  const inv = actor ? await invoiceByNumber(number, actor.companyId, actor.operator) : null;
  return { title: inv ? `${inv.kind === "fee" ? "Fee invoice" : "Invoice"} ${inv.number}` : "Invoice" };
}
export default async function Invoice({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/money/invoices/${number}`);
  const inv = await invoiceByNumber(number, actor.companyId, actor.operator);
  if (!inv) notFound();
  const when = (d: Date | null) => d ? fmtLong(d, actor.settings) : "—";
  return (
    <div className="grid gap-5 pt-2 max-w-[760px]">
      <Room>
        <div className="flex justify-between gap-4 flex-wrap">
          <div><Meta>{inv.kind === "fee" ? "Platform fee invoice" : "Invoice"}</Meta><Display className="mt-1"><Mono>{inv.number}</Mono></Display></div>
          <div className="text-right text-[13px]"><div>Issued {when(inv.issued_at)}</div><div>Paid {when(inv.paid_at)}</div><div className="mt-1 uppercase text-[11px] tracking-wide font-semibold">{inv.state}</div></div>
        </div>
        <div className="grid md:grid-cols-2 gap-6 mt-6 text-[13.5px]">
          <div><Meta>From</Meta><div className="mt-1 font-semibold">{inv.from_name ?? "Pantara"}</div>{inv.from_location && <div className="text-ink-2">{inv.from_location}</div>}{inv.from_vat && <div className="text-ink-3">VAT {inv.from_vat}</div>}</div>
          <div><Meta>To</Meta><div className="mt-1 font-semibold">{inv.to_name}</div>{inv.to_location && <div className="text-ink-2">{inv.to_location}</div>}{inv.to_vat && <div className="text-ink-3">VAT {inv.to_vat}</div>}</div>
        </div>
        <table className="w-full mt-6 text-[13.5px]">
          <thead><tr className="text-left text-ink-3 border-b border-line"><th className="py-2">Line</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            <tr className="border-b border-line"><td className="py-2">{inv.kind === "fee" ? `Platform fee on ${inv.code} · ${inv.title}` : `${inv.code} · ${inv.title}${inv.confirmed_at ? ` · confirmed ${when(inv.confirmed_at)}` : ""}`}</td><td className="text-right">{fmt(inv.amount, inv.currency)}</td></tr>
            {inv.vat_minor > 0n && <tr className="border-b border-line"><td className="py-2">VAT</td><td className="text-right">{fmt(inv.vat_minor, inv.currency)}</td></tr>}
            <tr><td className="py-2 font-semibold">Total</td><td className="text-right font-semibold">{fmt(inv.amount + inv.vat_minor, inv.currency)}</td></tr>
          </tbody>
        </table>
        <div className="mt-6 flex items-center gap-3 flex-wrap"><ButtonLink href={`/money/invoices/${inv.number}/pdf`} tone="line">Download the PDF</ButtonLink><p className="text-[12px] text-ink-3">Settled through the payment provider against held funds. Pantara is not a party to the work and holds no funds.</p></div>
      </Room>
    </div>
  );
}
