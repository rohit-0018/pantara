"use client";
// The side panel every page with its own chat uses (user 2026-11-29: "a common pattern"): sticky on the right beside the page, drag its left
// edge to resize, fold it to a rail, or widen it; kept per browser and per kind of page, and it sets --studio-w on its grid, which lays the
// page out as lg:grid-cols-[minmax(0,1fr)_var(--studio-w,clamp(320px,28vw,400px))]. Under the page on a phone. First drawn for the project's
// Studio (client call 2026-11-26, 14:37: "stays fixed, just like Twitter on the right hand side"), now the Pantara AI work page's change
// panel too.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { ResizeGrip } from "./projectParts";

type Mode = "open" | "rail" | "wide";
const MIN_W = 320, RAIL_W = 56;
const iconBtn = "shrink-0 size-8 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-brand";


/** The side panel: drag its left edge, fold it to a rail, or widen it; kept per browser, and it sets --studio-w on its grid (user 2026-11-26).
 *  It stays put while the page scrolls, to the very end (Kirill, call 2026-11-26, 14:37: "studio that stays fixed, just like Twitter on the
 *  right hand side of the feed, it does not scroll down"): it spans the grid's second row, which the project page lays over the page's own
 *  bottom padding (lg:grid-rows-[auto_4.75rem] and lg:-mb-24 there, 4.75rem plus the 1.25rem gap being main's 6rem), so the column it
 *  sticks within reaches the foot of the page and never pushes it up. */
export function SidePanel({ title, children, heading = "Studio", storageKey = "project.studio", icon, height = "lg:h-[calc(100dvh-80px)]", studio }: { title: string; children: ReactNode; /** drawn as the Studio is: the page colour inside a silver edge, so its box stands out (user 2026-12-09) */ studio?: boolean;
  /** its height beside the page: the full window under the bar by default; a page with a row above it says less, so its foot stays on screen */ height?: string;
  /** the panel's name, said beside its mark and read by screen readers */ heading?: string; /** where its width and mode are kept, per page kind */ storageKey?: string; icon?: ReactNode }) {
  const KEY = storageKey;
  const box = useRef<HTMLElement>(null);
  const [w, setW] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("open");
  const [page, setPage] = useState(1200);
  const loaded = useRef(false);
  const max = Math.max(MIN_W, Math.round(page * 0.6));
  const width = mode === "rail" ? RAIL_W : mode === "wide" ? Math.round(page * 0.55) : Math.min(max, Math.max(MIN_W, w ?? Math.min(400, Math.round(page * 0.3)))); // unset, it follows the window (user 2026-11-26)
  useEffect(() => {
    const t = setTimeout(() => {
      try { const k = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (typeof k.w === "number") setW(k.w); if (k.mode === "rail" || k.mode === "wide") setMode(k.mode); } catch { /* a private window */ }
      loaded.current = true;
    }, 0);
    const grid = box.current?.parentElement; if (!grid) return () => clearTimeout(t);
    const ro = new ResizeObserver(() => setPage(grid.clientWidth)); ro.observe(grid);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, [KEY]);
  useEffect(() => { if (loaded.current) try { localStorage.setItem(KEY, JSON.stringify({ w, mode })); } catch { /* not kept */ } }, [w, mode, KEY]);
  useEffect(() => { box.current?.parentElement?.style.setProperty("--studio-w", `${width}px`); }, [width]);
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const grid = box.current!.parentElement!; const edge = grid.getBoundingClientRect().right;
    const move = (m: PointerEvent) => { setMode("open"); setW(Math.min(max, Math.max(MIN_W, edge - m.clientX))); };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; grid.style.transition = ""; };
    document.body.style.userSelect = "none"; grid.style.transition = "none";
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const rail = mode === "rail";
  return (
    <aside ref={box} aria-label={heading} className={`arrive relative rounded-[20px] border gap-3 ${studio ? "studio-panel" : "border-line bg-surface"} min-w-0 max-lg:order-1 lg:col-start-2 lg:row-[1/3] flex flex-col min-h-0 lg:sticky lg:top-16 ${rail ? "p-3 lg:p-2 lg:items-center lg:self-start" : `p-4 max-h-[78dvh] lg:max-h-none ${height}`}`} style={{ "--delay": "100ms" } as React.CSSProperties}>
      {/* the grip on the card's left line, centred on it, so it never sits over the box (user 2026-11-28: "the drag icon is colliding with
          describe, put it in the centre of the Studio's left line") */}
      {!rail && <ResizeGrip label={`Drag to widen the ${heading}`} value={width} min={MIN_W} max={max} edge="left" onChange={(v) => { setMode("open"); setW(v); }} onDrag={drag} className="hidden lg:block left-0" />}
      <div className={`flex items-center gap-2 min-w-0 ${rail ? "lg:flex-col" : "pb-3 border-b border-line"}`}>
        {rail && <button type="button" onClick={() => setMode("open")} aria-label={`Open the ${heading}`} className={`${iconBtn} order-last lg:order-first`}><span className="rotate-90 lg:rotate-180"><Icon name="chevron" size={15} /></span></button>}
        {icon ?? <Mark size={24} />}
        <h2 className={`text-[14px] font-semibold text-ink whitespace-nowrap shrink-0 ${rail ? "lg:[writing-mode:vertical-rl] lg:mt-2" : ""}`}>{heading}</h2>
        {!rail && <span className="text-[12px] text-ink-3 truncate min-w-0 flex-1">{title}</span>}
        {!rail && (
          <>
            <button type="button" onClick={() => setMode(mode === "wide" ? "open" : "wide")} aria-label={mode === "wide" ? `Make the ${heading} narrower` : `Make the ${heading} wider`} aria-pressed={mode === "wide"} className={`${iconBtn} hidden lg:grid`}>
              <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{mode === "wide" ? <path d="M10 2.5v3.5h3.5M6 13.5V10H2.5M10 6l4-4M6 10l-4 4" /> : <path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.5 6.5M2.5 13.5l4-4" />}</svg>
            </button>
            <button type="button" onClick={() => setMode("rail")} aria-label={`Fold the ${heading} away`} className={iconBtn}><span className="rotate-90 lg:rotate-0"><Icon name="chevron" size={15} /></span></button>
          </>
        )}
      </div>
      <div className={rail ? "hidden" : "contents"}>{children}</div>
    </aside>
  );
}
