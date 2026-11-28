"use client";
// A payment reference copied whole, for the bank transfer that pays a plan (user 2026-11-28: the waiting change made plain). The button
// reads "Copied" for a moment; a screen reader hears it, or that the clipboard refused, from the status beside it.
import { useEffect, useState } from "react";

const icon = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export function CopyRef({ text }: { text: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 1800); return () => clearTimeout(t); }, [said]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setSaid("copied"); }
    catch { setSaid("failed"); }
  };
  return (
    <>
      <button type="button" onClick={copy} aria-label={`Copy the reference ${text}`}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-sunk text-[12.5px] font-semibold text-ink cursor-pointer transition-colors hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        {said === "copied"
          ? <svg {...icon} className="text-verified-deep"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          : <svg {...icon}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></svg>}
        {said === "copied" ? "Copied" : "Copy"}
      </button>
      <span className="sr-only" role="status">{said === "copied" ? "Reference copied" : said === "failed" ? "The reference could not be copied" : ""}</span>
    </>
  );
}
