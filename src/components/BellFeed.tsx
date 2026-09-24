"use client";
import * as React from "react";
import { BellPanel, type BellNotice, type MarkRead } from "./BellPanel";

/* ─── ROUND 28 · L5 · THE BELL'S DATA, INJECTED ONCE, DRAWN IN THE TOPBAR ────

   ⛔ **THE TOPBAR AND THE LAYOUT ARE SIBLINGS THAT DO NOT SHARE A RENDER**, and
   round 18's `PaletteHandle` already has the same shape one floor over: *"the
   palette's open state lives in `Nav`, inside `Rail`, which round fifteen
   deliberately lifted ABOVE the page… threading a provider between them would
   put a client boundary around the whole shell to carry one boolean."*

   ⚑ **THIS ONE CARRIES MORE THAN A BOOLEAN, SO IT IS A PROVIDER RATHER THAN A
   WINDOW EVENT.** *The layout does the read — it is async and the `Shell` is
   not — and the topbar draws it. `Bell.tsx`'s header carries the whole finding
   and why the read cannot live in `Shell`.*

   ⛔ **AT REST IT RENDERS THE CONTROL AND THE COUNT IN THE SERVED MARKUP.** *No
   figure waits for a client fetch, and with no JavaScript the bell is a button
   that says how many — which is the honest half of what it does.*          */
export interface BellState { notices: BellNotice[]; unread: number }

const Feed = React.createContext<{ state: BellState | null; mark: MarkRead } | null>(null);

export function BellFeed({ value, mark, children }: {
  value: BellState | null; mark: MarkRead; children: React.ReactNode;
}) {
  const held = React.useMemo(() => ({ state: value, mark }), [value, mark]);
  return <Feed.Provider value={held}>{children}</Feed.Provider>;
}

/** the bell itself, wherever the chrome puts it. Nothing when nobody is in. */
export function BellSlot() {
  const got = React.useContext(Feed);
  if (!got?.state) return null;
  return <BellPanel notices={got.state.notices} unread={got.state.unread} mark={got.mark} />;
}
