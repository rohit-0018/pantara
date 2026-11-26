"use client";
// The directory's filters behind one button (user 2026-11-25: "a filter button, and the filters in a modal"): the button says how many are
// on; the modal holds the fields, what to show, the order and the finer filters, each applying at once as it is picked (the page under it
// redraws, the modal stays open for the next pick), and closes on Show, Escape or a press outside. It rises in and falls away; with
// reduced motion it opens and closes at once. The native dialog traps focus and gives it back to the button.
import { useRef } from "react";
import Link from "next/link";

const OUT = "cubic-bezier(.16,1,.3,1)";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function FilterDialog({ on, done, clearHref, children }: { on: number; /** "Show 3 companies" */ done: string; clearHref: string | null; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shutting = useRef(false);
  const open = () => {
    const d = ref.current;
    if (!d || d.open) return;
    d.showModal();
    if (still()) return;
    d.animate([{ opacity: 0, transform: "translateY(18px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: OUT });
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", pseudoElement: "::backdrop" });
  };
  const shut = () => {
    const d = ref.current;
    if (!d?.open || shutting.current) return;
    if (still()) { d.close(); return; }
    shutting.current = true;
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in", pseudoElement: "::backdrop", fill: "forwards" });
    d.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px) scale(.98)" }], { duration: 220, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      d.close();
      d.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      shutting.current = false;
    };
  };
  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog"
        className="shrink-0 inline-flex items-center gap-2 h-12 px-4 rounded-full bg-surface text-[14px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-sunk cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
        Filters{on > 0 && <span className="grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-brand text-[11px] font-bold text-[#1b1420] tabular-nums">{on}</span>}
      </button>
      <dialog ref={ref} aria-labelledby="dir-filters-h" onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === ref.current) shut(); }}
        className="fixed inset-0 m-auto h-fit w-[min(680px,calc(100vw-24px))] max-w-none max-h-[min(88dvh,780px)] p-0 rounded-[24px] bg-surface text-ink shadow-[var(--lift-2)] overflow-hidden backdrop:bg-[#0a060f]/50">
        <div className="flex flex-col max-h-[min(88dvh,780px)]">
          <header className="flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-line">
            <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={{ background: "var(--tint-brand)", color: "var(--color-brand-ink)" }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
            </span>
            <h2 id="dir-filters-h" className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em]">Filters</h2>
            <button type="button" onClick={shut} aria-label="Close" className="ml-auto grid place-items-center size-9 shrink-0 rounded-full bg-sunk text-ink-2 transition-colors hover:bg-line hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-ink">
              <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 grid gap-6">{children}</div>
          <footer className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-line">
            {clearHref ? <Link href={clearHref} scroll={false} className="text-[13.5px] font-semibold text-ink-2 underline underline-offset-2 hover:text-ink">Clear every filter</Link> : <span />}
            <button type="button" onClick={shut} className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-brand text-[14px] font-semibold text-[#1b1420] transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{done}</button>
          </footer>
        </div>
      </dialog>
    </>
  );
}
