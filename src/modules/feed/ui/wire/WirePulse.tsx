// The Wire's chart (client call 2026-11-07): posts a day over the last 30 days, so a reader sees at a glance whether the Wire is busy.
import { Area } from "@/ui/proto";
import { WIRE_HUE } from "./WirePost";

export function WirePulse({ days }: { days: { day: string; n: number }[] }) {
  const total = days.reduce((t, d) => t + d.n, 0);
  if (total < 3) return null;
  const week = days.slice(-7).reduce((t, d) => t + d.n, 0);
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <section aria-label="Posts a day, last 30 days" className="rounded-[24px] bg-surface p-4 md:p-5 grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-[13px] font-semibold">Posts a day, last 30 days</b>
        <span className="text-[12.5px] text-ink-2"><b className="text-ink tabular-nums">{total.toLocaleString("en-GB")}</b> posts · {week.toLocaleString("en-GB")} this week</span>
      </div>
      <Area points={days.map((d) => d.n)} height={72} hue={WIRE_HUE.solid} labels={days.map((d) => day(d.day))} />
    </section>
  );
}
