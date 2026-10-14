import * as React from "react";
import { motion, useReducedMotion } from "motion/react";

/* A transform string ("scale(0.985)", "translateY(12px)", "none") → motion's
   independent transform props, so `none` never collapses to scale(0). */
function parseTransform(s) {
  const out = { x: 0, y: 0, scale: 1 };
  if (!s || s === "none") return out;
  const re = /(\w+)\(([^)]*)\)/g; let m;
  while ((m = re.exec(s))) {
    const fn = m[1], args = m[2].split(",").map((v) => parseFloat(v));
    if (fn === "scale") out.scale = args[0];
    else if (fn === "translateX") out.x = args[0];
    else if (fn === "translateY") out.y = args[0];
    else if (fn === "translate") { out.x = args[0]; out.y = args[1] ?? 0; }
  }
  return out;
}
function frames(spec, fallback) {
  if (!spec) return { from: fallback.from, to: fallback.to };
  const from = {}, to = {};
  for (const [k, v] of Object.entries(spec)) {
    const first = Array.isArray(v) ? v[0] : (k === "opacity" ? 0 : v);
    const last = Array.isArray(v) ? v[v.length - 1] : v;
    if (k === "transform") { Object.assign(from, parseTransform(first)); Object.assign(to, parseTransform(last)); }
    else { from[k] = first; to[k] = last; }
  }
  return { from, to };
}

/** AnimateView — enter/exit keyframes on mount. `share`/`name` (shared-element) is accepted and treated as a plain enter. */
export function AnimateView({ children, transition, enter, exit, name, share, className, style }) {
  const reduced = useReducedMotion();
  const t = reduced ? { duration: 0 } : (transition ?? share?.transition ?? { duration: 0.3 });
  const { from, to } = frames(enter, { from: { opacity: 0 }, to: { opacity: 1 } });
  const out = exit ? frames(exit, { from: {}, to: { opacity: 0 } }).to : { opacity: 0 };
  return React.createElement(motion.div, {
    initial: from, animate: to, exit: out, transition: t, className, style,
    "data-view-name": name,
  }, children);
}
