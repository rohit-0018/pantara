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
    <button type="button" onClick={share} aria-label={said ? "Link copied" : "Share"} title="Share" data-said={said || undefined} className={className}>
      <span className="wa-i"><svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path className="wa-arrow" d="M12 15V4.5M7.5 9 12 4.5 16.5 9" /><path d="M4.5 14v4.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V14" /></svg></span>
      <span aria-live="polite" className={said ? "wa-n" : "sr-only"}>{said ? "Copied" : ""}</span>
    </button>
  );
}
