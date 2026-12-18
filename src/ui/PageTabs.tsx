"use client";
// One page in a few tabs (client call 2026-11-07: "too long, scattered"): every panel is rendered once and only shown or hidden, so forms
// keep what was typed; the open tab is the URL's ?tab=, so a link or a reload lands on it.
import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

export type PageTab = { id: string; label: string; count?: number | string; hint?: string };

export function PageTabs({ tabs, panels, initial, label, sticky = true }: { tabs: PageTab[]; panels: Record<string, React.ReactNode>; initial?: string; label: string; sticky?: boolean }) {
  const ids = tabs.map((t) => t.id);
  const want = useSearchParams()?.get("tab") ?? initial;
  const [open, setOpen] = useState(want && ids.includes(want) ? want : ids[0]!);
  const [seen, setSeen] = useState(want);
  if (want !== seen) { setSeen(want); if (want && ids.includes(want)) setOpen(want); } // a link or a replaceState to ?tab= opens that tab (review 2026-11-17)
  const base = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mark = useRef<HTMLSpanElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => { // a ground behind the strip only while it is stuck, so it never covers the page's own glow (user 2026-11-16)
    const el = mark.current; if (!el || !sticky) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e!.isIntersecting), { rootMargin: "-57px 0px 0px 0px" });
    io.observe(el); return () => io.disconnect();
  }, [sticky]);
  const pick = (id: string, focus = false) => {
    setOpen(id);
    const u = new URL(window.location.href); u.searchParams.set("tab", id); window.history.replaceState(null, "", u);
    if (focus) refs.current[id]?.focus();
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? ids.length - 1 : null;
    if (n === null) return;
    e.preventDefault(); pick(ids[(n + ids.length) % ids.length]!, true);
  };
  return (
    <div className="grid gap-5 min-w-0">
      <span ref={mark} aria-hidden className="block h-px -mb-5" />
      <div className={`${sticky ? `sticky top-[56px] z-20 motion-safe:transition-colors ${stuck ? "bg-paper" : ""}` : ""} -mx-1 px-1 py-1.5`}>
        <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto rounded-full bg-sunk p-1 w-fit max-w-full shadow-[0_8px_18px_-14px_rgba(29,19,32,0.45)]">
          {tabs.map((t, i) => {
            const on = t.id === open;
            return (
              <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} type="button" role="tab" id={`${base}-t-${t.id}`} aria-controls={`${base}-p-${t.id}`} aria-selected={on} tabIndex={on ? 0 : -1}
                title={t.hint} onClick={() => pick(t.id)} onKeyDown={(e) => onKey(e, i)}
                className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13px] font-semibold motion-safe:transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink ${on ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
                {t.label}
                {t.count !== undefined && <span className={`tabular-nums rounded-full px-1.5 text-[11px] ${on ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{t.count}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${base}-p-${t.id}`} aria-labelledby={`${base}-t-${t.id}`} hidden={t.id !== open} tabIndex={0} className="grid gap-5 min-w-0 focus-visible:outline-none tab-in">
          {panels[t.id]}
        </div>
      ))}
    </div>
  );
}

/** A section that opens and closes, native underneath (works without script, find-in-page opens it). */
export function Fold({ title, meta, open, children, id }: { title: React.ReactNode; meta?: React.ReactNode; open?: boolean; children: React.ReactNode; id?: string }) {
  return (
    <details id={id} open={open} className="fold group rounded-[18px] border border-line bg-surface shadow-[0_10px_28px_-22px_rgba(29,19,32,0.4)] open:shadow-[0_18px_40px_-26px_rgba(29,19,32,0.45)] motion-safe:transition-shadow">
      <summary className="flex items-center gap-3 cursor-pointer list-none px-5 py-4 rounded-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{title}</span>
        {/* never shrink-0: a long meta (a template's whole name) squeezed the title to a letter a line on a phone; there it wraps, whole */}
        {meta && <span className="min-w-0 max-w-[55%] sm:truncate text-right text-[12.5px] max-sm:leading-[1.35] max-sm:[overflow-wrap:anywhere] text-ink-3" title={typeof meta === "string" ? meta : undefined}>{meta}</span>}
        <span aria-hidden className="shrink-0 grid place-items-center size-7 rounded-full bg-sunk text-ink-2 motion-safe:transition-transform group-open:rotate-180">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 4.5 6 7.5l3-3" /></svg>
        </span>
      </summary>
      <div className="px-5 pb-5 grid gap-4 min-w-0">{children}</div>
    </details>
  );
}
