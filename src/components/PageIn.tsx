"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { AnimateView } from "motion-plus/animate-view";
import { DEFAULT_RAIL } from "@/lib/rail";
import { SURFACES } from "@/lib/surfaces";

/* ─── §M8 · MOVING BETWEEN PLACES ────────────────────────────────────────────

   He named navigation explicitly: moving between the places should feel like
   one product, not twenty page loads.

   MOTION SOURCE · Motion's `AnimateView`
   (motion://docs/react/react-animate-view), which drives React's
   `<ViewTransition>` and the browser's View Transition API with Motion's own
   `animate()` — so a route change uses the same spring vocabulary as everything
   else rather than the browser's default crossfade. Next's App Router makes
   every navigation a React transition already, so this activates on its own
   with no configuration (`node_modules/next/dist/docs/01-app/02-guides/
   view-transitions.md`).

   ⛔ IT IS DIRECTIONAL, AND THE DIRECTION MEANS SOMETHING. The places have an
   order — the rail's — and a route change slides the way you actually moved
   through it: down the rail enters from below, up the rail enters from above.
   A transition that always goes the same way is decoration; one that agrees
   with the structure is navigation. Entering somewhere off the rail (a job, a
   block, a member) is a step INWARD and gets a small scale instead, because it
   is not a sideways move between places.

   ⛔ AND AT REST NOTHING CHANGES. `AnimateView` adds no wrapper element and
   sets no initial style; the page is the page. The CSS `arrive` keyframe stays
   underneath as the behaviour for a browser without the View Transition API and
   for a page with no JavaScript at all — which is still the only guarantee this
   product actually makes about a surface being complete.

   Motion's own documentation is blunt that view transitions are NOT
   interruptible and are wrong for micro-interactions. They are used here for
   exactly the one thing it says they are right for: page-level route changes. */

const ORDER = new Map<string, number>();
DEFAULT_RAIL.forEach((slug, i) => ORDER.set(slug, i));
SURFACES.forEach((s, i) => { if (!ORDER.has(s.slug)) ORDER.set(s.slug, DEFAULT_RAIL.length + i); });

const place = (path: string) => path.split("/")[1] ?? "";
const rank = (path: string) => ORDER.get(place(path)) ?? -1;

export function PageIn({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const prev = React.useRef<string>(path);
  const from = prev.current;
  React.useEffect(() => { prev.current = path; }, [path]);

  const a = rank(from), b = rank(path);
  /* -1 means somewhere that is not one of the places: a job, a block, a member.
     That is a step inward, not a move along the rail. */
  const inward = b === -1 || a === -1;
  const down = b > a;

  return (
    <AnimateView
      key={place(path)}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      enter={
        inward
          ? { opacity: 1, transform: ["scale(0.985)", "none"] }
          : { opacity: 1, transform: [`translateY(${down ? 14 : -14}px)`, "none"] }
      }
      exit={
        inward
          ? { opacity: 0, transform: "scale(1.008)" }
          : { opacity: 0, transform: `translateY(${down ? -10 : 10}px)` }
      }
    >
      <div key={path} className="arrive" style={{ ["--rise" as string]: "10px", minHeight: "100%" }}>
        {children}
      </div>
    </AnimateView>
  );
}
