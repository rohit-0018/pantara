"use client";
// The front door's reticule, as pantara1's Motion+ Cursor (Differences 15).
import { useEffect, useRef, useState } from "react";

const EASE = 0.25; // share of the remaining distance covered each frame
const SIDE = 12; // the square, px; the caret is CARET wide and as tall as the text under it
const CARET = 4;
const NOT_TEXT = "a, button, input, textarea, select, label, summary, [data-cursor-zone]";

/** The font size of readable text under the point, else 0. */
function textAt(x: number, y: number, target: Element | null): number {
  if (!target || target.closest(NOT_TEXT)) return 0;
  const node = document.caretRangeFromPoint?.(x, y)?.startContainer ?? document.caretPositionFromPoint?.(x, y)?.offsetNode;
  if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim() || !node.parentElement || node.parentElement.closest("[aria-hidden=true]")) return 0;
  const range = document.createRange(); range.selectNodeContents(node);
  const over = Array.from(range.getClientRects()).some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
  return over ? parseFloat(getComputedStyle(node.parentElement).fontSize) : 0;
}

export function DoorCursor() {
  const box = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [zone, setZone] = useState<string | null>(null);
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, seen = false, last: string | null = null, caret = 0;
    const tick = () => {
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      if (box.current) box.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; x = tx; y = ty; }
      if (box.current) box.current.style.opacity = "1";
      const target = e.target as Element | null;
      const z = target?.closest?.("[data-cursor-zone]")?.getAttribute("data-cursor-zone") ?? null;
      if (z !== last) { last = z; caret = -1; setZone(z); } // the dot remounts, so its caret is drawn again
      const h = z ? 0 : textAt(tx, ty, target);
      if (h !== caret && dot.current) { caret = h; dot.current.style.transform = h ? `scale(${CARET / SIDE}, ${h / SIDE})` : ""; }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => { if (box.current) box.current.style.opacity = "0"; seen = false; };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); };
  }, []);
  return (
    <div ref={box} aria-hidden className="door-cursor" style={{ opacity: 0 }}>
      {zone ? <span className="door-cursor-label">{zone}</span> : <span ref={dot} className="door-cursor-dot" />}
    </div>
  );
}
