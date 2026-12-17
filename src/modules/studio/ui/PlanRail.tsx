// The plan's side column (client call 2026-11-07, redesign 2026-11-15; 2026-12-08 as Money's and Societies' side cards of 2026-12-07):
// how many jobs are ready to post and the budget as meters, the fields the jobs sit in, what Pantara AI takes off the plan, and the way back
// to the conversation. The one way on, Open project, sits in the head (PlanGo).
import type { BoardData } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { Icon } from "@/ui/icons";
import { CountUp } from "@/ui/CountUp";
import { Reveal } from "@/ui/motion";
import { ButtonLink } from "@/ui/prim";
import { aiMinutes } from "../board";
import { ActForm } from "@/ui/ActForm";
import { openPlanFormAction } from "@/app/_actions/projects";
import { CHIP, COUNT, FIG, GOLD, SIDE, SIDE_H, plural } from "./plan-type";
import "./plan-page.css";

/** The plan's one next step: its project, opened (posting nothing; bricks are built or posted there, client call 2026-11-24, 01:36:16). */
export function PlanGo({ board, project }: { board: BoardData; project: { code: string } | null }) {
  if (project) return <ButtonLink href={`/projects/${project.code}`}>Open project <Icon name="arrow" size={14} /></ButtonLink>;
  if (board.state === "posted") return null;
  return <ActForm action={openPlanFormAction} submit="Make it a project" tone="brand" busy="Making the project" className="[&>div]:mt-0"><input type="hidden" name="planId" value={board.planId} /></ActForm>;
}

/** A meter that draws in from its start once seen (ui/motion Reveal replay holds its draw until then). */
function Meter({ share, tone }: { share: number; tone: string }) {
  return <Reveal as="span" replay aria-hidden className="block h-1.5 rounded-full bg-sunk overflow-hidden"><span className="pp-fill block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, share))}%`, background: tone }} /></Reveal>;
}

export function PlanRail({ board, studioHref, why, className = "" }: { board: BoardData; studioHref: string; /** what the plan rests on (Why these jobs?), drawn by the page */ why?: React.ReactNode; className?: string }) {
  const posted = board.state === "posted";
  const open = board.bricks.filter((b) => !b.postedJobId && !b.capital?.locked && !b.yours); // the owner's own job is never posted or priced (QA 15 Dec Q15-17)
  const ready = open.filter((b) => b.price !== null).length;
  const ai = open.filter((b) => b.ai?.can && b.ai.mode !== "preview");
  const weeksSaved = ai.reduce((a, b) => a + (b.ai?.marketWeeks ?? 0), 0);
  const minutes = ai.reduce((a, b) => a + aiMinutes(b.ai?.mode), 0);
  const bud = board.budget;
  const share = bud && BigInt(bud.minor) > 0n ? Number((BigInt(bud.totalMinor) * 1000n) / BigInt(bud.minor)) / 10 : 0;
  // one colour for every field's bar (Kirill 2026-11-28: "don't use the multiple colour scheme")
  const fields = [...board.bricks.reduce((m, b) => m.set(b.fieldName, { n: (m.get(b.fieldName)?.n ?? 0) + 1 }), new Map<string, { n: number }>())].sort((a, z) => z[1].n - a[1].n);
  const most = Math.max(1, ...fields.map(([, f]) => f.n));
  const toPrice = open.length - ready;
  return (
    <aside aria-label="Plan summary" className={`grid gap-4 content-start min-w-0 ${className}`}>
      <section aria-labelledby="ready-h" className={`${SIDE} arrive`} style={{ "--delay": "80ms" } as React.CSSProperties}>
        <h2 id="ready-h" className={SIDE_H}>{posted ? "Posted" : "Ready to post"}</h2>
        <div className="grid gap-2.5">
          <b className={`${FIG} text-[34px]`}>{posted ? board.posted : <CountUp to={ready} />}<span className="text-[0.5em] font-semibold text-ink-3"> of {posted ? board.total : open.length}</span></b>
          {!posted && <Meter share={open.length ? (ready / open.length) * 100 : 0} tone="var(--color-brand)" />}
          {!posted && <span className="flex flex-wrap gap-1.5">{toPrice > 0 ? <span className={`${CHIP} ${GOLD}`}>{plural(toPrice, "job")} to price</span> : <span className={`${CHIP} bg-verified-room text-verified-deep`}><Icon name="check" size={12} />All priced</span>}</span>}
        </div>
        {bud && (
          <div className="grid gap-2.5 pt-3.5 border-t border-line">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-semibold text-ink-2">Budget</span>
              <b className="text-[14px] font-semibold text-ink tabular-nums">{fmt(BigInt(bud.minor), bud.currency)}</b>
            </div>
            {bud.apart ? <span className={`${CHIP} bg-sunk text-ink-2 justify-self-start`}>Work priced in {bud.apart}, not compared</span> : <>
            <Meter share={share} tone={bud.over ? "var(--color-disputed)" : "var(--color-verified)"} />
            <span className="flex flex-wrap gap-1.5">
              <span className={`${CHIP} ${bud.over ? "bg-disputed-room text-disputed-deep" : "bg-verified-room text-verified-deep"}`}>{bud.over ? "Over budget" : `${Math.round(share)}% used`}</span>
              {!bud.over && bud.unpriced > 0 && <span className={`${CHIP} bg-sunk text-ink-2`}>{bud.unpriced} to price</span>}
            </span></>}
          </div>
        )}
      </section>

      {why && <div className="arrive grid min-w-0" style={{ "--delay": "100ms" } as React.CSSProperties}>{why}</div>}

      {ai.length > 0 && (
        <section aria-labelledby="ai-h" className={`${SIDE} arrive`} style={{ "--delay": "120ms" } as React.CSSProperties}>
          <h2 id="ai-h" className={SIDE_H}>Pantara AI</h2>
          <div className="flex items-center gap-3 min-w-0">
            <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="bolt" size={18} /></span>
            <span className="grid gap-0.5 min-w-0">
              <b className="text-[14px] font-semibold text-ink">Can make {ai.length} of {open.length}</b>
              <span className="text-[12.5px] text-ink-2 tabular-nums">{weeksSaved > 0 ? `≈ ${Math.round(weeksSaved)} wk → ${minutes} min` : `≈ ${minutes} min`}</span>
            </span>
          </div>
        </section>
      )}

      {fields.length > 0 && (
        <section aria-labelledby="fields-h" className={`${SIDE} arrive`} style={{ "--delay": "160ms" } as React.CSSProperties}>
          <h2 id="fields-h" className={SIDE_H}>Fields <span className={COUNT}>{fields.length}</span></h2>
          <ul className="grid gap-2.5">
            {fields.map(([name, f]) => (
              <li key={name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 min-w-0">
                <span className="text-[13.5px] font-semibold text-ink truncate">{name}</span>
                <b className="text-[13.5px] font-[800] text-ink tabular-nums">{f.n}</b>
                <span className="col-span-2"><Meter share={(f.n / most) * 100} tone="var(--color-brand)" /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="arrive" style={{ "--delay": "200ms" } as React.CSSProperties}><ButtonLink href={studioHref} tone="line" className="w-full">Ask the Studio <Icon name="ask" size={14} /></ButtonLink></div>
    </aside>
  );
}
