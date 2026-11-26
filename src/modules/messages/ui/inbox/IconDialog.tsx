"use client";
// A button that opens a modal (the thread menu's Report, the list head's Who may reach you): the native <dialog> carries the focus trap,
// Escape and the backdrop; the form inside is passed from the server with its action bound. A link inside it shuts it as it is followed.
import { useRef } from "react";
import { iconBtn } from "./marks";

export function IconDialog({ label, title, lead, trigger, className = iconBtn, children }: {
  /** the button's name, said in its tooltip */ label: string; title: string; /** one line under the title saying what happens */ lead: string;
  trigger: React.ReactNode; /** the trigger's look: a round icon by default, a menu row in the thread's More */ className?: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" title={label} aria-label={label} onClick={() => ref.current?.showModal()} className={className}>{trigger}</button>
      <dialog ref={ref} aria-label={title} onClick={(e) => { if (e.target === ref.current || (e.target as Element).closest("a")) ref.current?.close(); }}
        className="ib-dialog fixed inset-0 m-auto h-fit max-h-[85dvh] overflow-y-auto w-[min(460px,calc(100vw-32px))] rounded-[24px] bg-surface text-ink p-6 border border-line backdrop:bg-black/60">
        <div className="grid gap-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-sans font-[700] text-[20px] tracking-[-0.02em]">{title}</h3>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid place-items-center size-9 shrink-0 rounded-full text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink cursor-pointer"><span aria-hidden className="text-[17px] leading-none">×</span></button>
          </div>
          <p className="text-[14px] text-ink-2 leading-[1.5] max-w-[48ch]">{lead}</p>
          {children}
        </div>
      </dialog>
    </>
  );
}
