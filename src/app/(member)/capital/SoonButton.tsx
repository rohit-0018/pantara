"use client";
// A control whose far side is not built yet: pressed, it says so in place, never a fake success.
import { useId, useState } from "react";

export function SoonButton({ label, note = "Coming soon", className }: { label: string; note?: string; className?: string }) {
  const [said, setSaid] = useState(false);
  const id = useId();
  return (
    <span className="inline-flex items-center gap-3 flex-wrap">
      <button type="button" onClick={() => setSaid(true)} aria-describedby={said ? id : undefined}
        className={className ?? "btn-depth inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap px-5 py-2.5 text-[14px] bg-brand text-[#1b1420] hover:bg-brand-lo cursor-pointer transition-colors"}>
        {label}
      </button>
      <span id={id} role="status" aria-live="polite" className="text-[13px] font-semibold text-ink-2">{said ? note : ""}</span>
    </span>
  );
}
