// One plan's door, compact (client call 2026-11-07; redesign 2026-11-15): crumbs and state, the plan's name edited where it is read, its fields, and
// what it comes to in four figures. How it was cut sits in the Insights tab; the money and the way on are in the rail.
import { Tilt } from "@/ui/Tilt";
import { Approx } from "@/ui/Approx";
import { PRoom } from "@/ui/proto";
import { CountUp } from "@/ui/CountUp";
import { Crumbs } from "@/modules/projects/ui/Crumbs";
import type { Estimate } from "../acts/plan";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";
import { CutMark } from "./CutMark";
import { fromLine } from "./hue";
import { planWeeks } from "../board";
import { TitleField } from "./PlanClient";
import "./plan-page.css";

type Row = { seq: number; fieldId: string; dependsOn: number[]; title: string; couldDoItself?: boolean };
type Plan = { objective: string; path: string | null; from_label: string | null; state: string; updated_at: Date | string; project: { code: string } | null | undefined; estimate: Estimate; rows: Row[] };

type Hue = "cost" | "jobs" | "steps" | "weeks";

function Tile({ hue, label, value, sub, small, className = "", i = 0 }: { i?: number; className?: string; hue: Hue; label: string; value: React.ReactNode; sub: React.ReactNode; small?: boolean }) {
  return (
    <div data-hue={hue} style={{ "--i": i } as React.CSSProperties} className={`pp-tile ${className}`}>
      <dt className="text-[10px] sm:text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.1em] font-semibold" style={{ color: "var(--room-ink-3)" }}>{label}</dt>
      <dd className={`font-display font-[800] tracking-[-0.03em] leading-[1.05] tabular-nums text-white truncate ${small ? "text-[15px] sm:text-[20px] sm:pt-1" : "text-[20px] sm:text-[28px]"}`}>{value}</dd>
      <dd className="hidden sm:block text-[12px] truncate" style={{ color: "var(--room-ink-2)" }}>{sub}</dd>
    </div>
  );
}

export function PlanHead({ plan, fields, shape, cost, costBy, budget }: { plan: Plan; fields: Record<string, FieldHue>; shape: ReturnType<typeof shapeOf>; cost: string; /** the total by currency, for the member's own beside it */ costBy?: Record<string, string>; /** the budget said against the total: "of £8,000 budget" */ budget?: { text: string; over: boolean } | null }) {
  const used = [...new Set(plan.rows.map((r) => r.fieldId))];
  const { weeks, rough } = planWeeks(plan);
  const yourselves = plan.rows.filter((r) => r.couldDoItself).length;
  const counts = new Map<string, number>(); for (const r of plan.rows) counts.set(r.fieldId, (counts.get(r.fieldId) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  const mainHue = (top && fields[top]?.hue.solid) || "var(--color-d-fe)";
  const editable = plan.state !== "posted";
  const at = new Date(plan.updated_at).toISOString();
  return (
    <PRoom tone="dark" as="header" flush className="overflow-hidden" style={{ borderRadius: 28, backgroundImage: `radial-gradient(50% 130% at 100% 0%, color-mix(in srgb, ${mainHue} 30%, transparent), transparent 64%), radial-gradient(40% 110% at 0% 100%, color-mix(in srgb, var(--color-brand) 22%, transparent), transparent 66%)`, boxShadow: "var(--lift-pop), inset 0 1px 0 var(--color-oline)" }}>
      <div className="grid gap-5 px-5 py-5 md:px-8 md:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-end lg:gap-8">
        <div className="grid gap-2.5 min-w-0 content-start">
          <div className="flex items-center gap-x-3 gap-y-1.5 flex-wrap">
            <Crumbs tone="dark" trail={[{ label: "Studio", href: "/studio" }, ...(plan.project ? [{ label: plan.project.code, href: `/projects/${plan.project.code}` }] : []), { label: "Plan" }]} />
            <CutMark state={plan.state} />
          </div>
          {editable
            ? <h1><TitleField value={plan.objective.slice(0, 160)} at={at} /></h1>
            : <h1 className="font-display font-[800] tracking-[-0.035em] leading-[1.02] text-[26px] md:text-[34px] break-words text-white">{plan.objective}</h1>}
          <div className="flex gap-1.5 flex-wrap items-center">
            {used.map((id) => { const f = fields[id]; const h = f?.hue ?? QUIET_HUE; return <span key={id} className="inline-flex items-center gap-1.5 rounded-full h-6 px-2.5 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep }}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: h.solid }} />{f?.name ?? id}</span>; })}
            <span className="hidden md:inline text-[12.5px] ml-1" style={{ color: "var(--room-ink-2)" }}>{plan.path === "template" ? "Based on a written-up trade" : "Written for this sentence"}: {fromLine(plan.from_label)}</span>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-2">
          <Tile i={0} className="pp-wide" hue="cost" label="Total" value={<>{cost}{costBy && Object.keys(costBy).length === 1 && <Approx minor={Object.values(costBy)[0]!} currency={Object.keys(costBy)[0]!} />}</>} small={cost.length > 12}
            sub={budget ? <span style={budget.over ? { color: "var(--color-disputed)" } : undefined}>{budget.text}</span> : shape.unpriced.length ? `${shape.unpriced.length} without a price` : "from the jobs"} />
          <Tile i={1} hue="jobs" label="Jobs" value={<CountUp to={plan.rows.length} />} sub={yourselves ? `you could do ${yourselves}` : "to post"} />
          <Tile i={2} hue="steps" label="Steps" value={<CountUp to={shape.depth} />} sub={`${shape.atOnce} at once`} />
          <Tile i={3} hue="weeks" label="Weeks" value={weeks === null ? "—" : <><CountUp to={weeks} /><span className="text-[0.55em]" style={{ color: "var(--room-ink-2)" }}> wk</span></>} sub={weeks === null ? "too few settled jobs" : rough ? "rough, longest chain" : "longest chain"} />
        </dl>
      </div>
    </PRoom>
  );
}
