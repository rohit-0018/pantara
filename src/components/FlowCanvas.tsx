"use client";
import * as React from "react";
import { useBoxRect } from "./usebox";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "./icons";
import { SURFACE_HUE } from "@/lib/palette";
import { SpringNum } from "./draw";
import { RunLedger } from "./RunLedger";
import { STEP_BY_KIND, STEPS, type Flow, type FlowNode, type FlowRun, type StepKind, type Trace } from "@/lib/house";

/* ⛔ §W2 · THE FLOW BUILDER.

   He said to research it as a serious design problem, so:

   Reference, image opened: ManyChat (refero screen 6812a1d1). Its builder is a
   light canvas carrying white rounded node cards, each with a small marked
   header, a body, and a PORT on its bottom-right that a curved bezier leaves
   from and enters the next card's left edge. A round + floats top-right, the
   zoom stack sits on the right edge, and a prompt panel is pinned at the bottom.
   fal (af8a653c) adds the dotted canvas under it.

   Taken: the ports, the bezier, the card shape, the right-edge stack, the
   floating add, the dotted ground. NOT taken: its blue-on-white. ⛔ EVERY NODE
   IS COLOURED BY THE PART OF PANTARA IT REACHES INTO — a Post a job step is
   the Market's blue, a Draft a reply step is the Inbox's violet, Read your
   figures is the SEO jade. So a flow is not an abstract graph: it is a PATH
   THROUGH THE PRODUCT, and you can see which places a run will touch before you
   turn it on.

   §W2 says you watch them execute, so Run is not a submit button: a token
   travels the connectors, each node lights as it fires and prints what it
   actually did, and the credit cost counts up underneath as it goes. The one
   step that stops — Hold for you — stops the token too.

   Drag moves a node. Positions are local state; nothing is written anywhere,
   because a layout is a preference and not a record. */

const W = 218, H = 92;

export function FlowCanvas({
  flow, trace, cost, runs, spentAll, houseAllowance, preview = false,
}: {
  flow: Flow;
  trace: Trace[];
  cost: number;
  /** every run this flow has already made, newest first — §B1 */
  runs: FlowRun[];
  /** every flow on the account, summed: the pool is shared between them */
  spentAll: number;
  /** the allowance the tier this tab is SOLD on actually holds, so the sheet
      prices a run against the right pool — §B11 */
  houseAllowance: number;
  /** §B12 · watching House from Standard. A run reads your real record and
      posts nothing, and the surface has to say which of the two it is doing. */
  preview?: boolean;
}) {
  const reduced = useReducedMotion();
  const [nodes, setNodes] = React.useState<FlowNode[]>(flow.nodes);
  const [drag, setDrag] = React.useState<{ id: string; dx: number; dy: number } | null>(null);
  const [sel, setSel] = React.useState<string | null>(null);
  const [step, setStep] = React.useState(-1);       /* -1 idle, else index reached */
  const [released, setReleased] = React.useState(false);
  /* ⛔ §B1 · THE RUNS MADE IN THIS SESSION. `step` used to be the ONLY record a
     run had, and Stop set it to -1: measured, every trace line, the spend and
     the lit path vanished on one press, and there was no row, no log and no
     undo. A run is now WRITTEN BEFORE IT RUNS and Stop writes an outcome onto
     a row that is already there. Nothing it produced can be unwritten. */
  const [mine, setMine] = React.useState<FlowRun[]>([]);
  const [adding, setAdding] = React.useState(false);
  const { ref: box, onEnter, rect } = useBoxRect<HTMLDivElement>();

  const order = React.useMemo(() => nodes.map((n) => n.id), [nodes]);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const spent = trace.slice(0, Math.max(0, step + 1)).reduce((t, x) => t + x.cost, 0);

  const running = step >= 0;
  const holdIdx = nodes.findIndex((n) => n.kind === "hold-for-approval");
  const heldAt = running && !released && holdIdx >= 0 && step === holdIdx;

  /* the live row, derived — not a second copy of the run kept in step with the
     first. The sheet draws this; the canvas lights from the same `step`. */
  const live = React.useMemo<FlowRun | null>(() => {
    if (!running) return null;
    const reached = step + 1;
    const segments = nodes.map((n, i) => {
      const b = STEP_BY_KIND[n.kind];
      const t = trace.find((x) => x.node === n.id);
      return {
        node: n.id, kind: n.kind, name: b.name, surface: b.surface, role: b.role, cost: b.cost,
        ran: i < reached, line: t?.line ?? b.what, href: t?.href ?? null, door: t?.door ?? null,
      };
    });
    return {
      n: flow.runs + mine.length + 1, at: 0, by: "hand" as const,
      segments, reached, outcome: "running" as const, preview,
      spent: segments.filter((x) => x.ran).reduce((t, x) => t + x.cost, 0),
    };
  }, [running, step, nodes, trace, flow.runs, mine.length, preview]);

  /* Stop, the hold and the end all do the SAME thing: they write an outcome onto
     the live row and file it. That is the whole of §B1. */
  const file = React.useCallback((outcome: FlowRun["outcome"]) => {
    /* the clock is read HERE and not in render: a timestamp taken while
       rendering is a different number on the server and in the browser, and
       React would rightly call that a hydration mismatch. A run is filed by a
       click, which only ever happens in a browser. */
    setMine((m) => (live ? [{ ...live, outcome, at: Date.now() }, ...m] : m));
    setStep(-1);
    setReleased(false);
  }, [live]);

  const belowLeft = holdIdx >= 0 ? nodes.length - holdIdx - 1 : 0;
  const belowCost = holdIdx >= 0
    ? nodes.slice(holdIdx + 1).reduce((t, n) => t + STEP_BY_KIND[n.kind].cost, 0) : 0;

  /* the run: one node at a time, and it stops where the flow says it stops */
  React.useEffect(() => {
    if (step < 0) return;
    /* R2-7 · a run that reached its end used to just stop being a run — the
       button still said Stop at 8000ms and the counter still said "4 credits so
       far", forever, because `running` had no third state. It files itself. */
    if (step >= order.length - 1) {
      const t = setTimeout(() => file("finished"), reduced ? 240 : 900);
      return () => clearTimeout(t);
    }
    if (!released && STEP_BY_KIND[byId[order[step]]?.kind]?.kind === "hold-for-approval") return;
    const t = setTimeout(() => setStep((s) => s + 1), reduced ? 120 : 760);
    return () => clearTimeout(t);
  }, [step, order, reduced, released, file]);

  /* §M10 · the canvas is measured when a drag STARTS, not on every move of it.
     Reading the rect per pointer event forced a synchronous layout while the
     node being dragged was already writing new positions into the same frame —
     the read/write pair that thrashes layout hardest. The canvas cannot resize
     during a drag; if it somehow does, the ResizeObserver in `useBoxRect`
     re-measures it. */
  function onDown(e: React.PointerEvent, n: FlowNode) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    onEnter();
    const r = rect(); if (!r) return;
    setDrag({ id: n.id, dx: e.clientX - r.left - n.x, dy: e.clientY - r.top - n.y });
    setSel(n.id);
  }
  function onMove(e: React.PointerEvent) {
    if (!drag) return;
    const r = rect(); if (!r) return;
    const x = Math.max(0, Math.min(e.clientX - r.left - drag.dx, r.width - W));
    const y = Math.max(0, Math.min(e.clientY - r.top - drag.dy, r.height - H));
    setNodes((ns) => ns.map((n) => (n.id === drag.id ? { ...n, x: Math.round(x), y: Math.round(y) } : n)));
  }

  function addStep(kind: StepKind) {
    const id = `x${nodes.length + 1}-${kind}`;
    const last = nodes[nodes.length - 1];
    setNodes((ns) => [...ns, { id, kind, x: Math.min(1200, (last?.x ?? 0) + 260), y: (last?.y ?? 120) + 150 }]);
    setAdding(false);
    setSel(id);
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* ── the bar ───────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={() => (running ? file("stopped") : setStep(0))}
          style={{
            display: "inline-flex", alignItems: "center", gap: 9, height: 38, padding: "0 18px",
            borderRadius: "var(--r-pill)", fontSize: 13.5, fontWeight: 700,
            background: running ? "var(--color-ink)" : SURFACE_HUE.flows.solid, color: "#fff",
          }}>
          {running ? "Stop it here" : "Run it and watch"}
          <span aria-hidden>{running ? "■" : "▶"}</span>
        </button>
        <span className="fig" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
          {/* motion://docs/react/react-animate-number — Motion+ `AnimateNumber`,
              already in this product on four other surfaces. The spend rolls
              rather than cutting, because a figure that jumps while you are
              reading it is a figure you have to re-read. */}
          {running
            ? <><SpringNum value={spent} size={12.5} weight={650} /> credits so far</>
            : `${cost} credits a run`}
        </span>
        {/* ⛔ R2-6 · THE HOLD STOPPED THE RUN AND OFFERED NO RELEASE. The india
            flow halted at step 5 of 6 with a pill that carried no control, and
            the only step that would post anything could never fire — while the
            page 900px below said "a release is a decision a person takes, on a
            row that cannot be deleted". Both halves are now true: there is a
            release, and it lands on a row. */}
        {heldAt && (
          <span role="group" aria-label="This run is waiting on you" style={{
            display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44, padding: "6px 8px 6px 14px",
            borderRadius: "var(--r-pill)", background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)",
            fontSize: 12.5, fontWeight: 650, flexWrap: "wrap",
          }}>
            {belowLeft === 1
              ? `Waiting on you. One step below has not run, and it costs ${belowCost} credits.`
              : `Waiting on you. The ${belowLeft} steps below have not run, and they cost ${belowCost} credits.`}
            <button type="button" onClick={() => { setReleased(true); setStep((x) => x + 1); }}
              style={{
                minHeight: 32, padding: "0 13px", borderRadius: "var(--r-pill)",
                background: "var(--color-delivered-deep)", color: "#fff", fontSize: 12.5, fontWeight: 700,
              }}>
              Release it — {belowCost} credits
            </button>
          </span>
        )}
        <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8 }}>
          <button type="button" onClick={() => setAdding((a) => !a)} aria-expanded={adding}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 16px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 13, fontWeight: 650,
            }}>
            <span aria-hidden style={{ fontSize: 15, lineHeight: 1 }}>+</span> Add a step
          </button>
        </span>
      </div>

      {/* ⛔ THE LEDGER LEADS AND THE GRAPH IS WHAT YOU OPEN UNDER IT.
          The tab asks "what is running without you" — a question about time and
          money — and answered it with a graph, which answers what is connected.
          85 runs, 610 credits and a 07:00 fire were all in the seed and on no
          screen. `RunLedger.tsx` carries the argument and every reference. */}
      <RunLedger
        runs={[...mine, ...runs]}
        live={live}
        spent={flow.spent + mine.reduce((t, r) => t + r.spent, 0)}
        spentAll={spentAll + mine.reduce((t, r) => t + r.spent, 0)}
        cost={cost}
        houseAllowance={houseAllowance}
        preview={preview}
      />

      {/* ── the palette ───────────────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {adding && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }} exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }} style={{ overflow: "hidden" }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(212px, 1fr))", gap: 8, paddingBottom: 2 }}>
              {STEPS.map((b) => {
                const h = SURFACE_HUE[b.surface] ?? SURFACE_HUE.flows;
                return (
                  <button key={b.kind} type="button" onClick={() => addStep(b.kind)} className="fl-pal"
                    style={{
                      display: "grid", gap: 4, padding: 11, borderRadius: "var(--r-xs)", textAlign: "left",
                      background: h.room, color: h.deep,
                    }}>
                    <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>{b.name}</span>
                      <span className="fig" style={{ fontSize: 10.5, opacity: 0.75 }}>{b.cost ? `${b.cost}c` : "free"}</span>
                    </span>
                    <span style={{ fontSize: 11, lineHeight: 1.35, opacity: 0.86 }}>{b.what}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── the canvas ────────────────────────────────────────────────── */}
      <div
        ref={box}
        onPointerMove={onMove}
        onPointerUp={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
        className="fl-canvas noscroll" data-scroller
        style={{
          position: "relative", height: 460, borderRadius: "var(--r-card)", overflow: "auto",
          /* ⛔ ROUND 3 §B2 · THE CANVAS WAS A SCROLL TRAP AT BOTH WIDTHS, AND IT
             SPANNED THE WHOLE CONTENT COLUMN OF A 2147px PAGE.
             `overscroll-behavior: contain` on a box with NO vertical overflow
             (scrollHeight 460 === clientHeight 460) has nothing to scroll and
             nothing to chain to, so the wheel was simply swallowed: measured at
             1440, three 200px wheel events over the canvas moved the page 0px and
             the same three 60px to its left moved it 297px. `touch-action: none`
             did the same to a finger — 0px against 478px — and gave nothing back,
             because the canvas never panned either.
             The canvas scrolls in X. The PAGE scrolls in Y. */
          overscrollBehavior: "auto contain",
          /* `pan-x pan-y pinch-zoom` rather than `pan-y`: the browser routes a
             vertical gesture to the page and a horizontal one to this box's own
             overflow-x, so the finger both scrolls past the canvas AND pans it.
             `pan-y` alone closed the trap and left the other 60px unreachable. */
          touchAction: "pan-x pan-y pinch-zoom",
          /* §B3 · `background` is a SHORTHAND: it reset the class rule's dotted
             ground to `none`, so the ground credited to fal at :18 had never once
             been painted. Set the COLOUR only and globals.css:673 survives. And
             sunk rather than surface, so the paper node cards sit ABOVE their
             ground instead of white-on-white at 1.02:1. */
          backgroundColor: "var(--color-sunk)",
        }}
      >
        <div style={{ position: "relative", width: 1360, height: 440 }}>
          <svg width="1360" height="440" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} aria-hidden>
            {flow.edges.map((e, i) => {
              const a = byId[e.from], b = byId[e.to];
              if (!a || !b) return null;
              const x1 = a.x + W, y1 = a.y + H - 18;
              const x2 = b.x, y2 = b.y + H / 2;
              const lit = running && order.indexOf(e.from) <= step;
              const h = SURFACE_HUE[STEP_BY_KIND[a.kind].surface] ?? SURFACE_HUE.flows;
              return (
                <g key={i}>
                  {/* §B10b · the connector was `--color-line` on white: 1.28:1, the
                      faintest mark on the canvas, and it is the thing that makes a
                      flow a flow. `--color-ink-4` on sunk reads without shouting. */}
                  <path d={`M${x1} ${y1} C${x1 + 70} ${y1}, ${x2 - 70} ${y2}, ${x2} ${y2}`}
                    fill="none" stroke={lit ? h.solid : "var(--color-ink-4)"} strokeWidth={lit ? 2.5 : 1.5} />
                  {lit && !reduced && (
                    <circle r="4.5" fill={h.solid}>
                      <animateMotion dur="0.7s" repeatCount="1" fill="freeze"
                        path={`M${x1} ${y1} C${x1 + 70} ${y1}, ${x2 - 70} ${y2}, ${x2} ${y2}`} />
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>

          {nodes.map((n, i) => {
            const b = STEP_BY_KIND[n.kind];
            const h = SURFACE_HUE[b.surface] ?? SURFACE_HUE.flows;
            const idx = order.indexOf(n.id);
            const fired = running && idx <= step;
            const now = running && idx === step;
            const t = trace.find((x) => x.node === n.id);
            return (
              <motion.div
                key={n.id}
                onPointerDown={(e) => onDown(e, n)}
                animate={now && !reduced ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="fl-node"
                style={{
                  position: "absolute", left: n.x, top: n.y, width: W, minHeight: H,
                  borderRadius: "var(--r-sm)", background: "var(--color-paper)",
                  outline: `2px solid ${fired ? h.solid : sel === n.id ? "var(--color-ink)" : "var(--color-line)"}`,
                  outlineOffset: -2, cursor: drag?.id === n.id ? "grabbing" : "grab",
                  display: "grid", gap: 0, overflow: "hidden", zIndex: sel === n.id ? 3 : 2,
                }}
              >
                <span style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
                  background: fired ? h.solid : h.room, color: fired ? "#fff" : h.deep,
                  transition: "background-color 260ms var(--ease-out), color 260ms var(--ease-out)",
                }}>
                  <Icon name={(BLOCK_ICON[b.role]) as IconName} size={13} />
                  <span className="fig" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                    {b.role === "when" ? "when" : b.role === "read" ? "read" : "do"}
                  </span>
                  <span className="fig" style={{ marginLeft: "auto", fontSize: 9.5, opacity: 0.8 }}>
                    {b.cost ? `${b.cost}c` : ""}
                  </span>
                </span>
                <span style={{ display: "grid", gap: 3, padding: "9px 11px 11px" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.2 }}>{b.name}</span>
                  <span style={{ fontSize: 11, color: "var(--color-ink-3)", lineHeight: 1.35 }}>
                    {n.note ?? b.what}
                  </span>
                  <AnimatePresence>
                    {fired && t && (
                      <motion.span
                        initial={reduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24 }}
                        style={{
                          fontSize: 11, color: h.deep, background: h.room, borderRadius: "var(--r-xs)",
                          padding: "6px 8px", lineHeight: 1.35, marginTop: 3, overflow: "hidden",
                        }}>
                        {t.line}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {/* the port, the thing a connector leaves from */}
                <span aria-hidden style={{
                  position: "absolute", right: -5, bottom: 13, width: 10, height: 10,
                  borderRadius: "var(--r-pill)", background: fired ? h.solid : "var(--color-ink-4)",
                  outline: "2px solid var(--color-paper)",
                }} />
              </motion.div>
            );
          })}
        </div>
      </div>

      <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
        Drag a step to move it. Every step is a real function of the platform and wears the colour of the
        place it reaches into, so a run reads as a path through Pantara rather than as a diagram.
        {/* §B12 · the page said BOTH "nothing it would do is carried out" and
            "nothing here is a simulation — it is the flow", 900px apart, on every
            load of the only URL anybody can reach. In preview the second is the
            false one, and the distinction is worth stating rather than deleting:
            the READS are real, the DOs are not. */}
        {preview && " This run reads your real record. Nothing it would post, send or draft leaves the screen."}
      </span>
    </div>
  );
}

const BLOCK_ICON: Record<string, string> = { when: "flame", read: "eye", do: "split" };
