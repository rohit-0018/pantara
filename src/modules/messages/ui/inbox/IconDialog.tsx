"use client";
// An icon button that opens a modal (the thread menu's Report): the native <dialog> carries the focus trap, Escape and the
// backdrop; the form inside is passed from the server with its action bound.
import { useRef } from "react";

export function IconDialog({ label, title, lead, trigger, children }: { /** the button's name, said in its tooltip */ label: string; title: string; /** one line under the title saying what happens */ lead: string; trigger: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" title={label} aria-label={label} onClick={() => ref.current?.showModal()} className="grid place-items-center size-10 rounded-full bg-sunk text-ink-2 hover:bg-line hover:text-ink cursor-pointer">{trigger}</button>
      <dialog ref={ref} aria-label={title} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
        className="fixed inset-0 m-auto h-fit max-h-[85dvh] overflow-y-auto w-[min(460px,calc(100vw-32px))] rounded-[24px] bg-surface text-ink p-6 border border-line backdrop:bg-black/60">
        <div className="grid gap-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display font-[800] text-[20px] tracking-[-0.03em]">{title}</h3>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid place-items-center size-8 shrink-0 rounded-full bg-sunk text-ink-2 hover:bg-line hover:text-ink cursor-pointer"><span aria-hidden className="text-[15px] leading-none">×</span></button>
          </div>
          <p className="text-[13.5px] text-ink-2 leading-[1.5] max-w-[48ch]">{lead}</p>
          {children}
        </div>
      </dialog>
    </>
  );
}
