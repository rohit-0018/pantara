"use client";
// News in the Wire's side column (client call 2026-11-26, 35:08: "an animated section that shows important news coming in"), in the place
// of the window switch that sat on "Named most on the Wire". Pantara has no news source yet, so every line here is a sample and says so on
// itself; none of them is real news. The lines slide in one by one; then a new one comes in at the top every few seconds and the oldest
// leaves at the foot, paused while the pointer or the keyboard is on the card. Under reduced motion the lines stand still.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import "./wire-depth.css";

export type NewsItem = { id: string; topic: string; title: string; breaking?: boolean; /** a live headline: its publisher's page and time */ url?: string; at?: string };

/** Placeholder lines until a news feed is connected. Plain business headlines with no real names, each marked Sample where it shows. */
export const SAMPLE_NEWS: NewsItem[] = [
  { id: "n1", topic: "Markets", title: "Central bank holds its rate and hints at a cut next quarter", breaking: true },
  { id: "n2", topic: "Trade", title: "Port strike slows freight on the north coast" },
  { id: "n3", topic: "Tech", title: "Cloud outage takes card payments down for an hour" },
  { id: "n4", topic: "Funding", title: "Seed rounds for infrastructure start-ups up a third this quarter" },
  { id: "n5", topic: "Energy", title: "Oil rises after a supply cut is announced", breaking: true },
  { id: "n6", topic: "Policy", title: "New rules on stablecoin reserves come into force" },
  { id: "n7", topic: "Jobs", title: "Demand for security auditors outpaces supply" },
];

const TOPIC_HUE: Record<string, string> = {
  Markets: "var(--color-verified)", Trade: "var(--color-delivered)", Tech: "var(--color-open)", Funding: "var(--color-d-sc)",
  Energy: "var(--color-brand)", Policy: "var(--color-disputed)", Jobs: "var(--color-held)",
};
/** How many lines the card shows, and how often a new one comes in. */
export const NEWS_SHOWN = 4;
const EVERY_MS = 5200;

/** The lines on show when `at` is the newest: newest first, wrapping round the list. */
export function newsAt(items: NewsItem[], at: number, shown = NEWS_SHOWN): NewsItem[] {
  const n = items.length;
  return Array.from({ length: Math.min(shown, n) }, (_, k) => items[(((at - k) % n) + n) % n]!);
}

const ago = (at: string) => { const m = Math.max(1, Math.round((Date.now() - Date.parse(at)) / 60_000)); return m < 60 ? `${m}m` : `${Math.round(m / 60)}h`; };

/** `live`: headlines from the feeds (feed.news), each a link out to its publisher; else the marked samples. */
export function News({ items = SAMPLE_NEWS, live = false }: { items?: NewsItem[]; live?: boolean }) {
  const calm = useReducedMotion();
  const [at, setAt] = useState(NEWS_SHOWN - 1);
  const [first, setFirst] = useState(true); // the first lines come in one by one; later arrivals come in alone
  const held = useRef(false);
  useEffect(() => {
    if (calm) return;
    const t = setTimeout(() => setFirst(false), 1200);
    const id = setInterval(() => { if (!held.current && document.visibilityState === "visible") setAt((n) => n + 1); }, EVERY_MS);
    return () => { clearTimeout(t); clearInterval(id); };
  }, [calm]);
  const lines = newsAt(items, at);
  return (
    <ol aria-label={live ? "News" : "Sample news"} aria-live="off" className="relative grid gap-1 -mx-1.5 overflow-hidden"
      onPointerEnter={() => { held.current = true; }} onPointerLeave={() => { held.current = false; }} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }}>
      {/* the same first frame on the server and in the browser whatever the motion setting (no hydration mismatch); under reduced motion
          the slide takes no time and nothing new comes in */}
      <AnimatePresence mode="popLayout">
        {lines.map((x, k) => (
          // travel only: a line is readable from its first frame, it slides in from the right; the brand tint that marks it new fades in CSS (.wire-news)
          <motion.li key={x.id} layout={!calm} data-news={x.id}
            initial={{ x: 36 }} animate={{ x: 0 }} exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.2 } }}
            transition={calm ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 30, delay: first ? k * 0.14 : 0 }}
            style={{ "--d": `${first ? k * 140 : 0}ms` } as React.CSSProperties}
            className="wire-news grid grid-cols-[3px_minmax(0,1fr)] gap-x-2.5 rounded-[12px] px-1.5 py-2">
            <span aria-hidden className="row-span-2 self-stretch rounded-[2px]" style={{ background: TOPIC_HUE[x.topic] ?? "var(--color-ink-3)" }} />
            <span className="flex items-center gap-1.5 text-[11.5px] font-semibold leading-4 min-w-0">
              {x.breaking && <span className="text-disputed-deep">Breaking</span>}
              <span className="text-ink-2">{x.topic}</span>
              {live && x.at ? <span suppressHydrationWarning className="ml-auto shrink-0 text-[10.5px] text-ink-3 tabular-nums">{ago(x.at)}</span>
                : <span className="ml-auto shrink-0 rounded-full px-1.5 leading-[16px] text-[10.5px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">Sample</span>}
            </span>
            {live && x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="text-[13.5px] font-semibold leading-[1.3] text-ink hover:underline underline-offset-2">{x.title}</a>
              : <span className="text-[13.5px] font-semibold leading-[1.3] text-ink">{x.title}</span>}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
