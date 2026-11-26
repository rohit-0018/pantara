// The Prices head (2026-11-25, flat as the house's other heads: no dark room): the question and where the figures come from, the two
// acts, then this view at a glance as one row of tiles cut by hairlines (the job page's grammar), each figure counting up. The first
// tile is the one big figure, the median of the field with the most settled work in this view, or, while no field has three settled
// jobs, that it is too few to say, said once here and nowhere else.
import { Approx } from "@/ui/Approx";
import { compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { CountFigure } from "@/ui/motion";

type Lead = { fieldName: string; p50: bigint; currency: string; n: number } | null;

// each tile's sign, drawn on a 24-unit square
const SIGN: Record<string, React.ReactNode> = {
  median: <><path d="M4 19h16" /><path d="M7 15V9M12 15V5M17 15v-4" /></>,
  settled: <><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.2 2.4 2.4 4.6-5" /></>,
  fields: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  open: <><path d="M4 7h16l-1.5 11.5a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5z" /><path d="M9 7V5.5a3 3 0 0 1 6 0V7" /></>,
};

export function Door({ lead, settled, period, open, figured, fields, exportHref, act }: {
  lead: Lead; settled: number; /** the view's window, named beside its count: the landing page counts all time (26 C-4) */ period: string; currency: string; open: number; figured: number; fields: number; exportHref: string; act?: { label: string; href: string };
}) {
  const m = lead ? compact(lead.p50, lead.currency) : null;
  const tiles: { k: string; sign: React.ReactNode; v: string; sub: React.ReactNode; brand?: boolean }[] = [
    m && lead
      ? { k: "Median", sign: SIGN.median, brand: true, v: `${m.symbol}${m.figure}${m.unit}`, sub: <>for <b className="font-semibold text-ink">{lead.fieldName}</b>, from {lead.n} settled jobs <Approx minor={lead.p50} currency={lead.currency} style={{ fontSize: 12.5, fontWeight: 600, color: "var(--color-ink-3)" }} /></> }
      : { k: "Median", sign: SIGN.median, brand: true, v: "No figure yet", sub: <>{settled === 1 ? "1 job has" : `${settled} jobs have`} settled in {period}: too few to say a price yet. A field needs three.</> },
    { k: "Settled", sign: SIGN.settled, v: String(settled), sub: `in ${period}` },
    { k: "Fields with a price", sign: SIGN.fields, v: `${figured} of ${fields}`, sub: "three settled jobs or more" },
    { k: "Open on the market", sign: SIGN.open, v: String(open), sub: "asking now; an ask never moves a figure" },
  ];
  return (
    <header className="arrive grid gap-6 pb-6 border-b border-line">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 className="min-w-0 font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[32px] md:text-[42px] text-ink">What work settles at</h1>
        <div className="flex flex-wrap gap-2">
          {act && <ButtonLink href={act.href}>{act.label}</ButtonLink>}
          <ButtonLink href={exportHref} tone="line">
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" /></svg>Export CSV
          </ButtonLink>
        </div>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[20px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="This view at a glance">
        {tiles.map((t, i) => (
          <li key={t.k} className="arrive grid gap-3 content-start bg-surface p-4 md:p-5 min-w-0" style={{ "--delay": `${80 + i * 50}ms` } as React.CSSProperties}>
            <span className="flex items-center gap-2.5 min-w-0">
              <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px]" style={t.brand ? { background: "var(--tint-brand)", color: "var(--color-brand-ink)" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{t.sign}</svg>
              </span>
              <span className="text-[13px] font-medium leading-tight text-ink-3">{t.k}</span>
            </span>
            <span className="font-display font-[800] text-[26px] md:text-[32px] leading-none tracking-[-0.035em] text-ink whitespace-nowrap"><CountFigure text={t.v} /></span>
            <span className="text-[12.5px] leading-[1.45] text-ink-2">{t.sub}</span>
          </li>
        ))}
      </ul>
    </header>
  );
}
