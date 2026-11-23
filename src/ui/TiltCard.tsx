"use client";
// A post that leans toward the pointer, after React Bits' TiltedCard (reactbits.dev, "TiltedCard"), rebuilt on the `motion` the app
// already ships. The outer box never moves and carries the pointer; only the inner layer tilts on springs, so a cursor at the edge
// cannot slide off it and flicker (the market's hover rule, globals.css). Mouse only: touch and reduced motion get a still card.
import { motion, useReducedMotion, useSpring } from "motion/react";
import { useRef } from "react";

const SPRING = { damping: 28, stiffness: 150, mass: 1.4 };

export function TiltCard({ children, max = 4.5 }: { children: React.ReactNode; /** the most it leans, in degrees */ max?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const rx = useSpring(0, SPRING), ry = useSpring(0, SPRING), lift = useSpring(1, SPRING);
  const move = (e: React.PointerEvent) => {
    if (still || e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect();
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * max);
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 2 * max);
    lift.set(1.012);
  };
  const rest = () => { rx.set(0); ry.set(0); lift.set(1); };
  return (
    <div ref={box} onPointerMove={move} onPointerLeave={rest} style={{ perspective: 1400 }}>
      <motion.div style={{ rotateX: rx, rotateY: ry, scale: lift, transformStyle: "preserve-3d" }}>{children}</motion.div>
    </div>
  );
}
