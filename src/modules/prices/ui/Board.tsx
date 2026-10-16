// The board (prototype legacy/src/components/Board.tsx): every settled job of the last twelve months, by field and by month. A cell
// is the field's hue, deeper where more settled; an empty cell is where nothing has settled at all. Each field opens its figures.
import Link from "next/link";
import { Label, Money } from "@/ui/proto";
import type { priceBoard } from "../consensus-queries";

type B = Awaited<ReturnType<typeof priceBoard>>;

export function Board({ b, hrefFor }: { b: B; hrefFor: (field: string) => string }) {
  const cols = `52px repeat(${b.months.length}, minmax(34px, 1fr)) 76px`;
  return (
    <section id="board" className="rounded-[40px] bg-surface px-5 py-6 md:px-8 md:py-7 grid gap-4 scroll-mt-20">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="grid gap-1"><Label>The board</Label><h2 className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.035em] leading-none">Where the market is</h2></div>
        <p className="text-[12.5px] text-ink-2 max-w-[440px]">Every settlement of the last {b.months.length} months in {b.currency}, by field and by month. A cell is the field&apos;s hue, deeper where more settled. <b className="text-ink">An empty cell is an answer:</b> nothing settled there at all.</p>
      </div>
      {b.rows.length === 0 ? <p className="text-[13px] text-ink-2">Nothing has settled in {b.currency} in the last {b.months.length} months, so the board is empty.</p> : (
        <div className="overflow-x-auto -mx-1 px-1" tabIndex={0} role="region" aria-label="The board, field by month">
          <div className="grid gap-[3px] min-w-[620px] text-[11.5px]" style={{ gridTemplateColumns: cols }}>
            <span />
            {b.months.map((m, i) => <span key={m.key} className="text-center font-mono font-semibold text-ink-3 leading-tight uppercase">{m.label}{(i === 0 || m.label === "Jan") && <><br />{String(m.year).slice(2)}</>}</span>)}
            <span className="text-right font-mono font-semibold text-ink-3 uppercase">Year</span>
            {b.rows.map((r) => (
              <Row key={r.id} r={r} max={b.max} currency={b.currency} href={hrefFor(r.id)} />
            ))}
            <span className="font-mono font-semibold text-ink-3 self-center">ALL</span>
            {b.cols.map((n, i) => <span key={i} className="h-7 rounded-[6px] bg-sunk grid place-items-center font-mono font-semibold">{n || "·"}</span>)}
            <span className="text-right self-center"><b className="font-mono">{b.grand.n}</b> <Money minor={b.grand.total} currency={b.currency} size={11} weight={500} /></span>
          </div>
        </div>
      )}
    </section>
  );
}

function Row({ r, max, currency, href }: { r: B["rows"][number]; max: number; currency: string; href: string }) {
  return (
    <>
      <Link href={href} className="flex items-center gap-1.5 font-mono font-bold hover:underline" title={r.name}><span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: r.hue.solid }} />{r.id}</Link>
      {r.cells.map((n, i) => (
        <span key={i} className="h-7 rounded-[6px] grid place-items-center font-mono font-semibold text-ink"
          style={{ background: n === 0 ? "var(--color-paper)" : `color-mix(in srgb, ${r.hue.solid} ${Math.round(12 + (n / max) * 38)}%, ${r.hue.room})` }}>{n || "·"}</span>
      ))}
      <span className="text-right self-center whitespace-nowrap"><b className="font-mono">{r.n}</b> <Money minor={r.total} currency={currency} size={11} weight={500} /></span>
    </>
  );
}
