// The wall (prototype · BrickWall + the In brief list): job cards in a masonry, each with its field's rule, its state, its price as the
// figure, its deadline bar and its poster; past the first dozen, the rest of the page one line each. A card says a thing once: no
// description that only repeats the title, no "too few to say" per card (the list heading says that once), one button and one More.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { JobCard, StateMark, FieldMark, Money, type Hue } from "@/ui/proto";
import { MarketMoves } from "./MarketMoves";
import type { cardFacts } from "@/modules/jobs/market-queries";
import type { market } from "@/modules/jobs/queries";
import type { typicalPrice } from "@/modules/prices/queries";
import type { Actor } from "@/core/session";

type Row = Awaited<ReturnType<typeof market>>["rows"][number];
type Typical = Awaited<ReturnType<typeof typicalPrice>>;
export type Facts = Awaited<ReturnType<typeof cardFacts>>;
const CARDS = 12;
type Tz = Parameters<typeof fmtDate>[1];

/** What the field typically pays, or nothing: a thin figure is said once over the list, not on every card. */
export function typicalLine(t: Typical | undefined) {
  return !t || t.thin ? null : `typical price ${fmt(t.p50!, t.currency)} (from ${t.n})`;
}

/** The description less what the title already said (and, on a demo row, less the line the demo mark already says): null when nothing is left. */
export function briefOf(title: string, description: string | null, demo = false) {
  if (!description) return null;
  let d = description.trim();
  const t = title.trim().replace(/[.!?]+$/, "");
  if (d.toLowerCase().startsWith(t.toLowerCase())) d = d.slice(t.length).replace(/^[\s.:;,–—-]+/, "");
  if (demo) d = d.replace(/^Demonstration row\.?\s*/i, "");
  d = d.trim();
  return d.length > 2 ? d : null;
}

export function hueOf(row: Pick<Row, "field_id" | "hue_room" | "hue_deep">, solids: Map<string, string>): Hue {
  return { solid: solids.get(row.field_id) ?? row.hue_deep, room: row.hue_room, deep: row.hue_deep };
}

/** A demo row is marked, quietly: it is a fact about the row, not a warning. */
function Demo() {
  return <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3 rounded-full border border-line px-1.5" title="A sample row on this build, not a real job">demo</span>;
}

export function MarketCard({ j, solids, typical, actor, tz, facts }: { j: Row; solids: Map<string, string>; typical: Map<string, Typical>; actor: Actor | null; tz: Tz; facts: Facts }) {
  const brief = briefOf(j.title, j.description, j.demo);
  const line = typicalLine(typical.get(`${j.field_id}:${j.currency}`));
  const looks = facts.looks.get(j.id) ?? 0;
  return (
    <JobCard code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: hueOf(j, solids) }} price={j.price} currency={j.currency}
      deadline={j.deadline} from={j.posted_at} note={j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"} href={`/jobs/${j.code}`}
      by={<>{j.poster_name}{j.poster_score !== null && <span className="font-normal text-ink-3"> · score {j.poster_score}</span>}</>} byHref={`/record/${j.poster_handle}`}
      tags={<>{looks > 0 && <span>· {looks} {looks === 1 ? "company" : "companies"} looked</span>}{j.visibility === "society" && <span className="font-semibold" title="Posted to a room: only its members see it; it is not on the open market">· room members only</span>}{facts.waiting.has(j.id) && <span className="font-semibold" title="A step of a project: it can be taken once the work it waits on is confirmed">· waits on an earlier step</span>}{j.demo && <Demo />}</>}
      action={<MarketMoves job={{ ...j, holder_company_id: j.holder_company_id, company_id: j.poster_company_id }} actor={actor} saved={facts.saved.has(j.id)} needsCheck={facts.identityOnly.has(j.id)} blocked={facts.blocked.has(j.id)} waiting={facts.waiting.has(j.id)} />}>
      {brief && <p className="text-[13.5px] leading-[1.45] text-ink-2 line-clamp-3">{brief}</p>}
      {line && <p className="text-[12px] text-ink-3">{line}</p>}
    </JobCard>
  );
}

export function MarketWall({ rows, solids, typical, actor, tz, facts }: { rows: Row[]; solids: Map<string, string>; typical: Map<string, Typical>; actor: Actor | null; tz: Tz; facts: Facts }) {
  const cards = rows.slice(0, CARDS); const brief = rows.slice(CARDS);
  return (
    <div className="grid gap-8">
      {/* a grid, not columns: the cards of a row stand the same height, so their buttons sit on one line */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {cards.map((j) => <div key={j.id} className="grid min-w-0"><MarketCard j={j} solids={solids} typical={typical} actor={actor} tz={tz} facts={facts} /></div>)}
      </div>
      {brief.length > 0 && (
        <section className="grid gap-2" aria-label="In brief">
          <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>In brief · {brief.length} more on this page</div>
          <ul className="grid gap-1.5">
            {brief.map((j) => { const line = typicalLine(typical.get(`${j.field_id}:${j.currency}`)); return (
              <li key={j.id} className="rounded-[20px] bg-surface px-4 py-2.5 flex items-center gap-3 flex-wrap min-w-0" style={{ boxShadow: `inset 4px 0 0 ${hueOf(j, solids).solid}` }}>
                <FieldMark id={j.field_id} hue={hueOf(j, solids)} size={20} />
                <Link href={`/jobs/${j.code}`} className="font-semibold text-[13.5px] hover:underline min-w-0 grow basis-[calc(100%-2rem)] break-words sm:basis-0 sm:truncate">{j.title}</Link>
                <span className="flex items-center gap-3 pl-8 sm:pl-0 sm:contents"><StateMark state={j.state} size="sm" />{j.demo && <Demo />}
                <span className="text-[12px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span>
                <Money minor={j.price} currency={j.currency} size={15} /></span>
                <span className="basis-full text-[12px] text-ink-3 pl-8">by <Link href={`/record/${j.poster_handle}`} className="underline">{j.poster_name}</Link>{line && <> · {line}</>} · <span className="font-mono whitespace-nowrap">{j.code}</span></span>
              </li>
            ); })}
          </ul>
        </section>
      )}
    </div>
  );
}
