"use client";
// The canvas's pinned head (user feedback 2026-11-08): the plan's title and state, cost as the lead figure with how much is priced, jobs and
// time beside it, the phases in their own hues, and what to do next. The thread keeps the plain BoardSummary strip.
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { BoardData } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { CountUp } from "@/ui/CountUp";
import { Icon } from "@/ui/icons";

export type HeadData = Pick<BoardData, "objective" | "state" | "posted" | "total" | "ready" | "cost" | "weeks" | "roughWeeks" | "unpriced" | "phases" | "budget"> & { dots: { seq: number; solid: string; capital: boolean }[]; /** the project the plan opened, linked from its head (call 2026-11-04) */ project?: { code: string } | null; /** the plan's board, where a price is set and the plan posted */ boardHref: string };

// one hue per phase, each 3:1 or more on white (WCAG 1.4.11)
const PHASE_HUE: Record<string, string> = { ground: "var(--color-open)", build: "var(--color-d-pr)", verify: "var(--color-verified-deep)", ship: "var(--color-brand-hi)" };
const label = "text-[10.5px] uppercase tracking-[0.14em] font-semibold";

const KEY = "pantara:canvas-head-open";
let mem = false; // storage off: the choice lasts this page
const read = () => { try { const v = localStorage.getItem(KEY); return v === null ? mem : v === "1"; } catch { return mem; } };
const listen = (cb: () => void) => { window.addEventListener(KEY, cb); window.addEventListener("storage", cb); return () => { window.removeEventListener(KEY, cb); window.removeEventListener("storage", cb); }; };

/** A one-line pinned strip by default so the map stays in view (user feedback 2026-11-08); opened, the full figures sit under it, unpinned. */
export function CanvasHead({ b }: { b: HeadData }) {
  const open = useSyncExternalStore(listen, read, () => false);
  const flip = () => { mem = !open; try { localStorage.setItem(KEY, mem ? "1" : "0"); } catch { /* storage off */ } window.dispatchEvent(new Event(KEY)); };
  const phases = b.phases.filter((p) => p.n > 0);
  const tone = b.budget ? (b.budget.over ? "var(--color-disputed)" : b.budget.unpriced > 0 ? "var(--color-delivered)" : "var(--color-verified)") : null;
  const state = stateOf(b);
  return (
    <>
      <div className="canvas-head sticky -top-5 z-10 -mx-5 px-5 -mt-3 pt-4 pb-2 border-b border-line bg-paper lg:bg-[color-mix(in_srgb,var(--color-sunk)_40%,var(--color-paper))]">
        <button type="button" aria-expanded={open} aria-controls="canvas-head-more" onClick={flip}
          className="w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-1 text-left rounded-[12px] -mx-1.5 px-1.5 py-1 hover:bg-sunk/60 focus-visible:outline-2 focus-visible:outline-ink">
          <span className={`mt-0.5 rounded-full h-5 px-2 inline-flex items-center text-[11px] font-semibold whitespace-nowrap ${state.c}`}>{state.t}</span>
          <b title={b.objective} className="font-display font-[800] tracking-[-0.025em] text-[19px] leading-[1.15] line-clamp-2 break-words">{b.objective}</b>{/* bigger, and pinned with the strip as the plan scrolls (user 2026-11-24) */}
          <span aria-hidden className={`grid place-items-center size-6 rounded-full text-ink-3 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><Icon name="chevron" size={14} /></span>
          <span className="col-span-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-2 tabular-nums">
            <b className="font-semibold text-ink">{b.cost || "no price yet"}</b><span aria-hidden>·</span><span>{b.total} job{b.total === 1 ? "" : "s"}</span>
            {b.weeks && <><span aria-hidden>·</span><span>{b.weeks} wk{b.roughWeeks ? " (rough)" : ""}</span></>}
            {b.unpriced.length > 0 && <span className="rounded-full bg-delivered-room text-delivered-deep h-[18px] px-1.5 inline-flex items-center text-[10.5px] font-semibold">{b.unpriced.length} unpriced</span>}
            {tone && <span className="inline-flex items-center gap-1"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: tone }} /><Budget b={b} short /></span>}
          </span>
        </button>
        {phases.length > 0 && <span aria-hidden className="mt-1.5 flex h-1 gap-0.5 rounded-full overflow-hidden">{phases.map((p) => <span key={p.phase} className="head-seg" style={{ flexGrow: p.n, background: PHASE_HUE[p.phase] }} />)}</span>}
      </div>
      {open && <div id="canvas-head-more" className="arrive -mt-2" style={{ "--rise": "4px" } as React.CSSProperties}><HeadMore b={b} /></div>}
    </>
  );
}

const stateOf = (b: HeadData) => b.state === "posted" ? { t: "Posted", c: "bg-verified-room text-verified-deep" } : b.posted ? { t: `${b.posted} of ${b.total} posted`, c: "bg-delivered-room text-delivered-deep" } : { t: "Not posted", c: "bg-sunk text-ink-2" };

function Budget({ b, short }: { b: HeadData; short?: boolean }) {
  if (!b.budget) return null;
  const cap = fmt(BigInt(b.budget.minor), b.budget.currency), total = fmt(BigInt(b.budget.totalMinor), b.budget.currency);
  if (b.budget.over) return <span className="text-disputed-deep font-semibold">{short ? `over your ${cap} budget` : `Totals ${total} · over your ${cap} budget`}</span>;
  if (b.budget.unpriced > 0) return <span className="text-delivered-deep">{short ? `${total} so far` : `${total} so far · ${b.budget.unpriced} job${b.budget.unpriced === 1 ? "" : "s"} unpriced`}</span>;
  return <span className="text-verified-deep">{short ? `within ${cap}` : `Within your ${cap} budget`}</span>;
}

function HeadMore({ b }: { b: HeadData }) {
  const [more, setMore] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const work = b.dots.filter((d) => !d.capital).length;
  const priced = Math.max(0, work - b.unpriced.length);
  const state = stateOf(b);
  const long = b.objective.length > 90;
  const phases = b.phases.filter((p) => p.n > 0);
  return (
    <div className="grid gap-3">
      <header className="grid gap-1">
        <span className="flex items-center gap-2"><span className={`${label} text-ink-3`}>The plan</span>{b.project && <Link href={`/projects/${b.project.code}`} className="rounded-full h-5 px-2 inline-flex items-center text-[11px] font-semibold bg-sunk text-ink-2 hover:bg-line">Project <span className="font-mono ml-1">{b.project.code}</span></Link>}<span className={`rounded-full h-5 px-2 inline-flex items-center text-[11px] font-semibold ${state.c}`}>{state.t}</span></span>
        <h2 title={b.objective} className={`font-display font-[750] tracking-[-0.025em] text-[20px] leading-[1.15] break-words ${more ? "" : "line-clamp-2"}`}>{b.objective}</h2>
        {long && <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="justify-self-start text-[12px] font-semibold text-ink-3 hover:text-ink underline-offset-2 hover:underline">{more ? "Less" : "More"}</button>}
      </header>

      <dl className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="col-span-2 rounded-[16px] px-3.5 py-3 grid gap-1.5 bg-[color-mix(in_srgb,var(--color-brand-soft)_70%,var(--color-surface))] border border-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-line))]">
          <dt className={`${label} text-brand-ink`}>Cost</dt>
          <dd className="flex items-baseline gap-2 min-w-0">
            <span className="font-display font-[800] text-[28px] leading-none tracking-[-0.03em] truncate">{b.cost || "—"}</span>
            {b.unpriced.length > 0 && b.cost && <span className="rounded-full bg-delivered-room text-delivered-deep h-5 px-2 inline-flex items-center text-[11px] font-semibold whitespace-nowrap">so far · {b.unpriced.length} unpriced</span>}
          </dd>
          {work > 0 && (
            <dd className="grid gap-1">
              <span aria-hidden className="h-1.5 rounded-full bg-[color:var(--tint-brand)] overflow-hidden"><span className="head-fill block h-full rounded-full bg-brand" style={{ transform: `scaleX(${priced / work})` }} /></span>
              <span className="text-[11.5px] text-ink-2">{priced === work ? "every job priced" : `${priced} of ${work} priced`}</span>
            </dd>
          )}
          {b.budget && <dd className="text-[12px] font-semibold"><Budget b={b} /></dd>}
        </div>
        <div className="rounded-[16px] px-3.5 py-3 grid gap-1.5 content-start bg-surface border border-line">
          <dt className={`${label} text-ink-3`}>Jobs</dt>
          <dd className="font-display font-[800] text-[24px] leading-none"><CountUp to={b.total} /></dd>
          <dd aria-hidden className="flex flex-wrap gap-1">{b.dots.slice(0, 16).map((d) => <span key={d.seq} className={`size-2 ${d.capital ? "rotate-45 rounded-[1px]" : "rounded-full"}`} style={{ background: d.solid }} />)}</dd>
          <dd>{b.ready ? <span className="rounded-full bg-verified-room text-verified-deep h-5 px-2 inline-flex items-center text-[11px] font-semibold">{b.ready} can start now</span> : <span className="text-[11.5px] text-ink-3">all wait on another</span>}</dd>
        </div>
        <div className="rounded-[16px] px-3.5 py-3 grid gap-1.5 content-start bg-[color-mix(in_srgb,var(--color-open-room)_70%,var(--color-surface))] border border-line">
          <dt className={`${label} text-open-deep`}>Time</dt>
          <dd className="flex items-baseline gap-1.5"><span className="font-display font-[800] text-[24px] leading-none">{b.weeks ? <CountUp to={b.weeks} /> : "—"}</span>{b.weeks && <span className="text-[13px] font-semibold text-ink-2">wk</span>}</dd>
          <dd className="flex items-center gap-1.5 text-[11.5px] text-ink-2">{b.weeks ? <>end to end{b.roughWeeks && <span className="rounded-full bg-surface text-open-deep h-5 px-2 inline-flex items-center text-[11px] font-semibold">rough</span>}</> : "not known yet"}</dd>
        </div>
      </dl>

      {phases.length > 0 && (
        <div role="group" aria-label="Jobs by phase" className="grid gap-1.5" onMouseLeave={() => setHot(null)}>
          <div className="flex h-2.5 gap-1">
            {phases.map((p) => (
              <span key={p.phase} tabIndex={0} aria-label={`${p.phase}: ${p.n} job${p.n === 1 ? "" : "s"}`} onMouseEnter={() => setHot(p.phase)} onFocus={() => setHot(p.phase)} onBlur={() => setHot(null)}
                className={`head-seg rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 transition-opacity motion-reduce:transition-none ${hot && hot !== p.phase ? "opacity-35" : ""}`} style={{ flexGrow: p.n, background: PHASE_HUE[p.phase] ?? "var(--color-mute)" }} />
            ))}
          </div>
          <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px]">
            {phases.map((p) => <span key={p.phase} className={`inline-flex items-center gap-1.5 capitalize transition-opacity motion-reduce:transition-none ${hot && hot !== p.phase ? "opacity-40" : ""} ${hot === p.phase ? "text-ink font-semibold" : "text-ink-2"}`}><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: PHASE_HUE[p.phase] }} />{p.phase} <b className="font-semibold text-ink tabular-nums">{p.n}</b></span>)}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {b.unpriced.length > 0 && (
          <Link href={`${b.boardHref}#job-${b.unpriced[0]}`} className="btn-depth btn-dark inline-flex items-center gap-2 h-8 pl-3.5 pr-1.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            Price the rest <span className="min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-delivered text-[#1b1420] text-[11px] font-bold tabular-nums">{b.unpriced.length}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
