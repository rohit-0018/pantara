// One plan's door (legacy/src/app/analyst "Say what you want in a sentence" with "The working"): the objective large in the dark
// room, where the cut came from, and how it was made, step by step, every line counted from the plan's own rows and estimate.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";
import type { Estimate } from "../acts/plan";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";
import { CutMark } from "./CutMark";
import { fromLine } from "./hue";

type Row = { seq: number; fieldId: string; dependsOn: number[]; title: string };
type Plan = { objective: string; path: string | null; from_label: string | null; state: string; project: { code: string } | null | undefined; estimate: Estimate; rows: Row[] };

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-1.5 pl-4 relative">
      <span aria-hidden className="absolute left-0 top-[7px] w-[7px] h-[7px] rounded-full bg-brand" />
      <span className="text-[13.5px] font-semibold" style={{ color: "var(--room-ink)" }}>{title}</span>
      <div className="text-[12.5px] leading-[1.45] grid gap-1.5" style={{ color: "var(--room-ink-2)" }}>{children}</div>
    </li>
  );
}
const Tag = ({ children }: { children: React.ReactNode }) => <span className="inline-flex items-center rounded-full h-6 px-2.5 font-mono text-[11px]" style={{ background: "var(--color-brand-deep2)", color: "var(--room-ink)" }}>{children}</span>;

export function PlanHead({ plan, fields, shape }: { plan: Plan; fields: Record<string, FieldHue>; shape: ReturnType<typeof shapeOf> }) {
  const used = [...new Set(plan.rows.map((r) => r.fieldId))];
  const priced = plan.rows.filter((r) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin).length;
  const waiting = plan.rows.filter((r) => r.dependsOn.length);
  return (
    <PRoom tone="dark" lit as="header" className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
      <div className="grid gap-4 content-start min-w-0">
        <div className="text-[12.5px] flex items-center gap-2 flex-wrap" style={{ color: "var(--room-ink-2)" }}>
          <span>{plan.path === "template" ? "Based on a written-up trade" : "Cut by the model"}: {fromLine(plan.from_label)}</span>
          <CutMark state={plan.state} />
          {plan.project && <Link className="underline" style={{ color: "var(--room-ink)" }} href={`/projects/${plan.project.code}`}>project {plan.project.code}</Link>}
        </div>
        <h1 className="font-display font-[800] tracking-[-0.035em] leading-[0.95] text-[30px] md:text-[44px] break-words">{plan.objective.length > 90 ? `${plan.objective.slice(0, 90)}…` : plan.objective}</h1>
        <p className="text-[14px] leading-[1.5] max-w-[56ch]" style={{ color: "var(--room-ink-2)" }}>Every price is the median of settled work in that field; rows the record is too thin for say so and wait for your figure.</p>
      </div>
      <div className="grid gap-3 content-start lg:pl-8 min-w-0" style={{ boxShadow: "inset 1px 0 0 var(--room-line)" }}>
        <div className="flex justify-between gap-2"><Label>The working</Label><span className="font-mono text-[11px]" style={{ color: "var(--room-ink-3)" }}>{plan.rows.length} rows</span></div>
        <ol className="grid gap-4">
          <Step title="Read the objective">
            <span>The sentence came out as {plan.rows.length} job{plan.rows.length === 1 ? "" : "s"} in {used.length} field{used.length === 1 ? "" : "s"}.</span>
            <span className="flex gap-1.5 flex-wrap">{used.map((id) => { const f = fields[id]; const h = f?.hue ?? QUIET_HUE; return <span key={id} className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep }}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{f?.name ?? id}</span>; })}</span>
          </Step>
          <Step title={plan.path === "template" ? "Matched a trade that was written up" : "No written-up trade matched; the model cut it"}>
            <span>Each row is one job a supplier could be paid for on its own, in a field of the registry.</span>
          </Step>
          <Step title="Priced each from what settled">
            <span>{priced} of {plan.rows.length} rows have a median from settled work of the same type. {plan.rows.length - priced > 0 ? `${plan.rows.length - priced} have too few settlements to say, so they carry your figure or none.` : "None is short of settlements."}</span>
          </Step>
          <Step title="Ordered by dependency">
            <span>{waiting.length} of {plan.rows.length} cannot open until something else is delivered; the chain is {shape.depth} step{shape.depth === 1 ? "" : "s"} deep.</span>
            {waiting.length > 0 && <span className="flex gap-1.5 flex-wrap">{waiting.slice(0, 8).map((r) => <Tag key={r.seq}>#{r.seq} after {r.dependsOn.join(", ")}</Tag>)}</span>}
          </Step>
        </ol>
      </div>
    </PRoom>
  );
}
