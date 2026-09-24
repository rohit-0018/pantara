"use client";
import * as React from "react";
import { Broke, Ways } from "@/components/Broke";

/* ─── ROUND 30 · M2 · A PAGE THREW, AND THE PRODUCT IS STILL HERE ───────────

   ⛔ **A BOUNDARY MUST BE A CLIENT COMPONENT** — React needs to attach it on the
   client to catch a render — *so it cannot use `Shell`, which reaches
   `lib/db/reached` through `FellBack`.* **It renders inside the ROOT LAYOUT, so
   the rail, the fonts and the motion theme are all still there: the member has
   lost one page, not the product.**

   ⚑ **AND IT OFFERS THE ONE THING A NOT-FOUND CANNOT: TRYING AGAIN.** *`reset()`
   re-renders the segment. A page that failed on a transient read succeeds on the
   second press, and a page that is genuinely broken says so again — which is the
   honest pair of outcomes.*

   ⛔ **THE DIGEST IS SHOWN AND THE STACK IS NOT.** *`digest` is the id in the
   server's own log; it is what makes a member's report findable. A stack trace on
   screen tells a member nothing and tells everybody else too much.*        */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => { console.error("[pantara] page boundary caught:", error); }, [error]);
  return (
    <main className="broke-main">
      <Broke
        eyebrow="This page did not load"
        says="Something on this page failed"
        detail="The rest of Pantara is unaffected and nothing you did was lost. Trying again is worth one press — if it fails a second time, the fault is ours and not the link."
      >
        <button type="button" className="broke-again" onClick={() => reset()}>Try this page again</button>
        <Ways />
        {error.digest && (
          <p className="broke-digest">
            {/* the id in our own log, so a member's report can be found */}
            If you tell us about this, quote <b className="fig">{error.digest}</b>.
          </p>
        )}
      </Broke>
    </main>
  );
}
