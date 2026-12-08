"use client";
// The one piece of help a heading or a field may carry on the plan page, behind an "i" (the New society page's Info, DoorPick.tsx; the
// owner 2026-12-08: no explainer text on the page): a small note that opens on press and closes on a press elsewhere or Escape.
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function Info({ children, about, side = "left" }: { children: React.ReactNode; /** what the note is about, for its button's name */ about: string; /** the edge the note hangs from */ side?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span ref={box} className="relative inline-flex align-middle">
      <button type="button" aria-label={`About ${about}`} aria-expanded={open} aria-controls={id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}
        className="grid place-items-center size-[18px] rounded-full bg-sunk text-[11px] font-bold italic font-serif text-ink-2 cursor-pointer transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">i</button>
      <AnimatePresence>
        {open && (
          <motion.span id={id} role="note" initial={reduce ? false : { opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }} transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute ${side === "right" ? "right-0 origin-top-right" : "-left-2 origin-top-left"} top-[calc(100%+8px)] z-30 grid gap-1.5 w-[280px] max-w-[calc(100vw-56px)] rounded-[14px] bg-surface p-3 text-left font-sans text-[12.5px] font-normal not-italic tracking-normal leading-[1.5] text-ink-2 shadow-[0_12px_32px_-12px_rgba(20,13,28,0.35),inset_0_0_0_1px_var(--color-line)]`}>{children}</motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
