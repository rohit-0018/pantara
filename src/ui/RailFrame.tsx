"use client";
// The rail folds away (user 2026-11-25: "collapsable navbar", the rail hidden in full rather than widened): the button under the mark sends
// it out and the page takes the whole width; a handle where the mark sat brings it back. The sequence (globals.css · "The rail folds away")
// plays only after a press, never on a page load. Remembered for a year in the cookie the root layout reads (ui/rail). From 768px only:
// below that the places are the bar at the foot of the screen, which never hides. ⌘K and ⌘1 to ⌘7 still reach every place while it is away.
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

/** Under the mark on the rail: folds it away. */
export function RailHide({ i }: { /** its place in the rail's sequence */ i: number }) {
  const { set } = useContext(Ctx);
  return (
    <button id="rail-hide" type="button" onClick={() => set(true)} aria-controls="side-rail" aria-expanded title="Hide the sidebar" style={{ "--i": i } as React.CSSProperties}
      className="rail-item grid place-items-center w-10 h-8 mb-1.5 rounded-[10px] text-ink-3 hover:text-ink hover:bg-[color:var(--tint-brand)] cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">
      <Icon name="rail-hide" size={18} /><span className="sr-only">Hide the sidebar</span>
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
