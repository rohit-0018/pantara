"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Label, Btn, Chip } from "./prim";
import { SURFACE_HUE } from "@/lib/palette";

/* MOTION SOURCE · the answer arriving under the question.
   Fade and a short rise on mount, from Motion's exit-animation pattern
   (motion://examples/react/exit-animation, MotionScore S). The rise is dropped
   under reduced motion and the answer is in the served markup either way. */

/* The membership probe. A builder asks how many members clear a proposed bar
   and is answered in bands — never a count — and only ten times a window. */

const BANDS = [
  { max: 4, label: "Under 5" }, { max: 9, label: "5 to 9" },
  { max: 19, label: "10 to 19" }, { max: 49, label: "20 to 49" }, { max: Infinity, label: "50 or more" },
];

export function Probe({ counts }: { counts: { delivered: number; standing: number; n: number }[] }) {
  const hue = SURFACE_HUE.societies;
  const [delivered, setDelivered] = React.useState(6);
  /* ⛔ ROUND 28 · L4 · 36, WHICH IS WHAT 62 BECAME. *The default was the
     `assurance` room's own bar on the posterior-mean scale; it is re-derived
     with every other `minStanding` in `seed.ts`, above `SOCIETIES`.* */
  const [standing, setStanding] = React.useState(36);
  const [asked, setAsked] = React.useState(0);
  const [answer, setAnswer] = React.useState<string | null>(null);
  const reduced = useReducedMotion();
  const LIMIT = 10;

  const ask = () => {
    if (asked >= LIMIT) return;
    const n = counts.filter((c) => c.delivered >= delivered && c.standing >= standing).length;
    setAnswer(BANDS.find((b) => n <= b.max)!.label);
    setAsked((a) => a + 1);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Label>Try a bar before you set it</Label>
      <div style={{ display: "grid", gap: 12 }}>
        <Slider label="Jobs confirmed, at least" value={delivered} min={0} max={40} onChange={setDelivered} hue={hue.solid} />
        <Slider label="Trust score, at least" value={standing} min={0} max={100} onChange={setStanding} hue={hue.solid} />
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Btn tone="brand" onClick={ask} disabled={asked >= LIMIT}>
          {asked >= LIMIT ? "Ten questions used this window" : "How many clear it?"}
        </Btn>
        {answer && (
          <motion.span key={answer + asked}
            initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }}
            style={{ display: "inline-flex", alignItems: "baseline", gap: 9, padding: "10px 18px", borderRadius: "var(--r-pill)", background: hue.room, color: hue.deep }}>
            <span className="display" style={{ fontSize: 20 }}>{answer}</span>
            <span style={{ fontSize: 13 }}>members</span>
          </motion.span>
        )}
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{LIMIT - asked} questions left</span>
      </div>
      <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
        A band, not a count. Ten questions a window.
      </span>
    </div>
  );
}

function Slider({ label, value, min, max, onChange, hue }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void; hue: string }) {
  return (
    <label style={{ display: "grid", gap: 7 }}>
      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
        <span style={{ color: "var(--color-ink-2)" }}>{label}</span>
        <span className="fig" style={{ fontWeight: 700 }}>{value}</span>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: hue, width: "100%" }} />
    </label>
  );
}
