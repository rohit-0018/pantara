"use client";
// The mark in three dimensions, turning to face the pointer wherever it is in the window, as MetaMask's fox does in its extension (the
// user, 2026-12-01: "just post some Pantara logo, it should move when I move the mouse"). Drawn in CSS 3D from the mark's own geometry
// (ui/Mark): the ink-violet tile stacked in thin slices for its thickness, the persimmon and green squares raised off it, the two empty
// ones barely; one rotation is written per frame, eased toward where the pointer is, and with no pointer for a while it drifts on its own.
// Only on a window wide enough to show it (entry.css .en-pitch); still under reduced motion. Decoration, hidden from a screen reader.
// Sign in asks for the mark in its own ink (`tone="ink"`, the client via the owner 2026-12-04: "it's still light blue and not a clean 3D
// model, it's meant to be black"): a near-black body ringed at its top edge, and its squares landing on it one after another as the room
// opens (`assemble`). The tour keeps the default.
import { useEffect, useRef } from "react";

const S = 300, PAD = S * 0.22, GAP = S * 0.055, CELL = (S - PAD * 2 - GAP) / 2;
/** each square: where it sits on the tile, its colour, and how many 2.5px slices raise it */
const CELLS: { i: number; tone: string; h: number }[] = [
  { i: 0, tone: "a", h: 8 }, { i: 1, tone: "e", h: 3 }, { i: 2, tone: "e", h: 3 }, { i: 3, tone: "d", h: 8 },
];
const BASE = 18; // slices of 2px under the tile's top face
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function MarkFollow({ tone, assemble = false }: { tone?: "ink"; /** the four squares fly in and land as the room opens */ assemble?: boolean } = {}) {
  const stage = useRef<HTMLDivElement>(null);
  const obj = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)"), still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let tx = -0.35, ty = 0.1, x = tx, y = ty, last = 0, raf = 0;
    const draw = () => {
      if (obj.current) obj.current.style.transform = `rotateX(${(-y * 30).toFixed(2)}deg) rotateY(${(x * 40).toFixed(2)}deg)`;
      if (floor.current) floor.current.style.transform = `translateX(${(-x * 22).toFixed(1)}px) scaleX(${(1 - Math.abs(x) * 0.12).toFixed(3)})`;
    };
    const move = (e: PointerEvent) => {
      const r = stage.current?.getBoundingClientRect();
      if (!r) return;
      tx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.45));
      ty = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.5));
      last = performance.now();
    };
    const tick = (t: number) => {
      // after three seconds without the pointer it looks about on its own, slowly
      const idle = t - last > 3000;
      const gx = idle ? Math.sin(t / 1700) * 0.4 : tx, gy = idle ? Math.cos(t / 2300) * 0.22 : ty;
      x += (gx - x) * (idle ? 0.03 : 0.09); y += (gy - y) * (idle ? 0.03 : 0.09);
      draw();
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(raf); window.removeEventListener("pointermove", move);
      draw();
      if (!wide.matches || still.matches) return;
      window.addEventListener("pointermove", move, { passive: true });
      raf = requestAnimationFrame(tick);
    };
    run();
    wide.addEventListener("change", run); still.addEventListener("change", run);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); wide.removeEventListener("change", run); still.removeEventListener("change", run); };
  }, []);
  return (
    <div ref={stage} aria-hidden className="mf-stage" data-tone={tone} data-assemble={assemble || undefined} style={{ "--s": `${S}px` } as React.CSSProperties}>
      <div className="mf-float">
        <div ref={obj} className="mf-obj">
          {Array.from({ length: BASE }, (_, k) => <span key={k} className="mf-slab" data-top={k === 0 || undefined} style={{ "--z": `${-k * 2}px`, "--k": k / BASE } as React.CSSProperties} />)}
          {CELLS.map((c) => (
            <span key={c.i} className="mf-cell" style={{ left: PAD + (c.i % 2) * (CELL + GAP), top: PAD + Math.floor(c.i / 2) * (CELL + GAP), width: CELL, height: CELL,
              "--ax": c.i % 2 ? 1 : -1, "--ay": c.i < 2 ? -1 : 1, "--ci": c.i } as React.CSSProperties}>
              {Array.from({ length: c.h }, (_, k) => <span key={k} className="mf-slice" data-tone={c.tone} data-top={k === c.h - 1 || undefined} style={{ "--z": `${(k + 1) * 2.5}px` } as React.CSSProperties} />)}
            </span>
          ))}
        </div>
      </div>
      <div ref={floor} className="mf-floor" />
    </div>
  );
}
