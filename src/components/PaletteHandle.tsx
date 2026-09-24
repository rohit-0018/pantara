"use client";

/* ─── ROUND 18 · S3 · THE PALETTE'S VISIBLE HANDLE ───────────────────────────

   ⛔ `BRIEF-18` S3: *the ⌘K palette is zero pixels at rest and it is good. Give
   it a visible handle. A palette nobody knows about is a palette nobody uses.*

   ⚑ THE HANDLE EXISTED AND HAD BEEN TAKEN. The topbar carried a pill reading
   *"Ask Pantara anything ⌘K"* on all sixty-three routes and linked to
   `/analyst`, while `Nav.tsx:61` binds ⌘K to the Switcher. **The loudest
   control in the product advertised a keystroke that does something else**, and
   the palette's only real handle was a 40px dashed tile at the bottom of the
   rail reading `All 20`.

   ⛔ SO THE PILL BECOMES THE HANDLE IT WAS ALREADY DRESSED AS. Same size, same
   place, same weight, same `⌘K` — the only thing that changes is that pressing
   it now does what the key beside it does.

   ── WHY AN EVENT AND NOT A CONTEXT ────────────────────────────────────────

   The palette's open state lives in `Nav`, inside `Rail`, which round fifteen
   deliberately lifted ABOVE the page so it survives a navigation. The topbar
   stays with the page, because the crumb is the page. They are siblings that
   do not share a render, and threading a provider between them would put a
   client boundary around the whole shell to carry one boolean.

   `lib/rail.ts` already solves exactly this with `window.dispatchEvent(new
   CustomEvent("pantara:rail"))` when the rail changes. **This is that idiom, on
   the same window, for the same reason** — one file owns the state and anybody
   may ask it to open. */

import * as React from "react";
import { Icon } from "./icons";
import { useSignedIn } from "./Who";

export const PALETTE_EVENT = "pantara:palette";

/** ask the palette to open, from anywhere. */
export function openPalette() {
  window.dispatchEvent(new CustomEvent(PALETTE_EVENT));
}

export function PaletteHandle() {
  /* ⛔ ROUND 32 · P2 · IT IS DEAD FOR A VISITOR AND THE CHAIN IS THREE FILES
     LONG. *`openPalette()` dispatches `PALETTE_EVENT`; the event has exactly ONE
     listener in the tree, in `Nav`; and `Nav` is mounted only by `Rail`, behind
     `handle` (round 29 `N1`).* **A stranger pressed a pill reading "Find
     anywhere, anyone, any job ⌘K" and nothing at all happened.**
     ⚑ **`P2`'s END gives two answers and this takes the second: it is not on the
     screen.** *The first — make it work — means a public search over places a
     visitor may not open, which is `P1`'s refused read-only view wearing a
     different hat.*
     ⛔ *It carries `hide-sm` and `globals.css` hides that class at ≤700px, so
     this was a 1440 fault and ABSENT at 390 — its absence on a phone was never
     evidence that it was fixed.* */
  const signedIn = useSignedIn();
  if (!signedIn) return null;
  return (
    <button
      type="button"
      onClick={openPalette}
      className="hide-sm pal-handle"
      /* the palette is a dialog this control opens — say so, because the label
         reads as a search box and a screen reader deserves the difference */
      aria-haspopup="dialog"
      aria-label="Everywhere you can get to. A place, a person, a room, a code."
    >
      <span aria-hidden className="pal-mark"><Icon name="grid" size={16} /></span>
      Find anywhere, anyone, any job
      <kbd className="fig pal-key">⌘K</kbd>
    </button>
  );
}
