"use client";
// Floating pieces behind a member page (the user, 2026-12-03: "lets have some floating animations throughout everywhere including this
// page"): Pantara's own rounded squares, as the mark draws them, and a few small cards, drifting and bobbing at their own depths, each
// moving a little against the scroll so the page has depth. They sit behind the page's content in its margins (a parent marked `relative
// isolate` holds them), never take the pointer and never widen the page. Transform only, a dozen pieces at most, no filters; with reduced
// motion they stand still. Pictures only: hidden from a screen reader.
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import "./floaters.css";

type Block = { kind: "block"; tone: string; size: number };
type Card = { kind: "card"; tone: string; w: number; lines?: number };
type Piece = (Block | Card) & { at: React.CSSProperties; depth: number; turn: number; bob: number; delay?: number };

/** Ready-made sets, so each page only names one: the flat brand tones, never a gradient. Each sits in the empty stretch of its page's top row
 *  (beside the title, the lens chips or the room's name), where nothing is written: behind words a piece only got in the way. */
const SETS: Record<"capital" | "societies" | "record", Piece[]> = {
  capital: [
    { kind: "block", tone: "var(--color-d-cp)", size: 40, at: { left: "34%", top: "30px" }, depth: 0.5, turn: 14, bob: 7 },
    { kind: "card", tone: "var(--color-d-cp)", w: 110, lines: 2, at: { left: "50%", top: "24px" }, depth: 0.35, turn: -5, bob: 8.5, delay: 0.6 },
    { kind: "block", tone: "var(--color-brand)", size: 24, at: { left: "68%", top: "46px" }, depth: 0.25, turn: -18, bob: 6, delay: 1.2 },
    { kind: "block", tone: "var(--color-verified)", size: 30, at: { right: "4%", top: "26px" }, depth: 0.45, turn: 22, bob: 5.5, delay: 2 },
  ],
  societies: [
    { kind: "block", tone: "var(--color-d-rs)", size: 38, at: { left: "30%", top: "28px" }, depth: 0.5, turn: -12, bob: 7.5 },
    { kind: "card", tone: "var(--color-d-rs)", w: 104, lines: 2, at: { left: "46%", top: "24px" }, depth: 0.35, turn: 5, bob: 8, delay: 0.5 },
    { kind: "block", tone: "var(--color-d-in)", size: 24, at: { left: "62%", top: "48px" }, depth: 0.25, turn: 16, bob: 6, delay: 1 },
    { kind: "block", tone: "var(--color-brand)", size: 20, at: { left: "72%", top: "26px" }, depth: 0.2, turn: 25, bob: 5, delay: 1.8 },
  ],
  record: [
    { kind: "block", tone: "var(--color-brand)", size: 30, at: { right: "18%", top: "28px" }, depth: 0.5, turn: 12, bob: 7 },
    { kind: "card", tone: "var(--color-d-in)", w: 100, lines: 2, at: { right: "6%", top: "24px" }, depth: 0.35, turn: -6, bob: 8.5, delay: 0.4 },
    { kind: "block", tone: "var(--color-verified)", size: 20, at: { right: "28%", top: "50px" }, depth: 0.3, turn: -16, bob: 6, delay: 1.1 },
  ],
};

function One({ p, y, still }: { p: Piece; y: MotionValue<number>; still: boolean }) {
  const shift = useTransform(y, (v) => -v * p.depth * 0.25); // the nearer a piece, the more it moves against the scroll
  const body = p.kind === "block"
    ? <span className="fl-block" style={{ width: p.size, height: p.size, background: p.tone }} />
    : (
      <span className="fl-card" style={{ width: p.w }}>
        <span className="fl-card-rule" style={{ background: p.tone }} />
        {Array.from({ length: p.lines ?? 2 }, (_, k) => <span key={k} className="fl-card-line" style={{ width: `${k ? 54 : 82}%` }} />)}
      </span>
    );
  return (
    <m.span className="fl-piece" style={{ ...p.at, y: still ? 0 : shift }}>
      <span className="fl-bob" style={{ "--bob": `${p.bob}s`, "--delay": `${p.delay ?? 0}s`, "--turn": `${p.turn}deg` } as React.CSSProperties}>{body}</span>
    </m.span>
  );
}

/** The pieces for one kind of page, behind its content; only on a wide window, where its top row has room for them. */
export function Floaters({ set }: { set: keyof typeof SETS }) {
  const still = !!useReducedMotion();
  const { scrollY } = useScroll();
  return (
    <div aria-hidden className="fl-stage">
      {SETS[set].map((p, i) => <One key={i} p={p} y={scrollY} still={still} />)}
    </div>
  );
}
