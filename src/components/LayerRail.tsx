"use client";
import * as React from "react";

/* The sibling rail scrolls sideways at narrow widths. Where you are should be
   in view when the page arrives, not something you have to go looking for — so
   the rail scrolls itself, never the page. */
export function LayerRail({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    const active = el?.querySelector<HTMLElement>("[data-active='true']");
    if (!el || !active) return;
    const want = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    el.scrollLeft = Math.max(0, want);
  }, []);
  return (
    <div ref={ref} className="noscroll fade-x" data-scroller
      style={{ display: "flex", gap: 7, overflowX: "auto", marginLeft: "auto", maxWidth: "100%", paddingBottom: 2, paddingRight: 30 }}>
      {children}
    </div>
  );
}
