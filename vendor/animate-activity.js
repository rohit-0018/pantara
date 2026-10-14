import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
/** AnimateActivity — mode "visible" | "hidden". layoutMode "pop" removes the node from flow when hidden. */
export function AnimateActivity({ mode = "visible", layoutMode = "pop", children, transition }) {
  const shown = mode === "visible";
  const t = transition ?? { type: "spring", stiffness: 380, damping: 32 };
  if (layoutMode === "pop") {
    return React.createElement(AnimatePresence, { initial: false },
      shown ? React.createElement(motion.div, {
        key: "act", initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 }, transition: t, style: { overflow: "hidden" },
      }, children) : null);
  }
  return React.createElement(motion.div, {
    animate: { opacity: shown ? 1 : 0 }, transition: t,
    style: { pointerEvents: shown ? "auto" : "none" }, "aria-hidden": !shown,
  }, children);
}
