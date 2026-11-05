// The canvas beside the conversation (design/29 §The screen): the conversation's plan as bricks, one per job, in the order they happen,
// each in its field's colour with its price from settled work and what it waits on. The conversation changes it; the board opens it whole
// for a hand edit. Several plans in one conversation are tabs, newest last.
import Link from "next/link";
import { toDecimalString } from "@/core/money";
import type { planById } from "@/modules/studio/queries";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { QUIET_HUE } from "@/modules/studio/studio-queries";
import { Icon } from "@/ui/icons";
import { Input } from "@/ui/prim";
import { PriceForm, ToggleAll, PLAN_JOBS } from "./CanvasJobs";
import { SampleLine } from "@/modules/studio/ui/SampleLine";
import type { Estimate } from "@/modules/studio/acts/plan";
import { AskAbout } from "./AskAbout";
import { eyebrow, hueOf } from "./BrickParts";
import { boardOf } from "@/modules/studio/board";
import { BoardHeader } from "./board/BoardHeader";
import { BoardSummary, BoardReasons } from "./board/BoardSummary";
import { BoardUnpriced } from "./board/BoardUnpriced";
import { BoardPhases } from "./board/BoardPhases";
import { BoardBricks } from "./board/BoardBricks";
import { PlanInsights } from "./board/PlanInsights";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;
type Row = Plan["rows"][number];

type Gate = { ok: true } | { ok: false; why: string };

export function PlanCanvas({ plan, hues, types, tabs, threadId, projectId, gate }: { plan: Plan; hues: Record<string, FieldHue>; types: Record<string, string>; tabs: { id: string; label: string }[]; /** none on a project's home: tabs stay there and a brick is edited from a conversation */ threadId: string | null; projectId?: string; gate: Gate }) {
  const board = boardOf(plan, hues, types);
  const { unpriced } = board;
  const rowOf = new Map(plan.rows.map((r) => [r.seq, r]));
  const at = new Date(plan.updated_at).toISOString();
  const nextUnpriced = (seq: number) => unpriced.find((s) => s > seq) ?? unpriced.find((s) => s !== seq) ?? null;
  return (
    <div className="grid gap-5 content-start min-w-0">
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
      {/* pinned, so a price set below shows in the total (design/29 §Canvas) */}
      <div className="sticky -top-5 z-10 grid gap-2 -mx-5 px-5 -mt-3 pt-5 pb-2.5 border-b border-line bg-paper lg:bg-[color-mix(in_srgb,var(--color-sunk)_40%,var(--color-paper))]">
        <BoardHeader board={board} />
        <BoardSummary board={board} />
        <BoardUnpriced board={board}><ToggleAll /></BoardUnpriced>
      </div>
      <BoardReasons board={board} />
      <div className="grid gap-3">
        <BoardPhases board={board} />
      </div>
      <PlanInsights bricks={board.bricks} inHouse={new Set(plan.rows.filter((r) => r.couldDoItself).map((r) => r.seq))} />
      <BoardBricks bricks={board.bricks} listId={PLAN_JOBS} label="The jobs, in order" anchored edit={threadId ? { planId: plan.id, at, threadId, fields: board.fields, rows: board.bricks.map((b) => ({ seq: b.seq, title: b.title })) } : undefined} all={threadId && plan.state !== "posted" ? plan.rows.map((r) => r.seq) : undefined}
        extra={(b) => { const r = rowOf.get(b.seq)!; return brickExtra({ r, hue: hues[r.fieldId], planId: plan.id, at, gate, next: r.price ? null : nextUnpriced(r.seq), priced: plan.state === "posted" ? undefined : plan.estimate.priced?.[r.seq] }); }} />
      <div className="flex gap-2 flex-wrap">
        <Link href={`/studio/${plan.id}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90">Open the board <Icon name="arrow" size={14} /></Link>
        {plan.project && <Link href={`/projects/${plan.project.code}`} className="inline-flex items-center h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold hover:bg-line">The project</Link>}
      </div>
      <p className="text-[12px] text-ink-3 leading-[1.45]">Change it by saying so (&ldquo;make step 2 cheaper&rdquo;, &ldquo;drop the dashboard&rdquo;), or open the board to edit by hand. Nothing goes on the market until you confirm it.</p>
    </div>
  );
}

function brickExtra({ r, hue, planId, at, gate, priced, next }: { r: Row; hue?: FieldHue; planId: string; at: string; gate: Gate; priced?: Estimate["priced"][number]; next: number | null }) {
  const h = hueOf(hue);
  return {
    who: (
      <div className="col-span-2 rounded-[12px] bg-paper border border-line-2 px-3 py-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 items-center">
        <span aria-hidden className="row-span-2 size-8 grid place-items-center rounded-full" style={{ background: h.room, color: h.deep }}><Icon name={r.postedJobId ? "market" : r.couldDoItself ? "people" : "building"} size={15} /></span>
        <dt className="sr-only">Who does it</dt>
        <dd className="text-[12.5px] font-semibold text-ink">{r.postedJobId ? "On the market" : r.couldDoItself ? "Your team can do this" : "Needs a supplier"}</dd>
        <dd className="text-[11px] text-ink-3">{r.postedJobId ? "posted from this plan" : r.couldDoItself ? "your company profile lists this field" : "it goes to the market when you post the plan"}</dd>
      </div>
    ),
    children: (
      <>
        {!r.postedJobId && priced && (
          <PriceForm gate={gate} next={next}>
            <input type="hidden" name="planId" value={planId} />
            <input type="hidden" name="at" value={at} />
            <input type="hidden" name="seq" value={r.seq} />
            <label className="grid gap-1.5">
              <span className={eyebrow}>Price</span>
              <span className="relative">
                <Input key={r.price?.toString() ?? ""} name="price" inputMode="decimal" aria-label={`Job ${r.seq} price, ${r.currency}`} defaultValue={r.price ? toDecimalString(r.price) : ""} placeholder="What it pays" className="font-mono pr-14" />
                <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-ink-3">{r.currency}</span>
              </span>
            </label>
            <SampleLine priced={priced} currency={r.currency} fieldName={hue?.name ?? r.fieldId} hasPrice={!!r.price} />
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
