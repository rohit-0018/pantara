"use client";
// A text cut to a few lines with "more" only when it is cut (project head: a long title or objective).
import { useEffect, useRef, useState } from "react";

export function Clamp({ lines = 2, as: Tag = "p", className = "", children }: { lines?: 1 | 2 | 3; as?: "p" | "h1"; className?: string; children: string }) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const measure = () => { if (!open) setCut(el.scrollHeight > el.clientHeight + 1); };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [open, children]);
  const clamp = lines === 1 ? "line-clamp-1" : lines === 2 ? "line-clamp-2" : "line-clamp-3";
  return (
    <div className="min-w-0 grid gap-0.5 justify-items-start">
      <Tag ref={ref as never} title={children} className={`${open ? "" : clamp} break-words ${className}`}>{children}</Tag>
      {(cut || open) && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-[12px] font-semibold text-brand-ink in-[.pj-hero]:text-brand-hi hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded">{open ? "Less" : "More"}</button>}
    </div>
  );
}
