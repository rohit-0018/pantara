// The board (prototype legacy/src/components/Board.tsx): every settled job of the last twelve months, by field and by month. A cell
// is the field's hue, deeper where more settled; an empty cell is where nothing has settled at all. Each field opens its figures.
// 2026-12-08: under a heading with its count, in a ringed card as Money's and Societies' lists sit; its cells pop in turn.
import Link from "next/link";
import { Money } from "@/ui/proto";
import { BoardCells } from "./BoardCells";
import type { priceBoard } from "../consensus-queries";
import { H2, COUNT, CHIP } from "./type";

type B = Awaited<ReturnType<typeof priceBoard>>;

export function Board({ b, hrefFor }: { b: B; hrefFor: (field: string) => string }) {
  const cols = `52px repeat(${b.months.length}, minmax(34px, 1fr)) 76px`;
  return (
    <section id="board" aria-labelledby="board-h" className="scroll-rise grid gap-4 scroll-mt-20 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 id="board-h" className={H2}>The board <span className={COUNT}>{b.grand.n}</span></h2>
        <span className="flex gap-1.5"><span className={`${CHIP} bg-sunk text-ink-2`}>{b.months.length} months</span><span className={`${CHIP} bg-sunk text-ink-2`}>{b.currency}</span></span>
      </div>
      {b.rows.length === 0 ? <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">Nothing settled in {b.currency}</p> : (
        <div className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] p-4 md:p-5 min-w-0">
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
        </div>
      )}
    </section>
  );
}

function Row({ r, ri, months, max, currency, href }: { r: B["rows"][number]; ri: number; months: B["months"]; max: number; currency: string; href: string }) {
  return (
    <>
      <Link href={href} className="flex items-center gap-1.5 font-bold hover:underline underline-offset-2" title={r.name}>{r.id}</Link>
      <BoardCells id={r.id} name={r.name} hue={r.hue} cells={r.cells} months={months} max={max} row={ri} />
      <span className="text-right self-center whitespace-nowrap"><b className="tabular-nums">{r.n}</b> <Money minor={r.total} currency={currency} size={11} weight={500} /></span>
    </>
  );
}
