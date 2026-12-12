"use client";
// One calm row per lower section of the project page (design/35, 2026-12-09): its name, one line of what it says now, one action, and the section
// itself one press away. The panel stays in the DOM while closed, so a form keeps what was typed.
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";

export function Fold({ title, line, short, bar, action, openOn, hash, open: startOpen = false, children }: {
  title: string; /** the one line, on a tablet and up */ line: React.ReactNode; /** a shorter figure on a phone */ short?: React.ReactNode; /** 0 to 1: a thin bar beside the line */ bar?: number;
  /** the one action: a link, or a label that opens the section where its form is */ action?: { label: string; href?: string }; /** starts open */ open?: boolean; /** a window event that opens the row (a piece opened from Made for this project) */ openOn?: string;
  /** the address's #hash that opens the row and brings it into view (a link from Insights; tester 2026-12-12 #5) */ hash?: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  // the row's action opens the section and its form together, the cursor in the first field (user 2026-12-09: one press, not two)
  const act = () => {
    setOpen(true);
    requestAnimationFrame(() => {
      const form = document.getElementById(`${id}-p`)?.querySelector<HTMLDetailsElement>("details[data-fold-action]");
      if (!form) return;
      form.open = true;
      form.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select")?.focus({ preventScroll: true });
      form.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  };
  const row = useRef<HTMLDivElement>(null);
  // a closed panel is hidden, so the browser cannot scroll to the #hash in it: open the row, then bring it into view
  useEffect(() => {
    if (!hash) return;
    const go = () => { if (location.hash !== `#${hash}`) return; setOpen(true); requestAnimationFrame(() => row.current?.scrollIntoView({ block: "start" })); };
    go(); window.addEventListener("hashchange", go); return () => window.removeEventListener("hashchange", go);
  }, [hash]);
  useEffect(() => { if (!openOn) return; const f = () => setOpen(true); window.addEventListener(openOn, f); return () => window.removeEventListener(openOn, f); }, [openOn]);
  return (
    <div ref={row} className="border-b border-line scroll-mt-20">
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-3 min-h-[60px]">
        <button type="button" id={`${id}-b`} aria-expanded={open} aria-controls={`${id}-p`} onClick={() => setOpen((o) => !o)} className="tap-44 flex-1 min-w-0 min-h-[60px] grid grid-cols-[1fr_auto_20px] md:grid-cols-[170px_minmax(0,1fr)_auto_20px] items-center gap-x-4 text-left cursor-pointer rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <b className="text-[15px] text-ink">{title}</b>
          <span className="max-md:hidden text-[14px] text-ink-2 truncate tabular-nums">{line}</span>
          {typeof bar === "number" ? <span aria-hidden className="max-md:hidden h-1 w-28 rounded-full bg-line overflow-hidden"><span className="block h-full bg-verified" style={{ width: `${Math.round(bar * 100)}%` }} /></span> : <span aria-hidden className="max-md:hidden" />}
          <span className="md:hidden text-[13px] text-ink-3 tabular-nums">{short ?? ""}</span>
          <Icon name="chevron" size={16} className={`text-ink-3 transition-transform motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`} />
        </button>
        {action && (action.href
          ? <Link href={action.href} className="tap-44 inline-flex items-center min-h-11 px-2 text-[13.5px] font-semibold text-brand-ink hover:underline underline-offset-2 whitespace-nowrap justify-self-end max-md:hidden focus-visible:outline-2 focus-visible:outline-ink">{action.label}</Link>
          : <button type="button" onClick={act} className="tap-44 inline-flex items-center min-h-11 px-2 text-[13.5px] font-semibold text-brand-ink hover:underline underline-offset-2 whitespace-nowrap justify-self-end max-md:hidden focus-visible:outline-2 focus-visible:outline-ink">{action.label}</button>)}
        {!action && <span aria-hidden className="max-md:hidden" />}
      </div>
      <div id={`${id}-p`} role="region" aria-labelledby={`${id}-b`} hidden={!open} className="pb-5 [&>section]:border-0 [&>section]:p-0 [&>section]:bg-transparent [&>section>div:first-child]:hidden">{children}</div>
    </div>
  );
}
