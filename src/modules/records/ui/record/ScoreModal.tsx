"use client";
// How the Trust Score is made, in a modal (the owner 2026-12-04: "just a modal opens and shows data"): "How this score is made" in the right
// column links to #score, and arriving at that address, or following the link, opens it; closing it drops the address so the link opens it
// again. Drawn as the directory's filter modal: the native dialog traps focus, rises in and falls away; with reduced motion it opens and
// closes at once. The workings are rendered by the server inside it, so a link or search still finds them.
import { useEffect, useRef } from "react";

const OUT = "cubic-bezier(.16,1,.3,1)";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ScoreModal({ id = "score", title, children }: { id?: string; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shutting = useRef(false);
  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (!d || d.open || window.location.hash !== `#${id}`) return;
      d.showModal();
      if (still()) return;
      d.animate([{ opacity: 0, transform: "translateY(18px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: OUT });
      d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", pseudoElement: "::backdrop" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [id]);
  const shut = () => {
    const d = ref.current;
    if (!d?.open || shutting.current) return;
    const done = () => { d.close(); if (window.location.hash === `#${id}`) window.history.replaceState(null, "", window.location.pathname + window.location.search); };
    if (still()) { done(); return; }
    shutting.current = true;
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in", pseudoElement: "::backdrop", fill: "forwards" });
    d.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px) scale(.98)" }], { duration: 220, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      done();
      d.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      shutting.current = false;
    };
  };
  return (
    <dialog ref={ref} id={id} aria-labelledby={`${id}-h`} onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === ref.current) shut(); }}
      className="fixed inset-0 m-auto h-fit w-[min(860px,calc(100vw-24px))] max-w-none max-h-[min(88dvh,860px)] p-0 rounded-[24px] bg-paper text-ink shadow-[var(--lift-2)] overflow-hidden backdrop:bg-[#0a060f]/50">
      <div className="flex flex-col max-h-[min(88dvh,860px)]">
        <header className="flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-line bg-surface">
          <h2 id={`${id}-h`} className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em]">{title}</h2>
          <button type="button" onClick={shut} aria-label="Close" className="ml-auto grid place-items-center size-9 shrink-0 rounded-full bg-sunk text-ink-2 transition-colors hover:bg-line hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-ink">
            <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-5">{children}</div>
      </div>
    </dialog>
  );
}
