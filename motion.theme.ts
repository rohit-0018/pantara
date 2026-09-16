import { defineTheme } from "@/components/motion-ui/ui-theme";

/* ─── PANTARA'S MOTION, IN ONE FILE ──────────────────────────────────────────

   SOURCE: the `motion.theme.ts` shipped with Motion UI
   (motion://ui/react/hero-editorial-stagger), retuned. The starter's default is
   Motion's own gallery feel — crisp, generic, made to read well beside forty
   other sections. This product has one feel and it is not that one.

   WHAT WAS CHANGED, AND WHY EACH:

   · `snap` and `ui` are left close to Motion's defaults. They govern the
     controls a member touches a hundred times an hour — a chip, a filter, a
     disclosure — and anything slower than instant there reads as lag, not as
     design. Damping is raised so neither overshoots: an overshooting checkbox
     is a checkbox that looks uncertain, and this product's whole argument is
     that a tick is final.

   · `gentle` is SLOWER and softer than the starter's. It governs rooms, the
     dependency graph, a block page arriving. These are the moments a person is
     reading rather than clicking, and the reference this product's rooms came
     from cuts hard between bands — so the motion inside one has room to be
     unhurried without ever delaying what can be read.

   · `lively` keeps a little overshoot and is the ONLY token that does. It is
     for the two events that are genuinely good news — a seal landing when both
     parties have ticked, and a figure moving because the record moved. Nothing
     else in the product is allowed to bounce.

   · `ambient` is much slower and much softer. The only perpetual motion here is
     a deadline breathing and a tier's gradient turning, and both sit on screens
     people read for minutes. A fast ambient loop is a distraction with a
     duration.

   · TRAVEL is halved against the starter. Pantara's surfaces are dense — a wall
     of jobs, a ledger, a graph — and a 24px entrance travel in a 139px grid
     cell reads as a lurch. Small movements in a busy frame; large ones only on
     the front door, which sets `section` for itself.

   · STAGGER is tightened. The starter staggers for spectacle; this product
     staggers so a reader's eye has an order to follow down a list of real rows.
     Past about eight items any stagger reads as slowness, so the callers cap
     their own delays and this is the step, not the total.

   · `inView.amount` is lowered to 0.25 and `once` stays true. ⛔ Nothing in
     this product is GATED on entering the viewport — every surface is complete
     at rest and `whileInView` may only add to something already readable — so a
     lower threshold simply means the addition happens nearer to when the reader
     actually arrives.

   · `reducedMotion` is "calm", not "off". Somebody who asks for less motion
     still deserves to see that a thing arrived; they should not have to watch
     it travel to find out.                                                   */

export default defineTheme({
  transitions: {
    snap:    { duration: 0.14, stiffness: 1250, damping: 76, ease: [0.16, 1, 0.3, 1] },
    ui:      { duration: 0.26, stiffness: 380,  damping: 38, ease: [0.16, 1, 0.3, 1] },
    gentle:  { duration: 0.58, stiffness: 92,   damping: 20, ease: [0.16, 1, 0.3, 1] },
    lively:  { duration: 0.24, stiffness: 560,  damping: 21, ease: [0.16, 1, 0.3, 1] },
    ambient: { duration: 1.9,  stiffness: 24,   damping: 11, ease: [0.45, 0, 0.15, 1] },
  },
  stagger: { tight: 0.026, base: 0.045, relaxed: 0.09 },
  travel:  { hover: 3, enter: 12, section: 34 },
  inView:  { amount: 0.25, once: true },
  reducedMotion: "calm",
});
