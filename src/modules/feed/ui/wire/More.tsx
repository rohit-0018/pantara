"use client";
// A post's More, as X's "…" at the end of the header: a round grey button that tints on a pointer, opening a small panel under it with
// the acts that are not on the row (edit, delete, report). A click outside or Escape shuts it; Escape hands focus back to the button.
// Its word is "More" to a screen reader and to the tests that open it.
import { useEffect, useRef, useState } from "react";

export function More({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (!open || !d) return;
    const out = (e: PointerEvent) => { if (e.target instanceof Node && !d.contains(e.target)) d.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { d.open = false; d.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <details ref={ref} onToggle={(e) => setOpen(e.currentTarget.open)} className="wire-more relative [&>summary::-webkit-details-marker]:hidden">
      <summary title="More" className="wa wa-more list-none"><span className="wa-i">{icon}</span><span className="sr-only">More</span></summary>
      <div className="absolute right-0 top-[calc(100%+4px)] z-[25] w-[min(340px,calc(100vw-32px))] grid gap-3 rounded-[16px] border border-line bg-surface p-3 shadow-[var(--lift-pop)]">{children}</div>
    </details>
  );
}
