"use client";
// Follow on another company's record (client call 2026-11-26, 36:56: "There should be a follow button and obviously the animation when you
// follow someone"). The brand sweeps in under the pointer and the plus turns; a press gives under the finger. Following a company needs an
// act and a table that do not exist yet (the Wire follows topics only), so a press says "Coming soon" beside the button and keeps nothing:
// it never turns into a Following it could not keep.
import { useState } from "react";
import "./peek.css";

export function FollowButton({ name }: { name: string }) {
  const [soon, setSoon] = useState(false);
  const press = (e: React.MouseEvent<HTMLButtonElement>) => {
    setSoon(true);
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) e.currentTarget.animate?.([{ transform: "scale(1)" }, { transform: "scale(.94)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(.16,1,.3,1)" });
  };
  return (
    <span className="inline-flex items-center gap-2.5">
      <button type="button" onClick={press} aria-label={`Follow ${name}`} aria-describedby={soon ? "rec-follow-soon" : undefined} className="rec-follow">
        <svg aria-hidden className="rec-follow-plus" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        Follow
      </button>
      {soon && <span id="rec-follow-soon" role="status" className="rec-soon text-[12.5px] font-semibold text-ink-2">Coming soon</span>}
    </span>
  );
}
