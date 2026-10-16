// The wall (prototype · BrickWall + the In brief list): job cards in a masonry, each with its field's rule, its state, its price, its
// deadline bar, its poster and what the field typically pays; past the first dozen, the rest of the page one line each.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { JobCard, StateMark, FieldMark, Money, type Hue } from "@/ui/proto";
import { DemoMark } from "@/ui/prim";
import { JobControls } from "@/modules/jobs/ui/JobControls";
import type { market } from "@/modules/jobs/queries";
import type { typicalPrice } from "@/modules/prices/queries";
import type { Actor } from "@/core/session";

type Row = Awaited<ReturnType<typeof market>>["rows"][number];
type Typical = Awaited<ReturnType<typeof typicalPrice>>;
const CARDS = 12;
type Tz = Parameters<typeof fmtDate>[1];

/** What the field typically pays, or that there are too few settled jobs to say. */
export function typicalLine(t: Typical | undefined) {
  return !t || t.thin ? `typical price: too few settled jobs to say (${t?.n ?? 0} so far)` : `typical price ${fmt(t.p50!, t.currency)} (from ${t.n})`;
}

export function hueOf(row: Pick<Row, "field_id" | "hue_room" | "hue_deep">, solids: Map<string, string>): Hue {
  return { solid: solids.get(row.field_id) ?? row.hue_deep, room: row.hue_room, deep: row.hue_deep };
}

export function MarketCard({ j, solids, typical, actor, tz }: { j: Row; solids: Map<string, string>; typical: Map<string, Typical>; actor: Actor | null; tz: Tz }) {
  return (
    <JobCard code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: hueOf(j, solids) }} price={j.price} currency={j.currency}
      deadline={j.deadline} from={j.posted_at} note={j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"} href={`/jobs/${j.code}`}
      by={j.poster_name} byHref={`/record/${j.poster_handle}`}
      action={<JobControls quiet job={{ ...j, holder_company_id: j.holder_company_id, company_id: j.poster_company_id }} actor={actor} compact />}>
      {j.description && <p className="text-[13px] text-ink-2 line-clamp-3">{j.description}</p>}
      <div className="text-[11.5px] text-ink-3 grid gap-0.5">
        <span>{typicalLine(typical.get(`${j.field_id}:${j.currency}`))}</span>
        <span>{j.posted_at && <>posted {fmtDate(j.posted_at, tz)}</>}{j.poster_score !== null && <> · poster score {j.poster_score}</>}{j.demo && <DemoMark />}</span>
      </div>
    </JobCard>
  );
}

export function MarketWall({ rows, solids, typical, actor, tz }: { rows: Row[]; solids: Map<string, string>; typical: Map<string, Typical>; actor: Actor | null; tz: Tz }) {
  const cards = rows.slice(0, CARDS); const brief = rows.slice(CARDS);
  return (
    <div className="grid gap-8">
      <div className="columns-1 md:columns-2 xl:columns-3 gap-4">
        {cards.map((j) => <div key={j.id} className="break-inside-avoid mb-4"><MarketCard j={j} solids={solids} typical={typical} actor={actor} tz={tz} /></div>)}
      </div>
      {brief.length > 0 && (
        <section className="grid gap-2" aria-label="In brief">
          <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>In brief · {brief.length} more on this page</div>
          <ul className="grid gap-1.5">
            {brief.map((j) => (
              <li key={j.id} className="rounded-[20px] bg-surface px-4 py-2.5 flex items-center gap-3 flex-wrap min-w-0" style={{ boxShadow: `inset 4px 0 0 ${hueOf(j, solids).solid}` }}>
                <FieldMark id={j.field_id} hue={hueOf(j, solids)} size={20} />
                <Link href={`/jobs/${j.code}`} className="font-semibold text-[13.5px] hover:underline min-w-0 truncate flex-1">{j.title}</Link>
                <span className="font-mono text-[11.5px] text-ink-3">{j.code}</span>
                <StateMark state={j.state} size="sm" />
                <span className="text-[11.5px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span>
                <Money minor={j.price} currency={j.currency} size={14} />
                <span className="basis-full text-[11px] text-ink-3 pl-8">{typicalLine(typical.get(`${j.field_id}:${j.currency}`))} · by <Link href={`/record/${j.poster_handle}`} className="underline">{j.poster_name}</Link></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
