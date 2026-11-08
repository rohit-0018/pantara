"use client";
// The brief under a post's date: one line, cut at its edge (not at a word, which left a gap before the button), and "Expand" when it runs past it, which opens the whole of it in place; "Collapse" folds it back.
// Whether it runs over is measured, not guessed from its length, so a short brief on a wide card never carries a button it does not need.
import { useEffect, useRef, useState } from "react";

export function PostBrief({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => { if (!el.classList.contains("truncate")) return; setOver(el.scrollWidth > el.clientWidth + 1); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="flex items-start gap-2 min-w-0 pt-1 text-[14.5px] leading-[1.5] text-[color-mix(in_srgb,var(--color-ink)_88%,transparent)]">
      <p ref={ref} className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${open ? "" : "truncate !whitespace-nowrap"}`}>{text}</p>
      {(over || open) && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="shrink-0 font-semibold text-brand hover:underline cursor-pointer">{open ? "Collapse" : "Expand"}</button>}
    </div>
  );
}
