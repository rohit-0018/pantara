// The canvas beside the conversation (design/29 §The screen): the conversation's plan as bricks, one per job, in the order they happen,
// each in its field's colour with its price from settled work and what it waits on. The conversation changes it; the board opens it whole
// for a hand edit. Several plans in one conversation are tabs, newest last.
import Link from "next/link";
import { fmt, toDecimalString } from "@/core/money";
import { PHASES } from "@/core/engine/cut";
import type { planById } from "@/modules/studio/queries";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { QUIET_HUE } from "@/modules/studio/studio-queries";
import { Icon } from "@/ui/icons";
import { Input } from "@/ui/prim";
import { OpenJob, PriceForm, ToggleAll, PLAN_JOBS } from "./CanvasJobs";
import { SampleLine } from "@/modules/studio/ui/SampleLine";
import type { Estimate } from "@/modules/studio/acts/plan";
import { AskAbout } from "./AskAbout";
import { BrickShell, BrickHead, BrickBody, eyebrow, hueOf, type Ref } from "./BrickParts";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;
type Row = Plan["rows"][number];

const PHASE_INK = ["opacity-30", "opacity-50", "opacity-75", "opacity-100"];

type Gate = { ok: true } | { ok: false; why: string };

export function PlanCanvas({ plan, hues, types, tabs, threadId, gate }: { plan: Plan; hues: Record<string, FieldHue>; types: Record<string, string>; tabs: { id: string; label: string }[]; threadId: string; gate: Gate }) {
  const cost = Object.entries(plan.estimate.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · ");
  const posted = plan.rows.filter((r) => r.postedJobId).length;
  const ready = plan.rows.filter((r) => !r.dependsOn.length && !r.postedJobId).length;
  const byPhase = PHASES.map((ph) => ({ ph, n: plan.rows.filter((r) => r.phase === ph).length }));
  const phased = byPhase.reduce((s, x) => s + x.n, 0);
  const titleOf = new Map(plan.rows.map((r) => [r.seq, r.title]));
  const unpriced = plan.state === "posted" ? [] : plan.rows.filter((r) => !r.price && !r.postedJobId).map((r) => r.seq);
  const nextUnpriced = (seq: number) => unpriced.find((s) => s > seq) ?? unpriced.find((s) => s !== seq) ?? null;
  return (
    <div className="grid gap-5 content-start min-w-0">
      {tabs.length > 1 && (
        <nav aria-label="This conversation's plans" className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1">
          {tabs.map((t, i) => (
            <Link key={t.id} href={`/studio?c=${threadId}&plan=${t.id}`} scroll={false} aria-current={t.id === plan.id ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 h-8 inline-flex items-center text-[12px] font-semibold max-w-[180px] ${t.id === plan.id ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`}>
              <span className="truncate">{i + 1}. {t.label}</span>
            </Link>
          ))}
        </nav>
      )}
      {/* pinned, so a price set below shows in the total (design/29 §Canvas) */}
      <div className="sticky -top-5 z-10 grid gap-2 -mx-5 px-5 -mt-3 pt-5 pb-2.5 border-b border-line bg-paper lg:bg-[color-mix(in_srgb,var(--color-sunk)_40%,var(--color-paper))]">
        <header className="grid gap-1.5 mb-1">
          <span className={eyebrow}>The plan · {plan.state === "posted" ? "posted" : posted ? `${posted} of ${plan.rows.length} posted` : "not posted"}</span>
          <h2 title={plan.objective} className="font-display font-[750] tracking-[-0.025em] text-[20px] leading-[1.15] break-words line-clamp-2">{plan.objective}</h2>
        </header>
        <dl className="grid grid-cols-3 rounded-[16px] bg-surface border border-line divide-x divide-line">
          {[
            ["Jobs", String(plan.rows.length), ready ? `${ready} can start now` : "all wait on another"],
            ["Cost", cost || "—", unpriced.length ? `${plan.rows.length - unpriced.length} of ${plan.rows.length} priced` : cost ? "every job priced" : "not priced yet"],
            ["Time", plan.estimate.weeks ? `${plan.estimate.weeks} wk` : "—", plan.estimate.weeks ? "about, end to end" : "not known yet"],
          ].map(([k, v, s]) => (
            <div key={k} className="px-3 py-2.5 grid gap-0.5 min-w-0">
              <dt className={eyebrow}>{k}</dt>
              <dd className="font-display font-[750] text-[17px] leading-tight truncate">{v}</dd>
              <dd className="text-[11px] text-ink-3 truncate">{s}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-2 min-h-7">
          <p className="text-[12px] text-ink-3">{unpriced.length ? <>{unpriced.length} without a price · <OpenJob seq={unpriced[0]!}>Price the rest</OpenJob></> : plan.state === "posted" ? "Posted" : "Every job has a price"}</p>
          <ToggleAll />
        </div>
      </div>
      <div className="grid gap-3">
        {phased > 0 && (
          <div role="group" className="grid gap-1.5" aria-label="Jobs by phase">
            <div className="flex h-2 rounded-full overflow-hidden bg-sunk gap-0.5" aria-hidden>
              {byPhase.map((x, i) => x.n > 0 && <span key={x.ph} className={`bg-ink ${PHASE_INK[i]}`} style={{ flexGrow: x.n }} />)}
            </div>
            <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-ink-3">
              {byPhase.map((x, i) => <span key={x.ph} className="inline-flex items-center gap-1.5 capitalize"><span aria-hidden className={`size-2 rounded-full bg-ink ${PHASE_INK[i]}`} />{x.ph} <b className="text-ink-2 font-semibold">{x.n}</b></span>)}
            </p>
          </div>
        )}
      </div>
      <ol id={PLAN_JOBS} className="grid gap-2.5" aria-label="The jobs, in order">
        {plan.rows.map((r) => (
          <Brick key={r.seq} r={r} hue={hues[r.fieldId]} type={r.typeCode ? types[r.typeCode] : undefined} planId={plan.id} at={new Date(plan.updated_at).toISOString()} gate={gate} next={r.price ? null : nextUnpriced(r.seq)} priced={plan.state === "posted" ? undefined : plan.estimate.priced?.[r.seq]}
            after={r.dependsOn.map((d) => ({ seq: d, title: titleOf.get(d) ?? "" }))}
            unlocks={plan.rows.filter((x) => x.dependsOn.includes(r.seq)).map((x) => ({ seq: x.seq, title: x.title }))} />
        ))}
      </ol>
      <div className="flex gap-2 flex-wrap">
        <Link href={`/studio/${plan.id}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90">Open the board <Icon name="arrow" size={14} /></Link>
        {plan.project && <Link href={`/projects/${plan.project.code}`} className="inline-flex items-center h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold hover:bg-line">The project</Link>}
      </div>
      <p className="text-[12px] text-ink-3 leading-[1.45]">Change it by saying so (&ldquo;make step 2 cheaper&rdquo;, &ldquo;drop the dashboard&rdquo;), or open the board to edit by hand. Nothing goes on the market until you confirm it.</p>
    </div>
  );
}

function Brick({ r, hue, type, after, unlocks, planId, at, gate, priced, next }: { r: Row; hue?: FieldHue; type?: string; after: Ref[]; unlocks: Ref[]; planId: string; at: string; gate: Gate; priced?: Estimate["priced"][number]; next: number | null }) {
  const h = hueOf(hue);
  return (
    <BrickShell id={`job-${r.seq}`} hue={hue}>
      <BrickHead r={r} hue={hue} after={after} />
      <BrickBody r={r} hue={hue} type={type} after={after} unlocks={unlocks}
        who={(
              <div className="col-span-2 rounded-[12px] bg-paper border border-line-2 px-3 py-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 items-center">
                <span aria-hidden className="row-span-2 size-8 grid place-items-center rounded-full" style={{ background: h.room, color: h.deep }}><Icon name={r.postedJobId ? "market" : r.couldDoItself ? "people" : "building"} size={15} /></span>
                <dt className="sr-only">Who does it</dt>
                <dd className="text-[12.5px] font-semibold text-ink">{r.postedJobId ? "On the market" : r.couldDoItself ? "Your team can do this" : "Needs a supplier"}</dd>
                <dd className="text-[11px] text-ink-3">{r.postedJobId ? "posted from this plan" : r.couldDoItself ? "you have delivered work in this field" : "it goes to the market when you post the plan"}</dd>
              </div>
        )}>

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
      </BrickBody>
    </BrickShell>
  );
}
