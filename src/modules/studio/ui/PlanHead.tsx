// One plan's head (client call 2026-11-07; redesign 2026-11-15; 2026-12-08 in the language of Money and Societies of 2026-12-07): the state
// and where the plan came from as chips, the plan's name edited where it is read with its one next step beside it, and what it comes to in
// one hairline strip of four figures. Its fields are the side column's Fields card (eleven coloured chips here were a wall of colour).
// How it was cut sits in the Insights tab.
import { Approx } from "@/ui/Approx";
import { CountUp } from "@/ui/CountUp";
import { SetUp } from "@/ui/UpLink";
import type { Estimate } from "../acts/plan";
import type { shapeOf } from "../studio-queries";
import { CutMark } from "./CutMark";
import { fromLine } from "./hue";
import { planWeeks } from "../board";
import { TitleField } from "./PlanClient";
import { CHIP, FIG, STRIP } from "./plan-type";
import "./plan-page.css";

type Row = { seq: number; fieldId: string; dependsOn: number[]; title: string; couldDoItself?: boolean };
type Plan = { objective: string; path: string | null; from_label: string | null; state: string; updated_at: Date | string; project: { code: string } | null | undefined; estimate: Estimate; rows: Row[] };

const TITLE = "font-display font-[800] tracking-[-0.035em] leading-[1.08] text-[28px] md:text-[32px]";

/** One figure of the strip, as Money's head draws its own: what it is, the figure, and a word under it when it needs one. */
function Fig({ label, value, sub, i, small }: { label: string; value: React.ReactNode; sub?: React.ReactNode; i: number; small?: boolean }) {
  return (
    <li className="arrive bg-surface grid gap-2 content-start px-4 md:px-5 py-4 min-w-0" style={{ "--delay": `${60 + i * 40}ms`, "--rise": "6px" } as React.CSSProperties}>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="grid gap-0.5 min-w-0">
        <b className={`${FIG} text-ink [overflow-wrap:anywhere] ${small ? "text-[20px] md:text-[22px]" : "text-[24px] md:text-[28px]"}`}>{value}</b>
        {sub && <span className="text-[12.5px] leading-[1.35] text-ink-2 [overflow-wrap:anywhere]">{sub}</span>}
      </span>
    </li>
  );
}

export function PlanHead({ plan, shape, cost, costBy, costSplit, budget, action }: { /** the work and Pantara's fee in the total (Checklist 28) */ costSplit?: string; plan: Plan; shape: ReturnType<typeof shapeOf>; cost: string; /** the total by currency, for the member's own beside it */ costBy?: Record<string, string>; /** the budget said against the total: "of £8,000 budget" */ budget?: { text: string; over: boolean } | null; /** the plan's one next step, at the head's end */ action?: React.ReactNode }) {
  const { weeks, rough } = planWeeks(plan);
  const yourselves = plan.rows.filter((r) => r.couldDoItself).length;
  const editable = plan.state !== "posted";
  const at = new Date(plan.updated_at).toISOString();
  const from = plan.path === "template" ? fromLine(plan.from_label) : "";
  return (
    <header className="grid gap-5 min-w-0">
      <SetUp {...(plan.project ? { label: plan.project.code, href: `/projects/${plan.project.code}` } : { label: "Studio", href: "/studio" })} />
      <div className="arrive flex items-end justify-between gap-x-6 gap-y-3 flex-wrap min-w-0">
        <div className="grid gap-3 min-w-0 flex-1 basis-[420px]">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <CutMark state={plan.state} />
            {from && <span className={`${CHIP} bg-sunk text-ink-2 max-w-full max-sm:!h-auto max-sm:!whitespace-normal max-sm:!rounded-[12px] max-sm:py-1`}><span className="sm:truncate">Trade {from}</span></span>}
          </div>
          {editable
            ? <h1><TitleField value={plan.objective.slice(0, 160)} at={at} /></h1>
            : <h1 className={`${TITLE} break-words text-ink`}>{plan.objective}</h1>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <ul aria-label="The plan in figures" className={`${STRIP} grid-cols-2 lg:grid-cols-4`}>
        <Fig i={0} label="Total" small={cost.length > 14}
          value={<>{cost}{costBy && Object.keys(costBy).length === 1 && <Approx minor={Object.values(costBy)[0]!} currency={Object.keys(costBy)[0]!} />}</>}
          sub={<span className="grid gap-0.5">{costSplit && <span>{costSplit}</span>}{budget ? <span className={budget.over ? "font-semibold text-disputed-deep" : undefined}>{budget.text}</span> : shape.unpriced.length ? <span>{`${shape.unpriced.length} without a price`}</span> : null}</span>} />
        <Fig i={1} label="Jobs" value={<CountUp to={plan.rows.length} />} sub={yourselves ? `you could do ${yourselves}` : undefined} />
        <Fig i={2} label="Steps" value={<CountUp to={shape.depth} />} sub={`${shape.atOnce} at once`} />
        <Fig i={3} label="Weeks" value={weeks === null ? <span className="text-ink-3">?</span> : <><CountUp to={weeks} /><span className="text-[0.55em] text-ink-3"> wk</span></>} sub={weeks === null ? "not known yet" : rough ? "rough" : undefined} />
      </ul>
    </header>
  );
}
