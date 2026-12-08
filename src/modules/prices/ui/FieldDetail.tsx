// The field the page is read for (2026-12-08): the jobs behind its figure as a ringed list, each a door to its job, and how its median
// has moved, day by day, as a chart over the snapshots.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { Amount } from "@/ui/Approx";
import { Area, Money, compact } from "@/ui/proto";
import type { jobsBehind, movement } from "../queries";
import { H2, COUNT, SIDE_H, ROWS, ROW_LI, ROW } from "./type";

type Jobs = Awaited<ReturnType<typeof jobsBehind>>["jobs"];
type Moves = Awaited<ReturnType<typeof movement>>;
const EMPTY = "rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]";

export function FieldDetail({ name, jobs, moves, hue, tz }: { name: string; jobs: Jobs; moves: Moves; /** the field's solid, for the chart */ hue: string; tz: Fmt | string }) {
  return (
    <section id="field" aria-labelledby="field-h" className="arrive grid gap-4 scroll-mt-20 min-w-0" style={{ "--delay": "120ms" } as React.CSSProperties}>
      <h2 id="field-h" className={H2}>{name}</h2>
      <div className="grid gap-5 lg:grid-cols-2 items-start min-w-0">
        <div className="grid gap-3 min-w-0">
          <h3 className={SIDE_H}>Jobs behind the figure <span className={COUNT}>{jobs.length}</span></h3>
          {jobs.length === 0 ? <p className={EMPTY}>None settled</p> : (
            <ul className={`${ROWS} max-h-[420px] overflow-y-auto`}>{jobs.map((j) => (
              <li key={j.id} className={ROW_LI}><Link href={`/jobs/${j.code}`} className={`group ${ROW}`}>
                <span className="grid gap-0.5 min-w-0"><span className="truncate text-[14px] font-semibold text-ink">{j.title}</span><span className="truncate text-[12.5px] text-ink-2">{j.holder_name} for {j.poster_name}{j.confirmed_at && <> · {fmtDate(j.confirmed_at, tz)}</>}</span></span>
                <span className="flex items-center gap-2 shrink-0">
                  <Money minor={j.price} currency={j.currency} size={15} weight={800} />
                  <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
                </span>
              </Link></li>
            ))}</ul>
          )}
        </div>
        <div className="grid gap-3 min-w-0">
          <h3 className={SIDE_H}>How it has moved <span className={COUNT}>{moves.length}</span></h3>
          {moves.length === 0 ? <p className={EMPTY}>No snapshots yet</p> : (
            <div className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] p-4 grid gap-3 min-w-0">
              <Area points={moves.map((m) => Number(m.p50 ?? 0n) / 100)} hue={hue} height={80} labels={moves.map((m) => fmtDate(m.day, tz))} prefix={compact(0, moves[0]!.currency).symbol}
                note={<><span>{fmtDate(moves[0]!.day, tz)}</span><span>{fmtDate(moves[moves.length - 1]!.day, tz)}</span></>} />
              <ul tabIndex={0} aria-label="Daily snapshots" className="grid max-h-[220px] overflow-y-auto -mx-2 text-[13px]">{moves.slice().reverse().map((m) => (
                <li key={String(m.day)} className="flex justify-between gap-3 rounded-[10px] px-2 py-1.5 hover:bg-sunk">
                  <span className="text-ink-2">{fmtDate(m.day, tz)}</span>
                  <span className="text-ink tabular-nums">{m.p50 !== null ? <b className="font-semibold"><span className="font-normal text-ink-3">median </span><Amount minor={m.p50} currency={m.currency} /></b> : <span className="text-ink-3">too few to say</span>} <span className="text-ink-3">· {m.n} {m.n === 1 ? "job" : "jobs"}</span></span>
                </li>
              ))}</ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
