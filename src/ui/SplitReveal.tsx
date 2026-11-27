"use client";
// The opening split (pantara1.vercel.app/welcome, 2026-11-27): the mark built, a line, the halves part once the page is ready.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const MIN_FULL = 950, MIN_QUICK = 520, MAX_WAIT = 4000; // ms: the mark and the line are seen; a slow page never holds it past MAX_WAIT

/** The page behind is drawn: no route loader standing in for it, fonts in. */
const ready = () => !document.querySelector(".rl") && document.readyState !== "loading";

export function SplitReveal() {
  const path = usePathname() ?? "/";
  const [first] = useState(path); // the page a visit lands on builds the mark slowly; each move after it, quickly
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const t0 = performance.now(), min = path === first ? MIN_FULL : MIN_QUICK;
    let raf = 0;
    const tick = () => {
      const waited = performance.now() - t0;
      if ((waited >= min && ready()) || waited >= MAX_WAIT) { el.dataset.open = "1"; return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [path, first]);
  return (
    <>
      <noscript><style>{".sr{display:none}"}</style></noscript>
      <div key={path} ref={box} aria-hidden className={`sr ${path === first ? "sr-full" : "sr-quick"}`}>
        <span className="sr-half sr-l"><span className="sr-cell sr-c1" /><span className="sr-cell sr-c3" /></span>
        <span className="sr-half sr-r"><span className="sr-cell sr-c2" /><span className="sr-cell sr-c4" /></span>
        <span className="sr-line" />
      </div>
    </>
  );
}
