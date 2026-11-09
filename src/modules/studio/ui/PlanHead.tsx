// One plan's door (legacy/src/app/analyst, legacy/src/app/make "What it comes to"): the sentence large in the dark room, where the
// cut came from, and what it comes to in four figures. How it was cut, step by step, waits behind one quiet disclosure.
import { Approx } from "@/ui/Approx";
import { PRoom } from "@/ui/proto";
import { CountUp } from "@/ui/CountUp";
import { Crumbs } from "@/modules/projects/ui/Crumbs";
import type { Estimate } from "../acts/plan";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";
import { CutMark } from "./CutMark";
import { fromLine } from "./hue";
import { planWeeks } from "../board";
import { Tilt } from "@/ui/fx/Tilt";
import "@/modules/projects/ui/depth.css";
import "./planhead.css";

type Row = { seq: number; fieldId: string; dependsOn: number[]; title: string; couldDoItself?: boolean };
type Plan = { objective: string; path: string | null; from_label: string | null; state: string; project: { code: string } | null | undefined; estimate: Estimate; rows: Row[] };

type Hue = "cost" | "jobs" | "steps" | "weeks";
const ICONS: Record<Hue, React.ReactNode> = {
  cost: <><circle cx="12" cy="12" r="8" /><path d="M14.5 9.5c-.6-.8-1.5-1.1-2.5-1.1-1.4 0-2.4.7-2.4 1.8s1 1.5 2.4 1.8c1.4.3 2.4.7 2.4 1.8s-1 1.8-2.4 1.8c-1 0-2-.4-2.5-1.2M12 6.8v1.6M12 15.6v1.6" /></>,
  jobs: <><path d="m12 4 8 4-8 4-8-4 8-4Z" /><path d="m4 12 8 4 8-4M4 16l8 4 8-4" /></>,
  steps: <path d="M4 18h5v-4h5v-4h6M4 18v0M16 6h4v4" />,
  weeks: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
};

function Fact({ hue, value, label, small, i }: { hue: Hue; value: React.ReactNode; label: React.ReactNode; small?: boolean; i: number }) {
  return (
    <Tilt max={7} className="rounded-[18px]">
    <div data-hue={hue} className="ph-tile arrive relative overflow-hidden rounded-[18px] p-4 pt-[18px] grid gap-1.5 content-start min-w-0" style={{ "--delay": `${160 + i * 70}ms` } as React.CSSProperties}>
      <span aria-hidden className="absolute inset-0 fx-sheen" />
      <span aria-hidden className="ph-bar" />
      <span aria-hidden className="ph-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[hue]}</svg></span>
      <span className={`ph-fig font-display font-[800] tracking-[-0.03em] leading-none ${small ? "text-[18px]" : "text-[24px] sm:text-[32px] md:text-[38px]"}`}>{value}</span>
      <span className="text-[12.5px]" style={{ color: "var(--room-ink-2)" }}>{label}</span>
    </div>
    </Tilt>
  );
}

export function PlanHead({ plan, fields, shape, cost, costBy }: { plan: Plan; fields: Record<string, FieldHue>; shape: ReturnType<typeof shapeOf>; cost: string; /** the total by currency, for the member's own beside it */ costBy?: Record<string, string> }) {
  const used = [...new Set(plan.rows.map((r) => r.fieldId))];
  const priced = plan.rows.filter((r) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin).length;
  const byField = plan.rows.filter((r) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin && plan.estimate.priced[r.seq]!.basis === "field").length;
  const waiting = plan.rows.filter((r) => r.dependsOn.length);
  const { weeks, rough } = planWeeks(plan);
  const yourselves = plan.rows.filter((r) => r.couldDoItself).length;
  return (
    <PRoom tone="dark" as="header" className="grid gap-7 overflow-hidden">
      <span aria-hidden className="proj-orb -top-40 -right-28 size-[520px] opacity-50" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--color-gold-lit) 55%, transparent), transparent)" }} />
      <span aria-hidden className="proj-orb -bottom-52 left-1/4 size-[460px] opacity-30" style={{ background: "radial-gradient(closest-side, var(--color-d-tk), transparent)" }} />
      <div className="grid gap-3 min-w-0">
        <Crumbs tone="dark" trail={[{ label: "Studio", href: "/studio" }, ...(plan.project ? [{ label: plan.project.code, href: `/projects/${plan.project.code}` }] : []), { label: "Plan" }]} />
        <div className="text-[13px] flex items-center gap-2 flex-wrap" style={{ color: "var(--room-ink)" }}>
          <span>{plan.path === "template" ? "Based on a written-up trade" : "Written for this sentence"}: {fromLine(plan.from_label)}</span>
          <CutMark state={plan.state} />
        </div>
        <h1 className={`ph-title font-display font-[800] tracking-[-0.035em] leading-[0.98] break-words max-w-[34ch] ${plan.objective.length > 80 ? "text-[24px] md:text-[32px]" : "text-[28px] md:text-[40px]"}`}>{plan.objective.length > 140 ? `${plan.objective.slice(0, 140)}…` : plan.objective}</h1>
        <div className="flex gap-1.5 flex-wrap">{used.map((id, i) => { const f = fields[id]; const h = f?.hue ?? QUIET_HUE; return <span key={id} className="chip-pop inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep, "--delay": `${80 + Math.min(i, 8) * 40}ms` } as React.CSSProperties}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{f?.name ?? id}</span>; })}</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 pt-6" style={{ boxShadow: "inset 0 1px 0 var(--room-line)" }}>
        <Fact i={0} hue="cost" value={<>{cost}{costBy && Object.keys(costBy).length === 1 && <Approx minor={Object.values(costBy)[0]!} currency={Object.keys(costBy)[0]!} />}</>} label={shape.unpriced.length ? `total of the priced rows; ${shape.unpriced.length} without a price` : "total, from the rows below"} small={cost.length > 12} />
        <Fact i={1} hue="jobs" value={<CountUp to={plan.rows.length} />} label={yourselves ? `jobs; you could do ${yourselves} yourselves` : "jobs"} />
        <Fact i={2} hue="steps" value={<CountUp to={shape.depth} />} label={`step${shape.depth === 1 ? "" : "s"} end to end, ${shape.atOnce} at once`} />
        <Fact i={3} hue="weeks" value={weeks === null ? "—" : <><CountUp to={weeks} /><span className="text-[0.6em]" style={{ color: "var(--room-ink-2)" }}> wk</span></>} label={weeks === null ? "weeks: too few settled jobs to say" : rough ? "rough, along the longest chain" : "along the longest chain"} />
      </div>
      <details className="plan-cut text-[13px]" style={{ color: "var(--room-ink-2)" }}>
        <summary className="ph-sum cursor-pointer w-fit h-10 inline-flex items-center gap-2 rounded-full font-semibold list-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--room-ink)]" style={{ color: "var(--room-ink)" }}><span aria-hidden className="plan-chev inline-block">›</span>How it was cut</summary>
        <ol className="mt-3 grid gap-2 md:grid-cols-2 max-w-[900px] list-decimal pl-5">
          <li>The sentence came out as {plan.rows.length} job{plan.rows.length === 1 ? "" : "s"} in {used.length} field{used.length === 1 ? "" : "s"}.</li>
          <li>{plan.path === "template" ? "It matched a trade that was written up, used as written." : "No written-up trade matched, so the assistant wrote it in the same shape; rows marked \"no exact kind\" are general jobs in their field."}</li>
          <li>{priced} of {plan.rows.length} rows are priced from the median of settled work{byField ? `, ${byField} of them from their whole field because their own type had too few` : " of the same type"}; {plan.rows.length - priced ? `${plan.rows.length - priced} had too few settlements and carry your figure or none.` : "none was short of settlements."}</li>
          <li>{waiting.length} of {plan.rows.length} wait on another row being delivered first; the chain is {shape.depth} step{shape.depth === 1 ? "" : "s"} deep.</li>
        </ol>
      </details>
    </PRoom>
  );
}
