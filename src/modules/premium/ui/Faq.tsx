"use client";
// What a member asks before paying (user 2026-11-28: the page must sell): how to pay, cancelling, credits, the fee, and whether money buys a
// better place. One question open at a time; its answer unfolds, the chevron turns, and nothing moves for reduced motion. The answers are
// written by the page from the plan rows and the price list, never by hand here.
import { useId, useState } from "react";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { Icon } from "@/ui/icons";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const still = !!useReducedMotion();
  const id = useId();
  return (
    <LazyMotion features={domAnimation}>
      <section aria-labelledby={`${id}-h`} className="grid grid-cols-[minmax(0,1fr)] gap-5 content-start min-w-0">
        <h2 id={`${id}-h`} className="font-display font-[800] text-[32px] md:text-[44px] leading-none tracking-[-0.04em]">Questions</h2>
        <ul className="grid rounded-[24px] bg-surface border border-line overflow-hidden">
          {items.map((it, i) => {
            const on = open === i;
            return (
              <li key={it.q} className={i ? "border-t border-line-2" : ""}>
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={`${id}-a${i}`} onClick={() => setOpen(on ? null : i)}
                    className="w-full flex items-center justify-between gap-4 px-5 md:px-6 py-4 text-left text-[15.5px] font-semibold text-ink cursor-pointer transition-colors hover:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
                    {it.q}
                    <Icon name="chevron" size={16} className={`shrink-0 text-ink-2 transition-transform duration-300 motion-reduce:transition-none ${on ? "-rotate-90" : "rotate-90"}`} />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <m.div id={`${id}-a${i}`} key="a" className="overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                      transition={still ? { duration: 0 } : { duration: 0.4, ease: EASE }}>
                      <p className="px-5 md:px-6 pb-5 text-[14.5px] leading-[1.6] text-ink-2 max-w-[68ch]">{it.a}</p>
                    </m.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </section>
    </LazyMotion>
  );
}
