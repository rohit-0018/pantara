"use client";
// A check in flight (Kirill's review: "add an SEO/GEO loading experience"): the four steps a scan goes through with the one in hand
// breathing, a bar that eases forward, the clock, and a live region that says each step once. The page reads itself again every few
// seconds (as studio/ui/AiWork does) until the row says done, and the card gives way to the finished one, whose report then opens.
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { LOAD_STEPS, clock, progressOf, type CardView } from "../report";
import { MarketChip, StateChip } from "./bits";
import { SEO_HUE } from "./hue";

const POLL_MS = 4000;
/** After this the page stops asking on its own (a local build with no worker leaves a scan queued) and offers a press instead. */
const GIVE_UP_MS = 15 * 60_000;

export function LiveScan({ c }: { c: CardView }) {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null); // null on the server and the first paint: the clock starts once mounted
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  useEffect(() => {
    const from = Date.now();
    const t = setInterval(() => {
      if (Date.now() - from > GIVE_UP_MS) { clearInterval(t); setGaveUp(true); return; }
      if (!document.hidden) router.refresh(); // a hidden tab waits; the next visible tick reads it
    }, POLL_MS);
    return () => clearInterval(t);
  }, [router]);

  const elapsed = now === null ? 0 : now - new Date(c.createdIso).getTime();
  const p = progressOf(c.state, elapsed, c.step); // the step the row says, as the scan moves (client call 2026-11-24)
  const doing = p.waiting ? "In the queue" : LOAD_STEPS[p.step];

  return (
    <article aria-labelledby={`live-${c.id}`} className="sm:col-span-2 seo-open rounded-[20px] bg-surface p-5 md:p-6 grid gap-5 min-w-0"
      style={{ boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${SEO_HUE.solid} 50%, transparent)` }}>
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <StateChip state={c.state} />
            <span className="text-[12px] text-ink-3 tabular-nums" aria-hidden>{clock(elapsed)}</span>
          </div>
          <h3 id={`live-${c.id}`} className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-[1.05] break-all">Checking {c.host}</h3>
          {c.markets.length > 0 && <div className="flex flex-wrap gap-1.5">{c.markets.map((m) => <MarketChip key={m} name={m} />)}</div>}
        </div>
        <span className="font-display font-[800] text-[30px] md:text-[36px] tracking-[-0.04em] tabular-nums leading-none text-ink" aria-hidden>{p.pct}%</span>
      </div>

      <div role="progressbar" aria-label={`Checking ${c.host}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.pct} aria-valuetext={`${p.pct}%, ${doing}`} className="h-2 rounded-full bg-sunk overflow-hidden">
        <div className="seo-bar h-full rounded-full" style={{ width: `${p.pct}%`, background: SEO_HUE.solid }} />
      </div>

      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {LOAD_STEPS.map((label, i) => {
          const st = p.done || i < p.step ? "done" : i === p.step ? "now" : "next";
          return (
            // finishing, the steps light one after another (Checks keeps the card a moment once the check lands)
            <li key={label} className="flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 transition-colors duration-300"
              style={p.done ? { background: `color-mix(in srgb, ${SEO_HUE.solid} 10%, var(--color-surface))`, transitionDelay: `${i * 180}ms` } : st === "now" ? { background: `color-mix(in srgb, ${SEO_HUE.solid} 16%, var(--color-surface))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${SEO_HUE.solid} 45%, transparent)` } : { background: "var(--color-sunk)" }}>
              <StepMark st={st} />
              <span className={`text-[13px] font-semibold ${st === "next" ? "text-ink-3" : "text-ink"}`}>{label}</span>
              <span className="sr-only">{st === "done" ? " (done)" : st === "now" ? (p.waiting ? " (waiting for a turn)" : " (now)") : " (next)"}</span>
            </li>
          );
        })}
      </ol>

      <p aria-live="polite" className="sr-only">{`Checking ${c.host}: ${doing}`}</p>
      <p className="text-[12.5px] text-ink-3">
        {gaveUp
          ? <>Still not landed. <button type="button" onClick={() => router.refresh()} className="font-semibold text-ink underline underline-offset-2 cursor-pointer">Look again</button></>
          : p.slow ? "Still in the queue. It keeps its place, and this page looks again every few seconds."
          : "Usually under a minute. A notice lands when it is ready."}
      </p>
    </article>
  );
}

function StepMark({ st }: { st: "done" | "now" | "next" }) {
  const box: CSSProperties = st === "done"
    ? { background: `color-mix(in srgb, ${SEO_HUE.solid} 24%, var(--color-surface))`, color: "var(--color-ink)" }
    : st === "now" ? { background: "transparent", boxShadow: `inset 0 0 0 1.5px ${SEO_HUE.solid}` } : { boxShadow: "inset 0 0 0 1.5px var(--color-line)" };
  return (
    <span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-[7px]" style={box}>
      {st === "done" && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="seo-tick" d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
      {st === "now" && <span className="seo-breathe block size-2.5 rounded-[3px]" style={{ background: SEO_HUE.solid }} />}
    </span>
  );
}
