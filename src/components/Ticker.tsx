"use client";
import * as React from "react";
import Link from "next/link";
import { Ticker as MotionTicker } from "motion-plus/react";
import { Micro, Fig, Money } from "./prim";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date } from "@/lib/fmt";

/* §M5 · MOTION SOURCE · Motion+'s `Ticker`
   (motion://docs/react/react-ticker, demonstrated at
   https://examples.motion.dev/react/ticker-y-axis).

   This was a hand-rolled CSS translate marquee: a doubled array, a 64s linear
   keyframe, and `animation-play-state: paused` on hover. It worked and it was
   wrong in four ways the real component fixes for free —

     · it cloned the entire row list ONCE whether or not the viewport needed
       two copies, so a thirty-item tape rendered sixty links. `Ticker` clones
       the minimum number of items required to fill the container.
     · it trapped the keyboard: every cloned link was focusable and tabbing
       through walked the same prices twice while they slid away underneath.
       `Ticker` stops the animation when an item inside it takes focus and traps
       focus to the originals, so the tape can be read with a keyboard at all.
     · `hoverFactor` slows the tape rather than freezing it dead, which is what
       a person reaching for a moving row actually wants.
     · reduced motion was handled by a media query I had to remember to write.
       `Ticker` respects it without being told.

   ⛔ WHAT IS NOT TAKEN: any of its appearance. The dark ground, the radius, the
   pill, the three faces and the rule that no colour is spent on up and down are
   Pantara's and unchanged. */

/* The price ticker sits on the inverted block — surface level 3, the reference's
   own instrument surface, used in its own role. Direction is a glyph and a sign.
   No colour is spent on up and down, because colour on this product means one
   thing: both parties ticked the work. */

/* ⛔ ROUND ELEVEN · B1 · THE TAPE STOPS WHEN NOBODY CAN SEE IT.
   Measured at rest: `/market` writes **66.7 DOM mutations a second forever**,
   600 of them this component's `style`, while `/market/open` — the same shell,
   8,197 elements — writes **zero**. The tape is 44px tall at the top of a page
   that is nine thousand elements long, so for most of a reading session it is
   scrolled past and still costing sixty writes a second.

   ⚑ `velocity: 0` rather than unmounting, because `isStatic` says in its own
   documentation that it **must remain static for the component's lifecycle**,
   and remounting would re-clone every item and drop the reader's place.

   ⛔ AND IT WATCHES TWO THINGS, NOT ONE. Off-screen is the common case; a
   BACKGROUND TAB is the expensive one, because a browser throttles timers
   there but not necessarily a compositor-driven frameloop, and a tape nobody
   has looked at for an hour is the purest waste in the product. */
function useSeen<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [seen, setSeen] = React.useState(true);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let onScreen = true;
    const settle = () => setSeen(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; settle(); }, { rootMargin: "80px" });
    io.observe(el);
    document.addEventListener("visibilitychange", settle);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", settle); };
  }, [ref]);
  return seen;
}

export function Ticker({ rows }: { rows: { domain: string; gbp: number; prev: number; n: number; nPrev: number; at: number }[] }) {
  const box = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(box);
  const items = rows.map((r, i) => {
          const delta = r.prev ? (r.gbp - r.prev) / r.prev : 0;
          const up = delta >= 0;
          return (
            <Link key={`${r.domain}-${i}`} href={`/consensus/prices`}>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8, padding: "0 20px", height: 44, lineHeight: "44px" }}>
                <span className="fig" style={{ fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.13)", color: "var(--color-oink)" }}>{r.domain}</span>
                <span className="fig" style={{ fontSize: 13, fontWeight: 600, color: "var(--color-oink)" }}>
                  £{r.gbp >= 1000 ? `${(r.gbp / 1000).toFixed(1)}k` : r.gbp}
                </span>
                {/* ⛔ ROUND THREE W11 · THIS LINE SPENT CONFIRM GREEN ON A
                    DIRECTION, thirteen lines under a comment in this same file
                    declaring that no colour is spent on up and down because
                    colour here means one thing: both parties ticked the work.
                    The glyph and the sign carry the direction, as the comment
                    always said they did. */}
                <span className="fig" style={{ fontSize: 10, color: "var(--color-oink-2)" }}>
                  {up ? "▲" : "▼"}{Math.abs(delta * 100).toFixed(1)}%
                </span>
                <span className="fig" style={{ fontSize: 10, color: "var(--color-oink-3)" }}>
                  90d median · n={r.n}
                </span>
              </span>
            </Link>
          );
  });
  return (
    /* ⛔ ROUND ELEVEN · B1 · `contain` AND `will-change`, AND THIS IS THE
       WHOLE FIX. MEASURED AT REST: `/market` does **667 DOM mutations in ten
       seconds — 66.7 a second — of which 600 are `style` rewrites on this one
       `<ul>`**, while `/market/open`, the same page shell with 8,197
       elements, does **zero**. The control is inside the product and it is
       what makes the cause certain.

       ⚑ AND THE FIX IS NOT TO STOP THE TAPE. Motion+'s `Ticker` earns its
       keep here and the reasons are written thirty lines above: it clones the
       minimum, it traps focus so the tape is keyboard-readable, it slows
       rather than freezes under the hand, and it answers reduced motion
       without being asked. A CSS marquee gives none of that back.

       ⛔ WHAT IS WRONG IS NOT THE WRITE, IT IS THE WRITE'S REACH. A `transform`
       rewritten sixty times a second on a subtree with no containment
       invalidates style and layout for everything inside it, on every frame,
       forever — and it does that while the rest of the page is trying to
       re-render eight thousand elements after a filter click. `contain:
       layout paint style` fences the invalidation at this box; `will-change`
       puts the transform on its own layer so the sixty writes never touch the
       main thread's layout at all. */
    <div style={{
      background: "var(--color-brand-deep)", borderRadius: "var(--r-card)",
      overflow: "hidden", position: "relative", height: 44,
      contain: "layout paint style", willChange: "transform",
    }} ref={box}>
      <MotionTicker items={items} velocity={seen ? 26 : 0} hoverFactor={0.15} gap={0} fade={36}
        style={{ height: "100%", alignItems: "center" }} />
    </div>
  );
}
