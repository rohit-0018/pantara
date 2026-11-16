// The plan's summary rail (client call 2026-11-07, redesign 2026-11-15): what it comes to against the budget, how many jobs are ready to go, the one
// way on, what Pantara AI takes off the plan, and the way back to the conversation. Sticky beside the tabs on a desktop; a compact strip under the hero on a phone.
import Link from "next/link";
import type { BoardData } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { Icon } from "@/ui/icons";
import { CountUp } from "@/ui/CountUp";
import { aiMinutes } from "../board";
import { PostJump } from "./PlanClient";
import "./plan-page.css";

const eyebrow = "text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3";

export function PlanRail({ board, project, studioHref, className = "" }: { board: BoardData; project: { code: string } | null; studioHref: string; className?: string }) {
  const posted = board.state === "posted";
  const open = board.bricks.filter((b) => !b.postedJobId && !b.capital?.locked);
  const ready = open.filter((b) => b.price !== null).length;
  const ai = open.filter((b) => b.ai?.can && b.ai.mode !== "preview");
  const weeksSaved = ai.reduce((a, b) => a + (b.ai?.marketWeeks ?? 0), 0);
  const minutes = ai.reduce((a, b) => a + aiMinutes(b.ai?.mode), 0);
  const bud = board.budget;
  const share = bud && BigInt(bud.minor) > 0n ? Math.min(100, Number((BigInt(bud.totalMinor) * 1000n) / BigInt(bud.minor)) / 10) : 0;
  const split = [...board.bricks.reduce((m, b) => m.set(b.hue.solid, (m.get(b.hue.solid) ?? 0) + 1), new Map<string, number>())];
  return (
    <aside aria-label="Plan summary" className={`pp-rail grid grid-cols-2 gap-x-5 gap-y-4 rounded-[24px] bg-surface p-4 lg:grid-cols-1 lg:gap-5 lg:p-5 ${className}`}>
      <div className="grid gap-1.5 min-w-0 content-start">
        <span className={eyebrow}>This plan comes to</span>
        <b className="font-display font-[800] text-[28px] lg:text-[34px] leading-none tracking-[-0.035em] tabular-nums truncate">{board.cost || "No price yet"}</b>
        {bud ? (
          <>
            <span aria-hidden className="hidden lg:block h-1.5 rounded-full bg-sunk overflow-hidden"><span className="pp-fill block h-full rounded-full" style={{ width: `${share}%`, background: bud.over ? "var(--color-disputed)" : "var(--color-verified)" }} /></span>
            <span className="text-[12.5px]" style={{ color: bud.over ? "var(--color-disputed-deep)" : "var(--color-ink-2)" }}>{bud.over ? `Over your ${fmt(BigInt(bud.minor), bud.currency)} budget` : `of your ${fmt(BigInt(bud.minor), bud.currency)} budget`}{!bud.over && bud.unpriced > 0 && ` · ${bud.unpriced} to price`}</span>
          </>
        ) : <span className="text-[12.5px] text-ink-2">{board.unpriced.length ? `${board.unpriced.length} job${board.unpriced.length === 1 ? "" : "s"} without a price` : "every job priced"}</span>}
      </div>
      <div className="grid gap-1.5 min-w-0 content-start">
        <span className={eyebrow}>{posted ? "Posted" : "Ready to post"}</span>
        <b className="font-display font-[800] text-[28px] lg:text-[34px] leading-none tracking-[-0.035em] tabular-nums">{posted ? board.posted : <CountUp to={ready} />}<span className="text-[0.5em] font-semibold text-ink-3"> of {posted ? board.total : open.length}</span></b>
        {!posted && <span aria-hidden className="hidden lg:block h-1.5 rounded-full bg-sunk overflow-hidden"><span className="pp-fill block h-full rounded-full bg-brand" style={{ width: `${open.length ? (ready / open.length) * 100 : 0}%` }} /></span>}
        <span className="text-[12.5px] text-ink-2">{posted ? "jobs went out from this plan" : ready === open.length ? "every open job has a price" : `${open.length - ready} still need a price`}</span>
      </div>
      {split.length > 1 && <span aria-hidden className="pp-fill hidden lg:flex h-1.5 rounded-full overflow-hidden gap-px">{split.map(([hue, n]) => <span key={hue} style={{ flex: n, background: hue }} />)}</span>}
      <div className="col-span-2 lg:col-span-1 grid gap-2">
        {posted
          ? project && <Link href={`/projects/${project.code}`} className="btn-depth inline-flex items-center justify-center gap-2 h-12 px-[26px] rounded-full bg-brand text-ink text-[15px] font-semibold hover:bg-brand-lo">Open project <Icon name="arrow" size={14} /></Link>
          : <PostJump>Review and post <Icon name="arrow" size={14} /></PostJump>}
        {!posted && <span className="hidden lg:block text-center text-[12px] text-ink-3">Pick which jobs go out, then post</span>}
      </div>
      {ai.length > 0 && (
        <div className="hidden lg:grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-[16px] bg-brand-soft p-3.5">
          <span aria-hidden className="row-span-2 size-7 grid place-items-center rounded-full bg-surface text-brand-ink"><Icon name="bolt" size={14} /></span>
          <b className="text-[13px] font-semibold">Pantara AI can make {ai.length} of these</b>
          <span className="text-[12px] text-ink-2">{weeksSaved > 0 ? `about ${Math.round(weeksSaved)} wk of work in about ${minutes} min` : `in about ${minutes} min`}</span>
        </div>
      )}
      <div className="col-span-2 lg:col-span-1 flex items-center gap-x-4 gap-y-1 flex-wrap text-[13px]">
        <Link href={studioHref} className="inline-flex items-center gap-1 font-semibold text-ink-2 hover:text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Ask the Studio <Icon name="ask" size={13} /></Link>
        {!posted && project && <Link href={`/projects/${project.code}`} className="font-semibold text-ink-2 hover:text-ink underline-offset-2 hover:underline">Open project</Link>}
      </div>
    </aside>
  );
}
