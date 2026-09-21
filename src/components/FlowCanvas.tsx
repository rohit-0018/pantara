"use client";
import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "./icons";
import { SURFACE_HUE } from "@/lib/palette";
import { SpringNum } from "./draw";
import { RunLedger } from "./RunLedger";
import { POSTS, STEP_BY_KIND, STEPS, SURFACE_NAME, unheld, wavesOf, type Flow, type FlowEdge, type FlowNode, type FlowRun, type StepKind, type Trace } from "@/lib/house";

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
  /* ⛔ R2-5 · THE EDGES ARE STATE NOW, because adding a step has to be able to
     join it to something. Before: `nodes 6→7, edges 6→6` — a card with no
     connector, no price in the bar and no ground, parked at x 1200 on a 1360
     surface, and a second add landed on top of the first. */
  const [edges, setEdges] = React.useState<FlowEdge[]>(flow.edges);
  const [drag, setDrag] = React.useState<{ id: string } | null>(null);
  const last = React.useRef<{ x: number; y: number } | null>(null);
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
  const [q, setQ] = React.useState("");
  const palette = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const addBtn = React.useRef<HTMLButtonElement>(null);

  /* ⛔ §B14 · THE RUN WALKS THE EDGES, IN WAVES. It used to walk
     `nodes.map(n => n.id)` with one integer, so the fan-out this flow declares —
     n2→n3 AND n2→n4 — fired 720ms apart while the EDGES lit both branches in the
     same frame at 1500ms. The drawing said "and" and the run said "and then".
     `wavesOf` is Kahn over the declared edges: a wave is every step whose inputs
     have arrived, so two branches fire together and the fan-in waits for both.
     And whatever the edges never reach falls out as an orphan for free. */
  const { waves, orphans } = React.useMemo(() => wavesOf(nodes, edges), [nodes, edges]);
  const orphan = React.useMemo(() => new Set(orphans), [orphans]);
  /* ⛔ ROUND 12 · G12 · HIS RULING, ON THE CANVAS AND NOT ONLY IN A GATE.
     DRAFT FOR SIGNATURE. NEVER AUTO-POST. NO TIER BUYS AUTONOMY. `unheld` is
     the same function `npm run geo` runs over the seeded flows, so the gate and
     the canvas cannot disagree about what a member is allowed to build. */
  const loose = React.useMemo(() => new Set(unheld(nodes, edges)), [nodes, edges]);
  /* whether a posting step added HERE would be one. Computed against the
     selected step, because that is where `addStep` puts it. */
  const wouldPost = React.useMemo(() => {
    if (!sel) return false;
    const probe = [...nodes, { id: "__probe", kind: "post-job" as StepKind, x: 0, y: 0 }];
    return unheld(probe, [...edges, { from: sel, to: "__probe" }]).includes("__probe");
  }, [nodes, edges, sel]);
  const order = React.useMemo(() => waves.flat(), [waves]);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  /* which steps have fired: a SET of ids, because a wave is more than one */
  const fired = React.useMemo(
    () => new Set(step < 0 ? [] : waves.slice(0, step + 1).flat()),
    [waves, step],
  );
  const spent = nodes.filter((n) => fired.has(n.id)).reduce((t, n) => t + STEP_BY_KIND[n.kind].cost, 0);

  const running = step >= 0;
  const holdWave = waves.findIndex((w) => w.some((id) => byId[id]?.kind === "hold-for-approval"));
  const heldAt = running && !released && holdWave >= 0 && step === holdWave;

  /* the live row, derived — not a second copy of the run kept in step with the
     first. The sheet draws this; the canvas lights from the same `step`. */
  const live = React.useMemo<FlowRun | null>(() => {
    if (!running) return null;
    /* the row is written in the order the run REACHES the steps, so a row's
       "4 of 6" means the same four the canvas has lit */
    const segments = order.map((id) => {
      const n = byId[id];
      const b = STEP_BY_KIND[n.kind];
      const t = trace.find((x) => x.node === id);
      return {
        node: id, kind: n.kind, name: b.name, surface: b.surface, role: b.role, cost: b.cost,
        ran: fired.has(id), line: t?.line ?? b.what, href: t?.href ?? null, door: t?.door ?? null,
      };
    });
    return {
      n: flow.runs + mine.length + 1, at: 0, by: "hand" as const,
      segments, reached: segments.filter((x) => x.ran).length,
      outcome: "running" as const, preview,
      spent: segments.filter((x) => x.ran).reduce((t, x) => t + x.cost, 0),
    };
  }, [running, order, byId, fired, trace, flow.runs, mine.length, preview]);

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

  /* ⛔ THE SURFACE GROWS WITH THE FLOW. It was a hard 1360×440, so a seventh
     step at x 1200 pushed `scrollWidth` to 1418 on a 1360 surface and a second
     one stacked at y 450 on a 460 box. The surface is now whatever the steps
     need, with a margin, and the drag clamp reads the same two numbers. */
  const SURFACE_W = Math.min(2400, Math.max(1360, ...nodes.map((n) => n.x + W + 40)));
  const SURFACE_H = Math.min(900, Math.max(440, ...nodes.map((n) => n.y + H + 30)));

  /* one bezier per edge, resolved once — the token and the line must be the
     SAME string or the token travels somewhere the line does not go */
  const paths = React.useMemo(() => edges.map((e, i) => {
    const a = byId[e.from], b = byId[e.to];
    if (!a || !b) return null;
    const x1 = a.x + W, y1 = a.y + H / 2;
    const x2 = b.x, y2 = b.y + H / 2;
    const h = SURFACE_HUE[STEP_BY_KIND[a.kind].surface] ?? SURFACE_HUE.flows;
    return {
      key: `${e.from}-${e.to}-${i}`,
      d: `M${x1} ${y1} C${x1 + 70} ${y1}, ${x2 - 70} ${y2}, ${x2} ${y2}`,
      hue: h.solid,
      lit: fired.has(e.from),
      /* a token travels only while the wave it belongs to is the current one,
         so four tokens do not sit frozen on four finished edges */
      travelling: running && step >= 0 && (waves[step] ?? []).includes(e.from),
    };
  }).filter(Boolean) as { key: string; d: string; hue: string; lit: boolean; travelling: boolean }[],
  [edges, byId, fired, running, step, waves]);

  /* ⛔ THE PRICE IS WHAT THE RUN WILL REACH, not what is on the canvas. Detach
     the step that feeds the chain and five steps become unreachable — a run
     costs what it can actually get to, and a bar still reading "17 credits a
     run" over a flow that can now only fire its trigger would be the same class
     of lie as the button that said the version had moved. */
  const liveCost = order.reduce((t, id) => t + (byId[id] ? STEP_BY_KIND[byId[id].kind].cost : 0), 0);

  const selStep = React.useMemo(() => {
    const n = sel ? byId[sel] : undefined;
    if (!n) return null;
    return {
      node: n, spec: STEP_BY_KIND[n.kind],
      hue: SURFACE_HUE[STEP_BY_KIND[n.kind].surface] ?? SURFACE_HUE.flows,
      trace: trace.find((x) => x.node === n.id) ?? null,
    };
  }, [sel, byId, trace]);

  /* detach cuts what runs INTO a step, which turns it into an orphan — and the
     canvas already says what an orphan is, so the consequence of the verb is
     drawn rather than described */
  function detach() {
    if (!sel) return;
    setEdges((es) => es.filter((e) => e.to !== sel));
  }
  function removeStep() {
    if (!sel) return;
    setNodes((ns) => ns.filter((n) => n.id !== sel));
    setEdges((es) => es.filter((e) => e.from !== sel && e.to !== sel));
    setSel(null);
  }

  /* a plain substring over the name, the description and the role — thirteen
     tiles do not need a fuzzy matcher, they need a filter */
  const matches = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return STEPS;
    const role = (r: string) => (r === "when" ? "what starts it" : r === "read" ? "what it may read" : "what it may do");
    return STEPS.filter((b) => `${b.name} ${b.what} ${role(b.role)} ${b.surface}`.toLowerCase().includes(needle));
  }, [q]);

  const closePalette = React.useCallback(() => {
    setAdding(false); setQ("");
    addBtn.current?.focus();
  }, []);

  /* Escape closes it and a click outside closes it — the two exits every
     disclosure of this size is expected to have, and neither existed */
  React.useEffect(() => {
    if (!adding) return;
    search.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); closePalette(); } };
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (palette.current?.contains(t) || addBtn.current?.contains(t)) return;
      closePalette();
    };
    document.addEventListener("keydown", key);
    /* pointerdown, not click: a click that starts inside and ends outside should
       not close it, and vice versa */
    document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [adding, closePalette]);

  const below = holdWave >= 0 ? waves.slice(holdWave + 1).flat() : [];
  const belowLeft = below.length;
  const belowCost = below.reduce((t, id) => t + (byId[id] ? STEP_BY_KIND[byId[id].kind].cost : 0), 0);

  /* the run: one node at a time, and it stops where the flow says it stops */
  React.useEffect(() => {
    if (step < 0) return;
    /* R2-7 · a run that reached its end used to just stop being a run — the
       button still said Stop at 8000ms and the counter still said "4 credits so
       far", forever, because `running` had no third state. It files itself. */
    if (step >= waves.length - 1) {
      const t = setTimeout(() => file("finished"), reduced ? 240 : 900);
      return () => clearTimeout(t);
    }
    if (!released && waves[step]?.some((id) => byId[id]?.kind === "hold-for-approval")) return;
    const t = setTimeout(() => setStep((s) => s + 1), reduced ? 120 : 760);
    return () => clearTimeout(t);
  }, [step, waves, reduced, released, file]);

  /* ⛔ R2-3 + R2-4 · THE DRAG IS A DELTA NOW, AND READS NO GEOMETRY AT ALL.
     §M10 moved the rect read from every pointer event to the start of the drag,
     which fixed the layout thrash and left two faults standing:

     R2-3 · scrolling mid-drag teleported the step by exactly the scroll
     distance — measured, `left 90 / top 150 @ scrollY 700` → scroll +120 → a 1px
     nudge → `left 91 / top 270`. The cached rect went stale the moment the page
     moved under it.
     R2-4 · the clamp used the rect's WIDTH, which is the scroll viewport and not
     the surface: at 1440 a step stopped at left 1082 where the surface allows
     1142, and at 390 every node was confined to a 144px band, so grabbing the
     last step threw it 926px left with no undo.

     A DELTA NEEDS NO RECTANGLE. The page can scroll all it likes: the pointer
     did not move, so neither does the step. And the clamp is against the
     surface, which is the thing the step actually lives on. Zero geometry reads
     per move rather than one per drag, so §M10's own argument holds harder. */
  function onDown(e: React.PointerEvent, n: FlowNode) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
    setDrag({ id: n.id });
    setSel(n.id);
  }
  /* ⛔ THE KEYBOARD MOVES A STEP, because a canvas whose only verb is a drag has
     no verb at all for anybody not using a pointer. 20px a press, 4px with
     Shift, and A opens the palette anchored on this step. */
  function onNodeKey(e: React.KeyboardEvent, n: FlowNode) {
    const d = e.shiftKey ? 4 : 20;
    const move = (dx: number, dy: number) => {
      e.preventDefault();
      setSel(n.id);
      setNodes((ns) => ns.map((x) => (x.id === n.id
        ? { ...x, x: Math.max(0, Math.min(x.x + dx, SURFACE_W - W)), y: Math.max(0, Math.min(x.y + dy, SURFACE_H - H)) }
        : x)));
    };
    if (e.key === "ArrowLeft") move(-d, 0);
    else if (e.key === "ArrowRight") move(d, 0);
    else if (e.key === "ArrowUp") move(0, -d);
    else if (e.key === "ArrowDown") move(0, d);
    else if (e.key.toLowerCase() === "a") { e.preventDefault(); setSel(n.id); setAdding(true); }
  }

  function onMove(e: React.PointerEvent) {
    if (!drag || !last.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    setNodes((ns) => ns.map((n) => (n.id === drag.id
      ? {
          ...n,
          x: Math.round(Math.max(0, Math.min(n.x + dx, SURFACE_W - W))),
          y: Math.round(Math.max(0, Math.min(n.y + dy, SURFACE_H - H))),
        }
      : n)));
  }

  function addStep(kind: StepKind) {
    const id = `x${nodes.length + 1}-${kind}`;
    /* it joins the SELECTED step, or the last one the run reaches. A step added
       to a flow is added to the flow, not dropped beside it. */
    const parentId = sel && byId[sel] ? sel : order[order.length - 1] ?? nodes[nodes.length - 1]?.id;
    const parent = parentId ? byId[parentId] : undefined;
    const siblings = edges.filter((e) => e.from === parentId).length;
    setNodes((ns) => [...ns, {
      id, kind,
      x: (parent?.x ?? 0) + 260,
      /* a second child of the same parent goes BELOW the first, which is the
         shape the flow already uses for its own fan-out */
      y: Math.max(10, (parent?.y ?? 120) + siblings * 150),
    }]);
    if (parentId) setEdges((es) => [...es, { from: parentId, to: id }]);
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
            borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 700,
            background: running ? "var(--color-ink)" : SURFACE_HUE.flows.solid, color: "#fff",
          }}>
          {running ? "Stop it here" : "Run it and watch"}
          <span aria-hidden>{running ? "■" : "▶"}</span>
        </button>
        <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
          {/* motion://docs/react/react-animate-number — Motion+ `AnimateNumber`
              through the product's own `SpringNum`, already on four other
              surfaces. The spend rolls rather than cutting, because a figure
              that jumps while you are reading it is a figure you have to
              re-read.
              ⛔ AND THE PRICE IS COMPUTED FROM THE STEPS ON THE CANVAS, not
              passed in from the server. Adding a 3-credit step left the bar
              saying "17 credits a run" — the one figure on this tab whose whole
              job is to tell you what a change costs before you commit to it. */}
          {running
            ? <><SpringNum value={spent} size={13} weight={650} /> credits so far</>
            : <>{liveCost} credits a run{liveCost !== cost && ` · was ${cost} before you changed it`}</>}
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
            fontSize: 13, fontWeight: 650, flexWrap: "wrap",
          }}>
            {belowLeft === 1
              ? `Waiting on you. One step below has not run, and it costs ${belowCost} credits.`
              : `Waiting on you. The ${belowLeft} steps below have not run, and they cost ${belowCost} credits.`}
            <button type="button" onClick={() => { setReleased(true); setStep((x) => x + 1); }}
              style={{
                minHeight: 32, padding: "0 13px", borderRadius: "var(--r-pill)",
                background: "var(--color-delivered-deep)", color: "#fff", fontSize: 13, fontWeight: 700,
              }}>
              Release it — {belowCost} credits
            </button>
          </span>
        )}
        {/* the page had ZERO aria-live regions, so a run announced nothing */}
        <span aria-live="polite" className="sr-only">
          {running
            ? `Step ${live?.reached ?? 0} of ${order.length}. ${(waves[step] ?? []).map((id) => STEP_BY_KIND[byId[id].kind].name).join(" and ")}. ${spent} credits so far.${heldAt ? " Waiting on you." : ""}`
            : ""}
        </span>
        <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8 }}>
          <button ref={addBtn} type="button" onClick={() => (adding ? closePalette() : setAdding(true))} aria-expanded={adding}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 16px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 13, fontWeight: 650,
            }}>
            <span aria-hidden style={{ fontSize: 15, lineHeight: 1 }}>+</span> Add a step
          </button>
        </span>
      </div>

      {/* ⛔ §B5b · SELECTING A STEP WAS A DEAD CONTROL. Measured across a click:
          page height 2147 → 2147, controls in `main` 7 → 7,
          `body.innerText.length` 2259 → 2259 — an outline changed by one colour
          and NOTHING ELSE IN THE DOCUMENT CHANGED. No inspector, no delete, no
          detach, no open, no add-after. Standing rule 6: a control that does
          nothing cannot be shipped. */}
      <AnimatePresence initial={false}>
        {selStep && (
          <motion.div
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ overflow: "hidden" }}
          >
            <div role="group" aria-label={`${selStep.spec.name}, selected`} style={{
              display: "grid", gap: 7, padding: "12px 15px", borderRadius: "var(--r-sm)",
              background: selStep.hue.room, color: selStep.hue.deep,
            }}>
              <span style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
                <b style={{ fontSize: 13, fontWeight: 750 }}>{selStep.spec.name}</b>
                <span className="fig" style={{ fontSize: 11.5 }}>
                  {selStep.spec.cost ? `${selStep.spec.cost} credits` : "free"}
                  {" · "}
                  {selStep.spec.role === "when" ? "starts the flow"
                    : selStep.spec.role === "read" ? `reads from ${SURFACE_NAME[selStep.spec.surface] ?? selStep.spec.surface}`
                    : selStep.node.kind === "hold-for-approval" ? "stops the run until you say so"
                    : `acts on ${SURFACE_NAME[selStep.spec.surface] ?? selStep.spec.surface}`}
                </span>
              </span>
              <span style={{ fontSize: 13, lineHeight: 1.45 }}>{selStep.node.note ?? selStep.spec.what}</span>
              {selStep.trace && (
                <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                  <b style={{ fontWeight: 700 }}>Last run:</b> {selStep.trace.line}
                  {selStep.trace.href && !preview && (
                    <> <a href={selStep.trace.href} style={{ fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>open {selStep.trace.door} →</a></>
                  )}
                </span>
              )}
              <span style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
                <button type="button" onClick={() => setAdding(true)} style={insBtn}>Add a step after this</button>
                <button type="button" onClick={detach} style={insBtn} disabled={!edges.some((e) => e.to === selStep.node.id)}>
                  Detach it
                </button>
                <button type="button" onClick={removeStep} style={insBtn}>Delete it</button>
                <button type="button" onClick={() => setSel(null)} style={insBtn}>Done</button>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
        cost={liveCost}
        houseAllowance={houseAllowance}
        preview={preview}
      />

      {/* ── the palette ───────────────────────────────────────────────────
          ⛔ §B6 · IT HAD NO WAY OUT. Measured: open it → 13 tiles, 254×74 each,
          ~250px of page pushed down. Press Escape → 13 tiles. Click an empty
          part of the page → 13 tiles. No onKeyDown, no backdrop, no click-away,
          no focus trap and no focus moved into it: a modal disclosure with a
          modal's cost and none of a modal's exits. And no search over thirteen
          tiles, so a member wanting "Post a project" reads all thirteen. ────── */}
      <AnimatePresence initial={false}>
        {adding && (
          <motion.div
            ref={palette}
            initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }} exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }} style={{ overflow: "hidden" }}
          >
            <div style={{ display: "grid", gap: 8, paddingBottom: 2 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  ref={search} type="search" value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder={`Search ${STEPS.length} steps — what starts it, what it reads, what it does`}
                  aria-label="Search the steps a flow may use"
                  style={{
                    flex: "1 1 260px", minHeight: 40, padding: "0 14px", borderRadius: "var(--r-pill)",
                    background: "var(--color-surface)", fontSize: 13, color: "var(--color-ink)",
                  }}
                />
                <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                  {matches.length} of {STEPS.length} · joins {sel && byId[sel] ? STEP_BY_KIND[byId[sel].kind].name : "the last step"}
                </span>
                <button type="button" onClick={closePalette}
                  style={{ minHeight: 40, padding: "0 14px", borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 650, background: "var(--color-sunk)" }}>
                  Close · Esc
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(212px, 1fr))", gap: 8 }}>
              {matches.map((b) => {
                const h = SURFACE_HUE[b.surface] ?? SURFACE_HUE.flows;
                /* ⛔ G12 · A POSTING STEP WITH NOTHING HOLDING IT IS NOT OFFERED,
                   and the tile says why rather than failing on the press.
                   `ROUND-15`: the consequence is the label, before the press —
                   including the case that disables it. */
                const barred = POSTS.includes(b.kind) && wouldPost;
                return (
                  <button key={b.kind} type="button" disabled={barred}
                    onClick={() => !barred && addStep(b.kind)} className="fl-pal"
                    style={{
                      display: "grid", gap: 4, padding: 11, borderRadius: "var(--r-xs)", textAlign: "left",
                      background: barred ? "var(--color-sunk)" : h.room, color: barred ? "var(--color-ink-3)" : h.deep,
                      cursor: barred ? "not-allowed" : "pointer",
                    }}>
                    <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{b.name}</span>
                      <span className="fig" style={{ fontSize: 10, opacity: 0.75 }}>{b.cost ? `${b.cost}c` : "free"}</span>
                    </span>
                    <span style={{ fontSize: 11.5, lineHeight: 1.35, opacity: 0.86 }}>
                      {barred ? "Put a hold before this. Nothing posts on your behalf." : b.what}
                    </span>
                  </button>
                );
              })}
              </div>
              {matches.length === 0 && (
                <p style={{ fontSize: 13, color: "var(--color-ink-3)", margin: "4px 2px 2px" }}>
                  Nothing here matches “{q}”. A flow may only reach real functions of this platform,
                  and there are {STEPS.length} of them.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── the canvas ────────────────────────────────────────────────── */}
      <div
        onPointerMove={onMove}
        onPointerUp={() => { setDrag(null); last.current = null; }}
        onPointerLeave={() => { setDrag(null); last.current = null; }}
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
        <div style={{ position: "relative", width: SURFACE_W, height: SURFACE_H }}>
          <svg width={SURFACE_W} height={SURFACE_H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} aria-hidden>
            {paths.map((e) => (
              <g key={e.key}>
                {/* §B10b · the connector was `--color-line` on white: 1.28:1, the
                    faintest mark on the canvas, and it is the thing that makes a
                    flow a flow. `--color-ink-4` on sunk reads without shouting.
                    §④ · both ends leave and enter at the vertical middle, because
                    leaving at `y + H - 18` and entering at `y + H/2` is why every
                    curve on this canvas read as untidy. */}
                <path d={e.d} fill="none"
                  stroke={e.lit ? e.hue : "var(--color-ink-4)"} strokeWidth={e.lit ? 2.5 : 1.5} />
              </g>
            ))}
          </svg>

          {/* ⛔ R2-1 · THE TOKEN NEVER TRAVELLED, AND NOW IT DOES.
              It was `<animateMotion>` — SMIL, which runs on the SVG DOCUMENT
              timeline and not on mount. Measured: 60 samples over 2.4s, four
              tokens, and every circle was born at its destination x and never
              moved, because `begin="0s" dur="0.7s" fill="freeze"` had ended long
              before anyone pressed Run. Caught at `svg.getCurrentTime() = 0.47`
              one crept 18px of a 260px path: the animation's output was a
              function of how long the page had been open. Nothing in
              `motion.theme.ts` could reach it, and `scripts/provenance.mjs` did
              not know it was an animation at all.

              MOTION SOURCE · motion://examples/react/motion-path (MotionScore B),
              RESOLVED this session and on disk at `notes/motion/motion-path.tsx`.
              Taken: a DOM element carrying `offsetPath: path(<the same d>)`,
              animated on `offsetDistance` from 0% to 100% — driven by Motion, so
              it starts when the element MOUNTS, it is tunable from the theme, and
              it runs on the compositor. ⛔ Not taken: its `repeat: Infinity,
              repeatType: "reverse"`, which would say the run never ends. */}
          <AnimatePresence>
            {!reduced && paths.filter((e) => e.travelling).map((e) => (
              <motion.span
                key={`tok-${e.key}`}
                aria-hidden
                initial={{ offsetDistance: "0%", opacity: 0 }}
                animate={{ offsetDistance: "100%", opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ offsetDistance: { duration: 0.62, ease: [0.32, 0.72, 0, 1] }, opacity: { duration: 0.16 } }}
                style={{
                  position: "absolute", top: 0, left: 0, width: 9, height: 9, marginLeft: -4.5, marginTop: -4.5,
                  borderRadius: "var(--r-pill)", background: e.hue, zIndex: 4, pointerEvents: "none",
                  offsetPath: `path("${e.d}")`, offsetRotate: "0deg",
                }}
              />
            ))}
          </AnimatePresence>

          {nodes.map((n) => {
            const b = STEP_BY_KIND[n.kind];
            const h = SURFACE_HUE[b.surface] ?? SURFACE_HUE.flows;
            const hasFired = fired.has(n.id);
            const now = running && (waves[step] ?? []).includes(n.id);
            const isOrphan = orphan.has(n.id);
            const t = trace.find((x) => x.node === n.id);
            return (
              <motion.button
                key={n.id}
                type="button"
                /* ⛔ R2-12 · THE CANVAS WAS ONE TAB STOP AND NO STEP WAS
                   REACHABLE. Thirty Tab presses landed "…17 Run · 18 Add a step
                   · 19 DIV.fl-canvas · 20 BODY": the nodes had role null,
                   tabindex null and aria-label null, and `[aria-live]` on the
                   whole page was zero, so pressing Run announced nothing at all.
                   Each step is a button that says what it is, where it reaches
                   and what it costs, and the bar announces every wave. */
                aria-label={`Step ${order.indexOf(n.id) + 1} of ${order.length}, ${b.name}, ${b.role === "when" ? "starts the flow" : b.role === "read" ? `reads from ${SURFACE_NAME[b.surface] ?? b.surface}` : b.kind === "hold-for-approval" ? "stops the run until you say so" : `acts on ${SURFACE_NAME[b.surface] ?? b.surface}`}, ${b.cost ? `costs ${b.cost} credits` : "free"}${isOrphan ? ", nothing runs into it so it will not run" : ""}${loose.has(n.id) ? ", and nothing holds it for you first, so it may not run at all" : ""}`}
                aria-pressed={sel === n.id}
                onKeyDown={(e) => onNodeKey(e, n)}
                onPointerDown={(e) => onDown(e, n)}
                animate={now && !reduced ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="fl-node" data-orphan={isOrphan ? "" : undefined}
                data-unheld={loose.has(n.id) ? "" : undefined}
                style={{
                  position: "absolute", left: n.x, top: n.y, width: W, minHeight: H,
                  borderRadius: "var(--r-sm)", background: "var(--color-paper)",
                  /* §④ · 1.25px, from Operate (a0f473eb), whose card definition
                     is a hairline inset border and whose don't-list reads "do not
                     introduce heavy drop shadows; prefer subtle inset borders" */
                  outline: `1.25px solid ${hasFired ? h.solid : sel === n.id ? "var(--color-ink)" : "var(--color-ink-4)"}`,
                  outlineOffset: -1.25, cursor: drag?.id === n.id ? "grabbing" : "grab",
                  display: "grid", gap: 0, overflow: "hidden", zIndex: sel === n.id ? 3 : 2,
                }}
              >
                <span style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
                  /* ⛔ SOLID FILLS. DEEP WRITES. A fired card lit to the hue's
                     SOLID and wrote white on it, and measured live through a run
                     that is: Amethyst 5.61, Iris 5.12, Jade 4.02, Azure 2.36,
                     Amber 2.15. Four of six below AA and two of them barely
                     visible — on the header that carries the step's role and its
                     price. The solid keeps every job it is good at on this canvas
                     (the connectors, the ports, the ledger's ribbon) and the one
                     place that carries TEXT lights to `deep` instead, where white
                     clears 5.5:1 on the worst of the twelve. It also reads better
                     as "this one is running": a card that darkens is on. */
                  background: hasFired ? h.deep : h.room, color: hasFired ? "#fff" : h.deep,
                  transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                }}>
                  <Icon name={ROLE_ICON[n.kind] ?? ROLE_ICON[b.role]} size={13} />
                  {/* ⛔ §B8 · NINE AND A HALF PIXELS. Nothing else in this product
                      is set below 10px, and this was the role label and the price
                      — one of only two figures a step carries. Operate
                      (a0f473eb), whose style record reserves mono for "data
                      labels" and sets them at 14–16px with 0.050–0.300em, says a
                      data label gets BIGGER AND WIDER, not smaller and tighter. */}
                  <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" }}>
                    {b.role === "when" ? "when" : b.role === "read" ? "read" : "do"}
                  </span>
                  {/* ⛔ §B7 · AND THE PRICE WAS DRAWN AT 80% OPACITY. Folding the
                      element's own opacity into the foreground the way the
                      compositor does: 12c on the SEO jade room measured 4.72 not
                      7.64, and 1c on the Network room measured 3.55 — below AA,
                      at 9.5px, on a PRICE. SYSTEM-9 §②: secondary ink is an
                      opaque blend of the ground with its own ink, never a
                      transparent copy. On a fired card the ground is the hue's
                      solid and white is the only legible ink; at rest it is the
                      room, and `deep` writes on a room. */}
                  <span className="fig" style={{ marginLeft: "auto", fontSize: 11.5, letterSpacing: "0.06em", fontWeight: 650 }}>
                    {b.cost ? `${b.cost}c` : ""}
                  </span>
                </span>
                <span style={{ display: "grid", gap: 3, padding: "9px 11px 11px" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.2 }}>{b.name}</span>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>
                    {n.note ?? b.what}
                  </span>
                  {/* ⛔ R2-5 · a step nothing runs into cannot run, and the canvas
                      says so on the step. It used to be discovered by pressing
                      Run and watching it sit there. */}
                  {isOrphan && (
                    <span style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-ink-2)", lineHeight: 1.35 }}>
                      Nothing runs into this step, so it will not run.
                    </span>
                  )}
                  <AnimatePresence>
                    {hasFired && t && (
                      <motion.span
                        initial={reduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24 }}
                        style={{
                          fontSize: 11.5, color: h.deep, background: h.room, borderRadius: "var(--r-xs)",
                          padding: "6px 8px", lineHeight: 1.35, marginTop: 3, overflow: "hidden",
                        }}>
                        {t.line}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {/* §④ · the port sits at the vertical middle, where the connector
                    now leaves from. It used to leave at `y + H - 18` and enter the
                    next card at `y + H/2`, and that asymmetry is why every curve
                    on this canvas read as untidy. */}
                <span aria-hidden style={{
                  position: "absolute", right: -5, top: "50%", marginTop: -5, width: 10, height: 10,
                  borderRadius: "var(--r-pill)", background: hasFired ? h.solid : "var(--color-ink-4)",
                  outline: "2px solid var(--color-paper)",
                }} />
              </motion.button>
            );
          })}
        </div>
      </div>

      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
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

/* §⑭ · `BLOCK_ICON` was round-eight vocabulary drift in an identifier — these
   are steps, not blocks. And a TRIGGER kind gets its own mark, because both
   flows declared `icon: "split"` and the two chips differed only in their text:
   a clock and an envelope say at a glance what wakes each one. */
const insBtn: React.CSSProperties = {
  minHeight: 32, padding: "0 12px", borderRadius: "var(--r-pill)",
  background: "var(--color-paper)", color: "inherit", fontSize: 13, fontWeight: 650,
};

const ROLE_ICON: Record<string, IconName> = {
  when: "flame", read: "eye", do: "split",
  "trigger-schedule": "clock", "trigger-message": "inbox", "trigger-figure": "wire", "trigger-job": "market",
};
