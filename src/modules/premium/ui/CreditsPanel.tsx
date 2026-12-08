"use client";
// Credits on Plans, as Xeeno drew them (client via the user, 2026-12-01: "some of them should be applied at the bottom such as the chart"):
// one card in two halves. On the left what is left, large, with what fills it; this month's spends as a ring seen at a tilt, its side
// stacked under it so it stands off the card, each kind in its own colour (plans-depth.css --k1 to --k6, validated for both themes; a kind
// without one is drawn as the rest), its arcs sweeping round the first time it comes into view; then a bar of what was spent against the
// month's grant and Buy credits. On the right each kind with its figure, Spent this month, and what each thing costs. Pointing at an arc
// or a row lifts that arc and lights that row, and says its share in the ring's middle. The list is the ring's table: every kind is named
// there with its figure, so nothing is told by colour alone. The ring always moves (the user, 2026-12-01: "the credits chart needs to have
// an animation"): it sweeps round as it comes into view, a glint then travels it for good and it bobs; with nothing spent yet it is one
// quiet ring in the card's hairline colour that does the same. Still for reduced motion.
import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { Reveal, useSeen } from "@/ui/motion";
import type { creditUse } from "../queries";
import { BuyCredits } from "./BuyCredits";
import { CountUp } from "./motion";
import { donutArcs, shareWords, type Arc } from "./plan-views";

const n = (v: number) => v.toLocaleString("en-GB");
const R = 112, r = 66, MID = (R + r) / 2, BAND = R - r, C = 2 * Math.PI * MID, TILT = 0.56, SIDE = 9, GAP = 2.2;
/** nothing spent yet: one arc all the way round, so the ring still stands, sweeps in and catches the glint */
const BLANK: Arc = { kind: "", label: "", n: 0, slot: null, share: 0, from: 0, to: 1 };
const hue = (a: Arc) => (!a.kind ? "var(--k-empty)" : a.slot ? `var(--k${a.slot})` : "var(--k-rest)");
const side = (a: Arc) => (!a.kind ? "var(--k-empty-side)" : a.slot ? `var(--k${a.slot}-side)` : "var(--k-rest-side)");

export function CreditsPanel({ u, id, costs }: { u: Awaited<ReturnType<typeof creditUse>>; id?: string; /** what each thing costs, in words */ costs: { kind: string; words: string; credits: number }[] }) {
  const arcs = donutArcs(u.kinds);
  const drawn = arcs.length ? arcs : [BLANK];
  const [on, setOn] = useState<string | null>(null);
  const still = !!useReducedMotion();
  // the arcs sweep round once the ring is seen (on screen, the split parted: ui/motion); the server, a page without script and reduced
  // motion draw it whole, and it waits at nothing only once the browser has it
  const [ring, phase] = useSeen<SVGSVGElement>("0px 0px -60px 0px");
  const [swept, setSwept] = useState(0); // how far round the arcs have swept
  useEffect(() => {
    if (phase !== "go") return;
    const run = animate(0, 1, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: setSwept });
    return () => run.stop();
  }, [phase]);
  const t = phase === "end" ? 1 : swept;
  const grant = u.monthly > 0 ? u.monthly : u.once;
  const grantWords = u.monthly > 0 ? `${n(u.monthly)} a month` : u.once > 0 ? `${n(u.once)} once, to try` : "None with your plan";
  const spentOf = grant > 0 ? Math.min(100, (u.used / grant) * 100) : 0;
  const lit = arcs.find((a) => a.kind === on) ?? null;
  // one arc of the ring as a stroke along its middle circle, `t` of it drawn, a hair of the card's ground between neighbours
  const stroke = (a: Arc, colour: string, dy = 0) => {
    const len = Math.max(0, (a.to - a.from) * C * t - (a.kind ? GAP : 0)), start = a.from * C * t;
    return (
      <circle key={`${a.kind}${dy}`} r={MID} cx={0} cy={0} fill="none" stroke={colour} strokeWidth={BAND} strokeDasharray={`${len} ${C}`} strokeDashoffset={-start}
        transform={`translate(0 ${dy}) scale(1 ${TILT}) rotate(-90)`} data-on={(a.kind && a.kind === on) || undefined} onPointerEnter={a.kind ? () => setOn(a.kind) : undefined} />
    );
  };
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} aria-label={id ? undefined : "Credits"} className="credit-viz grid gap-4 scroll-mt-6 min-w-0">
      <h2 id={id ? `${id}-h` : undefined} className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Credits</h2>
      <div className="grid lg:grid-cols-2 rounded-[24px] bg-surface border border-line overflow-hidden min-w-0">
        <div className="grid gap-5 content-start p-6 md:p-7 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <span className="flex items-baseline gap-2"><b className="font-display font-[800] text-[52px] leading-none tracking-[-0.04em] tabular-nums"><CountUp value={u.left} /></b><span className="text-[14px] font-semibold text-ink-2">left</span></span>
            <span className="rounded-full bg-sunk px-3 py-1.5 text-[12.5px] font-semibold text-ink-2">{grantWords}</span>
          </div>
          <div className="relative grid place-items-center" onPointerLeave={() => setOn(null)}>
            <svg ref={ring} aria-hidden viewBox={`${-R - 8} ${-R * TILT - 14} ${2 * R + 16} ${2 * R * TILT + SIDE + 28}`} className="credit-ring credit-float block w-full max-w-[380px] overflow-visible">
              {/* the ring's side: its arcs stacked a pixel apart under it, in each kind's darker step */}
              {Array.from({ length: SIDE }, (_, k) => SIDE - k).map((dy) => <g key={dy}>{drawn.map((a) => stroke(a, side(a), dy))}</g>)}
              {drawn.map((a) => stroke(a, hue(a)))}
              {/* once swept round, a glint travels the ring for good */}
              {t >= 1 && !still && <circle className="credit-glint" r={MID} fill="none" strokeWidth={BAND} strokeDasharray={`${C * 0.07} ${C}`} transform={`scale(1 ${TILT}) rotate(-90)`}
                pointerEvents="none" data-blank={arcs.length ? undefined : ""} style={{ "--c": `${C}px` } as React.CSSProperties} />}
            </svg>
            {/* the share of the arc pointed at, in the ring's middle */}
            {lit && (
              <span className="credit-tip absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[12.5px] shadow-[0_6px_20px_-8px_rgb(27_20_32/0.45),0_0_0_1px_var(--color-line)] whitespace-nowrap">
                <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: hue(lit) }} />{lit.label}<b className="tabular-nums">{n(lit.n)}</b><span className="text-ink-2">{shareWords(lit.share)}</span>
              </span>
            )}
          </div>
          {grant > 0 && (
            <div className="grid gap-2">
              <Reveal as="span" aria-hidden className="h-2.5 rounded-full bg-sunk overflow-hidden"><span className="grow-x block h-full rounded-full" style={{ width: `${spentOf}%`, background: "var(--color-brand)", "--i": 3 } as React.CSSProperties} /></Reveal>
              <span className="text-[13px] text-ink-2"><b className="text-ink tabular-nums">{n(u.used)}</b> of {grantWords}</span>
            </div>
          )}
          <div className="pt-1"><BuyCredits /></div>
        </div>
        {/* the right half (the owner 2026-12-07: "fix this as well", of the empty half under two lines that said the same): what was
            spent this month as its head, each kind under it when there is any, then what each thing costs as a table whose rows share
            whatever height is left, so the half is full at any size and with nothing spent */}
        <div className="flex flex-col gap-5 p-6 md:p-7 border-t lg:border-t-0 lg:border-l border-line min-w-0">
          <div className="grid gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-ink">Spent this month</h3>
              <b className="font-display font-[800] text-[28px] leading-none tracking-[-0.03em] tabular-nums text-ink">{n(u.used)}</b>
            </div>
            {arcs.length > 0 && (
              <ul className="grid text-[13.5px]" aria-label="Spent this month, by kind" onPointerLeave={() => setOn(null)}>
                {arcs.map((a) => (
                  <li key={a.kind} onPointerEnter={() => setOn(a.kind)} data-on={a.kind === on || undefined}
                    className="credit-row flex items-center gap-3 rounded-[10px] px-2.5 py-2.5 border-b border-line last:border-b-0">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: hue(a) }} />
                    <span className="flex-1 min-w-0 truncate">{a.label}</span><b className="tabular-nums">{n(a.n)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {costs.length > 0 && (
            <div className="flex-1 flex flex-col gap-1.5 pt-5 border-t border-line min-h-0">
              <h3 className="text-[12.5px] font-semibold text-ink-3">What each costs</h3>
              <ul className="flex-1 grid text-[13.5px]" style={{ gridAutoRows: "minmax(34px, 1fr)" }}>
                {costs.map((p) => (
                  <li key={p.kind} className="flex items-center justify-between gap-3 border-b border-line last:border-b-0 min-w-0">
                    <span className="text-ink truncate">{p.words}</span>
                    <b className="shrink-0 inline-flex items-center justify-center min-w-9 h-6 px-2 rounded-full bg-sunk text-[12.5px] tabular-nums text-ink">{p.credits}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
