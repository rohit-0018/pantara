"use client";
import * as React from "react";

/* ─── §M10 · STOP READING GEOMETRY IN A POINTER HANDLER ──────────────────────

   A MotionScore audit found the same mistake in four places: a pointer-move
   handler calling `getBoundingClientRect()` on every event. That read forces
   the browser to flush pending style and layout work synchronously before it
   can answer — a forced reflow, at pointer frequency, which on a trackpad is
   well above 60 a second. It was the only F-tier in the codebase, and it was
   one mistake copied four times.

   The box a pointer is moving inside does not change WHILE the pointer moves
   inside it. So it is measured once when the pointer arrives, and again only
   when something could actually have moved it: a resize, or a scroll. Every
   move after that is arithmetic against a cached rectangle.

   `onEnter` must be wired to `onPointerEnter`; `rect()` returns the last
   measurement, measuring lazily if the pointer somehow arrived without it. */
export function useBoxRect<T extends HTMLElement>() {
  const ref = React.useRef<T | null>(null);
  const box = React.useRef<DOMRect | null>(null);

  const measure = React.useCallback(() => {
    if (ref.current) box.current = ref.current.getBoundingClientRect();
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    /* a scroll moves the box relative to the viewport without resizing it, and
       clientX/clientY are viewport coordinates */
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    return () => { ro.disconnect(); window.removeEventListener("scroll", measure, { capture: true } as EventListenerOptions); };
  }, [measure]);

  const rect = React.useCallback((): DOMRect | null => {
    if (!box.current) measure();
    return box.current;
  }, [measure]);

  return { ref, onEnter: measure, rect };
}
