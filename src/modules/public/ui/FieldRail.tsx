// The front door's rail (legacy /welcome): one tile per field, each a door into its market, richest first; then the dark strip that says
// which field you are now entering and, at its right, the other superlative. Every figure is a count of rows the page read. In the house's
// look (Kirill's call 2026-11-26): no ordinals, no monospace, and the house's tile (globals .tile), its field's room on paper and a tint of
// the field on the night ground, the words in the house's ink.
import Link from "next/link";
import { compact } from "@/ui/proto";
import { Amount } from "@/ui/Approx";
import { entering, type FieldTally } from "../door";

export type RailField = FieldTally & { pos: number; gloss: string | null; solid: string; room: string; deep: string; kinds: string[] };
type Median = { fieldId: string; n: number; thin: boolean; p50: bigint | null; currency: string };

const money = (gbp: number) => { const c = compact(gbp, "GBP", false, true); return `${c.symbol}${c.figure}${c.unit}`; };

export function FieldRail({ fields, side, medians, few }: { fields: RailField[]; side: "do" | "need"; medians: Median[]; few: number }) {
  const e = entering(fields, side);
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5" role="group" aria-label="Fields">
        {fields.map((f) => {
          const body = (<>
            <span className="display text-[20px] leading-[1.05] mt-auto" style={{ wordSpacing: 0 }}>{f.name}</span>
            {side === "do" && f.open && f.n > 0 && <span className="flex items-baseline gap-2 flex-wrap"><span className="text-[16px] font-bold tabular-nums tracking-[-0.01em]">{money(f.gbp)}</span><span className="text-[12px] font-semibold text-ink-2">{f.n} open</span></span>}
            {side === "need" && f.open && <NeedLine f={f} m={medians.find((m) => m.fieldId === f.id)} few={few} />}
            {/* what a field is made of (client call 2026-10-19, item 2: "are these the brick types?") */}
            {f.kinds.length > 0 && <span className="text-[12px] leading-[1.35] text-ink-2">{f.kinds.length} kind{f.kinds.length === 1 ? "" : "s"} of job: {f.kinds.slice(0, 2).join(" · ")}{f.kinds.length > 2 ? "…" : ""}</span>}
            {!f.open ? <span className="text-[12px] font-semibold">Not open for posting yet</span>
              : side === "do" && f.n === 0 && <span className="text-[12px] font-semibold">Nothing open yet<br /><span className="font-normal text-ink-2">Post the first →</span></span>}
          </>);
          const href = side === "need" ? (f.companies > 0 ? `/directory?field=${f.id}` : `/jobs/new?field=${f.id}`) : f.n > 0 ? `/market?field=${f.id}` : `/jobs/new?field=${f.id}`;
          const look = { "--tile-solid": f.solid, "--tile-room": f.room, "--tile-deep": f.deep } as React.CSSProperties;
          const cls = "tile rounded-[20px] p-4 grid gap-1.5 content-start min-h-[136px]";
          // a field not open yet has no market to open: it is shown, and said, but is not a link
          return f.open
            ? <Link key={f.id} href={href} title={f.gloss ?? undefined} className={`${cls} hoverable`} style={look}>{body}</Link>
            : <div key={f.id} title={f.gloss ?? undefined} className={`${cls} border border-dashed`} style={{ ...look, borderColor: `color-mix(in srgb, ${f.solid} 55%, transparent)` }}>{body}</div>;
        })}
      </div>
      {e && (
        <Link href={e.side === "do" ? `/market?field=${e.field.id}` : `/directory?field=${e.field.id}`} className="flex items-center justify-between gap-x-6 gap-y-1 flex-wrap rounded-[22px] bg-brand-deep text-oink px-6 py-3 text-[13.5px] hover:opacity-95">
          <span>You are now entering <b>{e.field.name}</b>{e.side === "do"
            ? <>: {e.n} of the {e.of} jobs open right now {e.n === 1 ? "is" : "are"} in it{e.most ? ", more than any other field" : ""}</>
            : <>: {e.companies} {e.companies === 1 ? "company has" : "companies have"} finished work in it{e.most ? ", more than any other field" : ""}</>}</span>
          <span className="text-[12.5px] text-oink-2">{e.side === "do"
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
