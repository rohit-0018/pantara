"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { FRAMES, Framed, readFrame, writeFrame, type FrameId } from "./Frame";
import { Avatar } from "./Picture";
import { Icon } from "./icons";

/* MOTION SOURCE · the equipped frame lifts.
   A spring on `y` when a frame is the one in use — the same press/state spring
   as motion://examples/react/confetti (MotionScore S), applied to a selection
   rather than a press. The frames themselves are CSS and are sourced in
   `Frame.tsx`. Reduced motion removes the lift; the outline still says which
   frame is equipped, so the state is never carried by movement alone. */

const ORDER = { standard: 0, operator: 1, house: 2 } as const;

export function Frames({ handle, tier }: { handle: string; tier: "standard" | "operator" | "house" }) {
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState<FrameId>("none");
  React.useEffect(() => { setOn(readFrame(handle)); }, [handle]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(176px, 1fr))", gap: 12 }}>
      {FRAMES.map((f, i) => {
        const locked = ORDER[f.tier] > ORDER[tier];
        const equipped = on === f.id;
        return (
          <motion.div key={f.id}
            animate={reduced ? {} : { y: equipped ? -4 : 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="arrive"
            style={{
              ["--delay" as string]: `${Math.min(i * 45, 280)}ms`,
              background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 18,
              display: "grid", gap: 13, justifyItems: "center", textAlign: "center",
              outline: equipped ? "2px solid var(--color-brand)" : "none", outlineOffset: -2,
            }}>
            <span style={{ height: 78, display: "grid", placeItems: "center", opacity: locked ? 0.42 : 1 }}>
              <Framed frame={f.id} size={54}><Avatar handle={handle} size={54} /></Framed>
            </span>
            <span style={{ display: "grid", gap: 3 }}>
              <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>{f.name}</span>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{f.blurb}</span>
            </span>
            {locked ? (
              /* ⛔ ROUND NINE · THE CHAIN WAS STARTED AND NOT FOLLOWED THROUGH.
                 All five locked tiles linked to `#plans` — the whole section —
                 naming a tier in the pill and then landing you on nothing in
                 particular. It goes to the card that unlocks it now, and
                 carries the frame's name so the card can say what you came
                 for. Radius is a control-surface pill, not 10px. */
              <Link href={`/premium?frame=${f.id}#plan-${f.tier}`} style={{ width: "100%" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, width: "100%",
                  minHeight: 34, borderRadius: "var(--r-pill)", fontSize: 12, fontWeight: 700,
                  background: "var(--color-sunk)", color: "var(--color-ink-2)",
                }}>
                  <Icon name="escrow" size={13} />
                  {f.tier === "house" ? "House" : "Operator"}
                </span>
              </Link>
            ) : (
              <button type="button" onClick={() => { const next = equipped ? "none" : f.id; setOn(next); writeFrame(handle, next); }}
                style={{
                  width: "100%", minHeight: 34, borderRadius: "var(--r-pill)", fontSize: 12.5, fontWeight: 700,
                  /* ⛔ white on #ff4d2e is 3.31:1 and ink on the same ground is
                     5.5 — brand is a ground, and what goes on it is ink */
                  background: equipped ? "var(--color-brand)" : "var(--color-ink)",
                  color: equipped ? "var(--color-ink)" : "var(--color-paper)",
                  transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
                }}>
                {equipped ? "Equipped" : "Equip"}
              </button>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
