"use client";
// The questions asked before joining (client 2026-12-01): each slides in from its own side as it comes into view, the left and right in
// turn, and opens smoothly to its answer, its plus turning into a cross. Every answer is in the markup, open or not, for a reader and a
// crawler (the page also writes them as FAQ structured data). Every size is in the page's scale (the user, 2026-12-01).
import { useState } from "react";
import { m } from "motion/react";
import { EASE, Eyebrow, Fill } from "./Bits";
import { FAQ } from "./faq-data";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="questions" aria-labelledby="lp-faq-h" className="grid gap-[calc(var(--u)*48)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-[calc(var(--u)*96)]">
      <div className="grid gap-[calc(var(--u)*20)] content-start justify-items-start lg:sticky lg:top-[calc(var(--u)*120)] lg:self-start">
        <Eyebrow>Questions</Eyebrow>
        <Fill kind="sweep" id="lp-faq-h" lines={["Asked before", "joining."]} className="lp-display lp-d2" />
      </div>
      <ul className="grid gap-[calc(var(--u)*14)]">
        {FAQ.map((f, i) => {
          const on = open === i;
          return (
            <m.li key={f.q} initial={{ x: i % 2 ? 60 : -60, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.75, ease: EASE, delay: (i % 4) * 0.05 }}
              className={`lp-faq rounded-[calc(var(--u)*26)] bg-surface ${on ? "lp-faq-on" : ""}`}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`lp-faq-${i}`} onClick={() => setOpen(on ? null : i)}
                  className="w-full flex items-center justify-between gap-[calc(var(--u)*20)] text-left px-[calc(var(--u)*28)] py-[calc(var(--u)*26)] text-[max(16px,calc(var(--u)*21))] font-semibold tracking-[-0.01em] text-ink cursor-pointer">
                  {f.q}
                  <span aria-hidden className="lp-faq-plus relative grid place-items-center size-[max(34px,calc(var(--u)*44))] shrink-0 rounded-full bg-sunk"><span /><span /></span>
                </button>
              </h3>
              <div id={`lp-faq-${i}`} className="lp-faq-body grid" data-open={on || undefined}>
                <div className="min-h-0 overflow-hidden"><p className="lp-body px-[calc(var(--u)*28)] pb-[calc(var(--u)*26)] text-ink-2 max-w-[62ch]">{f.a}</p></div>
              </div>
            </m.li>
          );
        })}
      </ul>
    </section>
  );
}
