import { Shell } from "@/components/Shell";
import { Broke, Ways } from "@/components/Broke";

/* ─── ROUND 30 · M2 · A STALE LINK, AND THE MEMBER IS STILL IN PANTARA ──────

   > # ⛔ **THERE WAS NO BOUNDARY OF ANY KIND.** *Driven: `find src -name 'error.tsx' -o -name 'global-error.tsx' -o -name 'not-found.tsx'` returned **zero of all three**, and in a PRODUCTION build a missing route served the body* **`404: This page could not be found.`** *on a bare unbranded page.*

   ⚑ **THIRTEEN ROUTES CALL `notFound()`** — a stale brick link, a handle that
   left, a forwarded society URL. **This is what all thirteen now reach.**

   ⛔ **IT USES `Shell`, AND THE OTHER TWO BOUNDARIES CANNOT.** *This is a server
   component, so the whole product — the rail, the topbar, the bell, the footer —
   is still around the member, which is the row's own sentence.* **`error.tsx`
   must be `"use client"` and `Shell` reaches `lib/db/reached` through
   `FellBack`, so it renders inside the root layout instead; `global-error.tsx`
   replaces the layout and must carry its own `<html>`.** *Three depths, three
   amounts of chrome, one set of words.*                                     */
export default function NotFound() {
  return (
    <Shell title="Not in the record">
      <Broke
        eyebrow="Not in the record"
        says="Nothing answers to that address"
        detail="It may have been removed, or the link may have been typed from memory. Nothing is wrong with your account and nothing you did was lost."
      >
        <Ways />
      </Broke>
    </Shell>
  );
}
