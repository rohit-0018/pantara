import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { invoiceByNumber } from "@/modules/money/queries";
import { agreedChangesOf } from "@/modules/jobs/change-queries";
import { paidOnTop } from "@/modules/money/extra-queries";
import { PRoom, Label, Money, Chip } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { stateWord } from "@/ui/labels";
import { MONEY_HUE } from "@/modules/money/ui/money/tones";
import { Faced } from "@/ui/FaceName";
import { Tilt } from "@/ui/fx/Tilt";
import "@/modules/money/ui/money/money-depth.css";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const { number } = await params;
  const actor = await viewer();
  const inv = actor ? await invoiceByNumber(number, actor.companyId, actor.operator) : null;
  return { title: inv ? `${inv.kind === "fee" ? "Fee invoice" : inv.kind === "raise" ? "Raise fee invoice" : "Invoice"} ${inv.number}` : "Invoice" };
}
export default async function Invoice({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/money/invoices/${number}`);
  const inv = await invoiceByNumber(number, actor.companyId, actor.operator);
  if (!inv) notFound();
  const when = (d: Date | null) => d ? fmtDate(d, actor.settings) : "Not yet"; // never a dash (the copy rule) // the member's own format, as on every other page (26 V-24)
  const total = inv.amount + inv.vat_minor;
  const changes = inv.kind === "raise" ? [] : await agreedChangesOf(inv.job_id); // every change both sides agreed, on the receipt (Checklist 15)
  const onTop = inv.kind === "raise" ? [] : await paidOnTop(inv.job_id); // and every payment on top of the job's money, each with its own invoice
  return (
    <div className="grid gap-6 pt-2 max-w-[820px] rise-stagger">
      <Link href="/money?tab=invoices#tabs" className="text-[13px] text-ink-2 hover:underline justify-self-start">← Money · invoices</Link>
      <Tilt max={2}><PRoom tone="hue" hue={MONEY_HUE} className="grid gap-6 overflow-hidden" style={{ boxShadow: "var(--lift-2), inset 0 0 0 1px color-mix(in oklab, var(--color-d-cp) 28%, transparent)" }}>
        <span aria-hidden className="absolute inset-0 fx-sheen" />
        <div className="flex justify-between gap-4 flex-wrap items-start">
          <div className="grid gap-2 min-w-0">
            <Label tone={MONEY_HUE.deep}>{inv.kind === "fee" ? "Platform fee invoice" : inv.kind === "raise" ? "Raise fee invoice" : "Invoice"}</Label>
            <h1 className="font-display font-[800] text-[26px] md:text-[34px] tracking-[-0.03em] leading-none break-all whitespace-nowrap">{inv.number}</h1>
          </div>
          <Chip>{stateWord("invoice", inv.state)}</Chip>
        </div>
        <div className="flex items-end gap-3 flex-wrap">
          <Money minor={total} currency={inv.currency} size={72} weight={800} />
          <span className="text-[14px] font-semibold pb-2">total · {inv.kind === "fee" ? `the fee on ${inv.code}` : inv.kind === "raise" ? `the raise fee for ${inv.code}` : inv.code}</span>
        </div>
        <div className="grid grid-cols-2 gap-4 text-[13px]">
          <div className="grid"><span className="text-[12.5px] font-semibold">Issued</span><span>{when(inv.issued_at)}</span></div>
          {inv.state === "issued" && inv.due_at
            ? <div className="grid"><span className="text-[12.5px] font-semibold">Due</span><span>{when(inv.due_at)}</span></div>
            : <div className="grid"><span className="text-[12.5px] font-semibold">{inv.state === "void" ? "Cancelled" : "Paid"}</span><span>{inv.state === "void" ? inv.void_reason ?? "" : when(inv.paid_at)}</span></div>}
        </div>
        {inv.state === "issued" && !inv.hold_id && <p className="text-[13.5px] font-semibold">Pay by bank transfer quoting <b className="font-semibold">{inv.number}</b>; an operator records it when it arrives.</p>}
      </PRoom></Tilt>
      <div className="grid md:grid-cols-2 gap-3 text-[13.5px]">
        <div className="m-sec p-5 grid gap-1" style={{ "--bar": "var(--color-d-cp)" } as React.CSSProperties}><Label>From</Label><div className="font-semibold text-[15px]">{inv.from_name ? <Faced face={inv.from_face}>{inv.from_name}</Faced> : "Pantara"}</div>{inv.from_location && <div className="text-ink-2">{inv.from_location}</div>}{inv.from_vat && <div className="text-ink-3">VAT {inv.from_vat}</div>}</div>
        <div className="m-sec p-5 grid gap-1" style={{ "--bar": "var(--color-brand)" } as React.CSSProperties}><Label>To</Label><div className="font-semibold text-[15px]"><Faced face={inv.to_face}>{inv.to_name}</Faced></div>{inv.to_location && <div className="text-ink-2">{inv.to_location}</div>}{inv.to_vat && <div className="text-ink-3">VAT {inv.to_vat}</div>}</div>
      </div>
      <div className="m-paper p-5 pt-8 md:p-7 md:pt-9 grid gap-5">
        <table className="w-full text-[13.5px] tabular-nums">
          <thead><tr className="text-left text-ink-3 border-b border-line"><th className="py-2 font-semibold">Line</th><th className="text-right font-semibold">Amount</th></tr></thead>
          <tbody>
            <tr className="border-b border-line"><td className="py-3 pr-3">{inv.kind === "raise" ? <>Flat raise fee for <Link className="underline" href={`/jobs/${inv.code}`}>{inv.code}</Link> · {inv.title} · never refunded on the outcome; investors&rsquo; money never passes through Pantara</> : inv.kind === "fee" ? <>Platform fee on <Link className="underline" href={`/jobs/${inv.code}`}>{inv.code}</Link> · {inv.title}</> : <><Link className="underline" href={`/jobs/${inv.code}`}>{inv.code}</Link> · {inv.title}{inv.confirmed_at ? ` · confirmed ${when(inv.confirmed_at)}` : ""}</>}</td><td className="text-right whitespace-nowrap">{fmt(inv.amount, inv.currency)}</td></tr>
            {inv.vat_minor > 0n && <tr className="border-b border-line"><td className="py-3">VAT</td><td className="text-right whitespace-nowrap">{fmt(inv.vat_minor, inv.currency)}</td></tr>}
            <tr className="m-total"><td className="py-4 pl-3 font-bold text-[16px]">Total</td><td className="text-right pr-3 font-display font-[800] text-[22px] tracking-[-0.03em] whitespace-nowrap">{fmt(total, inv.currency)}</td></tr>
          </tbody>
        </table>
        {changes.length > 0 && <div className="grid gap-1 text-[12.5px]"><span className="font-semibold">Changes both sides agreed on {inv.code}</span>
          {changes.map((c, i) => <span key={i} className="text-ink-2">{when(c.at)}: {c.lines.map((l) => `${l.term} ${l.from} → ${l.to}`).join(" · ")}</span>)}</div>}
        {onTop.length > 0 && <div className="grid gap-1 text-[12.5px]"><span className="font-semibold">Paid on top of {inv.code}, each on its own invoice</span>
          {onTop.map((x) => <span key={x.id} className="text-ink-2">{x.settled_at ? `${when(x.settled_at)}: ` : ""}{x.kind === "bonus" ? "bonus" : "agreed higher price"} {fmt(BigInt(x.price_minor), x.currency)}{BigInt(x.fee_minor) > 0n ? `, Pantara's fee ${fmt(BigInt(x.fee_minor), x.currency)}` : ""}</span>)}</div>}
        <div className="flex items-center gap-3 flex-wrap"><ButtonLink href={`/money/invoices/${inv.number}/pdf`} tone="line" file>Download the PDF</ButtonLink><p className="text-[12px] text-ink-3">Settled against held funds. Pantara is not a party to the work.</p></div>
      </div>
    </div>
  );
}
