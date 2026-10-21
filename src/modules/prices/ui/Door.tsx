// The Prices door (prototype legacy/src/app/consensus · Doorway, dark): one big figure first, the median of the field with the most
// settled work in this view, or, while no field has three settled jobs, how many have settled and that it is too few to say, said
// once here and nowhere else. Then the one act (carry the figure into a job) and the export.
import { Approx } from "@/ui/Approx";
import { PRoom, Label, compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";

type Lead = { fieldName: string; p50: bigint; currency: string; n: number } | null;

export function Door({ lead, settled, period, currency, open, figured, fields, exportHref, act }: {
  lead: Lead; settled: number; /** the view's window, named beside its count: the landing page counts all time (26 C-4) */ period: string; currency: string; open: number; figured: number; fields: number; exportHref: string; act?: { label: string; href: string };
}) {
  const m = lead ? compact(lead.p50, lead.currency) : null;
  return (
    <PRoom tone="dark" lit className="grid gap-6">
      <div className="flex items-center gap-2"><span aria-hidden className="w-6 h-6 rounded-[7px] bg-brand grid place-items-center"><span className="w-2.5 h-2.5 rounded-[2px] border-2 border-ink" /></span><Label tone="var(--color-oink)" className="tracking-[0.18em]">Prices</Label></div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-end">
        <div className="grid gap-2">
          <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[32px] md:text-[44px]">What work settles at</h1>
          <p className="text-[14.5px] max-w-[52ch]" style={{ color: "var(--color-oink-2)" }}>From jobs confirmed by both sides here, in {currency}. Nothing is estimated.</p>
        </div>
        <div className="grid gap-1 md:justify-items-end md:text-right">
          {m && lead ? (
            <>
              <span className="font-display font-[800] leading-[0.85] tracking-[-0.05em] text-[64px] md:text-[96px] whitespace-nowrap"><span className="text-[0.5em]">{m.symbol}</span>{m.figure}<span className="text-[0.5em]">{m.unit}</span></span><Approx minor={lead!.p50} currency={lead!.currency} style={{ fontSize: 15, fontWeight: 600, color: "var(--room-ink-2, var(--color-ink-2))" }} />
              <span className="text-[14px]">median for <b>{lead.fieldName}</b>, from {lead.n} settled jobs</span>
            </>
          ) : (
            <>
              <span className="font-display font-[800] leading-[0.85] tracking-[-0.05em] text-[64px] md:text-[96px]">{settled}</span>
              <span className="text-[14px]">{settled === 1 ? "job has" : "jobs have"} settled in {period}: too few to say a price yet. A field needs three.</span>
            </>
          )}
        </div>
      </div>
      <div className="flex gap-x-6 gap-y-2 flex-wrap items-center border-t border-oline pt-5 text-[13.5px]" style={{ color: "var(--color-oink-2)" }}>
        {lead && <span><b className="text-oink font-display text-[18px]">{settled}</b> settled in {period}</span>}
        <span><b className="text-oink font-display text-[18px]">{figured}</b> of {fields} fields with a price</span>
        <span><b className="text-oink font-display text-[18px]">{open}</b> open on the market now</span>
        <span className="flex gap-2 flex-wrap md:ml-auto">
          {act && <ButtonLink href={act.href}>{act.label}</ButtonLink>}
          <ButtonLink href={exportHref} tone="quiet">Export CSV</ButtonLink>
        </span>
      </div>
    </PRoom>
  );
}
