"use client";
// What money never buys (legacy/src/app/premium FREE_FOREVER and "What paying may move"): the moves free on every plan, each a tile whose
// tick draws itself in turn as the panel comes into view, and the one promise under them: no plan buys a better place. True of this
// build: plans set caps, credits, reach and SEO scans only; no ranking, score or search reads a plan. Fewer words (user 2026-11-27: "any
// text that is unwanted info in this page remove it"): the lines on what paying may move, and the line under the tiles, are gone.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";

const FREE = ["Post a job", "Take a job", "Make an offer", "Tick a delivery you received", "Be paid", "Keep your score", "Join a room", "Be found"];
const EASE = [0.16, 1, 0.3, 1] as const;

export function NeverForSale() {
  const still = !!useReducedMotion();
  const seen = { once: true, margin: "-40px" } as const;
  return (
    <LazyMotion features={domAnimation}>
      <section aria-label="What money never buys" className="rounded-[28px] bg-surface p-6 grid gap-5 content-start min-w-0">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h2 className="font-display font-[800] text-[24px] leading-none tracking-[-0.03em]">Free on every plan</h2>
          <span className="text-[12.5px] font-semibold text-ink-3">The {FREE.length} things money never buys</span>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {FREE.map((f, i) => (
            <m.li key={f} className="flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[13px] font-semibold" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}
              initial={still ? false : { y: 14, scale: 0.97 }} whileInView={{ y: 0, scale: 1 }} viewport={seen} transition={{ duration: 0.6, ease: EASE, delay: i * 0.05 }}>
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0">
                <circle cx="12" cy="12" r="11" fill="var(--color-verified)" />
                <m.path d="m7.4 12.6 3.1 3.1 6.1-6.6" stroke="#1b1420" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={seen} transition={{ duration: 0.45, ease: EASE, delay: 0.25 + i * 0.05 }} />
              </svg>
              {f}
            </m.li>
          ))}
        </ul>
        <div className="rounded-[18px] p-4 grid gap-1" style={{ background: "var(--color-disputed-room)", boxShadow: "inset 5px 0 0 var(--color-disputed)" }}>
          <span className="font-display font-[800] text-[18px] tracking-[-0.02em]" style={{ color: "var(--color-disputed-deep)" }}><span aria-hidden>⊘ </span>Never a better place</span>
          <span className="text-[13px]">No plan moves a score, a search result or the order of the Market.</span>
        </div>
      </section>
    </LazyMotion>
  );
}
