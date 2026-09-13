"use client";
import * as React from "react";
import { motion, useScroll, useTransform, useReducedMotion, useMotionValueEvent } from "motion/react";
import { Monolith } from "./Monolith";

/* THE ASSEMBLY — the front face's one mechanism.
   Bricks scattered in the void converge, scroll-driven, and resolve into the
   mark. That is the product's claim in one movement: separate pieces of work,
   confirmed, becoming one thing.

   Research: Lusion (refero 15c1f822) frames its 3D forms in a contained rounded
   panel rather than bleeding them; OHZI (7524da9c) floats the form on a near-
   black void behind centred type; Desktop.fm (5b70f172) gives the object a
   single vivid light streak rather than a glow field. All three are scroll-led
   and none of them move until you do.

   At rest the field is scattered and complete — the section reads before any
   scrolling happens, which is the standing rule. */

export function Assembly({ children }: { children?: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const raw = useTransform(scrollYProgress, [0.18, 0.62], [0, 1]);
  const [form, setForm] = React.useState(0);
  useMotionValueEvent(raw, "change", (v) => setForm(reduced ? 0 : Math.round(v * 40) / 40));

  /* The copy is READABLE AT REST, so what scroll drives is a RISE, not a fade —
     it lifts into place as the bricks converge and is never invisible at any
     point, including in the served HTML. */
  const copy = useTransform(scrollYProgress, [0.34, 0.62], [26, 0]);
  const [said, setSaid] = React.useState(0);
  useMotionValueEvent(copy, "change", (v) => setSaid(reduced ? 0 : Math.round(v)));

  return (
    <section ref={ref} style={{
      position: "relative", minHeight: "190vh",
      background: "var(--color-brand-deep)", color: "var(--color-oink)",
      borderRadius: "var(--r-room)",
    }}>
      <div style={{
        position: "sticky", top: 0, height: "100dvh",
        display: "grid", gridTemplateRows: "minmax(0,1fr) auto", alignItems: "center", justifyItems: "center",
        overflow: "hidden", borderRadius: "var(--r-room)", padding: "clamp(24px, 5vh, 60px) clamp(20px, 4vw, 56px) clamp(40px, 9vh, 96px)",
      }}>
        {/* the object has the upper field to itself; the copy sits under it, so
            the two never compete for the same pixels */}
        <div style={{ display: "grid", placeItems: "center", width: "100%", minHeight: 0 }}>
          <Monolith size={620} count={16} form={form} />
        </div>
        <motion.div
          style={{ transform: `translateY(${said}px)`, display: "grid", gap: 16, justifyItems: "center", textAlign: "center", maxWidth: 820, position: "relative" }}>
          {children}
        </motion.div>
      </div>
    </section>
  );
}
