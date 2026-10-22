"use client";
// Share a post (pantara1 Wire): the device's own share sheet where there is one, else the link copied, said in place for a moment.
import { useState } from "react";

const SAID_MS = 2000;

export function Share({ path, className }: { path: string; className?: string }) {
  const [said, setSaid] = useState(false);
  async function share() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) { await navigator.share({ url }); return; }
      await navigator.clipboard.writeText(url);
      setSaid(true); setTimeout(() => setSaid(false), SAID_MS);
    } catch { /* the sheet was closed, or the clipboard refused: nothing was shared, nothing to say */ }
  }
  return (
    <button type="button" onClick={share} aria-label={said ? "Link copied" : "Share"} className={className}>
      <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 10V2.5M5 5.5l3-3 3 3M3 9v4.5h10V9" /></svg>
      <span aria-live="polite" className={said ? "text-[12px]" : "sr-only"}>{said ? "Copied" : ""}</span>
    </button>
  );
}
