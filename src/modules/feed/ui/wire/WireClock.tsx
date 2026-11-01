"use client";
// The Wire's clock: how old the newest post is, counting up while you read; "Live" while it is under an hour old, "Quiet" after.
// The served instant is a prop, so the first client frame says exactly what the server said. A hairline crosses once a minute;
// under reduced motion the line is not drawn and the figure still updates.
import { useEffect, useState } from "react";

const MIN = 60_000, HOUR = 3_600_000, DAY = 86_400_000;
function split(ms: number): { n: number; word: string } {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return { n: s, word: s === 1 ? "second ago" : "seconds ago" };
  if (ms < HOUR) { const m = Math.floor(ms / MIN); return { n: m, word: m === 1 ? "minute ago" : "minutes ago" }; }
  if (ms < DAY) { const h = Math.floor(ms / HOUR); return { n: h, word: h === 1 ? "hour ago" : "hours ago" }; }
  const d = Math.floor(ms / DAY); return { n: d, word: d === 1 ? "day ago" : "days ago" };
}

export function WireClock({ newestAt, served, today, reach, hue }: { newestAt: number | null; served: number; today: number; reach: string | null; hue: { solid: string; deep: string } }) {
  const [elapsed, setElapsed] = useState(0);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const mount = performance.now();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const t0 = setTimeout(() => setStill(reduced), 0);
    const id = setInterval(() => setElapsed(Math.floor((performance.now() - mount) / 1000) * 1000), 1000);
    return () => { clearTimeout(t0); clearInterval(id); };
  }, []);
  // the room's own inks (--room-*), so the clock reads the same on the dark masthead and on paper (hamilton/uiexperiment)
  if (newestAt === null) return <p className="text-[13px]" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>Nothing has been posted yet. When the first line goes up it is dated, and this says how old it is.</p>;
  const now = served + elapsed;
  const age = now - newestAt;
  const { n, word } = split(age);
  const live = age < HOUR;
  const through = (now % MIN) / MIN;
  return (
    <div className="grid gap-2 justify-items-start">
      <p className="flex items-baseline gap-x-1.5 gap-y-0.5 flex-wrap text-[13.5px]" style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>
        <b className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: live ? `color-mix(in srgb, ${hue.solid} 45%, var(--room-ink, var(--color-ink)))` : "var(--room-ink-3, var(--color-ink-3))" }}>{live ? "Live" : "Quiet"}</b>
        <span>newest <b className="font-bold" style={{ fontVariantNumeric: "tabular-nums", color: "var(--room-ink, var(--color-ink))" }}>{n}</b> {word}</span>
        {today > 0 && <><span aria-hidden>·</span><span><b className="font-bold" style={{ color: "var(--room-ink, var(--color-ink))" }}>{today}</b> today</span></>}
        {reach && reach !== "Today" && <><span aria-hidden className="hidden sm:inline">·</span><span className="basis-full sm:basis-auto">reaching back to {reach}</span></>}
      </p>
      <span aria-hidden className="relative block h-[2px] w-full max-w-[430px] rounded-full overflow-hidden" style={{ background: "var(--room-line, var(--color-line))" }}>
        {!still && <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-linear" style={{ width: `${through * 100}%`, background: hue.solid }} />}
      </span>
    </div>
  );
}
