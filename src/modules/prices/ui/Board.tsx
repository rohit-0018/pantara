// The board (prototype legacy/src/components/Board.tsx): every settled job of the last twelve months, by field and by month. A cell
// is the field's hue, deeper where more settled; an empty cell is where nothing has settled at all. Each field opens its figures.
import Link from "next/link";
import { Money } from "@/ui/proto";
import { BoardCells } from "./BoardCells";
import type { priceBoard } from "../consensus-queries";

type B = Awaited<ReturnType<typeof priceBoard>>;

export function Board({ b, hrefFor }: { b: B; hrefFor: (field: string) => string }) {
  const cols = `52px repeat(${b.months.length}, minmax(34px, 1fr)) 76px`;
  return (
    // the board as the house draws a panel (2026-11-25): the surface with a hairline, its title in the display face over a plain line, every
    // figure in the body face; it rises in as it comes up the screen and its cells pop in turn
    <section id="board" className="scroll-rise rounded-[22px] bg-surface border border-line px-5 py-6 md:px-7 md:py-6 grid gap-5 scroll-mt-20">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="grid gap-1.5"><h2 className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.035em] leading-none">Where the market is</h2><span className="text-[13px] text-ink-3">The board</span></div>
      </div>
      {b.rows.length === 0 ? <p className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-3">Nothing has settled in {b.currency} in the last {b.months.length} months, so the board is empty.</p> : (
        <div className="relative overflow-x-auto -mx-1 px-1" tabIndex={0} role="region" aria-label="The board, field by month">
          <div className="grid gap-[3px] min-w-[620px] text-[11.5px]" style={{ gridTemplateColumns: cols }}>
            <span />
            {b.months.map((m, i) => <span key={m.key} className="text-center font-semibold text-ink-3 leading-tight">{m.label}{(i === 0 || m.label === "Jan") && <><br />{String(m.year).slice(2)}</>}</span>)}
            <span className="text-right font-semibold text-ink-3">Year</span>
            {b.rows.map((r, ri) => (
              <Row key={r.id} r={r} ri={ri} months={b.months} max={b.max} currency={b.currency} href={hrefFor(r.id)} />
            ))}
            <span className="font-semibold text-ink-3 self-center">All</span>
            {b.cols.map((n, i) => <span key={i} className="h-7 rounded-[6px] bg-sunk grid place-items-center font-semibold tabular-nums">{n || "·"}</span>)}
            <span className="text-right self-center"><b className="tabular-nums">{b.grand.n}</b> <Money minor={b.grand.total} currency={b.currency} size={11} weight={500} /></span>
          </div>
        </div>
      )}
    </section>
  );
}

function Row({ r, ri, months, max, currency, href }: { r: B["rows"][number]; ri: number; months: B["months"]; max: number; currency: string; href: string }) {
  return (
    <>
      <Link href={href} className="flex items-center gap-1.5 font-bold hover:underline" title={r.name}><span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: r.hue.solid }} />{r.id}</Link>
      <BoardCells id={r.id} name={r.name} hue={r.hue} cells={r.cells} months={months} max={max} row={ri} />
      <span className="text-right self-center whitespace-nowrap"><b className="tabular-nums">{r.n}</b> <Money minor={r.total} currency={currency} size={11} weight={500} /></span>
    </>
  );
}
