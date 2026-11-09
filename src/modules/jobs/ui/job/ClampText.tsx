"use client";
// A long text held to a few lines, with Expand to read the whole of it in place and Collapse to fold it back. Whether it runs over is
// measured, so a short text never carries the button. Line breaks the writer typed are kept.
import { useEffect, useRef, useState } from "react";

const CLAMP = { 4: "line-clamp-4", 6: "line-clamp-6", 8: "line-clamp-8" } as const;

export function ClampText({ text, lines = 6, className }: { text: string; lines?: keyof typeof CLAMP; className?: string }) {
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => { if (el.classList.contains(CLAMP[lines])) setOver(el.scrollHeight > el.clientHeight + 1); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines]);
  return (
    <div className="grid gap-1.5 justify-items-start min-w-0">
      <p ref={ref} className={`whitespace-pre-wrap break-words ${open ? "" : CLAMP[lines]} ${className ?? ""}`}>{text}</p>
      {(over || open) && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="text-[13.5px] font-semibold text-brand hover:underline cursor-pointer">{open ? "Collapse" : "Expand"}</button>}
    </div>
  );
}
