// "Three ways to cut it" (legacy/src/components/MakeDesk.tsx): the same rows as one job, in a line, and as the cut has them, each with
// its steps, how many people at once, weeks and price, and its shape drawn as columns of ticks. The price is the same three times,
// because the shape does not change what the work is worth. "In order" reshapes the plan (every row waits on the one before);
// "One job" leads to posting it yourself, since a single job of the whole has no record of its own.
import Link from "next/link";
import { toDecimalString } from "@/core/money";
import type { cutShapes } from "../studio-queries";
import { ReshapeButton } from "./Reshape";

type Shapes = ReturnType<typeof cutShapes>;
type Card = { key: string; name: string; line: string; trade: string; s: { jobs: number; steps: number; atOnce: number; weeks: number | null }; current: boolean; act: React.ReactNode };

function Glyph({ steps, atOnce, hue }: { steps: number; atOnce: number; hue: string }) {
  const cols = Math.min(steps, 14), rows = Math.min(atOnce, 4);
  return (
    <svg aria-hidden width={cols * 14} height={rows * 7} className="block">
      {Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => <rect key={`${c}-${r}`} x={c * 14} y={r * 7} width={11} height={4} rx={2} fill={hue} opacity={1 - c * (0.5 / Math.max(1, cols))} />))}
    </svg>
  );
}

export function CutShapes({ shapes, cost, total, field, editable, hue }: { shapes: Shapes; cost: string; /** the single-currency total, carried into a job of one */ total: { minor: string; currency: string } | null; field: string; editable: boolean; hue: string }) {
  const n = shapes.cut.jobs;
  if (n < 2) return null;
  const cards: Card[] = [
    { key: "one", name: "One job", line: "One company carries the whole thing", trade: "One contract and one record to check, the fewest who can take it, and nothing can start early.", s: shapes.one, current: false,
      act: <Link href={`/jobs/new?field=${field}${total ? `&price=${toDecimalString(BigInt(total.minor))}&currency=${total.currency}` : ""}`} className="inline-flex items-center justify-center h-9 rounded-[10px] bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line">Post it as one job</Link> },
    { key: "line", name: `${n} jobs, in order`, line: "Every job waits on the one before it", trade: "Easiest to check: each job rests on the one before. It takes as long as the chain is deep.", s: shapes.line, current: shapes.inLine,
      act: shapes.inLine ? null : editable ? <ReshapeButton value="line" label="Put every row in a line, each waiting on the one before">Put them in order</ReshapeButton> : null },
    ...(shapes.inLine ? [] : [{ key: "cut", name: `${n} jobs, run wide`, line: "Only the waits the rows carry", trade: "Fastest, and it needs several companies free at once. Two jobs can go wrong at the same time before either is caught.", s: shapes.cut, current: true, act: null }]),
  ];
  return (
    <section className="grid gap-3" aria-labelledby="ways-h">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="ways-h" className="text-[16px] font-semibold tracking-[-0.02em]">{cards.length === 3 ? "Three" : "Two"} ways to cut it. The difference is who carries it and how long it takes.</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <article key={c.key} className={`rounded-[20px] p-4 grid gap-2.5 content-start min-w-0 ${c.current ? "bg-surface outline outline-2 outline-ink -outline-offset-2" : "outline outline-1 outline-line -outline-offset-1"}`}>
            <div className="flex items-center justify-between gap-2"><span className="text-[15px] font-semibold tracking-[-0.02em]">{c.name}</span><span className="font-mono text-[11.5px] text-ink-3">{c.s.jobs}</span></div>
            <span className="text-[13px] text-ink-2 leading-[1.4]">{c.line}</span>
            <Glyph steps={c.s.steps} atOnce={c.s.atOnce} hue={hue} />
            <span className="flex gap-x-3.5 gap-y-1 flex-wrap text-[12px] text-ink-2">
              <span><b className="text-ink">{c.s.steps}</b> step{c.s.steps === 1 ? "" : "s"}</span>
              <span><b className="text-ink">{c.s.atOnce}</b> at once</span>
              <span>{c.s.weeks === null ? (c.key === "one" ? "weeks not measured" : "weeks: too few settled") : <><b className="text-ink">{c.s.weeks}</b> wk</>}</span>
              <b className="text-ink">{cost}</b>
            </span>
            <span className="text-[12px] text-ink-3 leading-[1.4]">{c.trade}</span>
            {c.current ? <span className="inline-flex items-center justify-center h-9 rounded-[10px] bg-ink text-paper text-[13px] font-semibold">How it is cut now</span> : c.act}
          </article>
        ))}
      </div>
    </section>
  );
}
