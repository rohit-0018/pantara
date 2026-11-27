// The strips under the head of a record: its figures as tiles the way Home draws Your Pantara (client call 2026-11-26, 35:34: "the data
// that's displayed here needs to be in a clean, smooth format, like Home"), the lead tile carrying who confirmed the work as one bar split
// by company; the owner's two doors; the companies you have both worked with; and above the head the two sides a person shows (the work
// profile this page is, and Pantara Life a tab away). How the score is made lives in Score.tsx.
import Link from "next/link";
import { span } from "@/modules/jobs/work-queries";
import { SETTLED_STATES } from "@/core/settled";
import { fmtMonth } from "@/core/when";
import { Label, compact } from "@/ui/proto";
import { Approx } from "@/ui/Approx";
import { SOCIAL_HUE } from "@/modules/accounts/ui/CardFaces";
import { RECORD_HUE } from "./Hero";
import { NamePeek } from "./NamePeek";
import { peekOf, type Peeks } from "./peeks";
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

/** One colour a company in the split bar: field hues in turn, the long tail in iron. */
const PART = ["var(--color-d-in)", "var(--color-d-pr)", "var(--color-d-ds)", "var(--color-d-gr)", "var(--color-d-le)", "var(--color-d-cp)"];
const partHue = (i: number) => PART[i] ?? "var(--color-iron)";

/** Who confirmed the work, one bar split by company (as Home splits the jobs open by field): each part as wide as its share, a 2px gap
 *  between parts; under it the first four by name, each name opening its card. */
function WhoBar({ r, peek }: { r: RecordView; peek?: Peeks }) {
  const by = new Map<string, { name: string; handle: string; face: string | null; n: number }>();
  for (const d of r.deliveries) { const e = by.get(d.poster_handle) ?? { name: d.poster_name, handle: d.poster_handle, face: d.poster_face, n: 0 }; e.n++; by.set(d.poster_handle, e); }
  const rows = [...by.values()].sort((a, z) => z.n - a.n);
  if (rows.length === 0) return null;
  const drawn = rows.slice(0, 24), shown = rows.slice(0, 4), more = rows.length - shown.length;
  return (
    <div className="grid gap-2 w-full">
      <div className="flex gap-[2px] h-3.5 w-full" role="img" aria-label={`Confirmed by ${rows.length} ${rows.length === 1 ? "company" : "companies"}: ${rows.slice(0, 6).map((w) => `${w.name} ${w.n}`).join(", ")}${rows.length > 6 ? ", and more" : ""}`}>
        {drawn.map((w, i) => <span key={w.handle} title={`${w.name} · ${w.n}`} className="grow-x h-full first:rounded-l-full last:rounded-r-full" style={{ flexGrow: w.n, flexBasis: 0, background: partHue(i), "--delay": `${i * 50}ms` } as React.CSSProperties} />)}
      </div>
      <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-ink-2">
        {shown.map((w, i) => (
          <li key={w.handle} className="inline-flex items-center gap-1.5 min-w-0">
            <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: partHue(i) }} />
            <NamePeek name={w.name} handle={w.handle} face={w.face} className="text-ink" {...peekOf(peek, w.handle)} />
            <b className="font-semibold text-ink tabular-nums">{w.n}</b>
          </li>
        ))}
        {more > 0 && <li className="text-ink-3">+{more} more</li>}
      </ul>
    </div>
  );
}

type Tile = { label: string; figure: React.ReactNode; sub?: React.ReactNode; tint: string; chart?: React.ReactNode };

/** The record's figures as tiles: the work confirmed leads, wide, with who confirmed it; then the money settled, the jobs taken on and
 *  handed back, and for a signed-in reader the work it put up, who it worked with and the work it ticked for others; then its age.
 *  The last row is always full, as on Home. */
export function Tiles({ r, x, peek }: { r: RecordView; x: RecordExtras; peek?: Peeks }) {
  // a demo row is drawn with its mark but counts only on a demo company's own record, as deliveriesTotal does (24 E-8)
  const counted = r.company.demo ? r.deliveries : r.deliveries.filter((d) => !d.demo);
  const s = settled(counted);
  const companies = new Set(counted.map((d) => d.poster_handle)).size;
  const top = Math.max(0, ...[...counted.reduce((m, d) => m.set(d.poster_handle, (m.get(d.poster_handle) ?? 0) + 1), new Map<string, number>()).values()]);
  const money = s.lead ? compact(s.lead.minor, s.lead.currency, false, true) : null;
  // eslint-disable-next-line react-hooks/purity -- the age of the record at the moment the page was drawn
  const ms = Date.now() - new Date(r.company.created_at).getTime();
  const lead: Tile = {
    label: "Work confirmed", figure: r.deliveriesTotal, tint: "var(--color-verified)",
    sub: companies ? `By ${companies} ${companies === 1 ? "company" : "companies"}${companies > 1 && counted.length ? ` · ${Math.round((top / counted.length) * 100)}% from one` : ""}` : "None yet",
    chart: r.deliveries.length ? <WhoBar r={r} peek={peek} /> : undefined,
  };
  const rest: Tile[] = [
    { label: "Settled to them", tint: "var(--color-gold)", figure: money ? <>{money.symbol}{money.figure}{money.unit}</> : "0",
      sub: s.lead ? <>{s.others ? `Plus ${s.others} other ${s.others === 1 ? "currency" : "currencies"}` : <Approx minor={s.lead.minor} currency={s.lead.currency} />}</> : "Paid on confirmed work" },
    { label: "Taken on", tint: "var(--color-open)", figure: r.tallies.accepted, sub: "Jobs, ever" },
    { label: "Handed back", tint: "var(--color-disputed)", figure: r.tallies.failed, sub: "After delivery, or a lost dispute" },
    ...(x.counts ? [
      { label: "Jobs posted", tint: "var(--color-brand)", figure: x.counts.issued, sub: "Work they put up" },
      { label: "Worked with", tint: "var(--color-d-pr)", figure: x.counts.worked, sub: x.counts.worked === 1 ? "Company, either side" : "Companies, either side" },
      { label: "They confirmed", tint: "var(--color-verified)", figure: x.counts.accepted, sub: "Other companies' work" },
    ] : []),
    { label: "On Pantara", tint: "var(--color-ink-3)", figure: ms < 3600_000 ? "<1h" : span(ms), sub: `Since ${fmtMonth(r.company.created_at, undefined, true)}` },
  ];
  // the lead takes two columns, and two rows where it has its chart; the last row is filled, never half empty (Home's rule)
  const cells = (lead.chart ? 4 : 2) + rest.length, left = cells % 4, last = rest.length - 1;
  const fill = (i: number) => [i === last && rest.length % 2 ? "col-span-2" : "", left === 1 && i === last ? "lg:col-span-4" : left === 2 && i >= last - 1 ? "lg:col-span-2" : left === 3 && i === last ? "lg:col-span-2" : rest.length % 2 && i === last ? "lg:col-span-1" : ""].join(" ").trim();
  return (
    <section aria-label="The record in figures" className="grid grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
      <TileCard t={lead} className={`col-span-2 ${lead.chart ? "lg:row-span-2" : ""}`} big i={0} />
      {rest.map((t, i) => <TileCard key={t.label} t={t} className={fill(i)} i={i + 1} />)}
    </section>
  );
}

function TileCard({ t, className, big, i }: { t: Tile; className?: string; big?: boolean; i: number }) {
  return (
    <div className={`rec-tile arrive grid content-between gap-2.5 min-h-[118px] rounded-[20px] p-4 min-w-0 text-ink ${className ?? ""}`} style={{ "--tint": t.tint, "--delay": `${i * 45}ms` } as React.CSSProperties}>
      <span className="text-[13px] font-semibold text-ink-2">{t.label}</span>
      <span className="grid gap-1 min-w-0">
        <b className={`font-display font-[800] ${big ? "text-[clamp(40px,4.4vw,60px)]" : "text-[clamp(28px,3.1vw,40px)]"} leading-[1.02] tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]`}>{t.figure}</b>
        {t.sub && <span className="text-[13px] leading-[1.35] text-ink-2">{t.sub}</span>}
      </span>
      {t.chart}
    </div>
  );
}

/** The owner's two doors: putting work up, and telling the network what they take. */
export function OwnerDoors({ x }: { x: RecordExtras }) {
  const a = x.availability;
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <div className="rec-tile rounded-[20px] p-5 grid gap-1.5 content-start" style={{ "--tint": "var(--color-brand)" } as React.CSSProperties}>
        <Label>Make</Label>
        <h3 className="font-display font-[800] text-[19px] tracking-[-0.03em]">Put work up</h3>
        <div className="flex gap-4 flex-wrap text-[13px] font-semibold mt-1">
          <Link className="hover:underline" href="/work?side=issued">{x.openPosted ?? 0} {x.openPosted === 1 ? "job" : "jobs"} open now →</Link>
          <Link className="hover:underline" href="/jobs/new">Post a job →</Link>
          <Link className="hover:underline" href="/studio">Open the Studio →</Link>
        </div>
      </div>
      <div className="rec-tile rounded-[20px] p-5 grid gap-1.5 content-start" style={{ "--tint": "var(--color-verified)" } as React.CSSProperties}>
        <Label>Availability</Label>
        <h3 className="font-display font-[800] text-[19px] tracking-[-0.03em]">What you will take on</h3>
        <p className="text-[13px] text-ink-2 leading-[1.5]">
          {!a ? "Not said yet." : a.available ? <>Available{a.fields?.length ? <> for {a.fields.join(", ")}</> : null}{a.note ? <>: {a.note}</> : "."}</> : "Not taking work right now."}
        </p>
        <Link className="text-[13px] font-semibold hover:underline mt-1" href="/network">Set it on the network →</Link>
      </div>
    </div>
  );
}

/** On someone else's record, the companies you have both worked with (client call 2026-10-19, item 8): a reason to trust, or to ask. */
export function Mutuals({ m, name, peek }: { m: { named: { handle: string; name: string; face?: string | null }[]; unlisted: number }; name: string; peek?: Peeks }) {
  const n = m.named.length + m.unlisted;
  if (n === 0) return null;
  const SHOWN = 6;
  return (
    <section className="rounded-[20px] bg-surface border border-line p-4 md:p-5 grid gap-2" aria-labelledby="mutuals-h">
      <h2 id="mutuals-h" className="font-display font-[800] text-[17px] tracking-[-0.02em]">{n === 1 ? "1 company" : `${n} companies`} you and {name} have both worked with</h2>
      <p className="text-[13.5px] leading-[1.5]">
        {m.named.slice(0, SHOWN).map((c, i) => <span key={c.handle}>{i > 0 && ", "}<NamePeek name={c.name} handle={c.handle} face={c.face} className="font-semibold" {...peekOf(peek, c.handle)} /></span>)}
        {m.named.length > SHOWN && <span className="text-ink-2">, and {m.named.length - SHOWN} more</span>}
        {m.unlisted > 0 && <span className="text-ink-2">{m.named.length ? ", and " : ""}{m.unlisted === 1 ? "1 company not in the directory" : `${m.unlisted} companies not in the directory`}</span>}
      </p>
    </section>
  );
}

/** The two sides of a record, first on the page (legacy components/Halves.tsx): the work profile, which this page is, and Pantara Life, the
 *  people's social cards a tab away. Two tiles of one shape (2026-11-26: a line beside a box read as "not consistent shapes"). The Life
 *  figure counts only the items this viewer may read (profilesFor). */
export function Sides({ r }: { r: RecordView }) {
  const shared = r.profiles.reduce((n, p) => n + (p.social ? Object.values(p.social).reduce<number>((k, v) => k + (Array.isArray(v) ? v.length : v ? 1 : 0), 0) : 0), 0);
  const self = r.viewerKind === "self";
  if (!shared && !self) return null; // nothing on the other side: no tile pointing at it
  const fig = "font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums";
  const tile = "rec-tile flex-1 min-w-0 flex items-center justify-between gap-3 rounded-[18px] px-4 py-3";
  return (
    <nav aria-label="The two sides" className="flex flex-col sm:flex-row gap-2">
      <span aria-current="page" className={tile} style={{ "--tint": RECORD_HUE.solid, boxShadow: `inset 0 0 0 1.5px ${RECORD_HUE.solid}` } as React.CSSProperties}>
        <b className="text-[14.5px] font-[650]">Work profile</b>
        <span className="flex items-baseline gap-1.5 text-[12.5px] text-ink-2"><span className={`${fig} text-ink`}>{r.deliveriesTotal}</span>confirmed</span>
      </span>
      <a href={shared ? "#people" : "/settings#cards"} className={`${tile} transition-shadow hover:shadow-[inset_0_0_0_1.5px_var(--tint)] focus-visible:outline-2 focus-visible:outline-ink`} style={{ "--tint": SOCIAL_HUE.solid } as React.CSSProperties}>
        <b className="text-[14.5px] font-[650]">Pantara Life</b>
        <span className="flex items-baseline gap-1.5 text-[12.5px] text-ink-2">{shared ? <><span className={`${fig} text-ink`}>{shared}</span>shared</> : "Write yours →"}</span>
      </a>
    </nav>
  );
}
