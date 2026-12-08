// Every settlement, plotted (prototype legacy/src/components/Spread.tsx): one outlined circle per settled job on a log axis, the
// middle half of the field as a band, the median as the filled mark with its figure. A field under three settlements is left blank
// rather than given a number nobody can stand behind. 2026-12-08: under a heading with its count, in a ringed card; once the card is seen
// (ui/motion Reveal) each field's band grows from its low end, its settlements pop on in turn and the median lands last with its figure.
import Link from "next/link";
import { compact } from "@/ui/proto";
import { Reveal } from "@/ui/motion";
import type { settledPrices } from "../consensus-queries";
import { Info } from "./Info";
import { H2, COUNT } from "./type";
import "./prices.css";

type Row = { fieldId: string; fieldName: string; hue: { room: string; deep: string }; solid: string; n: number; thin: boolean; p25: bigint | null; p50: bigint | null; p75: bigint | null };

const say = (minor: bigint, currency: string) => { const c = compact(minor, currency); return `${c.symbol}${c.figure}${c.unit}`; };

export function Spread({ rows, prices, hrefFor }: { rows: Row[]; prices: Awaited<ReturnType<typeof settledPrices>>; hrefFor: (field: string) => string }) {
  const { low, high, currency } = prices;
  if (!low || !high) return null;
  const lo = Math.log10(Number(low)); const hi = Math.log10(Number(high));
  const pad = hi - lo < 0.5 ? (0.5 - (hi - lo)) / 2 : 0.05;
  const a = lo - pad; const z = hi + pad;
  const x = (v: bigint) => `${((Math.log10(Math.max(1, Number(v))) - a) / (z - a)) * 100}%`;
  const ticks: bigint[] = [];
  for (let e = Math.ceil(a); e <= Math.floor(z); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (Math.log10(v) >= a && Math.log10(v) <= z) ticks.push(BigInt(Math.round(v))); }
  const total = rows.reduce((t, r) => t + (prices.byField.get(r.fieldId)?.length ?? 0), 0);
  let dot = 0;
  return (
    <section id="spread" aria-labelledby="spread-h" className="arrive grid gap-4 scroll-mt-20 min-w-0" style={{ "--delay": "140ms" } as React.CSSProperties}>
      <div className="flex items-center gap-2.5">
        <h2 id="spread-h" className={H2}>Where the money landed <span className={COUNT}>{total}</span></h2>
        <Info about="the plot" text="One circle per settled job. The filled mark is the median, the band the middle half. A field with fewer than three has circles only." />
      </div>
      <Reveal className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] p-4 md:p-5 grid gap-1 overflow-hidden min-w-0">
        <div className="relative h-5 ml-0 md:ml-[200px]" aria-hidden>
          {ticks.map((t) => <span key={String(t)} className={`absolute${/^[25]0*$/.test(String(t)) ? " max-sm:hidden" : ""} -translate-x-1/2 text-[11px] tabular-nums text-ink-3`} style={{ left: x(t) }}>{say(t, currency)}</span>)}
        </div>
        {rows.map((r, row) => {
          const pts = prices.byField.get(r.fieldId) ?? [];
          return (
            <div key={r.fieldId} className="grid md:grid-cols-[200px_minmax(0,1fr)] gap-x-0 gap-y-1 items-center py-3 border-t border-line">
              <Link href={hrefFor(r.fieldId)} className="flex items-baseline gap-2 min-w-0 pr-3 hover:underline underline-offset-2">
                <span aria-hidden className="w-[3px] h-[11px] rounded-[2px] self-center shrink-0" style={{ background: r.solid }} />
                <span className="hue-ink text-[13.5px] font-semibold truncate" style={{ "--hue-ink": r.hue.deep } as React.CSSProperties}>{r.fieldName}</span>
                <span className="text-[12px] text-ink-3 tabular-nums shrink-0">{r.n} settled</span>
              </Link>
              <div className="relative h-9" role="img" aria-label={r.thin ? `${r.fieldName}: ${r.n} settled, too few to say a median` : `${r.fieldName}: median ${say(r.p50!, currency)}, middle half ${say(r.p25!, currency)} to ${say(r.p75!, currency)}, from ${r.n} jobs`}>
                <span aria-hidden className="absolute left-0 right-0 top-[22px] h-px bg-line" />
                {!r.thin && <span aria-hidden className="grow-x absolute top-[16px] h-3 rounded-full" style={{ left: x(r.p25!), width: `calc(${x(r.p75!)} - ${x(r.p25!)})`, background: r.hue.room, "--i": Math.min(row, 6) } as React.CSSProperties} />}
                {pts.map((p) => <span key={p.code} aria-hidden title={`${p.code} · ${say(p.price, currency)}`} className="pop absolute top-[17px] w-2.5 h-2.5 -ml-[5px] rounded-full border-[1.5px] bg-surface" style={{ left: x(p.price), borderColor: r.solid, "--i": 2 + Math.min(dot++, 14) } as React.CSSProperties} />)}
                {!r.thin && <>
                  <span aria-hidden className="pop absolute top-[15px] w-3.5 h-3.5 -ml-[7px] rounded-full border-2 border-surface" style={{ left: x(r.p50!), background: r.hue.deep, "--i": 16 } as React.CSSProperties} />
                  <span aria-hidden className="fade-in hue-ink absolute top-0 -translate-x-1/2 text-[11.5px] font-bold tabular-nums whitespace-nowrap" style={{ left: `clamp(24px, ${x(r.p50!)}, calc(100% - 24px))`, "--hue-ink": r.hue.deep, "--i": 6 } as React.CSSProperties}>{say(r.p50!, currency)}</span>
                </>}
              </div>
            </div>
          );
        })}
        <dl className="flex justify-between gap-3 text-[12.5px] tabular-nums pt-3 border-t border-line">
          <div className="flex gap-1.5"><dt className="text-ink-3">Lowest</dt><dd className="font-semibold text-ink">{say(low, currency)}</dd></div>
          <div className="flex gap-1.5"><dt className="text-ink-3">Highest</dt><dd className="font-semibold text-ink">{say(high, currency)}</dd></div>
        </dl>
      </Reveal>
    </section>
  );
}
