"use client";
// The canvas's pinned head (user feedback 2026-11-08): the plan's title and state, cost as the lead figure with how much is priced, jobs and
// time beside it, and what to do next (2026-11-25: each figure with its word, no colour coding). The thread keeps the plain BoardSummary strip.
// The client call of 2026-11-26 (07:56 to 08:07: "this open project needs to get put on the right hand side and the title needs to be at the
// top and the tags need to be here. A few more bits of information as well"): the title at the top with Open project on its right, then the
// plan's tags (what Pantara AI can do, what is optional, its field), then its key figures (jobs, the total and how rough it is, the time).
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { BoardData } from "@/core/agent/turns";
import type { HeadTags } from "./headTags";
import { fmt } from "@/core/money";
import { CountUp } from "@/ui/CountUp";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";

export type { HeadTags };
export type HeadData = Pick<BoardData, "objective" | "state" | "posted" | "total" | "ready" | "cost" | "costSplit" | "weeks" | "roughWeeks" | "unpriced" | "phases" | "budget" | "credits"> & { /** the weeks with every row on the market, when Pantara AI shortens the plan (BoardData.marketWeeks) */ marketWeeks?: number } & { /** the project the plan opened, linked from its head (call 2026-11-04) */ project?: { code: string } | null; /** the plan's board, where a price is set and the plan posted */ boardHref: string;
  tags?: HeadTags; /** some of the total is Pantara's estimate, not settled work or the member's own price */ roughCost?: boolean };

const label = "text-[12px] font-semibold";
const pill = "inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";

const KEY = "pantara:canvas-head-open";
let mem = false; // storage off: the choice lasts this page
const read = () => { try { const v = localStorage.getItem(KEY); return v === null ? mem : v === "1"; } catch { return mem; } };
const listen = (cb: () => void) => { window.addEventListener(KEY, cb); window.addEventListener("storage", cb); return () => { window.removeEventListener(KEY, cb); window.removeEventListener("storage", cb); }; };

/** What the total is: so far while jobs are unpriced, rough while some of it is an estimate. */
export const totalWord = (b: Pick<HeadData, "unpriced" | "roughCost">) => (b.unpriced.length ? "so far" : b.roughCost ? "rough total" : "total");

/** A one-line pinned strip by default so the map stays in view (user feedback 2026-11-08); opened, the full figures sit under it, unpinned. */
export function CanvasHead({ b, actions }: { b: HeadData; /** the way on, at the right of the title: Open project, Edit on the board */ actions?: React.ReactNode }) {
  const open = useSyncExternalStore(listen, read, () => false);
  const flip = () => { mem = !open; try { localStorage.setItem(KEY, mem ? "1" : "0"); } catch { /* storage off */ } window.dispatchEvent(new Event(KEY)); };
  const state = stateOf(b);
  return (
    <>
      <div className="canvas-head sticky -top-5 z-10 -mx-5 px-5 -mt-3 pt-4 pb-2 border-b border-line bg-paper lg:bg-[color-mix(in_srgb,var(--color-sunk)_40%,var(--color-paper))] grid gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display font-[800] tracking-[-0.025em] text-[24px] leading-[1.12] [text-wrap:balance] break-words min-w-0">{b.objective}</h2>{/* the whole title, never cut (user 2026-11-26: "title should be expanded") */}
          {actions && <div className="shrink-0 grid justify-items-end gap-1.5">{actions}</div>}
        </div>
        {b.tags && <Tags t={b.tags} />}
        {/* the key figures, each with its word, and a Details button that says what it opens (user 2026-11-25: "not clear"); no colour coding */}
        <button type="button" aria-expanded={open} aria-controls="canvas-head-more" onClick={flip}
          className="group/head w-full flex items-center justify-between gap-3 text-left rounded-[12px] -mx-1.5 px-1.5 py-1 focus-visible:outline-2 focus-visible:outline-ink">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0 text-[12.5px] text-ink-3 tabular-nums">
            <span className={`rounded-full h-6 px-2.5 inline-flex items-center text-[11.5px] font-semibold whitespace-nowrap ${state.c}`}>{state.t}</span>
            <span className="whitespace-nowrap"><b className="text-[14px] font-semibold text-ink">{b.total}</b> job{b.total === 1 ? "" : "s"}</span>
            <span className="whitespace-nowrap" title={b.costSplit}><b className="text-[14px] font-semibold text-ink">{b.cost || (b.credits ? `${b.credits} credits` : "No price yet")}</b>{b.cost && ` ${totalWord(b)} with fee`}</span>
            {b.weeks && <span className="whitespace-nowrap"><b className="text-[14px] font-semibold text-ink">{b.weeks} wk</b>{b.roughWeeks ? " rough" : ""}{saved(b) && `, ${b.marketWeeks} wk without Pantara AI`}</span>}
            {b.unpriced.length > 0 && <span className="rounded-full bg-delivered-room text-delivered-deep h-6 px-2.5 inline-flex items-center text-[11.5px] font-semibold whitespace-nowrap">{b.unpriced.length} unpriced</span>}
            {b.budget && <span className="whitespace-nowrap"><Budget b={b} short /></span>}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 h-7 pl-3 pr-2 rounded-full bg-sunk text-[12px] font-semibold text-ink-2 transition-colors group-hover/head:bg-line group-hover/head:text-ink">
            {open ? "Less" : "Details"}<Icon name="chevron" size={12} className={`transition-transform motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`} />
          </span>
        </button>
      </div>
      {open && <div id="canvas-head-more" className="arrive -mt-2" style={{ "--rise": "4px" } as React.CSSProperties}><HeadMore b={b} /></div>}
    </>
  );
}

/** The tags beside the title (client call 2026-11-26, 07:18: "just like you have a tag that says Pantara AI can do it, you can have a tag that
 *  says optional"): the same looks the bricks wear, a count in each; none is drawn at nought. */
export function Tags({ t }: { t: HeadTags }) {
  if (!t.ai && !t.optional && !t.field) return null;
  return (
    <ul aria-label="This plan" className="flex flex-wrap gap-1.5">
      {t.ai > 0 && <li className={`${pill} bg-brand-soft text-brand-ink`}><Mark size={12} />Pantara AI can do {t.ai}</li>}
      {t.optional > 0 && <li className={`${pill} bg-sunk text-ink-2`} title="Good to have, not needed for the goal now">Optional {t.optional}</li>}
      {t.field && <li className={`${pill} border border-line text-ink-2`} title={t.fields > 1 ? `Mostly ${t.field.name}, ${t.fields} fields in all` : undefined}>
        <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: t.field.solid }} />{t.field.name}{t.fields > 1 && <span className="text-ink-3">+{t.fields - 1}</span>}
      </li>}
    </ul>
  );
}

const stateOf = (b: HeadData) => b.state === "posted" ? { t: "Posted", c: "bg-verified-room text-verified-deep" } : b.posted ? { t: `${b.posted} of ${b.total} posted`, c: "bg-delivered-room text-delivered-deep" } : { t: "Not posted", c: "bg-sunk text-ink-2" };

function Budget({ b, short }: { b: HeadData; short?: boolean }) {
  if (!b.budget) return null;
  const cap = fmt(BigInt(b.budget.minor), b.budget.currency), total = fmt(BigInt(b.budget.totalMinor), b.budget.currency);
  if (b.budget.apart) return <span className="text-ink-2">{short ? `${cap} budget, not compared` : `Budget ${cap} · work priced in ${b.budget.apart}, not compared`}</span>;
  if (b.budget.over) return <span className="text-disputed-deep font-semibold">{short ? `over your ${cap} budget` : `Totals ${total} · over your ${cap} budget`}</span>;
  if (b.budget.unpriced > 0) return <span className="text-delivered-deep">{short ? `${total} so far` : `${total} so far · ${b.budget.unpriced} job${b.budget.unpriced === 1 ? "" : "s"} unpriced`}</span>;
  return <span className="text-verified-deep">{short ? `within ${cap}` : `Within your ${cap} budget`}</span>;
}

/** Opened under the strip (user 2026-11-25: "colour coding is not required; show job and time properly"): the jobs and the time as two plain
 *  tiles with what each figure means, and the one move when jobs are unpriced. The title, state and cost are the strip's, so not said again. */
const saved = (b: HeadData) => !!b.weeks && !!b.marketWeeks && b.marketWeeks > b.weeks;

function HeadMore({ b }: { b: HeadData }) {
  const tile = "bg-surface px-4 py-3.5 grid gap-1.5 content-start min-w-0";
  return (
    <div className="grid gap-3">
      <dl className="grid grid-cols-3 gap-px rounded-[16px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] tabular-nums">
        <div className={tile}>
          <dt className={`${label} text-ink-3`}>Price</dt>
          <dd className="font-display font-[800] text-[26px] leading-none text-ink break-words">{b.cost || "None yet"}</dd>
          {b.costSplit && <dd className="text-[12px] text-ink-3 break-words">{b.costSplit}</dd>}
          <dd className="text-[12.5px] text-ink-2">{b.unpriced.length ? `${b.unpriced.length} job${b.unpriced.length === 1 ? "" : "s"} unpriced` : b.cost ? (b.roughCost ? "Every job priced, some by estimate" : "Every job priced") : "Price the jobs"}</dd>
        </div>
        <div className={tile}>
          <dt className={`${label} text-ink-3`}>Jobs</dt>
          <dd className="font-display font-[800] text-[26px] leading-none text-ink"><CountUp to={b.total} /></dd>
          <dd className="text-[12.5px] text-ink-2">{b.ready ? `${b.ready} can start now` : "Each waits on another"}{b.posted ? ` · ${b.posted} posted` : ""}</dd>
        </div>
        <div className={tile}>
          <dt className={`${label} text-ink-3`}>Time</dt>
          <dd className="flex items-baseline gap-1.5"><span className="font-display font-[800] text-[26px] leading-none text-ink">{b.weeks ? <CountUp to={b.weeks} /> : "Not known"}</span>{b.weeks && <span className="text-[13px] font-semibold text-ink-2">weeks</span>}</dd>
          <dd className="text-[12.5px] text-ink-2">{b.weeks ? `${saved(b) ? `${b.marketWeeks} weeks without Pantara AI. ` : ""}End to end${b.roughWeeks ? ", a rough estimate" : ""}` : "Not known until the jobs have times"}</dd>
        </div>
      </dl>
      {b.unpriced.length > 0 && (
        <Link href={`${b.boardHref}#job-${b.unpriced[0]}`} className="justify-self-start btn-depth btn-dark inline-flex items-center gap-2 h-9 pl-4 pr-1.5 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          Price the rest <span className="min-w-6 h-6 px-1.5 grid place-items-center rounded-full bg-paper text-ink text-[11.5px] font-bold tabular-nums">{b.unpriced.length}</span>
        </Link>
      )}
    </div>
  );
}
