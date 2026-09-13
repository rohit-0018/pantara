"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, Chip, Btn, Money, MemberName, Seal } from "./prim";
import { IdentitySquare } from "./IdentitySquare";
import { SpringNum } from "./draw";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";

export interface Node {
  handle: string; name: string; hue: number; x: number; y: number; r: number;
  volume: number; domains: string[]; named: boolean; inRoom: boolean; degree: number;
}
export interface Edge {
  a: string; b: string; w: number; named: boolean; bricks: { code: string; gbp: number; domain: string; at: string }[];
}

/* The map. A line exists only where a job between two parties was confirmed by
   somebody else, so every line opens onto the work behind it. Consent decides
   whether it is drawn named, drawn unnamed, or not drawn at all. */

export function NetworkMap({
  nodes, edges, me, replayMax,
}: { nodes: Node[]; edges: Edge[]; me: string; replayMax: number }) {
  const [sel, setSel] = React.useState<string | null>(null);
  const [replay, setReplay] = React.useState(replayMax);
  const reduced = useReducedMotion();
  const W = 1000, H = 560;

  /* 800 lines at once is a hairball that says nothing. The map draws the
     strongest relationships by default and the whole neighbourhood the moment
     somebody is selected — which is what "render by neighbourhood" means. */
  const byWeight = React.useMemo(() => [...edges].sort((a, b) => b.w - a.w), [edges]);
  const shown = React.useMemo(() => {
    const withinReplay = byWeight.filter((e) => e.bricks.length <= replay);
    if (!sel) return withinReplay.slice(0, 180);
    return withinReplay.filter((e) => e.a === sel || e.b === sel || byWeight.indexOf(e) < 90);
  }, [byWeight, replay, sel]);
  const active = sel;
  const near = React.useMemo(() => {
    if (!active) return null;
    const s = new Set<string>([active]);
    for (const e of edges) { if (e.a === active) s.add(e.b); if (e.b === active) s.add(e.a); }
    return s;
  }, [active, edges]);

  const selNode = nodes.find((n) => n.handle === sel);
  const selEdges = sel ? edges.filter((e) => e.a === sel || e.b === sel).sort((a, z) => z.w - a.w) : [];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ position: "relative", borderRadius: "var(--r-room)", background: "var(--color-brand-deep)", overflow: "hidden" }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block", height: "auto" }} role="img" aria-label="Map of confirmed working relationships">
          <defs>
            <radialGradient id="netglow" cx="50%" cy="40%">
              <stop offset="0%" stopColor="#ff4d2e" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#ff4d2e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#netglow)" />

          {shown.map((e, i) => {
            const a = nodes.find((n) => n.handle === e.a), b = nodes.find((n) => n.handle === e.b);
            if (!a || !b) return null;
            const dim = near ? !(near.has(e.a) && near.has(e.b)) : false;
            return (
              <line key={`${e.a}-${e.b}`} className="net-line"
                x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke={e.named ? "#ffffff" : "#8b7fa8"}
                strokeWidth={Math.max(0.5, Math.min(3, e.w / 5))}
                strokeDasharray={e.named ? undefined : "3 4"}
                style={{
                  opacity: dim ? 0.05 : e.named ? 0.24 : 0.14,
                  transition: "opacity 260ms cubic-bezier(.16,1,.3,1)",
                  ["--delay" as string]: `${Math.min(i * 2, 180)}ms`,
                }}
              />
            );
          })}

          {nodes.map((n, i) => {
            const dim = near ? !near.has(n.handle) : false;
            const isMe = n.handle === me;
            return (
              <g key={n.handle} className="net-node"
                style={{
                  cursor: "pointer", transformOrigin: `${n.x}px ${n.y}px`,
                  opacity: dim ? 0.18 : 1,
                  transition: "opacity 240ms cubic-bezier(.16,1,.3,1)",
                  ["--delay" as string]: `${Math.min(i * 6, 180)}ms`,
                }}
                onClick={() => setSel(sel === n.handle ? null : n.handle)}
              >
                {isMe && <circle cx={n.x} cy={n.y} r={n.r + 8} fill="none" stroke="#ff4d2e" strokeWidth="2" opacity="0.85" />}
                <circle cx={n.x} cy={n.y} r={n.r}
                  fill={n.named ? `hsl(${n.hue} 62% 62%)` : "#4b3d66"}
                  stroke={sel === n.handle ? "#fff" : "none"} strokeWidth="2" />
                {(n.r > 13 || sel === n.handle || isMe) && (
                  <text x={n.x} y={n.y + n.r + 13} textAnchor="middle"
                    style={{ fontSize: 10.5, fill: "#cfc4e0", fontWeight: 600, pointerEvents: "none" }}>
                    {n.named ? n.name.split(" ")[0] : "unnamed"}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div style={{ position: "absolute", left: 18, top: 18, display: "grid", gap: 8 }}>
          <span style={{ fontSize: 12, color: "var(--color-oink-2)", fontWeight: 600 }}>
            Showing {shown.length} of {edges.length} lines · {nodes.length} people
          </span>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <Key colour="#fff" label="named by both sides" />
            <Key colour="#8b7fa8" label="work confirmed, attribution withheld" dashed />
            <Key colour="#ff4d2e" label="you" ring />
          </div>
        </div>

        <div style={{ position: "absolute", right: 18, bottom: 18, display: "grid", gap: 7, width: 220 }}>
          <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
            Replay how it formed · relationships of up to {replay} {replay === 1 ? "job" : "jobs"}
          </span>
          <input type="range" min={1} max={replayMax} value={replay} onChange={(e) => setReplay(Number(e.target.value))}
            aria-label="Replay the network forming" style={{ accentColor: "#ff4d2e", width: "100%" }} />
        </div>
      </div>

      <div>
        {selNode ? (
          <div key={selNode.handle} className="arrive"
            style={{ ["--rise" as string]: "8px", padding: 20, borderRadius: "var(--r-card)", background: "var(--color-surface)", display: "grid", gap: 16 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <MemberName handle={selNode.handle} size={17} squareSize={32} bold />
              <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
                <span style={{ display: "grid", gap: 2 }}>
                  <SpringNum value={selNode.degree} size={22} weight={800} display />
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>direct lines</span>
                </span>
                <span style={{ display: "grid", gap: 2 }}>
                  <SpringNum value={selNode.volume} prefix="£" compact size={22} weight={800} display />
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>confirmed together</span>
                </span>
                <Btn size="sm" href={`/record/${selNode.handle}`}>Open the record</Btn>
              </div>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              <Label>Every line opens onto the work behind it</Label>
              <div style={{ display: "grid", gap: 8, maxHeight: 220, overflowY: "auto", overscrollBehavior: "contain" }}>
                {selEdges.slice(0, 8).map((e) => {
                  const other = e.a === selNode.handle ? e.b : e.a;
                  return (
                    <div key={`${e.a}-${e.b}`} style={{ display: "grid", gap: 8, padding: "12px 14px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        {e.named ? <MemberName handle={other} size={13} squareSize={20} /> : <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>Attribution withheld by one side</span>}
                        <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{e.bricks.length} confirmed</span>
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {e.bricks.slice(0, 4).map((bb) => (
                          <Link key={bb.code} href={`/brick/${bb.code}`}>
                            <span style={{ display: "inline-flex", gap: 7, alignItems: "center", padding: "5px 11px", borderRadius: 99, background: "var(--color-surface)", fontSize: 12 }}>
                              <span style={{ width: 7, height: 7, borderRadius: 99, background: DOMAIN_HUE[bb.domain as keyof typeof DOMAIN_HUE]?.solid }} />
                              <span className="fig" style={{ fontSize: 11 }}>{bb.code}</span>
                              <Money gbp={bb.gbp} size={11.5} />
                              <span style={{ fontSize: 10.5, color: "var(--color-ink-4)" }}>{bb.at}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <span style={{ display: "block", fontSize: 13, color: "var(--color-ink-3)", textAlign: "center" }}>
            Tap anybody to see their neighbourhood and the jobs behind each line.
          </span>
        )}
      </div>
      <style>{`
        .net-line { animation: fade 520ms ease-out backwards; animation-delay: var(--delay, 0ms); }
        .net-node { animation: pop 480ms cubic-bezier(.16,1,.3,1) backwards; animation-delay: var(--delay, 0ms); }
        @keyframes pop { from { transform: scale(.55); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { .net-node { animation: none; } .net-line { animation: none; } }
      `}</style>
    </div>
  );
}

function Key({ colour, label, dashed, ring }: { colour: string; label: string; dashed?: boolean; ring?: boolean }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11, color: "var(--color-oink-3)" }}>
      {ring
        ? <span style={{ width: 11, height: 11, borderRadius: 99, border: `2px solid ${colour}` }} />
        : <span style={{ width: 16, height: 2, background: dashed ? "transparent" : colour, borderTop: dashed ? `2px dashed ${colour}` : undefined }} />}
      {label}
    </span>
  );
}
