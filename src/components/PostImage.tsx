import * as React from "react";
import { rung } from "@/lib/type";
import { inkOn } from "@/lib/palette";

/** Mix a hex toward white by `pct`, returning a hex so `inkOn` can read it —
 *  `color-mix` in CSS hides the result from both `inkOn` and the lens. */
function mix(hex: string, pct: number): string {
  const a = parseInt(hex.slice(1), 16);
  const ch = (sh: number) => Math.round((((a >> sh) & 255) * pct + 255 * (100 - pct)) / 100);
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("")}`;
}

/* THE PICTURE ON A POST, AND IT IS NOW THE JOB.

   What was here was a gradient sky with a floating orb and some banded haze:
   decoration invented at this desk, of exactly the kind he has rejected twice.
   It looked like something; it meant nothing.

   This one is the front face's own composition at card scale. Composer (refero
   style 5bc5e717, "Algorithmic Canvas") sets a monumental word on a neutral
   ground and runs saturated blocks across it so the letters change colour where
   a block crosses. Here the word is the FIELD'S TWO LETTERS, the blocks are laid
   out from the post's own code so the same post always draws the same picture,
   and the whole thing is clipped the same way the landing page clips it — one
   copy of the letters in ink, one in white inside each block.

   It says nothing it cannot support: two letters that name the field, and a
   composition seeded by a row that exists. */

function h32(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const r1 = (v: number) => Number(v.toFixed(1));

/* percent slots, largest first, so a seed picks a composition rather than noise */
const SLOTS = [
  [{ x: 4, y: 8, w: 40, h: 34 }, { x: 62, y: 38, w: 30, h: 40 }, { x: 46, y: 6, w: 16, h: 22 }, { x: 8, y: 62, w: 20, h: 26 }],
  [{ x: 56, y: 6, w: 38, h: 38 }, { x: 6, y: 34, w: 28, h: 42 }, { x: 38, y: 58, w: 24, h: 30 }, { x: 0, y: 4, w: 12, h: 20 }],
  [{ x: 18, y: 4, w: 46, h: 28 }, { x: 70, y: 30, w: 26, h: 46 }, { x: 4, y: 48, w: 26, h: 34 }, { x: 40, y: 70, w: 22, h: 22 }],
];

export function PostImage({
  seed, hue, height = 190, letters = "",
}: { seed: string; hue: { solid: string; room: string; deep: string }; height?: number; letters?: string }) {
  const n = h32(seed);
  const slots = SLOTS[n % SLOTS.length];
  const word = (letters || "PANTARA").slice(0, 2).toUpperCase();

  const Word = ({ tone }: { tone: string }) => (
    <span aria-hidden style={{
      position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none",
    }}>
      <span className="display" style={{
        fontSize: rung(height * 0.86), lineHeight: 0.8, letterSpacing: "-0.06em", color: tone, whiteSpace: "nowrap",
      }}>{word}</span>
    </span>
  );

  return (
    <span style={{
      position: "relative", display: "block", borderRadius: "var(--r-sm)", overflow: "hidden",
      height, background: hue.room,
    }}>
      {/* ⛔ the base layer was the field's deep ink watered to 82% against its
          own room tint, which put the two letters that NAME THE FIELD at 2.2:1
          on Peach and 2.95 on Teal — under the 3:1 floor large text gets. Full
          strength on the same ground is 4.85. The blocks over it are unchanged;
          they are what makes the letters change colour across the run. */}
      <Word tone={hue.deep} />
      {/* ⛔ THE TEXT TONE HAD NOTHING TO DO WITH THE BLOCK UNDER IT. The block
          cycles through three grounds — the field's solid, its deep, and its
          solid watered to 62% — and the letters over them branched on a
          DIFFERENT condition, so white landed on Peach's solid at 2.2:1 and ink
          landed on Teal's deep at 2.5:1, both under the 3:1 floor large text
          gets. Each block computes its own ground as a hex and `inkOn` reads
          that ground, with the same arithmetic the contrast lens uses. All
          twelve hues are legible and the blocks still change the colour of the
          letters across the run, which is the entire effect. */}
      {slots.map((s, i) => {
        const ground = i % 3 === 0 ? hue.solid : i % 3 === 1 ? hue.deep : mix(hue.solid, 62);
        return (
        <span key={i} aria-hidden style={{
          position: "absolute", left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`,
          background: ground,
          borderRadius: i % 2 === 0 ? "var(--r-xs)" : "var(--r-sm)",
          overflow: "hidden",
        }}>
          <span style={{
            position: "absolute",
            left: `${-s.x / s.w * 100}%`, top: `${-s.y / s.h * 100}%`,
            width: `${100 / s.w * 100}%`, height: `${100 / s.h * 100}%`,
          }}>
            <Word tone={inkOn(ground)} />
          </span>
        </span>
        );
      })}
    </span>
  );
}
