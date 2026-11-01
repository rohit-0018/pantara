"use client";
// Share on a Market post: copies the job's own link to the clipboard. The icon turns to a tick for a moment as the feedback, with no
// sentence drawn (like Save); a screen reader hears "Link copied". Where the clipboard is refused, it says so the same way.
import { useEffect, useState } from "react";

const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export function ShareJob({ code, className }: { code: string; className?: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 1600); return () => clearTimeout(t); }, [said]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/jobs/${code}`); setSaid("copied"); }
    catch { setSaid("failed"); }
  };
  return (
    <button type="button" onClick={copy} className={className} aria-label="Copy the link to this job" title="Copy link">
      {said === "copied"
        ? <svg {...icon} className="text-verified"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        : <svg {...icon}><path d="M12 15V3.5" /><path d="m7.5 8 4.5-4.5L16.5 8" /><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" /></svg>}
      <span className="sr-only" role="status">{said === "copied" ? "Link copied" : said === "failed" ? "The link could not be copied" : ""}</span>
    </button>
  );
}
