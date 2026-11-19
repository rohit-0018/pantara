// "Three ways to cut it" (legacy/src/components/MakeDesk.tsx), now one segmented choice above the map: the same rows as one job, in a line, and as the cut has
// them, each with its steps, how many people at once, weeks and its shape drawn as columns of ticks. The price is the same three times, so it is said once
// in the rail. "In order" reshapes the plan (every row waits on the one before); "One job" leads to posting it yourself, since a single job of the
// whole has no record of its own.
import Link from "next/link";
import { toDecimalString } from "@/core/money";
import type { cutShapes } from "../studio-queries";
import { ReshapeButton } from "./Reshape";
import { PLAN_FORM } from "./PlanClient";

type Shapes = ReturnType<typeof cutShapes>;
type Seg = { key: string; name: string; line: string; trade: string; s: { jobs: number; steps: number; atOnce: number; weeks: number | null }; current: boolean };

function Glyph({ steps, atOnce, hue }: { steps: number; atOnce: number; hue: string }) {
  const cols = Math.min(steps, 14), rows = Math.min(atOnce, 4);
  return (
    <svg aria-hidden width={cols * 14} height={rows * 7} className="block shrink-0">
      {Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => <rect key={`${c}-${r}`} x={c * 14} y={r * 7} width={11} height={4} rx={2} fill={hue} opacity={1 - c * (0.5 / Math.max(1, cols))} />))}
    </svg>
  );
}

const face = "pj-seg text-left rounded-[16px] p-3.5 grid gap-2 content-start grid-rows-[auto_auto_auto_36px_auto] min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function CutShapes({ shapes, total, field, editable, hue }: { shapes: Shapes; /** the single-currency total, carried into a job of one */ total: { minor: string; currency: string } | null; field: string; editable: boolean; hue: string }) {
  const n = shapes.cut.jobs;
  if (n < 2) return null;
  const segs: Seg[] = [
    { key: "one", name: "One job", line: "One company carries the whole thing", trade: "One contract and one record to check, the fewest who can take it, and nothing can start early.", s: shapes.one, current: false },
    { key: "line", name: `${n} jobs, in order`, line: "Every job waits on the one before it", trade: "Easiest to check: each job rests on the one before. It takes as long as the chain is deep.", s: shapes.line, current: shapes.inLine },
    ...(shapes.inLine ? [] : [{ key: "cut", name: `${n} jobs, run wide`, line: "Only the waits the rows carry", trade: "Fastest, and it needs several companies free at once. Two jobs can go wrong at the same time before either is caught.", s: shapes.cut, current: true }]),
  ];
  const now = segs.find((c) => c.current)!;
  return (
    <section className="grid gap-3" aria-labelledby="ways-h">
      <h2 id="ways-h" className="text-[15px] font-semibold tracking-[-0.01em]">{segs.length === 3 ? "Three" : "Two"} ways to cut it <span className="font-normal text-ink-3">· who carries it and how long it takes</span></h2>
      <div role="group" aria-label="How the plan is cut" className={`grid gap-1.5 rounded-[20px] bg-sunk p-1.5 ${segs.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {segs.map((c) => {
          const body = (
            <>
              <span className="flex items-center justify-between gap-2"><span className="text-[14px] font-semibold tracking-[-0.015em]">{c.name}</span>{c.current && <span className="inline-flex items-center h-5 px-2 rounded-full bg-ink text-paper text-[10.5px] font-bold uppercase tracking-[0.06em]">Now</span>}</span>
              <span className="text-[12.5px] text-ink-2 leading-[1.35]">{c.line}</span>
              <span className="flex gap-x-3 gap-y-0.5 flex-wrap text-[12px] text-ink-2 tabular-nums">
                <span><b className="text-ink">{c.s.steps}</b> step{c.s.steps === 1 ? "" : "s"}</span>
                <span><b className="text-ink">{c.s.atOnce}</b> at once</span>
                {c.s.weeks !== null && <span><b className="text-ink">{c.s.weeks}</b> wk</span>}
              </span>
              <span className="flex items-end overflow-hidden"><Glyph steps={c.s.steps} atOnce={c.s.atOnce} hue={hue} /></span>
              {!c.current && <span className="text-[12px] font-semibold text-ink">{c.key === "one" ? "Post it as one job" : "Put them in order"} →</span>}
            </>
          );
          if (c.current) return <div key={c.key} data-current="true" aria-current="true" className={face}>{body}</div>;
          if (c.key === "one") return <Link key={c.key} title={c.trade} href={`/jobs/new?field=${field}${total ? `&price=${toDecimalString(BigInt(total.minor))}&currency=${total.currency}` : ""}`} className={face}>{body}</Link>;
          return editable
            ? <ReshapeButton key={c.key} value="line" form={PLAN_FORM} label="Put every row in a line, each waiting on the one before" className={`${face} w-full`}>{body}</ReshapeButton>
            : <div key={c.key} className={`${face} opacity-60`}>{body}</div>;
        })}
      </div>
      <p className="text-[12.5px] text-ink-3 max-w-[72ch]"><b className="text-ink-2 font-semibold">{now.name}:</b> {now.trade}</p>
    </section>
  );
}
