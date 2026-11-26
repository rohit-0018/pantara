"use client";
// A credential's address copied whole (2026-11-27): the row names the link in words and never draws the raw /c/... path. The button reads
// "Copied" for a moment as the feedback; a screen reader hears it, or that the clipboard refused, from the status beside it.
import { useEffect, useState } from "react";

const icon = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export function CopyLink({ path, className, label = "Copy link" }: { path: string; className?: string; label?: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 1800); return () => clearTimeout(t); }, [said]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(new URL(path, window.location.origin).href); setSaid("copied"); }
    catch { setSaid("failed"); }
  };
  return (
    <>
      <button type="button" onClick={copy} className={className}>
        {said === "copied"
          ? <svg {...icon} className="text-verified-deep"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          : <svg {...icon}><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></svg>}
        {said === "copied" ? "Copied" : label}
      </button>
      <span className="sr-only" role="status">{said === "copied" ? "Link copied" : said === "failed" ? "The link could not be copied" : ""}</span>
    </>
  );
}
