// The front door's rail (legacy /welcome): one numbered tile per field, each a door into its market, richest first; then the dark strip
// that says which field you are now entering and, at its right, the other superlative. Every figure is a count of rows the page read.
import Link from "next/link";
import { themed } from "@/ui/themed";
import { compact } from "@/ui/proto";
import { Amount } from "@/ui/Approx";
import { entering, type FieldTally } from "../door";

export type RailField = FieldTally & { pos: number; gloss: string | null; room: string; deep: string; kinds: string[] };
type Median = { fieldId: string; n: number; thin: boolean; p50: bigint | null; currency: string };

const money = (gbp: number) => { const c = compact(gbp, "GBP", false, true); return `${c.symbol}${c.figure}${c.unit}`; };

export function FieldRail({ fields, side, medians, few }: { fields: RailField[]; side: "do" | "need"; medians: Median[]; few: number }) {
  const e = entering(fields, side);
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5" role="group" aria-label="Fields">
        {fields.map((f) => {
          const body = (<>
            <span className="font-mono text-[11px] font-bold">{String(f.pos).padStart(2, "0")}</span>
            <span className="display text-[20px] leading-[1.05] mt-auto" style={{ wordSpacing: 0 }}>{f.name}</span>
            {side === "do" && f.open && f.n > 0 && <span className="flex items-baseline gap-2 flex-wrap"><span className="font-mono text-[15px] font-bold tracking-[-0.01em]">{money(f.gbp)}</span><span className="text-[11.5px] font-semibold">{f.n} open</span></span>}
            {side === "need" && f.open && <NeedLine f={f} m={medians.find((m) => m.fieldId === f.id)} few={few} />}
            {/* what a field is made of (client call 2026-10-19, item 2: "are these the brick types?") */}
            {f.kinds.length > 0 && <span className="text-[11.5px] leading-[1.35]">{f.kinds.length} kind{f.kinds.length === 1 ? "" : "s"} of job: {f.kinds.slice(0, 2).join(" · ")}{f.kinds.length > 2 ? "…" : ""}</span>}
            {!f.open ? <span className="text-[12px] font-semibold">Not open for posting yet</span>
              : side === "do" && f.n === 0 && <span className="text-[12px] font-semibold">Nothing open here yet<br /><span className="font-normal">Be the first to post one →</span></span>}
          </>);
          const href = side === "need" ? (f.companies > 0 ? `/directory?field=${f.id}` : `/jobs/new?field=${f.id}`) : f.n > 0 ? `/market?field=${f.id}` : `/jobs/new?field=${f.id}`;
          const look = { background: themed(f.room), color: themed(f.deep) };
          const cls = "rounded-[20px] p-4 grid gap-1.5 content-start min-h-[148px]";
          // a field not open yet has no market to open: it is shown, and said, but is not a link
          return f.open
            ? <Link key={f.id} href={href} title={f.gloss ?? undefined} className={`${cls} hoverable`} style={look}>{body}</Link>
            : <div key={f.id} title={f.gloss ?? undefined} className={`${cls} border border-dashed`} style={{ ...look, borderColor: themed(f.deep) }}>{body}</div>;
        })}
      </div>
      {e && (
        <Link href={e.side === "do" ? `/market?field=${e.field.id}` : `/directory?field=${e.field.id}`} className="flex items-center justify-between gap-x-6 gap-y-1 flex-wrap rounded-[22px] bg-ink text-paper px-6 py-3 text-[13.5px] hover:opacity-95">
          <span>You are now entering <b>( {e.field.name} )</b>{e.side === "do"
            ? <>: {e.n} of the {e.of} jobs open right now {e.n === 1 ? "is" : "are"} in it{e.most ? ", more than any other field" : ""}</>
            : <>: {e.companies} {e.companies === 1 ? "company has" : "companies have"} finished work in it{e.most ? ", more than any other field" : ""}</>}</span>
          <span className="font-mono text-[11.5px] text-on-ink-2">{e.side === "do"
            ? e.aside.kind === "table" ? `${money(e.aside.gbp)} on the table` : `${e.aside.name} is the biggest at ${money(e.aside.gbp)}`
            : `${e.settled} settled`}</span>
        </Link>
      )}
    </>
  );
}

/** A field read for someone who needs work done: who finished work in it, and its median once there are enough settlements to say one. */
function NeedLine({ f, m, few }: { f: RailField; m: Median | undefined; few: number }) {
  if (f.companies === 0) return <span className="text-[12px] font-semibold">Nobody has finished work here yet<br /><span className="font-normal">Post the first job →</span></span>;
  const who = `${f.companies} ${f.companies === 1 ? "company" : "companies"}, ${f.settled} settled`;
  if (!m || m.thin || m.p50 === null) return <span className="text-[12px] font-semibold">{who}<br /><span className="font-normal">Under {few} settled in the last year, so no median</span></span>;
  return <span className="text-[12px] font-semibold"><span className="text-[15px] font-bold"><Amount minor={m.p50} currency={m.currency} /></span> median<br /><span className="font-normal">{who}</span></span>;
}
