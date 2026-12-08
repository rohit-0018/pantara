"use client";
// What a member asks before paying (user 2026-11-28: the page must sell): how to pay, cancelling, credits, the fee, and whether money buys a
// better place. 2026-12-08 (the owner: a cleaner design in the 2026-12-07 pages' language): the questions in three ringed cards by topic,
// side by side from 1024 up, each led by its icon in a soft square with its count; one question open at a time, its answer unfolding under
// it on a sunk ground. The answers are written by the page from the plan rows and the price list, never by hand here.
import { useId, useState } from "react";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";
import type { Question, QuestionTopic } from "./questions";

const EASE = [0.16, 1, 0.3, 1] as const;
const TOPICS: { id: QuestionTopic; name: string; icon: IconName }[] = [
  { id: "pay", name: "Paying", icon: "card" },
  { id: "get", name: "What you get", icon: "crown" },
  { id: "same", name: "On every plan", icon: "shield" },
];

export function Faq({ items }: { items: Question[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const still = !!useReducedMotion();
  const id = useId();
  const groups = TOPICS.map((t) => ({ ...t, qs: items.map((it, i) => ({ ...it, i })).filter((it) => it.topic === t.id) })).filter((g) => g.qs.length > 0);
  return (
    <LazyMotion features={domAnimation}>
      <section aria-labelledby={`${id}-h`} className="grid grid-cols-[minmax(0,1fr)] gap-5 content-start min-w-0">
        <h2 id={`${id}-h`} className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Questions <span className="text-ink-3 tabular-nums">{items.length}</span></h2>
        <div className="grid gap-4 lg:grid-cols-3 items-start min-w-0">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`${id}-${g.id}`} className="scroll-rise grid gap-1 content-start rounded-[20px] bg-surface p-2 min-w-0 shadow-[inset_0_0_0_1px_var(--color-line)]">
              <h3 id={`${id}-${g.id}`} className="flex items-center gap-2.5 px-2.5 pt-2 pb-2.5 font-display font-[800] text-[16px] tracking-[-0.02em] leading-tight">
                <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[11px] bg-brand-soft text-brand-ink"><Icon name={g.icon} size={17} /></span>
                <span className="min-w-0">{g.name} <span className="text-ink-3 tabular-nums">{g.qs.length}</span></span>
              </h3>
              <ul className="grid gap-1">
                {g.qs.map((it) => {
                  const on = open === it.q;
                  return (
                    <li key={it.q} className={`rounded-[14px] min-w-0 transition-colors duration-200 motion-reduce:transition-none ${on ? "bg-sunk" : ""}`}>
                      <h4>
                        <button type="button" aria-expanded={on} aria-controls={`${id}-a${it.i}`} onClick={() => setOpen(on ? null : it.q)}
                          className={`group w-full flex items-center justify-between gap-3 rounded-[14px] px-3 py-3 text-left text-[14.5px] font-semibold leading-snug text-ink cursor-pointer transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${on ? "" : "hover:bg-[color:var(--tint-brand)]"}`}>
                          <span className="min-w-0">{it.q}</span>
                          <span aria-hidden className={`grid place-items-center size-7 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${on ? "bg-surface text-ink" : "bg-sunk text-ink-2 group-hover:text-ink"}`}>
                            <Icon name="chevron" size={14} className={`transition-transform duration-300 motion-reduce:transition-none ${on ? "-rotate-90" : "rotate-90"}`} />
                          </span>
                        </button>
                      </h4>
                      <AnimatePresence initial={false}>
                        {on && (
                          <m.div id={`${id}-a${it.i}`} key="a" className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                            transition={still ? { duration: 0 } : { duration: 0.3, ease: EASE }}>
                            <p className="px-3 pb-3.5 text-[13.5px] leading-[1.6] text-ink-2">{it.a}</p>
                          </m.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </LazyMotion>
  );
}
