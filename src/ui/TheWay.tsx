"use client";
// The prototype's way (legacy/src/components/TheWay.tsx): one job, scrolled through its states. The reader's scroll moves the job along a
// route and paints the route behind it; the line under the heading says the state it is in. Without the prototype's motion library: one
// scroll listener, one frame at a time. At rest the route is whole and every station legible; reduced motion is served the same, unpinned.
import { useEffect, useMemo, useRef, useState } from "react";

export type Station = { id: string; label: string; hue: string; ink: string; line: string };

const PATH = "M 40 250 C 190 250 170 70 330 70 C 490 70 470 250 630 250 C 760 250 780 96 900 96 C 950 96 975 120 990 140";
// on a phone the route turns ninety degrees, so the five labels are not squeezed into a hundred pixels of height
const PATH_NARROW = "M 60 30 C 60 130 210 150 210 250 C 210 350 60 370 60 470 C 60 570 210 590 210 690 C 210 750 170 770 140 790";
// the share of the stage's scroll over which the job travels: a little still at each end
const FROM = 0.04, TO = 0.92;

function Route({ d, viewBox, stations, at, t, className, labelSide }: { d: string; viewBox: string; stations: Station[]; at: number; t: number; className: string; labelSide: "alternate" | "right" }) {
  // the drawn path, held once mounted: getPointAtLength is the only honest way to put a station on a curve
  const [el, setEl] = useState<SVGPathElement | null>(null);
  const geo = useMemo(() => {
    if (!el) return null;
    const len = el.getTotalLength();
    return { len, pts: stations.map((_, i) => { const q = el.getPointAtLength((i / (stations.length - 1)) * len); return { x: q.x, y: q.y }; }) };
  }, [el, stations]);
  const job = geo && el ? el.getPointAtLength(t * geo.len) : null;
  return (
    <svg className={className} viewBox={viewBox} style={{ width: "100%", height: "auto", overflow: "visible" }} role="img" aria-label={`A job travels ${stations.length} states: ${stations.map((x) => x.label).join(", ")}.`}>
      {/* the route, always drawn: complete before anything scrolls */}
      <path ref={setEl} d={d} fill="none" stroke="var(--color-line)" strokeWidth={3} strokeLinecap="round" />
      {/* and painted behind the job as the reader scrolls */}
      {geo && <path d={d} fill="none" stroke="var(--color-brand)" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${t * geo.len} ${geo.len}`} />}
      {geo?.pts.map((q, i) => (
        <g key={stations[i]!.id}>
          <circle cx={q.x} cy={q.y} r={i <= at ? 12 : 7} fill={i <= at ? stations[i]!.hue : "var(--color-paper)"} stroke={i <= at ? stations[i]!.hue : "var(--color-line)"} strokeWidth={3} style={{ transition: "r .3s ease, fill .3s ease, stroke .3s ease" }} />
          <text x={labelSide === "right" ? q.x + 26 : q.x} y={labelSide === "right" ? q.y + 7 : q.y + (i % 2 ? 38 : -26)} textAnchor={labelSide === "right" ? "start" : "middle"}
            style={{ fontFamily: "var(--font-jbmono), monospace", fontSize: 20, fontWeight: 700, fill: i <= at ? "var(--color-ink)" : "var(--color-ink-3)" }}>{stations[i]!.label}</text>
        </g>
      ))}
      {/* the job itself, on the line at every width because it shares the drawing's own units */}
      {job && <rect x={job.x - 11} y={job.y - 11} width={22} height={22} rx={6} fill={at >= stations.length - 2 ? "var(--color-verified)" : "var(--color-brand)"} style={{ transition: "fill .34s ease" }} />}
    </svg>
  );
}

export function TheWay({ stations, after, children }: { stations: Station[]; /** said under every state: how a job can also end */ after: string; /** what follows the stage, in flow */ children?: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    // reduced motion: the stage is not pinned (CSS) and the job is shown arrived
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const read = () => {
      frame = 0;
      if (still) { setT(1); return; }
      const el = stage.current; if (!el) return;
      const r = el.getBoundingClientRect(); const run = r.height - window.innerHeight;
      const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 1;
      setT(Math.min(1, Math.max(0, (p - FROM) / (TO - FROM))));
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    frame = requestAnimationFrame(read);
    if (still) return () => cancelAnimationFrame(frame);
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (frame) cancelAnimationFrame(frame); };
  }, []);
  // a station lights when the job reaches it
  const at = Math.min(stations.length - 1, Math.floor(t * (stations.length - 1) + 1e-6));
  const here = stations[at]!;
  const panel = (
    <div className="grid gap-[clamp(14px,2.2vw,30px)] w-full max-w-[1400px] mx-auto">
      <div className="way-head grid gap-[clamp(18px,3vw,54px)] items-end" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.05fr)" }}>
        <div className="grid gap-2">
          <span className="way-cue text-[11.5px] font-bold tracking-[0.14em] uppercase text-ink-3">Scroll it through</span>
          <h2 className="display max-w-[11ch]" style={{ fontSize: "clamp(26px, 3.6vw, 50px)", lineHeight: 1, wordSpacing: 0 }}>One job, end to end</h2>
        </div>
        {/* real text that changes with the state, not copies hidden; the served page carries the first state's line */}
        <div className="grid gap-1.5 content-end min-h-[104px]" aria-live="polite">
          <span className="hue-ink font-mono text-[13px] font-bold" style={{ "--hue-ink": here.ink } as React.CSSProperties}>{here.label}</span>
          <p className="max-w-[24ch]" style={{ fontSize: "clamp(18px, 2.1vw, 30px)", lineHeight: 1.22, letterSpacing: "-0.015em" }}>{here.line}</p>
          <span className="text-[11.5px] text-ink-3 leading-[1.45]">{after}</span>
        </div>
      </div>
      <div className="relative w-full">
        <Route className="way-wide" d={PATH} viewBox="0 0 1030 300" stations={stations} at={at} t={t} labelSide="alternate" />
        <Route className="way-narrow" d={PATH_NARROW} viewBox="0 0 430 820" stations={stations} at={at} t={t} labelSide="right" />
      </div>
    </div>
  );
  return (
    <section aria-label="One job, end to end">
      {/* the stage is three screens tall and the panel pins inside it; nothing above may clip, or sticky stops sticking */}
      <div ref={stage} className="way-stage"><div className="way-pin">{panel}</div></div>
      {children}
    </section>
  );
}
