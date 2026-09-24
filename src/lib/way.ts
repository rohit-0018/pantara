/* ─── ROUND 32 · P1 · A PRESS ON THE DOOR DOES SOMETHING ────────────────────

   > # ⛔ **78 OF 91 ANCHORS ON THE COOKIELESS `/welcome` ANSWERED 307 BACK TO THE PAGE THE STRANGER WAS STANDING ON.**
   > *Driven by fetching the served HTML and pressing every one: twelve field
   > tiles, twenty-four canvas blocks, fourteen settled rows, twenty places, the
   > rail's own Pantara mark.* **A door whose every control returns you to the
   > door is not a door.**

   ⛔ **THE ROW LEAVES THE ANSWER TO THE BUILDER AND NAMES THREE. THIS IS THE
   ONE TAKEN, AND WHY.**
   · *Remove the links* — **refused.** The door's whole argument is that this is
     a real market with real work in it; twenty inert tiles argue the opposite.
   · *A read-only public view of every place* — **refused, and not on merit.**
     It is a different product and a round of its own; `BRIEF-30` parks the
     generated population for the same reason. A builder does not take that.
   · **An honest door into `/enter?to=`** — ✅ *the press does something, it says
     what is behind it, and it lands where signing in continues the journey
     rather than restarting it.*

   ⚑ **AND IT IS NOT A NEW MECHANISM: `?to=` ALREADY WORKS AND ROUND 29 PAID FOR
   IT.** *`middleware.ts` preserves the destination, `welcome/page.tsx`
   validates it as a RELATIVE path (an absolute URL there is an open redirect),
   and `/api/signin` re-validates before it honours one.* **What changes is that
   a stranger reaches `/enter` in one press instead of being bounced to
   `/welcome` and having to find the way in again.**

   ⛔ **ONE HOME, BECAUSE THE FAULT WAS SEVEN FILES EACH EMITTING A RAW `href`.**
   *Round 30 found this shape four times and its answer was the same every time:
   move it into the place that cannot be bypassed.* **A caller passes the place
   it means; `wayTo` decides what a press should do.**                      */
import { isPublic } from "./public";

/** ⛔ WHERE A PRESS SHOULD GO. *Signed in, or the place is public: straight
 *  there. Otherwise the door, carrying the destination.*
 *  ⚑ `signedIn` is REQUIRED and is not a boolean with a default — round 26's
 *  whole lesson is that an optional viewer is a viewer somebody forgets. */
export function wayTo(href: string, signedIn: boolean): string {
  if (signedIn) return href;
  /* the path without its query, which is what `isPublic` is keyed to */
  const path = href.split(/[?#]/)[0];
  if (isPublic(path)) return href;
  return `/enter?to=${encodeURIComponent(href)}`;
}

/** ⛔ WHETHER A PRESS WILL STOP AT THE DOOR, so a surface can say so in words
 *  rather than letting the member find out. *`G11`: a refusal says what would
 *  make it pass, and this is the smallest possible one.* */
export const stopsAtTheDoor = (href: string, signedIn: boolean): boolean =>
  !signedIn && !isPublic(href.split(/[?#]/)[0]);
