// Every settlement, plotted (prototype legacy/src/components/Spread.tsx): one outlined circle per settled job on a log axis, the
// middle half of the field as a band, the median as the filled mark with its figure. A field under three settlements is left blank
// rather than given a number nobody can stand behind.
import Link from "next/link";
import { compact } from "@/ui/proto";
import type { settledPrices } from "../consensus-queries";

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
  return (
    <section id="spread" className="grid gap-5 scroll-mt-20">
      <div className="grid gap-1.5 max-w-[680px]">
        <h2 className="font-display font-[800] text-[22px] md:text-[28px] tracking-[-0.035em] leading-none">Where the money actually landed</h2>
        <p className="text-[13.5px] text-ink-2">One circle per settled job, {low === high ? <>at {say(low, currency)}</> : <>from {say(low, currency)} to {say(high, currency)}</>}. The filled mark is the median, the band the middle half.{rows.some((r) => r.thin) ? " A field with fewer than three has circles only." : ""}</p>
      </div>
      <div className="rounded-[20px] bg-surface p-4 md:p-6 grid gap-1 overflow-hidden">
        <div className="relative h-5 ml-0 md:ml-[230px]" aria-hidden>
          {ticks.map((t) => <span key={String(t)} className={`absolute${/^[25]0*$/.test(String(t)) ? " max-sm:hidden" : ""} -translate-x-1/2 font-mono text-[10.5px] text-ink-3`} style={{ left: x(t) }}>{say(t, currency)}</span>)}
        </div>
        {rows.map((r) => {
          const pts = prices.byField.get(r.fieldId) ?? [];
          return (
            <div key={r.fieldId} className="grid md:grid-cols-[230px_minmax(0,1fr)] gap-x-0 gap-y-1 items-center py-2.5 border-t border-line-2">
              <Link href={hrefFor(r.fieldId)} className="flex items-baseline gap-2 min-w-0 hover:underline">
                <span aria-hidden className="w-[3px] h-[11px] rounded-[2px] self-center shrink-0" style={{ background: r.solid }} />
                <span className="hue-ink text-[13px] font-semibold truncate" style={{ "--hue-ink": r.hue.deep } as React.CSSProperties}>{r.fieldName}</span>
                <span className="font-mono text-[11px] text-ink-3 shrink-0">{r.n} settled</span>
              </Link>
              <div className="relative h-9" role="img" aria-label={r.thin ? `${r.fieldName}: ${r.n} settled, no median yet` : `${r.fieldName}: median ${say(r.p50!, currency)}, middle half ${say(r.p25!, currency)} to ${say(r.p75!, currency)}, from ${r.n} jobs`}>
                <span aria-hidden className="absolute left-0 right-0 top-[22px] h-px bg-line" />
                {!r.thin && <span aria-hidden className="absolute top-[16px] h-3 rounded-full" style={{ left: x(r.p25!), width: `calc(${x(r.p75!)} - ${x(r.p25!)})`, background: r.hue.room }} />}
                {pts.map((p) => <span key={p.code} aria-hidden className="absolute top-[17px] w-2.5 h-2.5 -ml-[5px] rounded-full border-[1.5px] bg-surface" style={{ left: x(p.price), borderColor: r.solid }} />)}
                {!r.thin && <>
                  <span aria-hidden className="absolute top-[15px] w-3.5 h-3.5 -ml-[7px] rounded-full border-2 border-surface" style={{ left: x(r.p50!), background: r.hue.deep }} />
                  <span aria-hidden className="hue-ink absolute top-0 -translate-x-1/2 font-mono text-[11px] font-bold whitespace-nowrap" style={{ left: `clamp(24px, ${x(r.p50!)}, calc(100% - 24px))`, "--hue-ink": r.hue.deep } as React.CSSProperties}>{say(r.p50!, currency)}</span>
                </>}
              </div>
            </div>
          );
        })}
        <div className="flex justify-between gap-3 font-mono text-[11px] text-ink-3 pt-2"><span>{say(low, currency)} cheapest settled</span><span>dearest settled {say(high, currency)}</span></div>
      </div>
    </section>
  );
}
