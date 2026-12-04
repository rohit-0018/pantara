// The strips under the head of a record: its figures as one hairline strip, as Saved, Shortlist and Societies draw theirs (2026-11-28:
// "why does all of it look bad"; before that the client call of 2026-11-26: "in a clean, smooth format, like Home"), the lead cell carrying
// who confirmed the work as one bar split by company; the owner's two doors; the companies you have both worked with; and above the head the two sides a person shows (the work
// profile this page is, and Pantara Life a tab away). How the score is made lives in Score.tsx.
import Link from "next/link";
import { span } from "@/modules/jobs/work-queries";
import { SETTLED_STATES } from "@/core/settled";
import { fmtMonth } from "@/core/when";
import { compact } from "@/ui/proto";
import { Approx } from "@/ui/Approx";
import { SOCIAL_HUE } from "@/modules/accounts/ui/CardFaces";
import { RECORD_HUE } from "./Hero";
import { NamePeek } from "./NamePeek";
import { peekOf, type Peeks } from "./peeks";
import { initialsFor } from "./initials";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";
import "./depth.css";

type Delivery = RecordView["deliveries"][number];

/** Money per currency, never summed across them; the currency with the most settled jobs leads. */
function settled(rows: Delivery[]) {
  const m = new Map<string, { minor: bigint; n: number }>();
  // settled is both ticked (core/settled), paid through a hold or between the two sides: "paid" alone read 0 beside "1 work confirmed"
  for (const d of rows) if ((SETTLED_STATES as readonly string[]).includes(d.state)) { const c = m.get(d.currency) ?? { minor: 0n, n: 0 }; c.minor += d.price; c.n++; m.set(d.currency, c); }
  const sorted = [...m.entries()].sort((a, z) => z[1].n - a[1].n);
  return { lead: sorted[0] ? { currency: sorted[0][0], minor: sorted[0][1].minor } : null, others: Math.max(0, sorted.length - 1) };
}

type Tile = { label: string; figure: React.ReactNode; sub?: React.ReactNode };

/** The record's figures as tiles: the money settled, the jobs taken on and handed back, and for a signed-in reader the work it put up, who
 *  it worked with and the work it ticked for others; then its age. The lead "Work confirmed" tile and its split bar by company went
 *  (the owner 2026-12-04: "remove the content"): the count is on the Work profile tile above the head and on the Wall tab. The last row is
 *  always full, as on Home. */
export function Tiles({ r, x }: { r: RecordView; x: RecordExtras; peek?: Peeks }) {
  // a demo row is drawn with its mark but counts only on a demo company's own record, as deliveriesTotal does (24 E-8)
  const counted = r.company.demo ? r.deliveries : r.deliveries.filter((d) => !d.demo);
  const s = settled(counted);
  const money = s.lead ? compact(s.lead.minor, s.lead.currency, false, true) : null;
  // eslint-disable-next-line react-hooks/purity -- the age of the record at the moment the page was drawn
  const ms = Date.now() - new Date(r.company.created_at).getTime();
  const rest: Tile[] = [
    { label: "Settled to them", figure: money ? <>{money.symbol}{money.figure}{money.unit}</> : "0",
      sub: s.lead ? <>{s.others ? `Plus ${s.others} other ${s.others === 1 ? "currency" : "currencies"}` : <Approx minor={s.lead.minor} currency={s.lead.currency} />}</> : "Paid on confirmed work" },
    { label: "Taken on", figure: r.tallies.accepted },
    { label: "Handed back", figure: r.tallies.failed },
    ...(x.counts ? [
      { label: "Jobs posted", figure: x.counts.issued },
      { label: "Worked with", figure: x.counts.worked, sub: x.counts.worked === 1 ? "company" : "companies" },
      { label: "They confirmed", figure: x.counts.accepted },
    ] : []),
    { label: "On Pantara", figure: ms < 3600_000 ? "<1h" : span(ms), sub: `Since ${fmtMonth(r.company.created_at, undefined, true)}` },
  ];
  // the last row is filled, never half empty (Home's rule)
  const left = rest.length % 4, last = rest.length - 1;
  const fill = (i: number) => [i === last && rest.length % 2 ? "col-span-2" : "", left === 1 && i === last ? "lg:col-span-4" : left === 2 && i >= last - 1 ? "lg:col-span-2" : left === 3 && i === last ? "lg:col-span-2" : rest.length % 2 && i === last ? "lg:col-span-1" : ""].join(" ").trim();
  return (
    <section aria-label="The record in figures" className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] min-w-0">
      {rest.map((t, i) => <TileCard key={t.label} t={t} className={fill(i)} />)}
    </section>
  );
}

/** One cell of the strip: the figure, what it counts, and a line under it. */
function TileCard({ t, className }: { t: Tile; className?: string }) {
  return (
    <div className={`rec-fig bg-surface grid content-between gap-3 px-4 md:px-5 py-4 min-w-0 text-ink ${className ?? ""}`}>
      <span className="grid gap-1 min-w-0">
        <b className={`font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]`}>{t.figure}</b>
        <span className="text-[13px] font-semibold text-ink">{t.label}</span>
        {t.sub && <span className="text-[12.5px] leading-[1.35] text-ink-2">{t.sub}</span>}
      </span>
    </div>
  );
}

/** The owner's two doors: putting work up, and telling the network what they take. */
export function OwnerDoors({ x }: { x: RecordExtras }) {
  const a = x.availability;
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <div className="rec-tile rounded-[20px] p-5 grid gap-2 content-start">
        <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em]">Put work up</h3>
        <div className="flex gap-x-4 gap-y-1.5 flex-wrap text-[13px] font-semibold">
          <Link className="underline underline-offset-4 decoration-line hover:decoration-ink" href="/work?side=issued">{x.openPosted ?? 0} {x.openPosted === 1 ? "job" : "jobs"} open now</Link>
          <Link className="underline underline-offset-4 decoration-line hover:decoration-ink" href="/jobs/new">Post a job</Link>
          <Link className="underline underline-offset-4 decoration-line hover:decoration-ink" href="/studio">Open the Studio</Link>
        </div>
      </div>
      <div className="rec-tile rounded-[20px] p-5 grid gap-2 content-start">
        <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em]">What you will take on</h3>
        <p className="text-[13px] text-ink-2 leading-[1.5]">
          {!a ? "Not said yet." : a.available ? <>Available{a.fields?.length ? <> for {a.fields.join(", ")}</> : null}{a.note ? <>: {a.note}</> : "."}</> : "Not taking work right now."}
        </p>
        <Link className="w-fit text-[13px] font-semibold underline underline-offset-4 decoration-line hover:decoration-ink" href="/network">Set it on the network</Link>
      </div>
    </div>
  );
}

/** On someone else's record, the companies you have both worked with (client call 2026-10-19, item 8): a reason to trust, or to ask. A card of
 *  the right column (the owner 2026-12-04: "clean up companies you have both worked with"): the count in the heading, then a row each. */
export function Mutuals({ m, name, peek }: { m: { named: { handle: string; name: string; face?: string | null }[]; unlisted: number }; name: string; peek?: Peeks }) {
  const n = m.named.length + m.unlisted;
  if (n === 0) return null;
  const SHOWN = 5;
  const more = Math.max(0, m.named.length - SHOWN);
  return (
    <section className="rec-side-card" aria-labelledby="mutuals-h">
      <h2 id="mutuals-h" className="rec-side-h">You both worked with <span className="text-ink-3 font-semibold tabular-nums">{n}</span></h2>
      {m.named.length > 0 && (
        <ul className="grid gap-2.5">
          {m.named.slice(0, SHOWN).map((c) => (
            <li key={c.handle} className="flex items-center gap-3 min-w-0">
              <span aria-hidden className="size-8 shrink-0 rounded-[10px] bg-sunk grid place-items-center text-[10.5px] font-bold text-ink">{initialsFor(c.name, c.handle)}</span>
              <NamePeek name={c.name} handle={c.handle} face={c.face} className="font-semibold text-[14px] text-ink truncate" {...peekOf(peek, c.handle)} />
            </li>
          ))}
        </ul>
      )}
      {(more > 0 || m.unlisted > 0) && (
        <p className="text-[12.5px] text-ink-3">
          {more > 0 && <>and {more} more</>}
          {m.unlisted > 0 && <>{more > 0 ? ", " : m.named.length ? "and " : ""}{m.unlisted === 1 ? "1 company not in the directory" : `${m.unlisted} companies not in the directory`}</>}
        </p>
      )}
    </section>
  );
}

/** The two sides of a record, first on the page (legacy components/Halves.tsx): the work profile, which this page is, and Pantara Life, the
 *  people's social cards a tab away. Two tiles of one shape (2026-11-26: a line beside a box read as "not consistent shapes"). The Life
 *  figure counts only the items this viewer may read (profilesFor). */
export function Sides({ r }: { r: RecordView }) {
  // Pantara Life is coming soon (Kirill 2026-12-03: "social card is Pantara Life, put it as coming soon"): its side says so to everyone
  const fig = "font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums";
  const tile = "rec-tile flex-1 min-w-0 flex items-center justify-between gap-3 rounded-[18px] px-4 py-3";
  return (
    <nav aria-label="The two sides" className="flex flex-col sm:flex-row gap-2">
      <span aria-current="page" className={tile} style={{ "--tint": RECORD_HUE.solid, boxShadow: `inset 0 0 0 1.5px ${RECORD_HUE.solid}` } as React.CSSProperties}>
        <b className="text-[14.5px] font-[650]">Work profile</b>
        <span className="flex items-baseline gap-1.5 text-[12.5px] text-ink-2"><span className={`${fig} text-ink`}>{r.deliveriesTotal}</span>confirmed</span>
      </span>
      <span className={tile} style={{ "--tint": SOCIAL_HUE.solid, boxShadow: "inset 0 0 0 1px var(--color-line)" } as React.CSSProperties}>
        <b className="text-[14.5px] font-[650]">Social profile <span className="font-semibold text-ink-2">(Pantara Life)</span></b>
        <span className="rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: "var(--house-room)", color: "var(--house-ink)" }}>Coming soon</span>
      </span>
    </nav>
  );
}
