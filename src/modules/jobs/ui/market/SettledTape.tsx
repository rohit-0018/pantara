// The tape (prototype · Tape): what settled most recently, moving across the Market, each row opening the job it settled. The price
// against its field's typical one only where that figure exists; demonstration rows are marked. The strip pauses under a pointer or
// focus and stands still for reduced motion, where it scrolls by hand instead. Each row is positioned: with no transform on the run (reduced
// motion) an sr-only line had no box above it inside the clip, escaped it and widened the page to 1761px at 390.
import Link from "next/link";
import { compact, inkOn } from "@/ui/proto";
import type { settledTape } from "@/modules/jobs/market-queries";
import type { Typical } from "@/modules/prices/queries";

type Row = Awaited<ReturnType<typeof settledTape>>[number];

/** A real row against its own field and currency's median, only where that median is not thin; in whole percent. */
export function vsTypical(r: Row, typical: Map<string, Typical>): number | null {
  const t = typical.get(`${r.field_id}:${r.currency}`);
  return !r.demo && t && !t.thin && t.p50 ? Math.round((Number(r.price - t.p50) / Number(t.p50)) * 100) : null;
}

function Item({ r, delta, copy }: { r: Row; delta: number | null; copy?: boolean }) {
  const c = compact(r.price, r.currency, false, true);
  return (
    <Link href={`/jobs/${r.code}`} tabIndex={copy ? -1 : undefined} aria-hidden={copy || undefined} className="relative inline-flex items-baseline gap-2.5 px-[18px] h-[46px] leading-[46px] shrink-0 hover:bg-white/15 border-l border-white/10">
      <span className="font-mono text-[10px] font-bold px-[7px] py-[3px] rounded-[6px] leading-none self-center" style={{ background: r.hue_solid, color: inkOn(r.hue_solid) }}>{r.field_id}</span>
      <span className="font-mono text-[15px] font-bold text-oink">{c.symbol}{c.figure}{c.unit}</span>
      {delta !== null && <span className="font-mono text-[10.5px]" style={{ color: delta >= 0 ? "var(--color-verified)" : "var(--color-brand)" }}>{delta >= 0 ? "▲" : "▼"}{Math.abs(delta)}%<span className="sr-only"> against the typical price</span></span>}
      <span className="text-[12.5px] text-oink max-w-[190px] truncate">{r.title}</span>
      <span className="font-mono text-[10.5px] text-oink-2">{r.code}</span>
      {r.demo && <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-oink-2 border border-white/25 rounded-full px-1.5 leading-[16px] self-center">demo</span>}
    </Link>
  );
}

export function SettledTape({ rows, typical }: { rows: Row[]; typical: Map<string, Typical> }) {
  if (!rows.length) return null;
  // the strip runs over two copies of the rows so it loops without a seam; the second copy is out of the tab order and hidden from readers
  const secs = Math.max(30, rows.length * 7);
  return (
    <section aria-label="Settled most recently" className="market-tape rounded-[20px] bg-brand-deep shadow-[var(--lift-2)] overflow-hidden flex items-center h-[46px] min-w-0">
      <span className="shrink-0 h-full inline-flex items-center gap-2 px-4 bg-brand">
        <span aria-hidden className="w-2 h-2 rounded-full bg-ink" />
        <span className="text-[10px] font-bold tracking-[0.13em] uppercase text-ink">Settled</span>
      </span>
      <div className="market-tape-view flex-1 min-w-0 overflow-hidden">
        <div className="market-tape-run flex w-max" style={{ animationDuration: `${secs}s` }}>
          {rows.map((r) => <Item key={r.code} r={r} delta={vsTypical(r, typical)} />)}
          {rows.map((r) => <Item key={`again-${r.code}`} r={r} delta={vsTypical(r, typical)} copy />)}
        </div>
      </div>
      <style>{`
        @keyframes market-tape { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        .market-tape-run { animation: market-tape linear infinite; }
        .market-tape:hover .market-tape-run, .market-tape:focus-within .market-tape-run { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) {
          .market-tape-run { animation: none; }
          .market-tape-view { overflow-x: auto; }
          .market-tape-run > [aria-hidden="true"] { display: none; }
        }
      `}</style>
    </section>
  );
}
