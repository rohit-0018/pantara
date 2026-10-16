// What it comes to (legacy/src/app/make): the total from the rows, the duration along the longest chain, how deep and how wide
// the chain is, what you could do yourselves, and how many rows still carry no price, each with where its figure comes from.
import { Fig, Label } from "@/ui/proto";

export function Comes({ cost, weeks, rows, depth, atOnce, yourselves, unpriced }: { cost: string; weeks: number | null; rows: number; depth: number; atOnce: number; yourselves: number; unpriced: number[] }) {
  const cell = "rounded-[20px] bg-surface p-5 grid gap-1 content-start min-w-0";
  return (
    <section className="grid gap-3">
      <Label>What it comes to</Label>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        <div className={`${cell} col-span-2 lg:col-span-1`}><Fig value={cost} label="Total, from the rows below" sub={`${rows} jobs`} size={30} /></div>
        <div className={cell}><Fig value={weeks === null ? "too few to say" : weeks} unit={weeks === null ? undefined : " wk"} size={weeks === null ? 18 : 30} label="Duration along the longest chain" sub="median weeks per field, from settled jobs" /></div>
        <div className={cell}><Fig value={depth} label="Steps, end to end" sub={`${atOnce} can run at once`} size={30} /></div>
        <div className={cell}><Fig value={yourselves} label="You could do yourself" sub="fields you have worked in" size={30} /></div>
        <div className={cell}><Fig value={unpriced.length} label="No price yet" sub="set it before posting" size={30} /></div>
      </div>
      {unpriced.length > 0 && <p className="text-[13px] text-ink-2 pl-3 max-w-[70ch]" style={{ boxShadow: "inset 3px 0 0 var(--color-open)" }}>Row{unpriced.length === 1 ? "" : "s"} {unpriced.join(", ")} carr{unpriced.length === 1 ? "ies" : "y"} no price, because the record is too thin to suggest one. Write a figure in before posting; the total above does not include {unpriced.length === 1 ? "it" : "them"}.</p>}
    </section>
  );
}
