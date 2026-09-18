"use client";
import * as React from "react";
import { AnimateView } from "motion-plus/animate-view";
import { useMotionUITheme } from "./motion-ui/ui-theme";

/* ─── ROUND 9V · §⑧.3 · V-F4, THE SHARED ELEMENT ─────────────────────────────

   MOTION SOURCE · `AnimateView`'s `name` prop
   (motion://docs/react/react-animate-view, "Shared element animations"): when a
   named view leaves the DOM and another with the same name enters in the same
   transition, the two perform a shared-element animation instead of two
   unrelated fades.

   ⛔ WHAT IT IS FOR HERE, AND THERE IS ONLY ONE ANSWER. The object this product
   is made of is a JOB. A card on My Work and the page it opens are the SAME
   BRICK — same code, same title, same money — and until now the card faded out
   and a page faded in, which is what two unrelated objects do. The card becomes
   the page now, and a member watching it has no doubt that the thing they
   pressed is the thing they are looking at.

   ⛔ WHY IT IS OPT-IN AND NOT APPLIED EVERYWHERE. Motion is explicit: if a name
   appears more than once either before or after a transition, THE ANIMATION
   FAILS. A brick code can appear twice on the Wire — a post quoting it and a
   post offering to fill it — so the mechanism is given only to surfaces where
   the code is unique by construction. Measured on `/work`: 27 cards, 27 unique
   codes. The brick page has exactly one of itself by definition.

   ⛔ AND IT ADDS NO ELEMENT AND NO RESTING STYLE. `AnimateView` wraps without a
   DOM node of its own, so the card is the card and the page is the page with
   JavaScript off. This is an addition to a complete surface, never a gate on
   one.                                                                       */

export function SharedJob({ code, children }: { code: string; children: React.ReactNode }) {
  const theme = useMotionUITheme();
  return (
    <AnimateView
      name={`job-${code}`}
      share={{ transition: { duration: theme.transitions.page.duration, ease: theme.transitions.page.ease } }}
    >
      {children}
    </AnimateView>
  );
}
