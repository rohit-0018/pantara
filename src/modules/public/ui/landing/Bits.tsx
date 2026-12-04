// Small pieces the front door's sections share: a job brick as the product draws it, an eyebrow over a heading, a heading whose words
// fill from faint to full as the page scrolls through it, the way in as a pill, a block of the mark as a 3D solid, and the name in letters
// that rise. Every size is in the page's scale (--u, ./landing.css).
"use client";
import Link from "next/link";
import { Fragment, useRef } from "react";
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import { Mark } from "@/ui/Mark";

export const EASE = [0.16, 1, 0.3, 1] as const;

/** A job as a brick: its field's rule down the left, the field and price on top, the title; Pantara AI's tag when it makes it itself. */
export function Brick({ field, hue, title, price, ai = false, className = "" }: { field: string; hue: string; title: string; price: string; ai?: boolean; className?: string }) {
  return (
    <span className={`lp-brick relative grid gap-[calc(var(--u)*5)] rounded-[calc(var(--u)*16)] bg-surface pl-[calc(var(--u)*18)] pr-[calc(var(--u)*14)] py-[calc(var(--u)*12)] overflow-hidden ${className}`}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-[calc(var(--u)*5)]" style={{ background: hue }} />
      <span className="lp-xs flex items-center gap-[calc(var(--u)*7)] min-w-0">
        <span className="font-semibold text-ink-2 truncate">{field}</span>
        <span className="ml-auto shrink-0 font-semibold text-ink tabular-nums">{price}</span>
      </span>
      <span className="lp-sm font-semibold leading-[1.25] text-ink">{title}</span>
      {ai && <span className="lp-xs justify-self-start inline-flex items-center gap-[calc(var(--u)*5)] h-[calc(var(--u)*22)] px-[calc(var(--u)*8)] rounded-full bg-brand-soft text-brand-ink font-semibold"><Mark size={10} className="size-[calc(var(--u)*12)]" />Pantara AI makes it</span>}
    </span>
  );
}

/** The small line over a section's heading. */
export function Eyebrow({ children, tone = "ink" }: { children: React.ReactNode; tone?: "ink" | "oink" }) {
  return <p className={`lp-eyebrow ${tone === "oink" ? "lp-eyebrow-oink" : ""}`}>{children}</p>;
}

const RISE = { hide: { y: "108%" }, show: (delay: number) => ({ y: "0%", transition: { duration: 0.95, ease: EASE, delay } }) };
const TAGS = { h1: m.h1, h2: m.h2, h3: m.h3 } as const;

/** How faint a word waits before it fills: half ink, so a heading not yet filled still reads at 3:1 as large text (WCAG 1.4.3; the
 *  screens journey's axe check measures it), which the 14% of neowave.studio did not. */
const FAINT = 0.5;
/** How much of the heading's way through the window one word takes to fill; the words overlap, so the fill runs as a wave. */
const FILL_SPAN = 0.3;
/** How a heading fills as the page scrolls through it (the user, 2026-12-01: "give different animations, like it brightens up"): its words
 *  fading up from faint, brightening through the persimmon to full ink, turning up into place in 3D, or coming into focus; or its lines
 *  filling with ink from the left, or rising out of their masks. */
export type FillKind = "fade" | "brighten" | "rise" | "blur" | "sweep" | "mask";

/** One word of a filling heading: its own stretch of the heading's way through the window, a little after the word before it. */
function Word({ p, at, kind, mark, children }: { p: MotionValue<number>; at: number; kind: FillKind; mark?: string; children: string }) {
  const v = useTransform(p, [at, at + FILL_SPAN], [0, 1]);
  const opacity = useTransform(v, [0, 1], [FAINT, 1]);
  const color = useTransform(v, (x) => x < 0.5 ? `color-mix(in srgb, var(--fill-hot) ${(x * 200).toFixed(1)}%, var(--fill-dim))` : `color-mix(in srgb, var(--fill-on) ${((x - 0.5) * 200).toFixed(1)}%, var(--fill-hot))`);
  const filter = useTransform(v, (x) => `blur(${((1 - x) * 0.14).toFixed(3)}em)`);
  const y = useTransform(v, [0, 1], ["18%", "0%"]);
  const rotateX = useTransform(v, [0, 1], [-50, 0]);
  const style: MotionStyle = kind === "brighten" ? { color } : kind === "blur" ? { opacity, filter } : kind === "rise" ? { opacity, y, rotateX, transformPerspective: 520, display: "inline-block", transformOrigin: "50% 100%" } : { opacity };
  // a marked word wears its block of colour (as the hero's "anything"s do) and comes in by fading up, its own ink kept
  if (mark) { const [word, rest] = splitMark(children); return <><m.span className={`lp-mark-word ${mark}`} style={{ opacity }}>{word}</m.span>{rest}</>; }
  return <m.span style={style}>{children}</m.span>;
}

/** A word and the punctuation after it, so a mark wears only the word. */
const splitMark = (w: string): [string, string] => { const m = /^(.*?)([.,!?;:]*)$/.exec(w)!; return [m[1]!, m[2]!]; };
/** Which words of a heading are marked: the nth time `word` is said it wears `cls[n]` (a word said more often than there are classes is left plain). */
export type Marks = { word: string; cls: string[] };
const markOf = (marks: Marks | undefined, w: string, seen: { n: number }) => {
  if (!marks || splitMark(w)[0] !== marks.word) return undefined;
  return marks.cls[seen.n++];
};

/** One line of a heading that fills by the line: ink running through it from the left, or the line rising out of its mask. */
function Line({ p, from, to, kind, children }: { p: MotionValue<number>; from: number; to: number; kind: "sweep" | "mask"; children: string }) {
  const edge = useTransform(p, [from, to], [0, 100]);
  const ink = useTransform(edge, (x) => `linear-gradient(90deg, var(--fill-on) ${x.toFixed(2)}%, var(--fill-dim) ${x.toFixed(2)}%)`); // a hard edge: two flat inks
  const y = useTransform(p, [from, to], ["105%", "0%"]);
  if (kind === "mask") return <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]"><m.span className="block" style={{ y }}>{children}</m.span></span>;
  return <m.span className="block bg-clip-text text-transparent pb-[0.08em] -mb-[0.08em]" style={{ backgroundImage: ink }}>{children}</m.span>;
}

/** A heading that fills as the page scrolls through it (the user, 2026-12-01: "like we did in neowave.studio"), each line its own, in one
 *  of the ways above; the words are all in the markup for a reader and a crawler. Standing, at full ink, for reduced motion. */
export function Fill({ lines, kind = "fade", as = "h2", id, className = "", style, marks }: { lines: string[]; kind?: FillKind; as?: "h1" | "h2" | "h3"; id?: string; className?: string; style?: MotionStyle; /** words that wear a block of colour (word kinds only) */ marks?: Marks }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const still = !!useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 88%", "end 42%"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 });
  const rows = lines.map((l) => l.split(" "));
  const n = rows.reduce((a, ws) => a + ws.length, 0);
  const first = rows.map((_, r) => rows.slice(0, r).reduce((a, ws) => a + ws.length, 0)); // each line's first word, counted through the heading
  const Tag = TAGS[as];
  const seen = { n: 0 }, stood = { n: 0 };
  const standing = (l: string) => l.split(" ").map((w, k, ws) => {
    const mk = markOf(marks, w, stood), [word, rest] = splitMark(w);
    return <Fragment key={k}>{mk ? <><span className={`lp-mark-word ${mk}`}>{word}</span>{rest}</> : w}{k < ws.length - 1 ? " " : ""}</Fragment>;
  });
  return (
    <Tag ref={ref} id={id} className={`lp-fill ${className}`} style={style}>
      {still ? lines.map((l, r) => <span key={r} className="block">{marks ? standing(l) : l}</span>)
        : kind === "sweep" || kind === "mask" ? lines.map((l, r) => {
          const from = kind === "sweep" ? r / lines.length : r * 0.16;
          return <Line key={r} p={p} from={from} to={kind === "sweep" ? (r + 1) / lines.length : from + 0.55} kind={kind}>{l}</Line>;
        })
        : rows.map((ws, r) => (
          <span key={r} className="block">
            {ws.map((w, k) => (
              <Fragment key={k}><Word p={p} at={((first[r]! + k) / Math.max(1, n - 1)) * (1 - FILL_SPAN)} kind={kind} mark={markOf(marks, w, seen)}>{w}</Word>{k < ws.length - 1 ? " " : ""}</Fragment>
            ))}
          </span>
        ))}
    </Tag>
  );
}

const ARROW = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[1.1em]"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

const PULL = { stiffness: 260, damping: 18, mass: 0.4 };

/** The way in: a pill whose words roll up under the pointer (the copy rolling in is drawn by CSS, so the name is said once, in its label),
 *  drawn a little toward a mouse over it (the user, 2026-12-01: "more lively"); it moves toward the pointer, never out from under it. */
export function Cta({ href, children, tone = "brand" }: { href: string; children: string; tone?: "brand" | "ink" | "ghost" | "glass" }) {
  const still = !!useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, PULL), sy = useSpring(y, PULL);
  const pull = (e: React.PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.3); y.set((e.clientY - r.top - r.height / 2) * 0.4);
  };
  return (
    <m.span className="inline-flex" style={{ x: sx, y: sy }} onPointerMove={pull} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <Link href={href} aria-label={children} className={`lp-btn lp-btn-${tone}`}>
        <span className="lp-roll" data-t={children}><span>{children}</span></span>
        <span aria-hidden className="lp-btn-arrow">{ARROW}</span>
      </Link>
    </m.span>
  );
}

/** A block of the mark as a solid in 3D: six faces, shaded flat by side (./landing.css .lp-block3). */
export function Block3({ tone, size, style, className = "" }: { tone: string; /** its side, in design pixels */ size?: number; style?: MotionStyle; className?: string }) {
  return (
    <m.span aria-hidden className={`lp-block3 ${className}`} style={{ "--c": tone, ...(size ? { "--s": `calc(var(--u) * ${size})` } : {}), ...style } as MotionStyle}>
      {[0, 1, 2, 3, 4, 5].map((f) => <i key={f} />)}
    </m.span>
  );
}

/** The name across the foot, its letters rising out of their masks in turn as it comes into view. */
export function Wordmark({ word = "Pantara", className = "" }: { word?: string; className?: string }) {
  return (
    <m.p aria-hidden className={className} initial="hide" whileInView="show" viewport={{ once: true }}>
      {[...word].map((ch, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.05em] -mb-[0.05em]">
          <m.span className="inline-block" variants={RISE} custom={i * 0.06}>{ch}</m.span>
        </span>
      ))}
    </m.p>
  );
}
