// The Market's own chart (client call 2026-11-07: Bklit-style charts on the Market): what settled on Pantara each week of the last twelve,
// in the reader's currency, from confirmed work only. A week with nothing settled breaks the line rather than drawing a zero.
import { Area } from "@/ui/proto";
import { fmt } from "@/core/money";

export function SettledTrend({ weeks, currency }: { weeks: { week: string; total: bigint; n: number }[]; currency: string }) {
  const filled = weeks.filter((w) => w.n > 0);
  if (filled.length < 3) return null; // too few weeks to draw a line that means anything
  const total = filled.reduce((t, w) => t + w.total, 0n);
  const jobs = filled.reduce((t, w) => t + w.n, 0);
  const points = weeks.map((w) => (w.n > 0 ? Number(w.total) / 100 : null));
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <section aria-label="Settled on Pantara, last 12 weeks" className="rounded-[24px] bg-surface p-4 md:p-5 grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-[13px] font-semibold">Settled on Pantara, last 12 weeks</b>
        <span className="text-[12.5px] text-ink-2"><b className="text-ink tabular-nums">{fmt(total, currency)}</b> across {jobs.toLocaleString("en-GB")} confirmed job{jobs === 1 ? "" : "s"} in {currency}</span>
      </div>
      <Area points={points} height={84} hue="var(--color-verified)" labels={weeks.map((w) => `week of ${day(w.week)}`)} prefix={fmt(0n, currency).replace(/[\d.,\s]/g, "")} />
    </section>
  );
}
