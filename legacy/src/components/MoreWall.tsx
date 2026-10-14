"use client";
import * as React from "react";
import { AnimateActivity } from "motion-plus/animate-activity";
import { LayoutGroup } from "motion/react";

/* ─── ROUND 14 · S3 · THE MARKET SHOWED SIXTY JOBS AT ONCE ───────────────────

   ⛔ MEASURED: `/market` is 9,331px and 2,372 words, and most of both is one
   `slice(0, 60)`. Sixty job cards on one page is the clutter he keeps naming,
   and it is also a composition nobody uses: REFERO, Rarible's explore grid
   (screen 8d045e06, image opened) puts about fifteen results on the first
   screen and pages the rest. The grid is the page; the page is not the whole
   index.

   ⛔ AND IT IS NOT A TRUNCATION, WHICH IS THE THING THIS PRODUCT REFUSES. The
   wall already carries a line saying what it is not showing and why — "nothing
   is being withheld by this page" — and that sentence is only true if the rest
   is one press away. It is: the remainder is in the DOM, ready, and the control
   says exactly how many.

   MOTION SOURCE · Motion+'s `AnimateActivity`, motion://docs/react/animate-activity,
   with `layoutMode: "pop"` so the revealed rows join the layout rather than
   shoving the footer down in one frame, inside a `LayoutGroup` so the whole
   wall settles together.

   AMPLITUDE, declared and measured (F2) · on `/market` with no filters the
   press adds thirty-six rows and about 4,400px. It is the largest single layout
   change in the product.

   ⛔ AT REST the first page is complete and the control states the remainder by
   number. With no JavaScript the first page is what you get and the footer line
   still names the total, which is where it has always pointed. */

export function MoreWall({ first, rest, count }: {
  first: React.ReactNode;
  rest: React.ReactNode;
  /** how many rows are behind the control */
  count: number;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <LayoutGroup>
      <div style={{ display: "grid", gap: 16 }}>
        {first}
        <AnimateActivity layoutMode="pop" mode={open ? "visible" : "hidden"}>
          <div style={{ display: "grid", gap: 16 }}>{rest}</div>
        </AnimateActivity>
        {!open && (
          <button type="button" className="more-wall" onClick={() => setOpen(true)}>
            Show the other {count}
          </button>
        )}
      </div>
    </LayoutGroup>
  );
}
