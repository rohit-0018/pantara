// The Prices head (2026-12-08), as the Money overview draws its own: the name, the one next step as the bright button and the export beside
// it, then this view at a glance as one hairline strip of four figures, each a door to its part. The first is the median of the field with
// the most settled work in this view, or, while no field has three settled jobs, that it is too few to say.
import Link from "next/link";
import { compact, Fig } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { CountFigure } from "@/ui/motion";

type Lead = { fieldName: string; p50: bigint; currency: string; n: number } | null;
type Tile = { k: string; /** where the tile goes: a part of this page, or another page */ to: string; fig: React.ReactNode };

export function Door({ lead, settled, days, open, figured, fields, exportHref, act }: {
  lead: Lead; settled: number; /** the view's window in days, named under its count: the landing page counts all time (26 C-4) */ days: number;
  currency: string; open: number; figured: number; fields: number; exportHref: string; act?: { label: string; href: string };
}) {
  const m = lead ? compact(lead.p50, lead.currency) : null;
  const tiles: Tile[] = [
    {
      k: lead ? `Median in ${lead.fieldName}` : "Median", to: lead ? "#figures" : "#board",
      fig: m && lead
        ? <Fig size={28} prefix={m.symbol} value={<CountFigure text={m.figure} />} unit={m.unit} money={{ minor: lead.p50, currency: lead.currency }} sub={`from ${lead.n} settled jobs`} />
        : <Fig size={28} value="None" tone="var(--color-ink-3)" sub="too few to say" />,
    },
    { k: "Settled", to: "#board", fig: <Fig size={28} value={settled} sub={`in ${days} days`} /> },
    { k: "Priced fields", to: lead ? "#figures" : "#board", fig: <Fig size={28} value={<CountFigure text={`${figured} of ${fields}`} />} /> },
    { k: "Open on the market", to: "/market", fig: <Fig size={28} value={open} /> },
  ];
  return (
    <header className="grid gap-5">
      <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Prices</h1>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={exportHref} tone="line">
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" /></svg>Export CSV
          </ButtonLink>
          {act && <ButtonLink href={act.href}>{act.label}</ButtonLink>}
        </div>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="This view at a glance">
        {tiles.map((t, i) => (
          <li key={t.k} className="arrive bg-surface min-w-0" style={{ "--delay": `${60 + i * 40}ms` } as React.CSSProperties}>
            <Link href={t.to} className="grid gap-2 px-4 md:px-5 py-4 h-full transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
              <span className="text-[13px] font-semibold text-ink-2 truncate">{t.k}</span>
              {t.fig}
            </Link>
          </li>
        ))}
      </ul>
    </header>
  );
}
