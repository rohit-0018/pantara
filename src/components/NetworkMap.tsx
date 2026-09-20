"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, AnimatePresence, useTime, useTransform } from "motion/react";
import { Icon, type IconName } from "./icons";
import { Avatar } from "./Picture";

/* THE NETWORK — rebuilt.
   Research: Memotron's graph explorer (refero b45d348e) owns its whole canvas —
   a mode switch top-left, a depth control top-right, an inspector on the right
   for whatever is selected, labels under the nodes, the selection in the accent
   and everything else neutral. Register from Mapbox: a near-black void so the
   graph is the only light source, 24px panels, one electric accent kept for the
   live state and nothing else.

   The founder's complaint was that the old one was a picture. This one is a
   thing you operate: four arrangements of the same confirmed lines, three
   depths, a node you select, a route you ask for, and a replay of how the whole
   graph formed. Every change of state moves every node, with a spring. */

export type GNode = {
  h: string; name: string; ring: number; x: number; y: number; r: number;
  jobs: number; gbp: number; since: number; group: string; groupName: string; domains: string[];
};
export type GLink = { a: string; b: string; w: number; gbp: number; domain: string; at: number };

export type Detail = {
  h: string; name: string; handle: string; standing: string; confirmed: number;
  together: number; gbpTogether: number; firstAt: string; fields: string[];
  rooms: string[]; route: { via: string; name: string }[] | null; ring: number;
};

const MODES: { id: string; name: string; icon: IconName; asks: string }[] = [
  { id: "reach", name: "Reach", icon: "network", asks: "Who you can get to, and how far out" },
  { id: "rooms", name: "Rooms", icon: "societies", asks: "The same people, grouped by the room that holds them" },
  { id: "fields", name: "Fields", icon: "grid", asks: "Grouped by the field each line was confirmed in" },
  { id: "growth", name: "Growth", icon: "clock", asks: "How the whole graph formed, line by line" },
];

/* ⛔ ROUND THREE · THE PANELS ON THIS MAP SIT ON A TRANSLUCENT WHITE OVERLAY
   OVER THE DARK ROOM, and an overlay LIGHTENS the ground it sits on — so the
   quiet on-dark token, which clears 4.80:1 against the room itself, fell to
   3.65 against the room plus 6% of white. Eleven strings: "standing", "jobs
   confirmed", "people worked with", "first line drawn", "Fields on the line",
   "Rooms in common" and the figures beside them. `--color-oink-2` is the step
   above and it carries the same role on a ground that has been lifted.

   The lesson, and it is not local to this file: a token's contrast is a fact
   about a PAIR, and putting a translucent layer under it changes the pair. */
export function NetworkMap({
  nodes, links, me, mode, depth, details, hueOf, counts, undrawn = 0, reachAt = [],
}: {
  nodes: GNode[]; links: GLink[]; me: string;
  mode: string; depth: number;
  /** people reachable at depth 1, 2 and 3 — so a depth that adds nobody says so */
  reachAt?: number[];
  details: Record<string, Detail>;
  hueOf: Record<string, string>;
  counts: { people: number; lines: number; reach: number };
  /** §M10 · edges the record holds and the map does not draw. Stated, never
      silently dropped: a map showing a third of itself without saying so is
      making a false claim about the record. */
  undrawn?: number;
}) {
  const reduced = useReducedMotion();
  const [sel, setSel] = React.useState<string>(me);

  /* ⛔ ROUND NINE · THE MAP RAN AT SIX FRAMES A SECOND WHILE THE CURSOR WAS
     INSIDE IT, WHICH IS THE ONLY WAY IT IS EVER TOUCHED.

     Measured, pointer swept across 24 node centres: at 1x CPU, frames averaged
     16.7ms — fine. At 4x throttle, avg 82.6ms, p95 157ms, 14 long tasks, the
     longest 148ms. At 6x, avg 179ms and 24 long tasks. Idle was a clean 60fps
     at every throttle, so round eight's 180-line cap fixed the half that was
     not broken: the pulse mechanism costs nothing and the POINTER costs
     everything. It did not improve at depth 1 either, because the cap holds 180
     lines either way.

     The cause was `setHover` — one React state write per pointer move, which
     reconciles 180 `motion.line`, 60 `motion.g` and up to 14 `Pulse`
     components, each with a freshly-allocated `animate` object for Motion to
     diff. Nothing about the geometry changes on hover. Only which elements are
     emphasised changes.

     So hover does not touch React at all now. Adjacency is precomputed once;
     the pointer handler writes classes onto the node and its own edges through
     the DOM — a handful of elements, not two hundred and fifty — and CSS does
     the emphasis. Selection stays in React, because clicking is rare and it
     drives the inspector. SYSTEM-9 §④ rule 4: never read geometry in a pointer
     handler. This reads none, and now it writes almost nothing either. */
  const svgRef = React.useRef<SVGSVGElement>(null);
  const litRef = React.useRef<Element[]>([]);
  const [t, setT] = React.useState(1);          /* growth scrub, 0..1 */
  const [playing, setPlaying] = React.useState(false);
  /* Nodes are drawn at rest in the served HTML. The pop-in belongs to nodes that
     ARRIVE — a growth replay, a change of depth — never to the first paint. */
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => { setMounted(true); }, []);

  const byH = React.useMemo(() => Object.fromEntries(nodes.map((n) => [n.h, n])), [nodes]);
  const span = React.useMemo(() => {
    const ats = links.map((l) => l.at);
    return { min: Math.min(...ats), max: Math.max(...ats) };
  }, [links]);

  /* In growth, the cut point is a real date from the record. */
  const cut = span.min + (span.max - span.min) * t;
  const shown = mode === "growth" ? links.filter((l) => l.at <= cut) : links;
  const liveNodes = React.useMemo(() => {
    if (mode !== "growth") return nodes;
    const on = new Set<string>([me]);
    for (const l of shown) { on.add(l.a); on.add(l.b); }
    return nodes.filter((n) => on.has(n.h));
  }, [mode, nodes, shown, me]);

  React.useEffect(() => {
    if (!playing) return;
    if (reduced) { setT(1); setPlaying(false); return; }
    let raf = 0; let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      setT((v) => {
        const next = v + dt / 6;                 /* six seconds end to end */
        if (next >= 1) { setPlaying(false); return 1; }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced]);

  /* ⛔ ROUND NINE · GROWTH DESTROYED ITS OWN RESTING STATE. The server sends
     180 lines and 195 circles for `/network?m=growth` — the finished map — and
     this effect wiped it to t=0 and replayed on mount. Measured: `curl` counted
     180 `<line>`, a screenshot at 150ms counted 2. The first correct paint was
     deleted by an animation the member had not asked for, which is standing
     rule 1 read backwards. The replay is a control now; it is not automatic. */
  React.useEffect(() => { if (mode !== "growth") { setT(1); setPlaying(false); } }, [mode]);

  /* THE PULL. At rest the whole graph is at full strength — nothing is dimmed
     until you ask. Touch a node and its edges come forward and every other path
     falls back, which is the only way a graph this dense can be read.

     The RESTING statement is React's: your own edges, or the selected person's.
     The HOVER is the DOM's, below. */
  const near = sel;
  const pulling = sel !== me;
  const touching = React.useMemo(() => {
    const s = new Set<string>([near]);
    for (const l of shown) { if (l.a === near) s.add(l.b); if (l.b === near) s.add(l.a); }
    return s;
  }, [near, shown]);

  const neighbours = React.useMemo(() => {
    const m = new Map<string, string[]>();
    for (const l of shown) {
      (m.get(l.a) ?? m.set(l.a, []).get(l.a)!).push(l.b);
      (m.get(l.b) ?? m.set(l.b, []).get(l.b)!).push(l.a);
    }
    return m;
  }, [shown]);

  /* One pointer event touches its own node, its neighbours and its own edges.
     Nothing else on the canvas is read or written, and React is not involved. */
  const pull = React.useCallback((h: string | null) => {
    const svg = svgRef.current;
    if (!svg) return;
    for (const el of litRef.current) el.classList.remove("lit");
    litRef.current = [];
    svg.classList.toggle("pulling", h !== null);
    if (!h) return;
    const hit: Element[] = [];
    const add = (sel_: string) => { for (const el of svg.querySelectorAll(sel_)) { el.classList.add("lit"); hit.push(el); } };
    add(`[data-n="${CSS.escape(h)}"]`);
    for (const o of neighbours.get(h) ?? []) add(`[data-n="${CSS.escape(o)}"]`);
    add(`[data-a="${CSS.escape(h)}"], [data-b="${CSS.escape(h)}"]`);
    litRef.current = hit;
  }, [neighbours]);
  /* a mode or depth change re-renders the canvas; anything still lit is stale */
  React.useEffect(() => { litRef.current = []; svgRef.current?.classList.remove("pulling"); }, [mode, depth]);

  /* Cleaner display: an edge between two nodes that are BOTH out on the rim says
     little about you and makes a hairball of everything that does. It is drawn
     at a whisper until somebody reaches for one of its ends. */
  const ringOf = React.useCallback((h: string) => byH[h]?.ring ?? 9, [byH]);

  const d = details[sel] ?? details[me];

  /* ─── ROUND 9V · V-F3 · THE ROUTE, DRAWN ───────────────────────────────────
     ⛔ THE PANEL SAID "HOW YOU GET TO THEM" IN A NUMBERED LIST, BESIDE A
     PICTURE THAT COULD HAVE SHOWN IT. The map knows every node's position and
     the detail record already carries `route` — the people who introduce you,
     in order — and the two never met. So the whole of this tab's argument,
     *a line exists only where both parties ticked the job*, was drawn for the
     graph at large and written in words for the one person you had selected.

     The chain is you → each via → them. An edge on it is drawn in the brand,
     heavier than any other line on the canvas, and the hop is numbered on the
     map where the introduction actually happens.

     ⛔ AT REST THERE IS NO ROUTE, because at rest you are selected and there is
     no path from you to yourself. Nothing is hidden waiting to be revealed:
     the route appears in answer to an act, which is V-F3's condition, and the
     act is choosing a person. */
  const routeEdges = React.useMemo(() => {
    if (!d?.route?.length || d.h === me) return null;
    const chain = [me, ...d.route.map((r) => r.via), d.h];
    const set = new Map<string, number>();
    for (let i = 0; i < chain.length - 1; i++) {
      const [a, b] = [chain[i], chain[i + 1]].sort();
      set.set(`${a}|${b}`, i + 1);
    }
    return { set, chain };
  }, [d, me]);
  const dateOf = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit", timeZone: "UTC" });

  return (
    <div style={{
      background: "var(--color-brand-deep)", color: "var(--color-oink)",
      borderRadius: "var(--r-room)", overflow: "hidden",
      display: "grid", gridTemplateColumns: "minmax(0,1fr) 318px",
    }} className="netmap">
      {/* ── the canvas ─────────────────────────────────────────────────── */}
      <div style={{ position: "relative", minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 16, flexWrap: "wrap" }}>
          {/* ⛔ ROUND NINE · at 390 this row sat at the very top of `.netmap`
              and was COMPLETELY COVERED by the sticky topbar the moment the map
              was scrolled into view — the tab's four arrangements invisible on a
              phone. And it was clipped inside its own scroller besides:
              scrollWidth 373 in a 330px box, so "Growth" was off the end. It
              wraps at narrow widths instead of scrolling, and `.netmap` clears
              the topbar when anything scrolls to it. */}
          <div className="noscroll nmap-modes" data-scroller style={{ display: "flex", gap: 6, overflowX: "auto", maxWidth: "100%" }}>
            {MODES.map((m) => (
              <Link key={m.id} href={`/network?m=${m.id}&d=${depth}`} scroll={false} title={m.asks} style={{ flex: "0 0 auto" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 7, height: 34, padding: "0 13px",
                  borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
                  /* ⛔ ROUND 16 · §J1 · SELECTION IS NOT ACTION, AND THIS WAS
                     THE THIRD PLACE IN THE PRODUCT WEARING THE ACTION COLOUR TO
                     SAY "you are here". `/work`'s side switch and `/money`'s
                     lens were the other two. The brand fill means ONE thing —
                     this is the control to press — and the lit map tab is not a
                     control to press, it is a statement about which map you are
                     already looking at. `npm run job` read it as a second
                     primary on a surface that had just been given its first.
                     ⚑ `prim.tsx`'s Chip settled this in round nine: a selected
                     thing fills and inverts in its OWN colours. On this dark
                     ground that is the room's own light ink. */
                  background: mode === m.id ? "var(--color-oink)" : "rgba(255,255,255,.08)",
                  color: mode === m.id ? "var(--color-brand-deep)" : "var(--color-oink-2)",
                  transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
                }}>
                  <Icon name={m.icon} size={15} />{m.name}
                </span>
              </Link>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {mode === "growth" ? (
              <button type="button" onClick={() => { if (t >= 1) setT(0); setPlaying((p) => !p); }}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8, height: 34, padding: "0 14px",
                  borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650, background: "var(--color-brand)", color: "var(--color-ink)",
                }}>
                {playing ? "Pause" : t >= 1 ? "Replay" : "Play"}
              </button>
            ) : (
              <>
                <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", paddingRight: 2 }}>Depth</span>
                {/* ⛔ ROUND NINE · RULE 13 ON THE PAGE: `?d=3` RENDERED A
                    BYTE-FOR-BYTE IDENTICAL MAP TO `?d=2`. Same 60 nodes, same
                    180 lines, same transforms, same "563 not drawn" — because
                    past ring one an introduction needs `mayIntroduce`, and
                    nobody at ring two grants it, so the third ring is empty.

                    A control that does nothing cannot be shipped. It is not
                    removed, because the emptiness is a real fact about the
                    consent rules and worth being able to see: a depth that
                    reaches nobody new says so, in the control, and does not
                    pretend to be a choice. */}
                {[1, 2, 3].map((n) => {
                  const adds = reachAt[n] !== undefined
                    ? reachAt[n] - (n === 1 ? 0 : (reachAt[n - 1] ?? 0))
                    : null;
                  const empty = adds === 0;
                  const label = empty
                    ? `Depth ${n} reaches nobody new — past one introduction, reach needs the other person's consent and nobody at depth ${n - 1} grants it`
                    : adds === null ? `Depth ${n}`
                    : n === 1 ? `Depth 1 — the ${adds} people you have worked with`
                    : `Depth ${n} — ${adds} more ${adds === 1 ? "person" : "people"}`;
                  return empty ? (
                    <span key={n} title={label} aria-label={label} style={{
                      display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: "var(--r-xs)",
                      fontSize: 13, fontWeight: 700, background: "transparent",
                      border: "1px dashed rgba(255,255,255,.22)", color: "var(--color-oink-2)", cursor: "default",
                    }} className="fig">{n}</span>
                  ) : (
                    <Link key={n} href={`/network?m=${mode}&d=${n}`} scroll={false} title={label} aria-label={label}>
                      <span style={{
                        display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: "var(--r-xs)",
                        fontSize: 13, fontWeight: 700,
                        /* the same on the depth control, for the same reason */
                        background: depth === n ? "var(--color-oink)" : "rgba(255,255,255,.08)",
                        color: depth === n ? "var(--color-brand-deep)" : "var(--color-oink-2)",
                        transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
                      }} className="fig">{n}</span>
                    </Link>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {undrawn > 0 && (
          <div style={{
            display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap",
            padding: "0 4px 10px", fontSize: 13, color: "var(--color-oink-2)",
          }}>
            {/* ⛔ ROUND NINE · THREE TRUE NUMBERS AND ONE NOUN BETWEEN THEM.
                803 lines on the platform, 743 inside this reach, 180 drawn —
                printed 1,000px apart with the word "lines" on all three. Each
                one names what it counts now.

                And the remedy was false: "Drop to depth one and the map is the
                whole of it" sat beside a banner that reads 180 of 352 at depth
                one. 172 still undrawn. What is actually true is the useful
                thing, so that is what it says — your own lines are never cut,
                so the map's claim about YOU is complete, and what is left out
                is other people's work with each other. */}
            {/* ⛔ ROUND 14 · S3 · TWO SENTENCES, FORTY WORDS, ONE FACT — and
                both of them above the fold. The second existed to say the cut
                lines are not yours, which the first already implies by saying
                every one of yours is drawn. One sentence, and the undrawn
                figure keeps its place in it. */}
            <span>
              Drawing <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{links.length}</span> of the{" "}
              <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{counts.lines}</span> lines inside your reach —
              every one of yours, and the heaviest of the rest. The{" "}
              <span className="fig" style={{ fontWeight: 650 }}>{undrawn}</span> that are cut are other people&rsquo;s work with each other.
            </span>
          </div>
        )}
        <svg ref={svgRef} viewBox="0 0 1000 620" className="nmap" style={{ display: "block", width: "100%", height: "auto" }} role="img"
          aria-label={`${links.length} of ${counts.lines} confirmed lines drawn, across ${counts.people} people, arranged by ${mode}`}>
          <g>
            {shown.map((l) => {
              const A = byH[l.a], B = byH[l.b];
              if (!A || !B) return null;
              /* At rest the lines that are YOURS carry their field's colour —
                 that is the graph's resting statement. Reach for a node and the
                 statement becomes that node's instead. */
              /* a hop on the route outranks every other reason a line is lit */
              const hop = routeEdges?.set.get([l.a, l.b].sort().join("|"));
              const lit = hop !== undefined || (pulling
                ? touching.has(l.a) && touching.has(l.b) && (l.a === near || l.b === near)
                : l.a === me || l.b === me);
              const rim = ringOf(l.a) > 1 && ringOf(l.b) > 1;
              return (
                <motion.line key={`${l.a}|${l.b}`}
                  data-a={l.a} data-b={l.b}
                  initial={false}
                  animate={{ x1: A.x, y1: A.y, x2: B.x, y2: B.y }}
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
                  stroke={hop !== undefined ? "var(--color-brand)"
                    : lit ? hueOf[l.domain] ?? "var(--color-brand)" : rim ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.1)"}
                  strokeWidth={hop !== undefined ? 5
                    : lit ? Math.min(4.5, 1.8 + l.w * 0.6) : rim ? 0.6 : Math.min(1.7, 0.7 + l.w * 0.2)}
                  style={{
                    transition: "stroke var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), stroke-width var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), opacity var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                    /* what this edge becomes when a pointer reaches one of its
                       ends. Carried per line so the CSS rule needs no parameter
                       and the value never changes between renders. */
                    ["--lit" as string]: hueOf[l.domain] ?? "var(--color-brand)",
                    ["--lit-w" as string]: `${Math.min(4.5, 1.8 + l.w * 0.6)}`,
                  }}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
          {/* §M7 · THE WORK TRAVELLING, WHICH IS WHAT THE LINE MEANS.
              He called the map still, and it was: it springs when you reach for
              it and holds otherwise.

              MOTION SOURCE · Motion's `useTime`
              (motion://docs/react/react-use-time), which returns elapsed
              milliseconds every frame as ONE motion value, composed with
              `useTransform`. One clock drives every pulse on the map rather
              than one animation each, which is the difference between a
              mechanism and forty of them.

              ⛔ AND IT IS NOT DECORATION. An edge here exists only because two
              people ticked a delivery, and the pulse travels the way the work
              went — from whoever delivered it to whoever confirmed it. A static
              line cannot say which of the two did the work. Only lit edges carry
              one, capped, because a pulse on every edge is a screensaver.

              AT REST the edges and the nodes are already drawn and already
              correct; this adds a travelling dot on top and nothing else. Under
              reduced motion there are no pulses at all. */}
          <g aria-hidden>
            {/* Pulses follow the SELECTION, not the pointer. Fourteen springs
                remounting on every pointer move was a third of the cost of
                hovering, and a pulse is a statement about a person you have
                chosen to look at rather than one the cursor is passing over. */}
            {!reduced && shown
              .filter((l) => (pulling
                ? touching.has(l.a) && touching.has(l.b) && (l.a === near || l.b === near)
                : l.a === me || l.b === me) && byH[l.a] && byH[l.b])
              .slice(0, 14)
              .map((l, i) => (
              <Pulse key={`p-${l.a}|${l.b}`} a={byH[l.a]} b={byH[l.b]} i={i}
                hue={hueOf[l.domain] ?? "var(--color-brand)"} />
            ))}
          </g>

          <g>
            <AnimatePresence>
              {liveNodes.map((n) => {
                const lit = !pulling || touching.has(n.h);
                const isMe = n.h === me;
                const isSel = n.h === sel;
                return (
                  /* ⛔ ROUND NINE · A NODE ARRIVING MID-REPLAY FLEW IN FROM THE
                     CANVAS CORNER. `initial` carried `opacity` and `scale` and
                     no `x`/`y`, so a node mounting during growth started at
                     translate(0,0) — the SVG's top-left — and sprang across the
                     whole canvas to its place, while the edge to it was already
                     drawn to the correct endpoint. Stray discs at the left rim
                     and lines running off the bottom-left corner. It arrives
                     where it belongs now and only fades and grows in place. */
                  <motion.g key={n.h}
                    data-n={n.h}
                    className={`nmap-node${lit ? "" : " dim"}${isMe ? " me" : ""}${isSel ? " sel" : ""}`}
                    initial={mounted && !reduced ? { x: n.x, y: n.y, opacity: 0, scale: 0.4 } : false}
                    animate={{ x: n.x, y: n.y, opacity: 1, scale: 1 }}
                    exit={mounted && !reduced ? { opacity: 0, scale: 0.4 } : { opacity: 0 }}
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
                    onMouseEnter={() => pull(n.h)} onMouseLeave={() => pull(null)}
                    onFocus={() => pull(n.h)} onBlur={() => pull(null)}
                    onClick={() => setSel(n.h)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(n.h); } }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${n.h === me ? "You" : n.name} — ${n.jobs} confirmed ${n.jobs === 1 ? "job" : "jobs"}, ${n.ring === 1 ? "worked with directly" : `${n.ring} introductions away`}`}
                    style={{ cursor: "pointer", outline: "none" }}
                  >
                    <circle r={n.r + (isSel ? 7 : 0)} fill={isSel ? "var(--color-brand)" : "none"} opacity={isSel ? 0.3 : 0} />
                    <circle r={n.r}
                      fill={isMe ? "var(--color-brand)" : isSel ? "#fff" : "rgba(255,255,255,.82)"}
                      stroke={isSel ? "var(--color-brand)" : "none"} strokeWidth={2.5} />
                    {/* ⛔ ROUND THREE · THE PERFORMANCE FIX SILENTLY DELETED THE
                        HOVER LABEL. This gate read `pulling` — React state the
                        pointer correctly no longer writes once hover moved to
                        the DOM — so hovering a node lit 25 elements and named
                        nobody. Measured: `<text>` count stayed at 1 ("You") on
                        hover and only reached 13 on click. A map that lights a
                        person without saying who they are is worse than one
                        that does nothing.

                        The label is in the served markup for every node now and
                        CSS shows it: the same `.lit` class the pointer already
                        writes. No React, no new state, and the 82.6 → 17.1ms
                        win is untouched because nothing here runs on a pointer
                        move that did not run before. */}
                    <text className="nmap-name" y={n.r + 15} textAnchor="middle"
                      style={{ fontSize: 11.5, fontWeight: 600, fill: "var(--color-oink)" }}>
                      {isMe ? "You" : n.name.split(" ")[0]}
                    </text>
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>

          {/* ⛔ THE HOPS ARE NUMBERED WHERE THE INTRODUCTION HAPPENS. The panel
              beside the map lists them 1, 2, 3 — and a list of numbers is only
              a route if the numbers are ON the thing they describe. Each one
              sits on the node that makes that introduction, so the words and
              the picture are the same statement. */}
          {routeEdges && (
            <g>
              {/* ⛔ THE CHAIN IS DRAWN IN ITS OWN RIGHT AND NOT BY LIGHTING
                  EXISTING EDGES, AND THE RENDERED PAGE IS WHY. The canvas draws
                  180 of the 705 lines inside your reach — it says so in its own
                  header — so a hop can sit on an edge that was never drawn.
                  Measured: a person two introductions away lit **two** segments
                  of a **three**-segment route, and a route with a missing
                  middle is worse than no route, because it shows a shorter path
                  than the one that exists. The route draws every segment it
                  claims, over whatever the canvas chose to show. */}
              {routeEdges.chain.slice(0, -1).map((h, i) => {
                const A = byH[h], B = byH[routeEdges.chain[i + 1]];
                if (!A || !B) return null;
                return (
                  <line key={`r${i}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y}
                    stroke="var(--color-brand)" strokeWidth={5} strokeLinecap="round"
                    style={{ pointerEvents: "none" }} />
                );
              })}
              {routeEdges.chain.slice(1, -1).map((h, i) => {
                const n = byH[h];
                if (!n) return null;
                return (
                  <g key={h} transform={`translate(${n.x},${n.y})`} style={{ pointerEvents: "none" }}>
                    <circle cx={13} cy={-13} r={8.5} fill="var(--color-brand)" />
                    <text x={13} y={-13} textAnchor="middle" dominantBaseline="central"
                      style={{ fontSize: 10, fontWeight: 800, fill: "var(--color-ink)" }}>{i + 1}</text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        <div style={{ padding: "0 16px 16px", display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: "var(--color-oink-2)" }}>
            {MODES.find((m) => m.id === mode)?.asks}
          </span>
          {mode === "growth" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12, minWidth: 240, flex: "1 1 240px", maxWidth: 420 }}>
              <input type="range" min={0} max={1000} value={Math.round(t * 1000)} aria-label="Replay position"
                onChange={(e) => { setPlaying(false); setT(Number(e.target.value) / 1000); }}
                style={{ flex: 1 }} />
              <span className="fig" data-figure={dateOf(cut)} style={{ fontSize: 13, color: "var(--color-oink)", minWidth: 74 }}>{dateOf(cut)}</span>
            </span>
          )}
        </div>
      </div>

      {/* ── the inspector ──────────────────────────────────────────────── */}
      {/* ⛔ ROUND NINE · THREE FAULTS ON THIS TAB TURNED OUT TO BE ONE MISSING
          OBJECT.

          ① The inspector was ~280px of empty painted ground below "Read their
             record" at 1440, on every mode — `alignContent: start` in a 752px
             row.
          ② At 390 the graph is a 362x224 SVG holding sixty nodes. Measured:
             every one of the sixty hit-boxes is under 44px and fifty-nine are
             under 24px, because the radius floor of 9 viewBox units is 3.3 CSS
             pixels at that scale. No amount of CSS fixes that — the geometry is
             bound by the width.
          ③ And the map could not answer the plainest question a person brings
             to it: who else is on here.

          So the empty space becomes THE ROLL: every person the map is drawing,
          as rows. At 1440 it fills the ground that was empty. At 390 it is the
          touch surface, 44px a row, and the sixty discs stop being the only way
          in. Hovering a row pulls its node on the canvas through the same
          class-writing path as the pointer, so the list and the map are one
          instrument rather than two views. Nothing is removed: the discs still
          take a pointer, a focus ring and Enter. */}
      <aside style={{ background: "rgba(255,255,255,.05)", padding: 18, display: "flex", flexDirection: "column", gap: 16, minWidth: 0, minHeight: 0 }}>
        <div style={{ display: "flex", gap: 11, alignItems: "center", minWidth: 0 }}>
          <Avatar handle={d.handle} size={38} />
          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.022em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
              {d.ring === 0 ? "you" : d.ring === 1 ? "worked with directly" : `${d.ring} introductions away`}
            </span>
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Stat v={d.standing} l="standing" />
          <Stat v={String(d.confirmed)} l="jobs confirmed" />
          <Stat v={String(d.together)} l={d.ring === 0 ? "people worked with" : "jobs together"} />
          <Stat v={d.firstAt} l={d.ring === 0 ? "first line drawn" : "first worked together"} />
        </div>

        {d.fields.length > 0 && (
          <div style={{ display: "grid", gap: 7 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Fields on the line</span>
            {/* ⛔ ROUND 14 · S3 · A PILL EACH FOR FOUR FIELDS AND FIVE ROOMS.
                Nine tinted boxes in a 300px rail, all the same tint, none of
                them a control — the pill was doing nothing the heading above
                it was not already doing. The names, separated. */}
            <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.6 }}>{d.fields.join("  ·  ")}</span>
          </div>
        )}

        {d.rooms.length > 0 && (
          <div style={{ display: "grid", gap: 7 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Rooms in common</span>
            <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.6 }}>{d.rooms.join("  ·  ")}</span>
          </div>
        )}

        {d.route && d.route.length > 0 && (
          <div style={{ display: "grid", gap: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>How you get to them</span>
            {d.route.map((s, i) => (
              <span key={s.via} style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 13 }}>
                <span className="fig" style={{ width: 20, height: 20, borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.1)", display: "grid", placeItems: "center", fontSize: 10, flex: "0 0 auto" }}>{i + 1}</span>
                <span style={{ color: "var(--color-oink-2)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{s.name} introduces you</span>
              </span>
            ))}
          </div>
        )}

        <div style={{ display: "grid", gap: 8 }}>
          <Link href={`/record/${d.handle}`}>
            <span style={{ display: "grid", placeItems: "center", minHeight: 38, borderRadius: "var(--r-xs)", background: "var(--color-brand)", color: "var(--color-ink)", fontSize: 13, fontWeight: 650 }}>
              Read their record
            </span>
          </Link>
          {d.h !== me && (
            <button type="button" onClick={() => setSel(me)}
              style={{ minHeight: 34, borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.09)", color: "var(--color-oink-2)", fontSize: 13, fontWeight: 650 }}>
              Back to you
            </button>
          )}
        </div>

        <Roll nodes={liveNodes} me={me} sel={sel} setSel={setSel} pull={pull} />
      </aside>

    </div>
  );
}

/* THE ROLL. Everybody the map is drawing, in one column, ordered the way the
   map is ordered: you, then the people you have worked with, then each ring
   out, and inside a ring by confirmed jobs. It fills the inspector's dead space
   at 1440 and it is the whole touch surface at 390.

   MOTION SOURCE · none, deliberately. A list that reorders under a thumb while
   you are aiming at a row is a list that cannot be used. The only state it
   carries is the pull, and the pull is the canvas's, written through the same
   DOM path the pointer uses. */
function Roll({ nodes, me, sel, setSel, pull }: {
  nodes: GNode[]; me: string; sel: string;
  setSel: (h: string) => void; pull: (h: string | null) => void;
}) {
  const rows = React.useMemo(
    () => [...nodes].sort((a, z) =>
      (a.h === me ? -1 : z.h === me ? 1 : 0) || a.ring - z.ring || z.jobs - a.jobs || a.name.localeCompare(z.name)),
    [nodes, me],
  );
  if (rows.length < 2) return null;

  return (
    <div style={{ display: "grid", gap: 7, flex: "1 1 auto", minHeight: 0 }}>
      <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>
        Everybody on the map · {rows.length}
      </span>
      <div className="noscroll nmap-roll" style={{
        display: "grid", gap: 2, overflowY: "auto", overscrollBehavior: "contain",
        minHeight: 132, maxHeight: "clamp(132px, 34vh, 420px)",
      }}>
        {rows.map((n) => {
          const on = n.h === sel;
          return (
            <button key={n.h} type="button"
              onClick={() => setSel(n.h)}
              onMouseEnter={() => pull(n.h)} onMouseLeave={() => pull(null)}
              onFocus={() => pull(n.h)} onBlur={() => pull(null)}
              aria-pressed={on}
              style={{
                display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "center",
                minHeight: 44, padding: "0 10px", textAlign: "left", cursor: "pointer",
                borderRadius: "var(--r-xs)",
                background: on ? "rgba(255,255,255,.14)" : "transparent",
                color: "var(--color-oink)",
              }}>
              <span aria-hidden style={{
                width: 8, height: 8, borderRadius: "var(--r-pill)", flex: "0 0 auto",
                background: n.h === me ? "var(--color-brand)" : on ? "var(--color-oink)" : "rgba(255,255,255,.4)",
              }} />
              <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                <span style={{ fontSize: 13, fontWeight: on ? 700 : 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {n.h === me ? "You" : n.name}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
                  {n.ring === 0 ? "the centre of this map" : n.ring === 1 ? "worked with directly" : `${n.ring} introductions away`}
                </span>
              </span>
              <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-oink-2)", flex: "0 0 auto" }}>
                {n.jobs}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ⛔ ROUND 14 · S3 · FOUR BOXES INSIDE A BOX. The rail is already a lifted
   panel over the map, so a second ground under each of its four figures is a
   container inside a container that separates four things nobody was confusing.
   A rule in the brand hue under each figure does the grouping a box was doing,
   in three pixels instead of a filled rectangle. */
function Stat({ v, l }: { v: string; l: string }) {
  return (
    <span style={{ display: "grid", gap: 2, padding: "2px 0 8px", borderBottom: "2px solid rgba(255,255,255,.13)" }}>
      <span className="fig" data-figure={v} style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{v}</span>
      <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", lineHeight: 1.3 }}>{l}</span>
    </span>
  );
}

/* One clock, many pulses. `useTime` is a single motion value ticking elapsed
   milliseconds every frame (motion://docs/react/react-use-time); every pulse on
   the map reads it through its own `useTransform`, so the map runs one frame
   loop rather than one per edge.

   ⛔ THE DIRECTION IS THE POINT. `a` is whoever delivered and `b` is whoever
   confirmed, which is the order `edges()` writes them in, so the dot travels
   the way the work actually went. The offset by index stops fourteen pulses
   marching in lockstep, which would read as a loading bar rather than as
   separate pieces of work. */
function Pulse({ a, b, i, hue }: { a: { x: number; y: number }; b: { x: number; y: number }; i: number; hue: string }) {
  const time = useTime();
  const CYCLE = 2600;
  const t = useTransform(time, (ms) => (((ms + i * 430) % CYCLE) / CYCLE));
  const cx = useTransform(t, (p) => a.x + (b.x - a.x) * p);
  const cy = useTransform(t, (p) => a.y + (b.y - a.y) * p);
  /* fade in at the start of the run and out at the end, so a dot never appears
     or vanishes on top of a node */
  const opacity = useTransform(t, [0, 0.12, 0.84, 1], [0, 0.95, 0.95, 0]);
  return <motion.circle r={3} fill={hue} style={{ cx, cy, opacity }} />;
}
