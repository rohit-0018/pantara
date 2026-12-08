"use client";
// The price card's road draws in when it reaches the screen: the stops reached land in turn and the line fills up to the one the money
// is on (rail.css · [data-draw]). The server draws it whole, so a page without script, a test, or a reader who asked for less motion
// reads it finished. The attribute is written on the element directly and React never renders it, so a re-render leaves it alone.
import { useEffect, useRef } from "react";

export function RoadDraw({ children, track, label }: { children: React.ReactNode; /** the line across, drawn behind the stops */ track: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.setAttribute("data-draw", "wait");
    let frame = 0;
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      io.disconnect();
      frame = requestAnimationFrame(() => el.setAttribute("data-draw", "go"));
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); el.removeAttribute("data-draw"); };
  }, []);
  return (
    <div ref={ref} className="mrd-wrap">
      {track}
      <ol className="mrd-road" aria-label={label}>{children}</ol>
    </div>
  );
}
