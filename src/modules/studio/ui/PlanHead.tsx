// One plan's door (legacy/src/app/make "What it comes to"): the plan's name in the dark room, typed over in place while it is a draft,
// where the cut came from, and what it comes to in three small figures. How it was cut waits behind one quiet disclosure.
import { Approx } from "@/ui/Approx";
import Link from "next/link";
import { PRoom } from "@/ui/proto";
import type { Estimate } from "../acts/plan";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";
import { CutMark } from "./CutMark";
import { fromLine } from "./hue";

type Row = { seq: number; fieldId: string; dependsOn: number[]; title: string; couldDoItself?: boolean };
type Plan = { objective: string; path: string | null; from_label: string | null; state: string; project: { code: string } | null | undefined; estimate: Estimate; rows: Row[] };

function Fact({ value, label }: { value: React.ReactNode; label: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 content-start min-w-0">
      <span className="font-display font-[800] tracking-[-0.03em] leading-none break-words text-[22px] md:text-[26px]">{value}</span>
      <span className="text-[12px]" style={{ color: "var(--room-ink-2)" }}>{label}</span>
    </div>
  );
}

export function PlanHead({ plan, fields, shape, cost, costBy, form }: { plan: Plan; fields: Record<string, FieldHue>; shape: ReturnType<typeof shapeOf>; cost: string; /** the total by currency, for the member's own beside it */ costBy?: Record<string, string>; /** the plan form's id while it is a draft: the name is a field saved with the rows */ form?: string }) {
  const used = [...new Set(plan.rows.map((r) => r.fieldId))];
  const priced = plan.rows.filter((r) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin).length;
  const byField = plan.rows.filter((r) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin && plan.estimate.priced[r.seq]!.basis === "field").length;
  const waiting = plan.rows.filter((r) => r.dependsOn.length);
  const weeks = plan.estimate.weeks;
  const yourselves = plan.rows.filter((r) => r.couldDoItself).length;
  return (
    <PRoom tone="dark" as="header" flush className="grid gap-5 px-6 py-6 md:px-10 md:py-7">
      <div className="grid gap-3 min-w-0">
        <div className="text-[12.5px] flex items-center gap-2 flex-wrap" style={{ color: "var(--room-ink-2)" }}>
          <span>{plan.path === "template" ? "Based on a written-up trade" : "Written for this sentence"}: {fromLine(plan.from_label)}</span>
          <CutMark state={plan.state} />
          {plan.project && <Link className="underline" style={{ color: "var(--room-ink)" }} href={`/projects/${plan.project.code}`}>project {plan.project.code}</Link>}
        </div>
        {form
          ? <h1><input form={form} name="title" aria-label="Plan title" defaultValue={plan.objective.slice(0, 160)} minLength={3} maxLength={160} required
              className={`w-full rounded-[10px] font-display font-[800] tracking-[-0.035em] ${plan.objective.length > 60 ? "text-[20px] md:text-[26px]" : "text-[26px] md:text-[34px]"} leading-tight py-1 px-2 -ml-2 bg-transparent border border-transparent outline-none hover:border-[color:var(--room-line)] focus:border-[color:var(--room-ink-2)] focus:ring-2 focus:ring-brand`} style={{ color: "var(--room-ink)" }} /></h1>
          : <h1 className="font-display font-[800] tracking-[-0.035em] leading-[0.98] break-words max-w-[34ch] text-[26px] md:text-[34px]">{plan.objective.length > 140 ? `${plan.objective.slice(0, 140)}…` : plan.objective}</h1>}
        <div className="flex gap-1.5 flex-wrap">{used.map((id) => { const f = fields[id]; const h = f?.hue ?? QUIET_HUE; return <span key={id} className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep }}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{f?.name ?? id}</span>; })}</div>
      </div>
      <div className="flex flex-wrap gap-x-10 gap-y-4 pt-5" style={{ boxShadow: "inset 0 1px 0 var(--room-line)" }}>
        <Fact value={<>{cost}{costBy && Object.keys(costBy).length === 1 && <Approx minor={Object.values(costBy)[0]!} currency={Object.keys(costBy)[0]!} />}</>} label={shape.unpriced.length ? `priced rows; ${shape.unpriced.length} without a price` : "in total"} />
        <Fact value={plan.rows.length} label={yourselves ? `jobs; you could do ${yourselves} yourselves` : "jobs"} />
        <Fact value={shape.depth} label={`step${shape.depth === 1 ? "" : "s"}, ${shape.atOnce} at once`} />
        {weeks !== null && <Fact value={<>{weeks}<span className="text-[0.6em]" style={{ color: "var(--room-ink-2)" }}> wk</span></>} label="along the longest chain" />}
      </div>
      <details className="text-[12.5px]" style={{ color: "var(--room-ink-2)" }}>
        <summary className="cursor-pointer w-fit" style={{ color: "var(--room-ink)" }}>How it was cut</summary>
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
