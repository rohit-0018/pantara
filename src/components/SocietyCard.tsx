"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { Avatar } from "./Picture";
import { Icon } from "./icons";
import { inkOn } from "@/lib/palette";

/* D5 · THE SOCIETY CARD.
   Research: Nextdoor's groups directory (refero 9b9b4ce1) is the baseline — a
   mark, a name, a count, a way in, and nothing else. That is the floor, not the
   target: his note asks for ultra high level animated cards.

   So the card has a FIELD of its own — a generated ground in the room's hue with
   the members' marks arranged over it as a constellation. Approach it and the
   field brightens, the constellation spreads, the card lifts.

   AND: a room that hides its membership gets its OWN design, not this one with
   the numbers missing. His earlier rule holds — an outsider gets no count, not a
   zero — so a sealed room draws the seal, says what is behind it, and shows the
   one thing it will show: how somebody gets in. */

export type SocietyView = {
  id: string; name: string; blurb: string;
  hue: { solid: string; room: string; deep: string };
  route: "invitation" | "application" | "bar";
  members: string[];        /* empty when the room hides them */
  hidden: boolean;
  counts: { members: number | null; scoped: number | null; confirmed: number | null };
  mine: boolean;
};

const ROUTE_WORD = { invitation: "By invitation", application: "By application", bar: "By a stated bar" } as const;

/* ⛔ ROUND 14 · S2 · THE DOOR ON EVERY CARD ACTUALLY OPENS.
   Source: `motion://examples/react/scroll-linked-with-spring` — `useScroll`
   against the card's own box, smoothed through `useSpring` so the leaf carries
   weight instead of tracking the wheel frame for frame.

   /societies measured `movedOnScroll 0`: a tab whose entire subject is doors
   had nothing on it that moved as you came down the page. This is the tab's
   argument made physical rather than stated — the leaf swings as the card rises
   into the middle of the viewport, and HOW FAR it swings is the room's route.
   A room on invitation opens to a crack. A room on a stated bar stands open.
   Nobody has to read the three definitions this round deleted.

   AT REST: the leaf renders at its route's angle, not closed — the scroll only
   travels the last part of the swing, so a page that never scrolls still shows
   three visibly different doors. Standing rule ①. */
const OPEN: Record<SocietyView["route"], number> = { invitation: 0.86, application: 0.52, bar: 0.14 };

function DoorSwing({ route, deep, card }: { route: SocietyView["route"]; deep: string; card: React.RefObject<HTMLDivElement | null> }) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: card, offset: ["start end", "center center"] });
  const eased = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.001 });
  const open = OPEN[route];
  /* 0.68 at rest, the full angle by the time the card is centred */
  const leaf = useTransform(eased, [0, 1], [open + (1 - open) * 0.32, open]);
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden style={{ overflow: "visible", flex: "none" }}>
      <path d="M1.6 13.4V2.2A0.9 0.9 0 0 1 2.7 1.3l7.6 1.1v10.9Z" fill="none" stroke={deep} strokeWidth="1.1" strokeLinejoin="round" opacity=".38" />
      <motion.path
        d="M10.3 2.4 13.4 1v13l-3.1-1.2Z" fill={deep} fillOpacity=".16" stroke={deep} strokeWidth="1.1" strokeLinejoin="round"
        style={reduced ? { transform: `scaleX(${open})`, transformBox: "fill-box", transformOrigin: "left center" }
                       : { scaleX: leaf, transformBox: "fill-box", transformOrigin: "left center" }} />
    </svg>
  );
}

function h32(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const r3 = (v: number) => Number(v.toFixed(3));

export function SocietyCard({ s }: { s: SocietyView }) {
  const reduced = useReducedMotion();
  const card = React.useRef<HTMLDivElement>(null);
  const [lit, setLit] = React.useState(false);
  const n = h32(s.id);
  const seats = s.members.slice(0, 7);

  return (
    <motion.div
      ref={card}
      onHoverStart={() => setLit(true)} onHoverEnd={() => setLit(false)}
      animate={reduced ? {} : { y: lit ? -5 : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      style={{ borderRadius: "var(--r-card)", minWidth: 0 }}
    >
      <Link href={`/society/${s.id}`} style={{ display: "block" }}>
        <div style={{
          borderRadius: "var(--r-card)", overflow: "hidden", background: s.hue.room, color: s.hue.deep,
          display: "grid", gap: 0, height: "100%",
          ["--room-ink-2" as string]: s.hue.deep,
        }}>
          {/* THE FIELD */}
          <span style={{ display: "block", position: "relative", height: 128, background: s.hue.solid, overflow: "hidden" }}>
            <svg viewBox="0 0 300 128" preserveAspectRatio="xMidYMid slice" style={{ display: "block", width: "100%", height: "100%" }} aria-hidden>
              <defs>
                <linearGradient id={`sf${n}`} x1="0" y1="0" x2="0.6" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </linearGradient>
              </defs>
              <rect width="300" height="128" fill={`url(#sf${n})`} />
              {Array.from({ length: 6 }, (_, i) => (
                <rect key={i} x={-30} y={r3(8 + i * 22)} width={360} height={r3(6 + (i % 3) * 4)} rx="3"
                  fill="#ffffff" opacity={r3(0.06 + (i % 3) * 0.04)}
                  transform={`rotate(${r3(((n >> (i * 3)) % 12) - 6)} 150 64)`} />
              ))}
            </svg>

            {s.hidden ? (
              /* THE SEAL. A room that hides its membership shows the seal, not a
                 row of blanks where people would be. */
              <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
                <motion.span
                  animate={reduced ? {} : { scale: lit ? 1.06 : 1, rotate: lit ? -3 : 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  style={{
                    width: 62, height: 62, borderRadius: 20, display: "grid", placeItems: "center",
                    background: "rgba(255,255,255,.9)", color: s.hue.deep,
                    backgroundImage: "repeating-linear-gradient(-40deg, rgba(0,0,0,.07) 0 5px, transparent 5px 12px)",
                  }}>
                  <Icon name="escrow" size={28} />
                </motion.span>
              </span>
            ) : (
              /* THE CONSTELLATION. The members, spreading when you approach. */
              <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
                <span style={{ display: "flex", alignItems: "center" }}>
                  {seats.map((h, i) => (
                    <motion.span key={h}
                      animate={reduced ? {} : { x: lit ? (i - (seats.length - 1) / 2) * 5 : 0, y: lit ? (i % 2 ? -4 : 4) : 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22, delay: i * 0.02 }}
                      style={{ marginLeft: i ? -8 : 0, zIndex: seats.length - i, display: "block", borderRadius: "var(--r-xs)", outline: `2px solid ${s.hue.solid}` }}>
                      {/* ⛔ ROUND 29 · N4 · ONE OBJECT MEANING "THESE PEOPLE".
                          *The card opens the society, whose roster names every
                          one of them — which is the reachability a stack owes.*
                          **Declared, so `npm run reachable` counts it as a stack
                          rather than passing over it in silence.** */}
                      <Avatar handle={h} size={34} stack />
                    </motion.span>
                  ))}
                  {s.counts.members !== null && s.counts.members > seats.length && (
                    <span style={{
                      marginLeft: -8, width: 34, height: 34, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                      background: "rgba(255,255,255,.92)", color: s.hue.deep, fontSize: 11.5, fontWeight: 700,
                      outline: `2px solid ${s.hue.solid}`, zIndex: 0,
                    }} className="fig">+{s.counts.members - seats.length}</span>
                  )}
                </span>
              </span>
            )}
          </span>

          <div style={{ padding: 18, display: "grid", gap: 12, alignContent: "start" }}>
            <div style={{ display: "grid", gap: 5 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.026em" }}>{s.name}</span>
                {/* ⛔ white is not a default: on the light half of the palette
                    this chip read 2.15:1. `inkOn` picks between ink and white
                    with the same arithmetic the contrast lens uses, so the chip
                    keeps the room's own colour on all twelve. */}
                {/* ⛔ ROUND 14 · S3 · A FILLED BADGE ON FOUR CARDS OUT OF FIVE.
                    "YOU ARE IN" is the common case on this directory, and a
                    loud chip repeated on almost every card marks nothing — a
                    badge earns its ground by being rare. It is a tick in the
                    room's own colour, which reads at a glance down a grid and
                    keeps its full text for a screen reader. */}
                {s.mine && (
                  <span title="You are in this room" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: s.hue.deep }}>
                    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.4 6.3l2.4 2.4 4.8-5.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    <span>IN</span>
                  </span>
                )}
              </span>
              <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{s.blurb}</span>
            </div>

            {s.hidden ? (
              /* Withheld, drawn as withheld: three struck bars and the reason. */
              <div style={{ display: "grid", gap: 7 }}>
                <div style={{ display: "flex", gap: 10 }}>
                  {["members", "jobs", "confirmed"].map((k, i) => (
                    <span key={k} style={{ display: "grid", gap: 3, flex: 1 }}>
                      <span style={{ height: 3, borderRadius: 2, background: `color-mix(in srgb, ${s.hue.deep} 26%, ${s.hue.room})`, width: `${[70, 46, 58][i]}%` }} />
                      <span style={{ fontSize: 10, color: "var(--room-ink-2)" }}>{k}</span>
                    </span>
                  ))}
                </div>
                <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>
                  No count from outside. Not a zero.
                </span>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 18 }}>
                {[
                  { v: s.counts.members, l: "members" },
                  { v: s.counts.scoped, l: "jobs scoped" },
                  { v: s.counts.confirmed, l: "confirmed" },
                ].map((x) => (
                  <span key={x.l} style={{ display: "grid", gap: 1 }}>
                    <span className="fig" data-figure={String(x.v ?? "—")} style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.035em" }}>{x.v ?? "—"}</span>
                    <span style={{ fontSize: 10, color: "var(--room-ink-2)" }}>{x.l}</span>
                  </span>
                ))}
              </div>
            )}

            {/* ⛔ ROUND 14 · S3 · THE DOOR, UNPILLED. Every card in the grid
                carries one of three doors, so a tinted pill on all of them is a
                ground that separates nothing — it only adds a fifth box to a
                card that already has a band, a name, a blurb and a figure row.
                The icon carries the distinction and the word carries the rest.
                The one place a door still keeps a ground is the filter above,
                where the SELECTED door has to look different from two others. */}
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 7, width: "fit-content",
              fontSize: 11.5, fontWeight: 650, color: s.hue.deep,
            }}>
              <DoorSwing route={s.route} deep={s.hue.deep} card={card} />
              {ROUTE_WORD[s.route]}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
