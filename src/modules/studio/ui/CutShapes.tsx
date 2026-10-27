// "How it runs" (legacy/src/components/MakeDesk.tsx "Three ways to cut it", made small): the same rows run wide, in order, or as one
// job, side by side as one choice with their steps and how many at once. The price is left out because the shape does not change it;
// only the chosen way says what it trades. "In order" reshapes the plan; "One job" leads to posting it yourself.
import Link from "next/link";
import { toDecimalString } from "@/core/money";
import type { cutShapes } from "../studio-queries";
import { ReshapeButton } from "./Reshape";

type Shapes = ReturnType<typeof cutShapes>;
type S = { jobs: number; steps: number; atOnce: number; weeks: number | null };
type Way = { key: string; name: string; trade: string; s: S; current: boolean; act: React.ReactNode };

const facts = (s: S) => `${s.steps} step${s.steps === 1 ? "" : "s"} · ${s.atOnce} at once${s.weeks === null ? "" : ` · ${s.weeks} wk`}`;

export function CutShapes({ shapes, total, field, editable }: { shapes: Shapes; /** the single-currency total, carried into a job of one */ total: { minor: string; currency: string } | null; field: string; editable: boolean }) {
  const n = shapes.cut.jobs;
  if (n < 2) return null;
  const ways: Way[] = [
    ...(shapes.inLine ? [] : [{ key: "cut", name: "Run wide", trade: "Fastest. It needs several companies free at once, and two jobs can go wrong before either is caught.", s: shapes.cut, current: true, act: null }]),
    { key: "line", name: "In order", trade: "Each job waits on the one before, so each is easy to check. It takes as long as the chain.", s: shapes.line, current: shapes.inLine,
      act: editable ? <ReshapeButton value="line" label="Put every row in a line, each waiting on the one before" quiet>Use this</ReshapeButton> : null },
    { key: "one", name: "One job", trade: "One company carries the whole thing: one contract, nothing starts early.", s: shapes.one, current: false,
      act: <Link href={`/jobs/new?field=${field}${total ? `&price=${toDecimalString(BigInt(total.minor))}&currency=${total.currency}` : ""}`} className="text-[11.5px] font-semibold text-ink-3 hover:text-ink hover:underline underline-offset-2">Post it as one job</Link> },
  ];
  const now = ways.find((w) => w.current)!;
  return (
    <div className="grid gap-2">
      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2" aria-label="Ways to run it">
        {ways.map((w) => (
          <li key={w.key} aria-current={w.current || undefined} className={`rounded-[14px] px-3.5 py-2.5 grid gap-0.5 min-w-0 ${w.current ? "bg-ink text-paper" : "outline outline-1 outline-line -outline-offset-1"}`}>
            <span className="flex items-center justify-between gap-2"><span className="text-[13.5px] font-semibold">{w.name}</span>{w.current ? <span className="text-[11.5px] font-semibold opacity-70">now</span> : w.act}</span>
            <span className={`text-[12px] ${w.current ? "opacity-70" : "text-ink-3"}`}>{facts(w.s)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[12.5px] text-ink-2">{now.trade}</p>
    </div>
  );
}
