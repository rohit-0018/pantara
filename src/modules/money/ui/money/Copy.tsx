"use client";
// A payment detail copied whole (an address, an account, a reference), for the transfer that pays a job in. The button reads "Copied" for a
// moment; a screen reader hears it, or that the clipboard refused, from the status beside it.
import { useEffect, useState } from "react";

const icon = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export function Copy({ text, what }: { text: string; /** what it is, for a screen reader: "the address", "the reference" */ what: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 1800); return () => clearTimeout(t); }, [said]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setSaid("copied"); }
    catch { setSaid("failed"); }
  };
  return (
    <>
      <button type="button" onClick={copy} aria-label={`Copy ${what}`}
        className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface text-[12.5px] font-semibold text-ink cursor-pointer shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors hover:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        {said === "copied"
          ? <svg {...icon} className="text-verified-deep"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          : <svg {...icon}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></svg>}
        {said === "copied" ? "Copied" : "Copy"}
      </button>
      <span className="sr-only" role="status">{said === "copied" ? "Copied" : said === "failed" ? "It could not be copied" : ""}</span>
    </>
  );
}
