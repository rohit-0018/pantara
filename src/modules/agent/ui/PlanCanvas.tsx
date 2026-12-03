// The canvas beside the conversation (design/29 §The screen): a summary of the conversation's plan, not a second board: its head figures, its
// jobs in the order they happen, each closed until opened and edited there, and one way on (the project, or the board to post it); the rest on
// the board or said in the conversation (client calls 2026-11-07, 2026-11-13). Several plans in one conversation are tabs, newest last.
import Link from "next/link";
import type { planById } from "@/modules/studio/queries";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { toInputString } from "@/core/money";
import type { PlanCard } from "@/core/agent/turns";
import { Input } from "@/ui/prim";
import { PriceForm, PLAN_JOBS } from "./CanvasJobs";
import { SampleLine } from "@/modules/studio/ui/SampleLine";
import type { Estimate } from "@/modules/studio/acts/plan";
import { AskAbout } from "./AskAbout";
import { eyebrow, hueOf, sourceOf } from "./BrickParts";
import { BoardBricks } from "./board/BoardBricks";
import { Icon } from "@/ui/icons";
import { boardOf } from "@/modules/studio/board";
import { boardExtras } from "@/modules/studio/insights";
import { CanvasHead } from "./board/CanvasHead";
import { tagsOf } from "./board/headTags";
import { BoardReasons } from "./board/BoardSummary";
import { ActForm } from "@/ui/ActForm";
import { openPlanFormAction } from "@/app/_actions/projects";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;
type Row = Plan["rows"][number];
type Gate = { ok: true } | { ok: false; why: string };

export async function PlanCanvas({ plan, hues, types, tabs, threadId, projectId, gate = { ok: true } }: { plan: Plan; hues: Record<string, FieldHue>; types: Record<string, string>; tabs: { id: string; label: string }[]; /** none on a project's home: tabs stay there and a brick is edited from a conversation */ threadId: string | null; projectId?: string; gate?: Gate }) {
  const board = boardOf(plan, hues, types, await boardExtras(plan));
  const boardHref = `/studio/${plan.id}`;
  const { unpriced } = board;
  const rowOf = new Map(plan.rows.map((r) => [r.seq, r]));
  const at = new Date(plan.updated_at).toISOString();
  const nextUnpriced = (seq: number) => unpriced.find((s) => s > seq) ?? unpriced.find((s) => s !== seq) ?? null;
  const action = "btn-depth inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  return (
    <div className="canvas-in relative grid gap-5 content-start min-w-0">
      <span aria-hidden className="canvas-glow" />
      {tabs.length > 1 && (
        <nav aria-label="This conversation's plans" className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1">
          {tabs.map((t, i) => (
            <Link key={t.id} href={threadId ? `/studio?c=${threadId}&plan=${t.id}` : `/studio?project=${projectId}&plan=${t.id}`} scroll={false} aria-current={t.id === plan.id ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 h-8 inline-flex items-center text-[12px] font-semibold max-w-[180px] ${t.id === plan.id ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`}>
              <span className="truncate">{i + 1}. {t.label}</span>
            </Link>
          ))}
        </nav>
      )}
      {/* the title at the top with the primary action on its right (user 2026-11-26; client call 2026-11-26, 07:56), the plan's tags and figures under it */}
      <CanvasHead b={{ credits: board.credits, objective: board.objective, marketWeeks: board.marketWeeks, state: board.state, posted: board.posted, total: board.total, ready: board.ready, cost: board.cost, weeks: board.weeks, roughWeeks: board.roughWeeks, unpriced: board.unpriced, phases: board.phases, budget: board.budget ?? null, project: plan.project ?? null, boardHref,
        tags: tagsOf(board.bricks), roughCost: board.bricks.some((b) => !b.postedJobId && !!b.price && b.priceFrom === "estimate") }}
        actions={<>
          {plan.project
            ? <Link href={`/projects/${plan.project.code}`} className={action}>Open project <Icon name="arrow" size={14} /></Link>
            : <ActForm gate={gate} action={openPlanFormAction} submit="Open project" tone="brand" busy="Opening"><input type="hidden" name="planId" value={plan.id} /></ActForm> /* opens its project, posting nothing; bricks are built or posted there (client call 2026-11-24, 01:36:16) */}
          {plan.state !== "posted" && <Link href={boardHref} className="text-[12px] font-semibold text-ink-2 underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">Edit on the board</Link>}
        </>} />
      {/* each job closed until opened, then edited in place (client call 2026-11-07: "we do have edit buttons, which is good") */}
      <BoardBricks bricks={board.bricks} listId={PLAN_JOBS} label="The jobs, in order" anchored edit={threadId ? { planId: plan.id, at, threadId, fields: board.fields, rows: board.bricks.map((b) => ({ seq: b.seq, title: b.title })) } : undefined} all={threadId && plan.state !== "posted" ? plan.rows.map((r) => r.seq) : undefined}
        extra={(b) => { const r = rowOf.get(b.seq)!; return brickExtra({ r, b, hue: hues[r.fieldId], planId: plan.id, at, gate, next: r.price ? null : nextUnpriced(r.seq), priced: plan.state === "posted" ? undefined : plan.estimate.priced?.[r.seq] }); }} />
      <BoardReasons board={board} links={false} ask />
    </div>
  );
}

/** Pieces gathered into one project show as that project, not a tab and an Open project each (owner 2026-12-03, Petal Post). */
export async function PiecesCanvas({ project, plans, hues, types }: { project: { code: string; title: string }; plans: Plan[]; hues: Record<string, FieldHue>; types: Record<string, string> }) {
  const boards = await Promise.all(plans.map(async (p) => boardOf(p, hues, types, await boardExtras(p))));
  const bricks = boards.flatMap((b) => b.bricks).map((b, i) => ({ ...b, seq: i + 1 }));
  return (
    <div className="canvas-in relative grid gap-5 content-start min-w-0">
      <span aria-hidden className="canvas-glow" />
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1 min-w-0">
          <span className="text-[12px] font-semibold text-ink-3">Project {project.code} · {bricks.length} pieces</span>
          <h2 className="font-display font-[800] tracking-[-0.025em] text-[24px] leading-[1.12] [text-wrap:balance] break-words">{project.title}</h2>
        </div>
        <Link href={`/projects/${project.code}`} className="shrink-0 btn-depth inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Open project <Icon name="arrow" size={14} /></Link>
      </div>
      <BoardBricks bricks={bricks} listId={PLAN_JOBS} label="The project's pieces" />
    </div>
  );
}

function brickExtra({ r, b, hue, planId, at, gate, priced, next }: { r: Row; b: PlanCard; hue?: FieldHue; planId: string; at: string; gate: Gate; priced?: Estimate["priced"][number]; next: number | null }) {
  const h = hueOf(hue);
  return {
    who: (
      <div className="col-span-2 bg-surface px-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 items-center">{/* a tile of the opened brick's details */}
        <span aria-hidden className="row-span-2 size-8 grid place-items-center rounded-full" style={{ background: h.room, color: h.deep }}><Icon name={r.postedJobId ? "market" : b.capital ? (b.capital.locked ? "lock" : "money") : r.couldDoItself ? "people" : "building"} size={15} /></span>
        <dt className="sr-only">Who does it</dt>
        <dd className="text-[12.5px] font-semibold text-ink">{r.postedJobId ? "On the market" : b.capital ? (b.capital.locked ? "Capital, locked" : "Capital") : b.ai?.by === "ai" ? "Pantara AI makes this" : r.couldDoItself ? "Your team can do this" : "Needs a supplier"}</dd>
        <dd className="text-[11px] text-ink-3">{r.postedJobId ? "posted from this plan" : b.capital ? (b.capital.locked ? b.capital.why ?? "only an accepted raiser posts capital" : "it is posted in the Capital tab") : b.ai?.by === "ai" ? "made here and charged in credits, not posted" : r.couldDoItself ? "your company profile lists this field" : "it goes to the market when you post the plan"}</dd>
      </div>
    ),
    children: (
      <>
        {!r.postedJobId && priced && !b.capital && (
          <PriceForm gate={gate} next={next}>
            <input type="hidden" name="planId" value={planId} />
            <input type="hidden" name="at" value={at} />
            <input type="hidden" name="seq" value={r.seq} />
            <label className="grid gap-1.5">
              <span className={eyebrow}>Price</span>
              <span className="relative">
                <Input key={r.price?.toString() ?? ""} name="price" inputMode="decimal" aria-label={`Job ${r.seq} price, ${r.currency}`} defaultValue={r.price ? toInputString(r.price) : ""} placeholder="What it pays" className="tabular-nums pr-14" />
                <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-ink-3">{r.currency}</span>
              </span>
            </label>
            {b.priceFrom === "estimate" && r.price ? <span className="text-[11.5px] text-ink-3">Pantara&rsquo;s estimate from {sourceOf(b.priceSource) ?? "the web and similar work"}; change it if you would quote differently.</span>
              : <SampleLine priced={priced} currency={r.currency} fieldName={hue?.name ?? r.fieldId} hasPrice={!!r.price} />}
          </PriceForm>
        )}
        {!r.postedJobId && (
          <div className="flex flex-wrap gap-1.5">
            <AskAbout say={`What should job ${r.seq}, "${r.title}", pay?`}>What should it pay?</AskAbout>
            <AskAbout say={`Change job ${r.seq} ("${r.title}"): `}>Change this job</AskAbout>
            {r.criteria.length < 3 && <AskAbout say={`Add done checks to job ${r.seq} ("${r.title}")`}>Add done checks</AskAbout>}
          </div>
        )}
      </>
    ),
  };
}
