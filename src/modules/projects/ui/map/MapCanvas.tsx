"use client";
// The map's drawing in a box of its own: dragged with a mouse or a finger, pinched or zoomed with the buttons (or ctrl and the wheel),
// fitted on arrival and on Fit. The page scrolls past it as usual; only a drag that starts inside it moves the drawing.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NODE, ZOOM, READABLE, fitView, zoomAt, type MapLayout, type MapNode, type View } from "../../map";
import { LAST_COL, NodeCard, landsAt } from "./NodeCard";
import type { AiShown } from "./marks";

const MOVE = 5; // a press that travels further than this is a drag, not a press
const PAN = 56;
const LEGEND = 56; // the strip under the drawing that the legend and zoom keep, so they never sit on a brick (user 2026-11-26)
const PAD = 16;

export function MapCanvas({ nodes, layout, aiOf, selected, chain, picking, pickable, picked, onPress, canAdd, addOpen, onAdd, overlay, legend, label, minH = 280 }: {
  nodes: MapNode[]; layout: MapLayout; aiOf: (n: MapNode) => AiShown | null; selected: string | null; chain: Set<string> | null;
  picking: boolean; pickable: (n: MapNode) => boolean; picked: ReadonlySet<string>; onPress: (n: MapNode) => void;
  canAdd: boolean; addOpen: boolean; onAdd: () => void; overlay?: React.ReactNode; legend?: React.ReactNode; label: string; /** the box's least height: more when the details sit beside it */ minH?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState(false);
  const [bw, setBw] = useState(0);
  const touched = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ id: number; sx: number; sy: number; vx: number; vy: number; moved: boolean } | null>(null);
  const pinch = useRef<{ d: number; k: number } | null>(null);

  const fit = useCallback((all = true) => {
    const el = box.current;
    if (el) setView(fitView(layout, { width: el.clientWidth, height: el.clientHeight - LEGEND }, PAD, all ? ZOOM.min : READABLE)); // arriving, never below a size that reads; Fit shows it all (user 2026-11-26)
  }, [layout]);
  useLayoutEffect(() => { fit(false); }, [fit]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { setBw(el.clientWidth); if (!touched.current) fit(false); });
    ro.observe(el);
    // the wheel zooms only with ctrl (a trackpad pinch), and a sideways swipe pans; a plain wheel scrolls the page as ever
    const wheel = (e: WheelEvent) => {
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); touched.current = true; setView((v) => zoomAt(v, v.k * Math.exp(-e.deltaY * 0.004), e.clientX - r.left, e.clientY - r.top)); return; }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) { e.preventDefault(); touched.current = true; setView((v) => ({ ...v, x: v.x - e.deltaX })); }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", wheel); };
  }, [fit]);

  const zoomBy = (f: number) => { const el = box.current; if (!el) return; touched.current = true; setView((v) => zoomAt(v, v.k * f, el.clientWidth / 2, el.clientHeight / 2)); };
  const refit = () => { touched.current = false; fit(); };

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: view.k };
      drag.current = null; setDragging(true);
      return;
    }
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const el = box.current!;
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const r = el.getBoundingClientRect();
      const k = pinch.current.k * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d);
      touched.current = true;
      setView((v) => zoomAt(v, k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top));
      return;
    }
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (!g.moved) {
      if (Math.hypot(dx, dy) < MOVE) return;
      // captured only once it is a drag, so a plain press still lands on the node it started on
      g.moved = true; el.setPointerCapture(e.pointerId); setDragging(true);
    }
    touched.current = true;
    setView((v) => ({ ...v, x: g.vx + dx, y: g.vy + dy }));
  };
  const up = (e: React.PointerEvent) => {
    if (box.current?.hasPointerCapture(e.pointerId)) box.current.releasePointerCapture(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.id === e.pointerId) drag.current = null;
    setDragging(false);
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const pan: Record<string, [number, number]> = { ArrowLeft: [PAN, 0], ArrowRight: [-PAN, 0], ArrowUp: [0, PAN], ArrowDown: [0, -PAN] };
    if (pan[e.key]) { e.preventDefault(); touched.current = true; const [dx, dy] = pan[e.key]!; setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy })); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomBy(ZOOM.step); }
    else if (e.key === "-") { e.preventDefault(); zoomBy(1 / ZOOM.step); }
    else if (e.key === "0") { e.preventDefault(); refit(); }
  };
  // a node reached by Tab, or opened, is brought into the box; the box itself never scrolls, the drawing moves instead
  const reveal = useCallback((id: string) => {
    const el = box.current, at = id === "add" ? layout.add : layout.at[id];
    if (!el || !at) return;
    el.scrollTop = 0; el.scrollLeft = 0;
    setView((v) => {
      const x = v.x + at.x * v.k, y = v.y + at.y * v.k, w = (id === "add" ? NODE.addW : NODE.w) * v.k, h = NODE.h * v.k, m = 16;
      const nx = x < m ? v.x + (m - x) : x + w > el.clientWidth - m ? v.x - (x + w - el.clientWidth + m) : v.x;
      const ny = y < m ? v.y + (m - y) : y + h > el.clientHeight - m ? v.y - (y + h - el.clientHeight + m) : v.y;
      return nx === v.x && ny === v.y ? v : { ...v, x: nx, y: ny };
    });
  }, [layout]);
  const open = addOpen ? "add" : selected;
  useEffect(() => {
    if (!open) return;
    const t = requestAnimationFrame(() => reveal(open)); // after the details have taken their room beside the map
    return () => cancelAnimationFrame(t);
  }, [open, reveal]);

  // the drawing glides to a zoom or a fit (and settles once on arrival); under a finger or a mouse it follows at once
  const more = { left: view.x < -4, right: !!bw && view.x + layout.width * view.k > bw + 4 }; // a cut edge fades, so the drawing reads as going on
  const kOpen = bw ? fitView(layout, { width: bw, height: 1e6 }, PAD, READABLE).k : 1; // the box is as tall as the drawing opens at (user 2026-11-26)
  const glide = dragging ? "none" : "transform 420ms cubic-bezier(.16,1,.3,1)";
  return (
    <div className="relative">
      <div ref={box} tabIndex={0} role="group" aria-roledescription="map" aria-label={label} onKeyDown={keys}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onScroll={(e) => { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; }}
        style={{ "--map-h": `clamp(${minH}px, ${Math.ceil(layout.height * kOpen + PAD * 2 + LEGEND) + 2}px, min(760px, 84vh))` } as React.CSSProperties}
        className={`fl-canvas relative h-[var(--map-h)] overflow-hidden bg-sunk touch-none select-none outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-brand)] ${dragging ? "cursor-grabbing" : "cursor-grab"}`}>
        <div className="absolute left-0 top-0 origin-top-left motion-reduce:!transition-none" style={{ width: layout.width, height: layout.height, transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k})`, transition: glide }}>
          {Array.from({ length: layout.cols }, (_, c) => (
            <span key={c} aria-hidden className="arrive absolute text-[12px] font-semibold text-ink-3" style={{ left: layout.colX[c]! + 2, top: NODE.padTop - 26, "--delay": landsAt(c) } as React.CSSProperties}>Step {c + 1}</span>
          ))}
          <svg aria-hidden width={layout.width} height={layout.height} className="absolute inset-0 overflow-visible pointer-events-none">
            <defs>
              {(["done", "wait", "lit"] as const).map((k) => <marker key={k} id={`pm-${k}`} viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" fill={k === "done" ? "var(--color-verified)" : k === "lit" ? "var(--color-brand)" : "var(--color-ink-3)"} /></marker>)}
              {/* each link traces from its brick once the bricks have landed (globals.css .map-draw): a wide stroke in a mask over the link,
                  so a dashed link keeps its dashes and its arrow */}
              {layout.edges.map((e, i) => (
                <mask key={`${e.from}>${e.to}`} id={`pm-m${i}`} maskUnits="userSpaceOnUse" x={-24} y={-24} width={layout.width + 48} height={layout.height + 48}>
                  <path d={e.d} pathLength={1} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" className="map-draw" style={{ "--i": Math.min(layout.at[e.from]?.col ?? 0, LAST_COL) } as React.CSSProperties} />
                </mask>
              ))}
            </defs>
            {layout.edges.map((e, i) => {
              const lit = !!chain && chain.has(e.from) && chain.has(e.to);
              return <path key={`${e.from}>${e.to}`} d={e.d} mask={`url(#pm-m${i})`} fill="none" strokeLinecap="round" markerEnd={`url(#pm-${lit ? "lit" : e.done ? "done" : "wait"})`}
                stroke={lit ? "var(--color-brand)" : e.done ? "var(--color-verified)" : "var(--color-ink-3)"} strokeWidth={lit || e.done ? 2 : 1.5} strokeDasharray={e.done || lit ? undefined : "4 5"}
                className="transition-opacity duration-200 motion-reduce:transition-none" opacity={chain && !lit ? 0.22 : 1} />;
            })}
          </svg>
          {nodes.map((n) => (
            <NodeCard key={n.id} n={n} at={layout.at[n.id]!} ai={aiOf(n)} picking={picking} pickable={pickable(n)} picked={picked.has(n.id)} selected={selected === n.id}
              dim={!!chain && !chain.has(n.id)} onPress={() => { touched.current = true; onPress(n); }} onFocus={() => reveal(n.id)} />
          ))}
          {canAdd && (
            <div className="arrive group absolute" style={{ left: layout.add.x, top: layout.add.y, width: NODE.addW, height: NODE.h, "--delay": landsAt(layout.cols), "--rise": "18px" } as React.CSSProperties}>
              <button type="button" data-add onClick={() => { touched.current = true; onAdd(); }} onFocus={() => reveal("add")} aria-expanded={addOpen}
                className={`w-full h-full rounded-[14px] border-2 border-dashed grid place-items-center gap-1 text-[13px] font-semibold cursor-pointer transition-[translate,border-color,color,background-color] duration-[260ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                  ${addOpen ? "border-brand text-ink bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))]" : "border-ink-4 text-ink-2 bg-[color-mix(in_srgb,var(--color-surface)_55%,transparent)] group-hover:border-brand group-hover:text-ink"}`}>
                <span className="inline-flex items-center gap-2"><span aria-hidden className="grid place-items-center size-6 rounded-full bg-brand text-[#1b1420] text-[16px] leading-none font-bold">+</span>Add a brick</span>
              </button>
            </div>
          )}
        </div>
        {overlay}
      </div>
      {more.right && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-sunk to-transparent" />}
      {more.left && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-sunk to-transparent" />}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
        <div className="pointer-events-auto min-w-0">{legend}</div>
        <div role="group" aria-label="Zoom" className="pointer-events-auto shrink-0 flex rounded-[12px] border border-line bg-surface overflow-hidden">
          {([["Zoom in", "+"], ["Zoom out", "−"], ["Fit the map", "fit"]] as const).map(([name, sign], i) => (
            <button key={name} type="button" onClick={() => (sign === "fit" ? refit() : zoomBy(sign === "+" ? ZOOM.step : 1 / ZOOM.step))} aria-label={name} title={name} className={`grid place-items-center size-9 text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${i ? "border-l border-line" : ""}`}>
              {sign === "fit" ? <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" /></svg> : <span aria-hidden className="text-[18px] leading-none font-semibold">{sign}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
