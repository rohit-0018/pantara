// The Wire right now, a card in its side column (the masthead's clock and the chart that sat over the feed, user 2026-11-27): how old the
// newest post is, counting up while you read, and posts a day over the last 30 days (client call 2026-11-07). The chart draws nothing
// while the Wire has fewer than three posts; the clock always says something.
import { Area } from "@/ui/proto";
import { WIRE_HUE } from "./WirePost";
import { WireClock } from "./WireClock";
import { Card } from "./Flank";

export function WirePulse({ days, clock }: { days: { day: string; n: number }[]; clock: { newestAt: number | null; served: number; today: number; reach: string | null } }) {
  const total = days.reduce((t, d) => t + d.n, 0);
  const week = days.slice(-7).reduce((t, d) => t + d.n, 0);
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <Card title="Right now">
      <WireClock {...clock} hue={WIRE_HUE} />
      {total >= 3 && (
        <figure aria-label="Posts a day, last 30 days" className="grid gap-2 min-w-0">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12.5px] text-ink-2">
            <span>Posts a day, last 30 days</span>
            <span><b className="text-ink tabular-nums">{total.toLocaleString("en-GB")}</b> · {week.toLocaleString("en-GB")} this week</span>
          </figcaption>
          <Area points={days.map((d) => d.n)} height={56} hue={WIRE_HUE.solid} labels={days.map((d) => day(d.day))} />
        </figure>
      )}
    </Card>
  );
}
