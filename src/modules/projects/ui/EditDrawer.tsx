"use client";
// Edit details, in one place (Kirill, 2026-11-22: not at the foot of the page and again in a menu): a drawer from the right holding
// the project's brief and its order. The native <dialog> carries the focus trap, Escape and the backdrop; the forms come from the server.
// 2026-12-08: the house's look of 2026-12-07, its sections rising in one after another as it opens.
import { useRef } from "react";
import "./list.css";

export function EditDrawer({ title, label = "Edit details", compact = false, children }: { title: string; /** "Details" for a reader who may not change them */ label?: string;
  /** a round pencil beside the project's chips, its name said on hover (the user, 2026-12-03: "only Insights and Analytics here") */ compact?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-haspopup="dialog" aria-label={compact ? label : undefined} title={compact ? label : undefined}
        className={compact ? "group/ed grid place-items-center size-7 max-md:size-11 rounded-full border border-line bg-surface text-ink-2 cursor-pointer hover:text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          : "btn-depth h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer hover:bg-sunk"}>
        <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={compact ? "transition-transform duration-200 group-hover/ed:-rotate-12 motion-reduce:transition-none" : undefined}><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>{compact ? null : label}
      </button>
      <dialog ref={ref} aria-labelledby="ed-title" onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(500px,100vw)] max-w-none overflow-y-auto overscroll-contain bg-surface text-ink border-l border-line p-0
          backdrop:bg-[color-mix(in_srgb,var(--color-brand-deep)_60%,transparent)]
          transition-[translate,opacity,overlay,display] duration-300 ease-[cubic-bezier(.16,1,.3,1)] transition-discrete translate-x-0 starting:open:translate-x-8 starting:open:opacity-0 motion-reduce:transition-none">
        <div className="sticky top-0 z-10 flex items-center gap-3 px-5 py-4 bg-surface border-b border-line">
          <div className="grid gap-1 min-w-0">
            <span className="text-[12.5px] font-semibold text-ink-3">{label}</span>
            <h2 id="ed-title" title={title} className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-[1.15] line-clamp-2 break-words min-w-0">{title}</h2>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="ml-auto grid place-items-center size-9 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-line cursor-pointer transition-colors">
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="prj-drawer grid gap-9 px-5 py-6">{children}</div>
      </dialog>
    </>
  );
}
