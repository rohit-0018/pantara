"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

/* Arrival. Every page rises and fades in; the key on the pathname means a route
   change replays it, so moving between places has a direction. */
export function PageIn({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={path}
      initial={{ opacity: 0, y: reduced ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.16 : 0.42, ease: [0.16, 1, 0.3, 1] }}
      style={{ minHeight: "100%" }}
    >{children}</motion.div>
  );
}
