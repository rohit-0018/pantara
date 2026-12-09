"use client";
// The map's drawing in a box of its own: dragged with a mouse or a finger, pinched or zoomed with the buttons (or ctrl and the wheel),
// fitted on arrival and on Fit. The page scrolls past it as usual; only a drag that starts inside it moves the drawing.
// The owner moves the bricks themselves (client call 2026-11-26, 14:08): a mouse drags a brick straight away (a drag on the ground still
// moves the drawing), a finger holds a brick a moment to lift it; dropped on another brick, the page asks where it goes (map/MoveMenu).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NODE, ZOOM, READABLE, fitView, zoomAt, type MapLayout, type MapNode, type View } from "../../map";
import { MiniBrick } from "../brick/BrickCard";
import type { BrickExtra } from "../brick/extras";
import { LAST_COL, NodeCard, landsAt } from "./NodeCard";
import type { AiShown } from "./marks";
import { Reveal } from "@/ui/motion";

const MOVE = 5; // a press that travels further than this is a drag, not a press
const HOLD = 320; // a finger held this long on a brick lifts it; one that travels first moves the drawing
const EDGE = 44; // a brick carried this near the box's edge scrolls the drawing that way
const PAN = 56;
const LEGEND = 56; // the strip under the drawing that the legend and zoom keep, so they never sit on a brick (user 2026-11-26)
const PAD = 16;

type Lift = { id: string; x: number; y: number; over: string | null };

export function MapCanvas({ nodes, layout, aiOf, extraOf, selected, chain, picking, pickable, pickWord, onPress, canAdd, addOpen, onAdd, overlay, legend, label, minH = 280, drag: mover, menu }: {
  nodes: MapNode[]; layout: MapLayout; aiOf: (n: MapNode) => AiShown | null; extraOf: (n: MapNode) => BrickExtra | undefined; selected: string | null; chain: Set<string> | null;
  /** a brick is being moved: a press on another says where it goes */ picking: boolean; pickable: (n: MapNode) => boolean; pickWord?: string; onPress: (n: MapNode) => void;
  canAdd: boolean; addOpen: boolean; onAdd: () => void; overlay?: React.ReactNode; legend?: React.ReactNode; label: string; /** the box's least height: more when the details sit beside it */ minH?: number;
  /** the owner's: which bricks may be carried, and where one was dropped */ drag?: { can: (n: MapNode) => boolean; onDrop: (moved: string, onto: string) => void };
  /** the choice of where a dropped brick goes, held by the brick it was dropped on */ menu?: { at: string; content: React.ReactNode } | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; }, [view]);
  const [dragging, setDragging] = useState(false);
  const [bw, setBw] = useState(0);
  const touched = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ id: number; sx: number; sy: number; vx: number; vy: number; moved: boolean } | null>(null);
  const pinch = useRef<{ d: number; k: number } | null>(null);
  // a brick being carried: where the press began on it, and whether it has lifted yet
  const carry = useRef<{ id: string; pointerId: number; sx: number; sy: number; ox: number; oy: number; started: boolean; timer: number | null } | null>(null);
  const [lift, setLift] = useState<Lift | null>(null);
  const liftRef = useRef<Lift | null>(null);
  const lastPtr = useRef<{ x: number; y: number } | null>(null);
  const swallow = useRef(false); // the click that ends a carry is not a press on the brick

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

  /** The brick under a point of the drawing, other than the one carried. */
  const under = useCallback((cx: number, cy: number, not: string) => {
    for (const n of nodes) {
      const at = layout.at[n.id];
      if (n.id !== not && at && cx >= at.x && cx <= at.x + NODE.w && cy >= at.y && cy <= at.y + NODE.h) return n.id;
    }
    return null;
  }, [nodes, layout]);
  /** The carried brick follows the pointer; the brick under it is the one it would be dropped on. */
  const track = useCallback((clientX: number, clientY: number) => {
    const c = carry.current, el = box.current;
    if (!c?.started || !el) return;
    const r = el.getBoundingClientRect(), v = viewRef.current;
    const cx = (clientX - r.left - v.x) / v.k, cy = (clientY - r.top - v.y) / v.k;
    const next = { id: c.id, x: cx - c.ox, y: cy - c.oy, over: under(cx, cy, c.id) };
    liftRef.current = next; setLift(next);
  }, [under]);
  const startCarry = useCallback((pointerId: number) => {
    const c = carry.current, el = box.current;
    if (!c || c.started || !el) return;
    c.started = true;
    if (c.timer) { window.clearTimeout(c.timer); c.timer = null; }
    drag.current = null; // the drawing stays where it is while a brick is carried
    try { el.setPointerCapture(pointerId); } catch { /* the pointer already left */ }
    setDragging(true); touched.current = true;
    navigator.vibrate?.(8);
    if (lastPtr.current) track(lastPtr.current.x, lastPtr.current.y);
  }, [track]);
  const endCarry = useCallback((drop: boolean) => {
    const c = carry.current;
    if (c?.timer) window.clearTimeout(c.timer);
    const over = liftRef.current?.over ?? null;
    carry.current = null; liftRef.current = null; setLift(null);
    if (c?.started) {
      swallow.current = true; window.setTimeout(() => { swallow.current = false; }, 0); // only the click this release makes, never a later Enter
      setDragging(false);
      if (drop && over && over !== c.id) mover?.onDrop(c.id, over);
    }
  }, [mover]);
  const lifting = lift !== null;
  // carried near an edge, the drawing scrolls under it; Escape puts it back
  useEffect(() => {
    if (!lifting) return;
    let raf = 0;
    const step = () => {
      const el = box.current, p = lastPtr.current;
      if (el && p) {
        const r = el.getBoundingClientRect();
        const dx = p.x - r.left < EDGE ? 1 : r.right - p.x < EDGE ? -1 : 0, dy = p.y - r.top < EDGE ? 1 : r.bottom - p.y < EDGE ? -1 : 0;
        if (dx || dy) { setView((v) => { const n = { ...v, x: v.x + dx * 8, y: v.y + dy * 8 }; viewRef.current = n; return n; }); track(p.x, p.y); }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); endCarry(false); } };
    window.addEventListener("keydown", esc);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", esc); };
  }, [lifting, track, endCarry]);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    swallow.current = false;
    lastPtr.current = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      if (carry.current) endCarry(false);
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: view.k };
      drag.current = null; setDragging(true);
      return;
    }
    const on = (e.target as HTMLElement).closest<HTMLElement>("[data-node]")?.dataset.node;
    const n = on && mover && !picking ? nodes.find((x) => x.id === on) : undefined;
    const at = n ? layout.at[n.id] : undefined;
    if (n && at && mover!.can(n) && box.current) {
      const r = box.current.getBoundingClientRect();
      carry.current = { id: n.id, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, ox: (e.clientX - r.left - view.x) / view.k - at.x, oy: (e.clientY - r.top - view.y) / view.k - at.y, started: false, timer: null };
      if (e.pointerType !== "mouse") carry.current.timer = window.setTimeout(() => startCarry(e.pointerId), HOLD);
    }
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastPtr.current = { x: e.clientX, y: e.clientY };
    const el = box.current!;
    const c = carry.current;
    if (c && c.pointerId === e.pointerId) {
      if (!c.started && Math.hypot(e.clientX - c.sx, e.clientY - c.sy) >= MOVE) {
        if (e.pointerType === "mouse") startCarry(e.pointerId);
        else { if (c.timer) window.clearTimeout(c.timer); carry.current = null; } // a finger that travels first moves the drawing
      }
      if (carry.current?.started) { track(e.clientX, e.clientY); return; }
    }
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
    if (carry.current?.pointerId === e.pointerId) endCarry(e.type === "pointerup");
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

  // the move menu sits under the brick it was dropped on (above it when there is no room), inside the box's width
  const menuBox = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current, m = menuBox.current, at = menu ? layout.at[menu.at] : undefined;
    if (!el || !m || !at) return;
    const W = el.clientWidth, H = el.clientHeight, w = m.offsetWidth, h = m.offsetHeight;
    const nx = view.x + at.x * view.k, ny = view.y + at.y * view.k, nw = NODE.w * view.k, nh = NODE.h * view.k;
    const below = ny + nh + 8, above = ny - h - 8;
    m.style.left = `${Math.max(8, Math.min(W - w - 8, nx + nw / 2 - w / 2))}px`;
    m.style.top = `${below + h <= H - 8 ? below : above >= 8 ? above : Math.max(8, H - h - 8)}px`;
  }, [menu, view, layout]);

  // the drawing glides to a zoom or a fit (and settles once on arrival); under a finger or a mouse it follows at once
  const more = { left: view.x < -4, right: !!bw && view.x + layout.width * view.k > bw + 4 }; // a cut edge fades, so the drawing reads as going on
  const kOpen = bw ? fitView(layout, { width: bw, height: 1e6 }, PAD, READABLE).k : 1; // the box is as tall as the drawing opens at (user 2026-11-26)
  const glide = dragging ? "none" : "transform 420ms cubic-bezier(.16,1,.3,1)";
  const carried = lift ? nodes.find((n) => n.id === lift.id) : undefined;
  return (
    // the bricks land column by column and the links trace once the map is seen (ui/motion Reveal replay), not behind the split
    <Reveal replay className="relative">
      <div ref={box} tabIndex={0} role="group" aria-roledescription="map" aria-label={label} onKeyDown={keys}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => { if (carry.current) e.preventDefault(); }}
        onScroll={(e) => { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; }}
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
            <NodeCard key={n.id} n={n} at={layout.at[n.id]!} ai={aiOf(n)} x={extraOf(n)} picking={picking} pickable={pickable(n)} pickWord={pickWord} selected={selected === n.id || menu?.at === n.id}
              dim={!!chain && !chain.has(n.id)} target={lift?.over === n.id} lifted={lift?.id === n.id}
              onPress={() => { if (swallow.current) { swallow.current = false; return; } touched.current = true; onPress(n); }} onFocus={() => reveal(n.id)} />
          ))}
          {canAdd && (
            <div className="arrive group absolute" style={{ left: layout.add.x, top: layout.add.y, width: NODE.addW, height: NODE.h, "--delay": landsAt(layout.cols), "--rise": "18px" } as React.CSSProperties}>
              <button type="button" data-add onClick={() => { touched.current = true; onAdd(); }} onFocus={() => reveal("add")} aria-expanded={addOpen}
                className={`w-full h-full rounded-[14px] border-2 border-dashed grid place-items-center gap-1 text-[13px] font-semibold cursor-pointer transition-[translate,border-color,color,background-color] duration-[260ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                  ${addOpen ? "border-brand text-ink bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))]" : "border-ink-4 text-ink-2 bg-[color-mix(in_srgb,var(--color-surface)_55%,transparent)] group-hover:border-brand group-hover:text-ink"}`}>
                <span className="inline-flex items-center gap-2"><span aria-hidden className="grid place-items-center size-6 rounded-[8px] bg-brand text-[#1b1420] text-[16px] leading-none font-bold">+</span>Add a brick</span>
              </button>
            </div>
          )}
          {carried && lift && (
            <div aria-hidden className="pointer-events-none absolute z-30" style={{ left: lift.x, top: lift.y, width: NODE.w, height: NODE.h }}>
              <div className="pm-lifted size-full rounded-[14px] border border-line bg-surface flex flex-col overflow-hidden"><MiniBrick n={carried} x={extraOf(carried)} ai={aiOf(carried)} /></div>
            </div>
          )}
        </div>
        {overlay}
        {lift && <p aria-live="polite" className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 z-20 rounded-full bg-ink text-paper px-3.5 h-8 inline-flex items-center text-[12.5px] font-semibold whitespace-nowrap shadow-[var(--lift-2)]">{lift.over ? "Let go to place it" : "Drop it on a brick"}</p>}
      </div>
      {more.right && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-sunk to-transparent" />}
      {more.left && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-sunk to-transparent" />}
      {menu && layout.at[menu.at] && <div ref={menuBox} className="absolute z-30 w-[min(300px,calc(100%-16px))]" style={{ left: 8, top: 8 }}>{menu.content}</div>}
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
    </Reveal>
  );
}
