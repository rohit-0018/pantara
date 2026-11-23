"use client";
// The terms box on Join (client call 2026-10-19, item 25): "Read the terms" opens them in a window over the form, where "I accept" ticks
// the box and closes it; the box can also be ticked by itself. The act refuses an unticked join, and records the version shown here.
// A native <dialog>: Escape closes it, focus moves in and back, and the page behind is inert while it is open.
import { useRef } from "react";

export function TermsConsent({ versionId, versionWords, children }: { versionId: string | null; versionWords: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const accept = () => { if (box.current) box.current.checked = true; dialog.current?.close(); box.current?.focus(); };
  return (
    <div className="grid gap-1.5">
      {versionId && <input type="hidden" name="termsVersionId" value={versionId} />}
      <label className="flex items-start gap-2.5 text-[13.5px] text-ink">
        <input ref={box} type="checkbox" name="acceptTerms" required className="mt-1 h-4 w-4 accent-brand shrink-0" />
        <span>I have read and accept the <button type="button" onClick={() => dialog.current?.showModal()} className="underline font-semibold">terms and the data policy</button>{versionWords}.</span>
      </label>
      <dialog ref={dialog} aria-labelledby="terms-h" className="m-auto w-[min(720px,calc(100vw-32px))] max-h-[min(85vh,900px)] rounded-[24px] bg-surface text-ink p-0 backdrop:bg-black/50">
        <div className="grid grid-rows-[auto_1fr_auto] max-h-[min(85vh,900px)]">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
            <h2 id="terms-h" className="font-display font-[800] text-[20px] tracking-[-0.02em]">Terms and data policy</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full px-3 py-1 text-[13px] font-semibold hover:bg-sunk" aria-label="Close">Close</button>
          </div>
          <div className="overflow-y-auto px-5 py-4 grid gap-6">{children}</div>
          <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-4 border-t border-line">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border border-line px-4 py-2 text-[14px] font-semibold">Not now</button>
            <button type="button" onClick={accept} className="rounded-full bg-brand px-4 py-2 text-[14px] font-semibold text-[#1b1420]">I accept</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
