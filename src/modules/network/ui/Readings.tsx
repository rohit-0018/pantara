// The readings under the map (prototype legacy/src/app/network · #reach): what the companies you have a line with can do, field by
// field; how far your reach goes; and how evenly the value of your jobs spreads over them. Each panel says when it is too thin to say.
import Link from "next/link";
import { Label, Columns, StackBar, Money, Empty } from "@/ui/proto";
import type { capabilityOfNetwork, concentration } from "../network-queries";
import { reachWords } from "@/core/plan-shape";
import { Faced } from "@/ui/FaceName";
import { themed } from "@/ui/themed";

const panel = "rounded-[20px] bg-surface p-5 grid gap-3.5 content-start min-w-0";
const SPREAD = ["var(--color-d-it)", "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)", "var(--color-ink-4)"];

export function Capability({ rows, gaps }: { rows: Awaited<ReturnType<typeof capabilityOfNetwork>>; gaps: { id: string; name: string; hue_room: string; hue_deep: string }[] }) {
  return (
    <div className={panel}>
      <Label>What your network can do</Label>
      {rows.length === 0 ? <p className="text-[13px] text-ink-2">Nobody you have a line with holds confirmed work yet, so there is nothing to count.</p> : (
        <>
          <Columns height={84} items={rows.slice(0, 9).map((c) => ({ label: c.field_id, value: c.confirmed, hue: c.hue_solid }))} />
          <div className="grid gap-1.5">
            {rows.slice(0, 4).map((c) => <span key={c.field_id} className="text-[13px] text-ink-2"><b className="text-ink font-semibold">{c.name}</b> · {c.people} compan{c.people === 1 ? "y" : "ies"}, {c.confirmed} confirmed job{c.confirmed === 1 ? "" : "s"}</span>)}
          </div>
        </>
      )}
      <div id="gaps" className="grid gap-1.5 scroll-mt-20">
        <Label>Fields where you know nobody yet</Label>
        <div className="flex gap-1.5 flex-wrap">
          {gaps.map((h) => <span key={h.id} className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: themed(h.hue_room), color: themed(h.hue_deep) }}>{h.name}</span>)}
          {gaps.length === 0 && <span className="text-[13px] text-ink-3">None: you have worked in every open field.</span>}
        </div>
      </div>
    </div>
  );
}

/** "one introduction out": the plan's reach, said as the plan table says it (Plans p3; 25 T-25). */
export const reachSays = (depth: number) => `Counted over real jobs only. Your plan reaches ${reachWords(depth).toLowerCase()}. A vouch is not a step.`;

export function Distance({ byHop, intros, depth = 3 }: { byHop: number[]; intros: { id: string; handle: string; name: string; face?: string | null; viaName: string | null }[]; /** the plan's reach_depth */ depth?: number }) {
  const rows = [
    { label: "worked with you", value: byHop[0] ?? 0, hue: "var(--color-d-it)" },
    { label: "one introduction away", value: byHop[1] ?? 0, hue: "var(--color-d-fe)" },
    { label: "two introductions away", value: byHop[2] ?? 0, hue: "var(--color-d-tk)" },
  ].slice(0, depth);
  return (
    <div className={panel}>
      <Label>Reach, by distance</Label>
      {/* an empty bar was a blank band: with nobody in reach it says so instead (26 V-48) */}
      {rows.some((r) => r.value > 0) ? <StackBar height={14} parts={rows} /> : <p className="text-[13px] text-ink-2">Nobody in reach yet. Every company you finish a job with is one step out, and the companies they worked with are the next.</p>}
      <span className="text-[12.5px] text-ink-3">{reachSays(depth)}{depth < 3 && <> <Link href="/premium" className="underline">A bigger plan reaches a step further.</Link></>}</span>
      {intros.length === 0 ? <p className="text-[13px] text-ink-3">Nobody beyond your first degree yet.</p> : (
        <div className="grid gap-2">
          <Label>Who would have to make it</Label>
          <div className="flex gap-1.5 flex-wrap">
            {intros.slice(0, 12).map((w) => (
              <Link key={w.id} href={`/record/${w.handle}`} className="inline-flex items-center gap-1.5 rounded-full bg-sunk px-3 h-8 text-[12.5px] hover:bg-line max-w-full">
                <span className="font-semibold truncate"><Faced face={w.face}>{w.name}</Faced></span>{w.viaName && <span className="text-ink-3 truncate">via {w.viaName}</span>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Spread({ c }: { c: ReturnType<typeof concentration> }) {
  if (c.top.length < 2) return (
    <div className={panel}>
      <Label>How evenly your work is spread</Label>
      <Empty title="Too few to say">It takes jobs in {c.currency} with at least two companies to say how evenly they spread.</Empty>
    </div>
  );
  return (
    <div className={panel} style={c.concentrated ? { background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" } : undefined}>
      <Label tone={c.concentrated ? "var(--color-delivered-deep)" : undefined}>{c.concentrated ? "Your work leans on one company" : "How evenly your work is spread"}</Label>
      <StackBar height={14} legend={false} parts={c.top.slice(0, 6).map((t, i) => ({ label: t.name, value: Number(t.minor), hue: SPREAD[i]! }))} />
      <div className="grid gap-2">
        {c.top.slice(0, 4).map((t) => (
          <div key={t.id} className="flex justify-between gap-3 items-center text-[13px]">
            <Link href={`/record/${t.handle}`} className="font-semibold truncate hover:underline"><Faced face={t.face}>{t.name}</Faced></Link>
            <span className="inline-flex gap-2 items-baseline shrink-0"><Money minor={t.minor} currency={c.currency} size={13} /><span className="font-mono text-[11.5px]">{Math.round(t.share * 100)}%</span></span>
          </div>
        ))}
      </div>
      <span className="text-[12.5px]">{c.concentrated ? `More than 40% of the value of your ${c.currency} jobs runs through one company.` : `Value of your ${c.currency} jobs with each company, accepted or later.`}</span>
    </div>
  );
}
