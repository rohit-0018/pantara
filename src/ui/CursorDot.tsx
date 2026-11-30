"use client";
// The house cursor (pantara1.vercel.app/welcome, 2026-11-27): a persimmon rounded square, a caret over text; mouse only.
import { useEffect, useRef } from "react";

const PRESSABLE = "a[href], button, [role='button'], [role='tab'], [role='option'], [role='switch'], [role='menuitem'], summary, select, label, input[type='checkbox'], input[type='radio'], input[type='range'], input[type='submit'], input[type='button']";
const FIELD = "input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='submit']):not([type='button']):not([type='hidden']), textarea, [contenteditable=''], [contenteditable='true']";
const EASE = 0.24; // how far the square closes on the pointer each frame
const SIDE = 16; // the square's side, px (.cd-dot)

/** The text node and offset under a point, in either browser's API (Firefox has only caretPositionFromPoint). */
function textAt(x: number, y: number): { node: Node; offset: number } | null {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const p = d.caretPositionFromPoint?.(x, y);
  if (p) return { node: p.offsetNode, offset: p.offset };
  const r = d.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

/** The caret's height under the pointer, or 0 when it is not over words: a field, or a character of text that is not a link or button. */
function caretAt(el: Element, x: number, y: number): number {
  const field = el.closest(FIELD); // a field first: a field inside a <label> is still somewhere to type
  if (field) { const s = getComputedStyle(field); return Math.max(14, Math.min(44, parseFloat(s.fontSize) * 1.35)); }
  if (el.closest(PRESSABLE)) return 0;
  const at = textAt(x, y);
  if (!at || at.node.nodeType !== 3 || !at.node.textContent?.trim()) return 0;
  const range = document.createRange(); const len = at.node.textContent.length;
  range.setStart(at.node, Math.max(0, Math.min(at.offset, len - 1))); range.setEnd(at.node, Math.min(len, Math.max(at.offset, 0) + 1));
  const box = [...range.getClientRects()].find((b) => x >= b.left - 3 && x <= b.right + 3 && y >= b.top - 2 && y <= b.bottom + 2); // on a character, not in the space beside a line
  return box ? Math.max(14, Math.min(64, box.height)) : 0;
}

export function CursorDot() {
  const box = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current, sq = dot.current;
    if (!el || !sq || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.dataset.cd = "1"; // the native cursor hides while the square runs (client 2026-11-30)
    let x = -100, y = -100, tx = -100, ty = -100, raf = 0, over: Element | null = null, shape = false;
    const tick = () => {
      if (shape) { // the shape is read once a frame, never per pointer event (review 2026-11-27)
        shape = false;
        const caret = over ? caretAt(over, tx, ty) : 0;
        const big = !caret && !!over?.closest(PRESSABLE);
        sq.style.setProperty("--sx", caret ? String(2 / SIDE) : big ? "1.35" : "1");
        sq.style.setProperty("--sy", caret ? String(caret / SIDE) : big ? "1.35" : "1");
      }
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = shape || Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0; // rests once caught up
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      over = e.target instanceof Element ? e.target : null; shape = true;
      el.dataset.on = over?.tagName === "IFRAME" ? "" : "1"; // a sandbox frame draws its own cursor: the square steps aside there
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => { el.dataset.on = ""; };
    const into = (e: PointerEvent) => { if (e.target instanceof HTMLIFrameElement) el.dataset.on = ""; }; // the frame's own cursor takes over inside it
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerover", into, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerover", into); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); delete document.documentElement.dataset.cd; };
  }, []);
  return <div ref={box} aria-hidden className="cd"><span ref={dot} className="cd-dot" /></div>;
}
