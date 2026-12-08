"use client";
// A brand's runs through time (2026-12-08 restyle): the runs as a side list, the figures run by run as a chart (spec §27), what moved since
// the last run on the same prompts (spec §6.3), and what was changed and what moved after it (spec §25). Figures and chips; the verdict
// sentences the queries write sit behind an "i".
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";
import { Reveal } from "@/ui/motion";
import type { RunDiff } from "../ai-queries";
import { CARD, CHIP, COUNT, H2, Info, ROWS, ROW_LI, SIDE, SIDE_H, TONE_CHIP, day, pct, plural } from "./ai-ui";
import { STATE } from "./ai-types";

type RunRow = { id: string; state: string; created_at: Date; asks: number | null; answered: number | null; failed: number | null; credits_quoted: number };
const STATE_CHIP: Record<string, string> = { done: TONE_CHIP.good, partial: TONE_CHIP.warn, failed: TONE_CHIP.bad, queued: TONE_CHIP.plain, running: TONE_CHIP.brand };

/** Every run of the brand, the one being read marked, with the way to a new one. */
export function AiRuns({ runs, at, newHref }: { runs: RunRow[]; at: string | null; /** where a new run is started */ newHref?: string }) {
  return (
    <section aria-labelledby="ai-runs-h" className={SIDE}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="ai-runs-h" className={SIDE_H}>Runs <span className={COUNT}>{runs.length}</span></h2>
        {newHref && <ButtonLink href={newHref} tone="line" size="sm">New run</ButtonLink>}
      </div>
      {runs.length === 0 ? <p className="text-[13.5px] text-ink-2">No runs yet</p> : (
        <nav aria-label="Runs"><ul className="grid -mx-2">
          {runs.map((r) => (
            <li key={r.id}>
              <Link href={`/seo/ai?run=${r.id}`} aria-current={r.id === at ? "page" : undefined} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-2 py-2 min-w-0 transition-colors motion-reduce:transition-none ${r.id === at ? "ai-on" : "hover:bg-sunk"}`}>
                <span className="grid min-w-0"><span className="text-[14px] font-semibold text-ink">{day(r.created_at)}</span><span className="text-[12.5px] text-ink-2 tabular-nums">{r.answered ?? 0} of {r.asks ?? 0} answered</span></span>
                <span className={`${CHIP} ${STATE_CHIP[r.state] ?? TONE_CHIP.plain}`}>{STATE[r.state] ?? r.state}</span>
              </Link>
            </li>
          ))}
        </ul></nav>
      )}
    </section>
  );
}

const SEG = "inline-flex items-center h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
const segOn = (on: boolean) => `${SEG} ${on ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`;
/** A line's key in the legend: a short stroke as the chart draws it. */
const Key = ({ color, dash, w = 2.5 }: { color: string; dash?: string; w?: number }) => <svg aria-hidden width="18" height="6" className="shrink-0"><line x1="0" x2="18" y1="3" y2="3" stroke={color} strokeWidth={w} strokeDasharray={dash} /></svg>;

/** The figures run by run (spec §27): named and recommended as lines, a mark where the setup changed. "Same prompts" keeps one cohort. */
export function Trend({ points, projectId, cohort, latestCohort }: { points: { id: string; at: Date | string; visibility: number | null; recommendation: number | null; changed: string[]; n: number }[]; projectId: string; cohort: string | null; latestCohort: string | null }) {
  if (points.length < 2) return null;
  const W = 640, H = 170, P = 26;
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - P - v * (H - 2 * P);
  const line = (k: "visibility" | "recommendation") => points.map((p, i) => (p[k] === null ? null : `${x(i)},${y(p[k]!)}`)).filter(Boolean).join(" ");
  const changed = points.some((p) => p.changed.length);
  return (
    <section aria-labelledby="ai-trend" className="grid gap-3.5 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 id="ai-trend" className={H2}>Over time <span className={COUNT}>{points.length}</span></h2>
        {latestCohort && (
          <nav aria-label="Which runs" className="flex gap-1 rounded-full bg-sunk p-1">
            <Link href={`/seo/ai?p=${projectId}`} aria-current={!cohort ? "page" : undefined} className={segOn(!cohort)}>Every run</Link>
            <Link href={`/seo/ai?p=${projectId}&cohort=${latestCohort}`} aria-current={cohort ? "page" : undefined} className={segOn(!!cohort)}>Same prompts</Link>
          </nav>
        )}
      </div>
      <div className={`${CARD} grid gap-3 p-4 md:p-5`}>
        {/* once seen (ui/motion Reveal replay): the named line traces, each run's mark lands on it in turn, the recommended line fades in */}
        <Reveal replay><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Named in answers over ${points.length} runs`} className="w-full h-auto block">
          {[0, 0.5, 1].map((g) => <g key={g}><line x1={P} x2={W - P} y1={y(g)} y2={y(g)} stroke="var(--color-line)" /><text x={0} y={y(g) + 4} fontSize="10" fill="var(--color-ink-3)">{Math.round(g * 100)}%</text></g>)}
          {points.map((p, i) => p.changed.length > 0 && <line key={`c${p.id}`} x1={x(i)} x2={x(i)} y1={P - 8} y2={H - P} stroke="var(--color-disputed)" strokeDasharray="2 3" />)}
          <polyline className="fade-in" style={{ "--i": 2 } as React.CSSProperties} points={line("recommendation")} fill="none" stroke="var(--color-ink-3)" strokeWidth="2" strokeDasharray="4 3" />
          <polyline className="ai-trace" pathLength={1} points={line("visibility")} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => p.visibility !== null && <circle key={p.id} className="pop" style={{ "--i": 4 + Math.round((i / Math.max(1, points.length - 1)) * 10) } as React.CSSProperties} cx={x(i)} cy={y(p.visibility)} r="4" fill="var(--color-surface)" stroke="var(--color-brand)" strokeWidth="2"><title>{`${new Date(p.at).toLocaleDateString("en-GB")}: ${pct(p.visibility)} of ${p.n}${p.changed.length ? ` · ${p.changed.join(", ")}` : ""}`}</title></circle>)}
        </svg></Reveal>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-ink-2">
          <span className="inline-flex items-center gap-2"><Key color="var(--color-brand)" />Named</span>
          <span className="inline-flex items-center gap-2"><Key color="var(--color-ink-3)" dash="4 3" w={2} />Recommended</span>
          {changed && <span className="inline-flex items-center gap-2"><Key color="var(--color-disputed)" dash="2 3" w={1.5} />Setup changed<Info about="setup changed">The prompts, the classifier or the engines changed there, so the runs either side may not compare.</Info></span>}
        </div>
      </div>
    </section>
  );
}

type Exp = { id: string; title: string; prompts: string[]; implemented: Date | string; comparison: { baseline: { n: number; named: number | null; recommended: number | null; ownCited: number | null }; after: { run: string; at: Date | string; n: number; named: number | null; recommended: number | null; ownCited: number | null; delta: number | null; words: string; caveats: string[] }[] } | null };
const moved = (b: number | null, n: number | null) => (n !== null && b !== null && n - b >= 0.05 ? "text-verified-deep" : n !== null && b !== null && b - n >= 0.05 ? "text-disputed-deep" : "text-ink");

/** What was done and what moved after it (spec §25): each change's baseline against the runs since, on the prompts it aims at. */
export function Experiments({ list }: { list: Exp[] }) {
  if (!list.length) return null;
  return (
    <section id="ai-experiments" aria-labelledby="ai-exp-h" className="grid gap-3.5 scroll-mt-24 min-w-0">
      <h2 id="ai-exp-h" className={H2}>What you changed <span className={COUNT}>{list.length}</span></h2>
      <ul className={ROWS}>{list.map((e) => (
        <li key={e.id} className={`${ROW_LI} grid gap-3 px-4 md:px-5 py-4`}>
          <div className="flex items-start justify-between gap-3">
            <b className="text-[14.5px] font-semibold text-ink min-w-0">{e.title}</b>
            <span className={`${CHIP} ${TONE_CHIP.plain} shrink-0`}>Done {day(e.implemented)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className={`${CHIP} ${TONE_CHIP.plain}`}>{e.prompts.length ? `On ${plural(e.prompts.length, "prompt")}` : "Every prompt"}</span>
            {e.comparison && <span className={`${CHIP} ${TONE_CHIP.plain} tabular-nums`}>Before: named {pct(e.comparison.baseline.named)} of {e.comparison.baseline.n}</span>}
            {(!e.comparison || !e.comparison.after.length) && <span className={`${CHIP} ${TONE_CHIP.warn}`}>No run since</span>}
          </div>
          {e.comparison?.after.map((a) => (
            <div key={a.run} className="rounded-[14px] bg-sunk p-3 grid gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Link href={`/seo/ai?run=${a.run}`} className="text-[13.5px] font-semibold text-ink underline-offset-2 hover:underline">{day(a.at)}</Link>
                <span className="text-[12.5px] text-ink-3 tabular-nums">{plural(a.n, "answer")}</span>
                {a.words && <Info about="this comparison">{a.words}</Info>}
                {a.caveats.map((c) => <span key={c} className={`${CHIP} ${TONE_CHIP.bad}`}>{c}</span>)}
              </div>
              <ul className="grid grid-cols-3 gap-2">
                {([["Named", e.comparison!.baseline.named, a.named], ["Recommended", e.comparison!.baseline.recommended, a.recommended], ["Own site cited", e.comparison!.baseline.ownCited, a.ownCited]] as const).map(([l, b, n]) => (
                  <li key={l} className="grid gap-0.5 min-w-0">
                    <span className="text-[12px] text-ink-2 truncate">{l}</span>
                    <span className="text-[13px] tabular-nums text-ink-3">{pct(b)} → <b className={`font-display font-[800] text-[16px] tracking-[-0.02em] ${moved(b, n)}`}>{pct(n)}</b></span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </li>
      ))}</ul>
    </section>
  );
}

/** What changed since the last run on these prompts (spec §6.3): the move and whether it is past the usual swing, the prompts that flipped
 *  by engine, rivals named more, sites cited now and not before. */
export function SinceLast({ d }: { d: RunDiff }) {
  const nothing = !d.flips.length && !d.rivalsUp.length && !d.newSites.length && !d.goneSites.length;
  const up = (d.moved ?? 0) >= 0;
  const sub = "text-[12.5px] font-semibold text-ink-3";
  return (
    <section aria-labelledby="ai-since" className="grid gap-3.5 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 id="ai-since" className={H2}>Since the last run</h2>
        <ButtonLink href={`/seo/ai?run=${d.previous.id}`} tone="line" size="sm">{day(d.previous.at)}</ButtonLink>
      </div>
      <div className={`${CARD} overflow-hidden grid`}>
        {d.moved !== null && (
          <div className="flex items-center gap-x-4 gap-y-2 flex-wrap px-4 md:px-5 py-4 border-b border-line last:border-0">
            <span className="grid gap-1">
              <b className={`font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums ${d.moved === 0 ? "text-ink" : up ? "text-verified-deep" : "text-disputed-deep"}`}>{d.moved > 0 ? "+" : d.moved < 0 ? "-" : ""}{Math.abs(Math.round(d.moved * 100))} pts</b>
              <span className="text-[12.5px] text-ink-2">Named in answers</span>
            </span>
            <span className={`${CHIP} ${d.beyond ? (up ? TONE_CHIP.good : TONE_CHIP.bad) : TONE_CHIP.plain}`}>{d.beyond ? "Past the usual swing" : "Within the usual swing"}</span>
            {d.volatility !== null && <Info about="the usual swing">Runs on the same prompts usually move about {Math.round(d.volatility * 100)}% between them.</Info>}
          </div>
        )}
        {nothing && <p className="px-4 md:px-5 py-4 text-[14px] text-ink-2">No change</p>}
        {d.flips.length > 0 && (
          <div className="grid gap-2 px-4 md:px-5 py-4 border-b border-line last:border-0">
            <h3 className={sub}>Prompts that changed <span className="tabular-nums">{d.flips.length}</span></h3>
            <ul className="grid gap-2">{d.flips.map((f) => (
              <li key={`${f.prompt}-${f.surface}`} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-2.5 text-[13.5px]">
                <span className={`${CHIP} ${f.now ? TONE_CHIP.good : TONE_CHIP.bad}`}>{f.now ? "Now named" : "No longer named"}</span>
                <span className="min-w-0 text-ink">{f.prompt} <span className="text-[12.5px] text-ink-3">{f.surface}</span></span>
              </li>
            ))}</ul>
          </div>
        )}
        {d.rivalsUp.length > 0 && (
          <div className="grid gap-2 px-4 md:px-5 py-4 border-b border-line last:border-0">
            <h3 className={sub}>Rivals named more</h3>
            <ul className="grid gap-1.5">{d.rivalsUp.map((r) => <li key={r.name} className="flex items-baseline justify-between gap-3 text-[13.5px]"><span className="font-semibold text-ink truncate">{r.name}</span><span className="tabular-nums text-ink-3">{pct(r.before)} → <b className="font-semibold text-disputed-deep">{pct(r.after)}</b></span></li>)}</ul>
          </div>
        )}
        {(d.newSites.length > 0 || d.goneSites.length > 0) && (
          <div className="grid gap-3 sm:grid-cols-2 px-4 md:px-5 py-4">
            {d.newSites.length > 0 && <div className="grid gap-2 content-start"><h3 className={sub}>Cited now</h3><ul className="flex flex-wrap gap-1.5">{d.newSites.map((s) => <li key={s} className={`${CHIP} ${TONE_CHIP.good}`}>{s}</li>)}</ul></div>}
            {d.goneSites.length > 0 && <div className="grid gap-2 content-start"><h3 className={sub}>No longer cited</h3><ul className="flex flex-wrap gap-1.5">{d.goneSites.map((s) => <li key={s} className={`${CHIP} ${TONE_CHIP.plain}`}>{s}</li>)}</ul></div>}
          </div>
        )}
      </div>
    </section>
  );
}
