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

export function NetworkMap({
  nodes, links, me, mode, depth, details, hueOf, counts, undrawn = 0,
}: {
  nodes: GNode[]; links: GLink[]; me: string;
  mode: string; depth: number;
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
  const [hover, setHover] = React.useState<string | null>(null);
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

  React.useEffect(() => { if (mode === "growth") { setT(0); setPlaying(true); } else { setT(1); setPlaying(false); } }, [mode]);

  /* THE PULL. At rest the whole graph is at full strength — nothing is dimmed
     until you ask. Touch a node and its edges come forward and every other path
     falls back, which is the only way a graph this dense can be read. */
  const near = hover ?? sel;
  const pulling = hover !== null || sel !== me;
  const touching = React.useMemo(() => {
    const s = new Set<string>([near]);
    for (const l of shown) { if (l.a === near) s.add(l.b); if (l.b === near) s.add(l.a); }
    return s;
  }, [near, shown]);

  /* Cleaner display: an edge between two nodes that are BOTH out on the rim says
     little about you and makes a hairball of everything that does. It is drawn
     at a whisper until somebody reaches for one of its ends. */
  const ringOf = React.useCallback((h: string) => byH[h]?.ring ?? 9, [byH]);

  const d = details[sel] ?? details[me];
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
          <div className="noscroll" data-scroller style={{ display: "flex", gap: 6, overflowX: "auto", maxWidth: "100%" }}>
            {MODES.map((m) => (
              <Link key={m.id} href={`/network?m=${m.id}&d=${depth}`} scroll={false} title={m.asks} style={{ flex: "0 0 auto" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 7, height: 34, padding: "0 13px",
                  borderRadius: 10, fontSize: 13, fontWeight: 650,
                  background: mode === m.id ? "var(--color-brand)" : "rgba(255,255,255,.08)",
                  color: mode === m.id ? "#fff" : "var(--color-oink-2)",
                  transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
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
                  borderRadius: 10, fontSize: 13, fontWeight: 650, background: "var(--color-brand)", color: "#fff",
                }}>
                {playing ? "Pause" : t >= 1 ? "Replay" : "Play"}
              </button>
            ) : (
              <>
                <span style={{ fontSize: 12, color: "var(--color-oink-3)", paddingRight: 2 }}>Depth</span>
                {[1, 2, 3].map((n) => (
                  <Link key={n} href={`/network?m=${mode}&d=${n}`} scroll={false}>
                    <span style={{
                      display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 10,
                      fontSize: 13, fontWeight: 700,
                      background: depth === n ? "var(--color-brand)" : "rgba(255,255,255,.08)",
                      color: depth === n ? "#fff" : "var(--color-oink-2)",
                      transition: "background-color var(--d-fast) var(--ease-out)",
                    }} className="fig">{n}</span>
                  </Link>
                ))}
              </>
            )}
          </div>
        </div>

        {undrawn > 0 && (
          <div style={{
            display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap",
            padding: "0 4px 10px", fontSize: 12.5, color: "var(--color-oink-2)",
          }}>
            <span>
              Drawing <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{links.length}</span> of{" "}
              <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{counts.lines}</span> lines —
              every one of yours, and the heaviest of the rest.
            </span>
            <span style={{ color: "var(--color-oink-3)" }}>
              {undrawn} are in the record and not drawn. Drop to depth one and the map is the whole of it.
            </span>
          </div>
        )}
        <svg viewBox="0 0 1000 620" style={{ display: "block", width: "100%", height: "auto" }} role="img"
          aria-label={`${links.length} of ${counts.lines} confirmed lines drawn, across ${counts.people} people, arranged by ${mode}`}>
          <g>
            {shown.map((l) => {
              const A = byH[l.a], B = byH[l.b];
              if (!A || !B) return null;
              /* At rest the lines that are YOURS carry their field's colour —
                 that is the graph's resting statement. Reach for a node and the
                 statement becomes that node's instead. */
              const lit = pulling
                ? touching.has(l.a) && touching.has(l.b) && (l.a === near || l.b === near)
                : l.a === me || l.b === me;
              const rim = ringOf(l.a) > 1 && ringOf(l.b) > 1;
              return (
                <motion.line key={`${l.a}|${l.b}`}
                  initial={false}
                  animate={{ x1: A.x, y1: A.y, x2: B.x, y2: B.y }}
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
                  stroke={lit ? hueOf[l.domain] ?? "var(--color-brand)" : rim ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.1)"}
                  strokeWidth={lit ? Math.min(4.5, 1.8 + l.w * 0.6) : rim ? 0.6 : Math.min(1.7, 0.7 + l.w * 0.2)}
                  style={{ transition: "stroke 220ms var(--ease-out), stroke-width 220ms var(--ease-out)" }}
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
                  <motion.g key={n.h}
                    initial={mounted && !reduced ? { opacity: 0, scale: 0.4 } : false}
                    animate={{ x: n.x, y: n.y, opacity: lit ? 1 : 0.3, scale: lit ? 1 : 0.88 }}
                    exit={mounted && !reduced ? { opacity: 0, scale: 0.4 } : { opacity: 0 }}
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
                    onMouseEnter={() => setHover(n.h)} onMouseLeave={() => setHover(null)}
                    onClick={() => setSel(n.h)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle r={n.r + (isSel ? 7 : 0)} fill={isSel ? "var(--color-brand)" : "none"} opacity={isSel ? 0.3 : 0} />
                    <circle r={n.r}
                      fill={isMe ? "var(--color-brand)" : isSel ? "#fff" : "rgba(255,255,255,.82)"}
                      stroke={isSel ? "var(--color-brand)" : "none"} strokeWidth={2.5} />
                    {(isMe || isSel || (pulling && lit)) && (
                      <text y={n.r + 15} textAnchor="middle"
                        style={{ fontSize: 11.5, fontWeight: 600, fill: lit ? "var(--color-oink)" : "var(--color-oink-3)" }}>
                        {isMe ? "You" : n.name.split(" ")[0]}
                      </text>
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>
        </svg>

        <div style={{ padding: "0 16px 16px", display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "var(--color-oink-3)" }}>
            {MODES.find((m) => m.id === mode)?.asks}
          </span>
          {mode === "growth" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12, minWidth: 240, flex: "1 1 240px", maxWidth: 420 }}>
              <input type="range" min={0} max={1000} value={Math.round(t * 1000)} aria-label="Replay position"
                onChange={(e) => { setPlaying(false); setT(Number(e.target.value) / 1000); }}
                style={{ flex: 1 }} />
              <span className="fig" data-figure={dateOf(cut)} style={{ fontSize: 12.5, color: "var(--color-oink)", minWidth: 74 }}>{dateOf(cut)}</span>
            </span>
          )}
        </div>
      </div>

      {/* ── the inspector ──────────────────────────────────────────────── */}
      <aside style={{ background: "rgba(255,255,255,.05)", padding: 18, display: "grid", gap: 16, alignContent: "start", minWidth: 0 }}>
        <div style={{ display: "flex", gap: 11, alignItems: "center", minWidth: 0 }}>
          <Avatar handle={d.handle} size={38} />
          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.022em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-3)" }}>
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
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>Fields on the line</span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {d.fields.map((f) => (
                <span key={f} style={{ fontSize: 11.5, fontWeight: 600, padding: "5px 10px", borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.09)" }}>{f}</span>
              ))}
            </div>
          </div>
        )}

        {d.rooms.length > 0 && (
          <div style={{ display: "grid", gap: 7 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>Rooms in common</span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {d.rooms.map((r) => <span key={r} style={{ fontSize: 11.5, fontWeight: 600, padding: "5px 10px", borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.09)" }}>{r}</span>)}
            </div>
          </div>
        )}

        {d.route && d.route.length > 0 && (
          <div style={{ display: "grid", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>How you get to them</span>
            {d.route.map((s, i) => (
              <span key={s.via} style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 12.5 }}>
                <span className="fig" style={{ width: 20, height: 20, borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.1)", display: "grid", placeItems: "center", fontSize: 10.5, flex: "0 0 auto" }}>{i + 1}</span>
                <span style={{ color: "var(--color-oink-2)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{s.name} introduces you</span>
              </span>
            ))}
          </div>
        )}

        <div style={{ display: "grid", gap: 8 }}>
          <Link href={`/record/${d.handle}`}>
            <span style={{ display: "grid", placeItems: "center", height: 38, borderRadius: 10, background: "var(--color-brand)", color: "#fff", fontSize: 13.5, fontWeight: 650 }}>
              Read their record
            </span>
          </Link>
          {d.h !== me && (
            <button type="button" onClick={() => setSel(me)}
              style={{ height: 34, borderRadius: 10, background: "rgba(255,255,255,.09)", color: "var(--color-oink-2)", fontSize: 12.5, fontWeight: 650 }}>
              Back to you
            </button>
          )}
        </div>
      </aside>

      <style>{`@media (max-width: 900px) { .netmap { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </div>
  );
}

function Stat({ v, l }: { v: string; l: string }) {
  return (
    <span style={{ display: "grid", gap: 2, padding: "11px 12px", borderRadius: 10, background: "rgba(255,255,255,.06)" }}>
      <span className="fig" data-figure={v} style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.02em" }}>{v}</span>
      <span style={{ fontSize: 11, color: "var(--color-oink-3)", lineHeight: 1.3 }}>{l}</span>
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
