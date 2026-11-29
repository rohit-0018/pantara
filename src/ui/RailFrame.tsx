"use client";
// The rail folds away (user 2026-11-25: "collapsable navbar", the rail hidden in full rather than widened): a round tab on the rail's edge,
// beside the mark and out of the places' column (user 2026-11-25: "next to navbar so it doesnt occupy space of nav items"), sends it out
// and the page takes the whole width; a handle where the mark sat brings it back. The sequence (globals.css · "The rail folds away")
// plays only after a press, never on a page load. Remembered for a year in the cookie the root layout reads (ui/rail). From 768px only:
// below that the places are the bar at the foot of the screen, which never hides. ⌘K and ⌘1 to ⌘9 still reach the places while it is away.
import { createContext, useContext, useState } from "react";
import { Icon } from "./icons";
import { RAIL_COOKIE } from "./rail-cookie";

const Ctx = createContext<{ hidden: boolean; set: (hidden: boolean) => void }>({ hidden: false, set: () => {} });

/** The frame around the rail and the page: `--rail-w` is the room the rail takes, for anything fixed beside it (settings' SlimBand). */
export function RailFrame({ hidden: initial, children }: { hidden: boolean; children: React.ReactNode }) {
  const [hidden, setHidden] = useState(initial);
  const [moved, setMoved] = useState(false); // pressed at least once on this page: the sequence may play
  const set = (to: boolean) => {
    document.cookie = `${RAIL_COOKIE}=${to ? "hidden" : "open"}; path=/; max-age=31536000; samesite=lax`;
    setMoved(true); setHidden(to);
    // the button pressed goes away with the change: the focus moves to the one that undoes it
    requestAnimationFrame(() => document.getElementById(to ? "rail-show" : "rail-hide")?.focus());
  };
  return (
    <Ctx.Provider value={{ hidden, set }}>
      <div data-rail={hidden ? "hidden" : "open"} data-rail-moved={moved ? "" : undefined} className="rail-frame min-h-full">{children}</div>
    </Ctx.Provider>
  );
}

/** A round tab on the rail's right edge, level with the mark: folds it away. It goes out with the rail and is never one of its places. */
export function RailHide() {
  const { set } = useContext(Ctx);
  return (
    <button id="rail-hide" type="button" onClick={() => set(true)} aria-controls="side-rail" aria-expanded title="Hide the sidebar"
      className="rail-tab fixed left-[60px] top-[14px] z-40 hidden md:grid place-items-center size-6 rounded-full bg-surface border border-line shadow-[var(--lift-1)] text-ink-3 hover:text-ink hover:border-[color:var(--color-ink-3)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">
      <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m14.5 6-6 6 6 6" /></svg>
      <span className="sr-only">Hide the sidebar</span>
    </button>
  );
}

/** Where the mark sat, out only while the rail is away: brings it back. */
export function RailShow() {
  const { set } = useContext(Ctx);
  return (
    <button id="rail-show" type="button" onClick={() => set(false)} aria-controls="side-rail" aria-expanded={false} title="Show the sidebar"
      className="rail-handle fixed left-4 top-[10px] z-40 hidden md:grid place-items-center size-10 rounded-[12px] bg-surface border border-line text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">
      <Icon name="rail-show" size={18} /><span className="sr-only">Show the sidebar</span>
    </button>
  );
}

/** The mark at the top of the rail folds it away when pressed (client call 2026-11-24, 01:31:26: "click on the main logo ... and that should
 *  reduce the bar"); Home is the rail's first place, so the mark need not be a second way home. */
export function RailMark({ children }: { children: React.ReactNode }) {
  const { set } = useContext(Ctx);
  return (
    <button type="button" onClick={() => set(true)} aria-controls="side-rail" aria-expanded title="Hide the sidebar" aria-label="Hide the sidebar"
      className="mark-loop block rounded-[12px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{children}</button>
  );
}

