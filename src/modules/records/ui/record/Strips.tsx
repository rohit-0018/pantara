// The strips under the hero (legacy/src/app/record/[handle]/page.tsx): who the work was for as one bar per counterparty, the facts
// in a row of small figures, the owner's two doors (put work up, what you will accept), the figures that matter, and above the hero the
// two cards a person shows (components/Halves.tsx): the work side this page is, and the social side a tab away. How the score is made
// lives in Score.tsx.
import Link from "next/link";
import { span } from "@/modules/jobs/work-queries";
import { SETTLED_STATES } from "@/core/settled";
import { H, Label, Fig, compact } from "@/ui/proto";
import { SOCIAL_HUE } from "@/modules/accounts/ui/CardFaces";
import { RECORD_HUE } from "./Hero";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";
import { Faced } from "@/ui/FaceName";

type Delivery = RecordView["deliveries"][number];

/** One bar per company that ticked work, tallest first; the tallest is drawn in ink, the rest in iron. */
export function WhoAccepted({ r }: { r: RecordView }) {
  const by = new Map<string, { name: string; handle: string; face: string | null; n: number }>();
  for (const d of r.deliveries) { const e = by.get(d.poster_handle) ?? { name: d.poster_name, handle: d.poster_handle, face: d.poster_face, n: 0 }; e.n++; by.set(d.poster_handle, e); }
  const rows = [...by.values()].sort((a, z) => z.n - a.n);
  if (rows.length === 0) return null;
  const top = rows[0]!; const shown = r.deliveries.length; const drawn = rows.slice(0, 40);
  return (
    <section className="grid gap-3">
      <H level={3}>Who it worked for</H>{/* the posters who confirmed its deliveries; they posted the work, they did not accept it (26 C-7) */}
      <div className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-3">
        <div className="flex items-end gap-[3px] h-[52px]" role="group" aria-label={`${rows.length} ${rows.length === 1 ? "company" : "companies"} confirmed its work, the most from one is ${top.n}`}>
          {drawn.map((w, i) => <Link key={w.handle} href={`/record/${w.handle}`} title={`${w.name} · ${w.n}`} aria-label={`${w.name}: ${w.n}`} className="flex-1 min-w-[4px] max-w-[48px] rounded-t-[8px] rounded-b-[2px] hover:opacity-90" style={{ height: `${Math.max(14, Math.round((w.n / top.n) * 100))}%`, background: i === 0 ? "var(--color-ink)" : "var(--color-iron)" }} />)}
        </div>
        {/* every bar is named: a single company drew one unlabelled black block (26 V-13) */}
        <ul className="flex gap-x-4 gap-y-1 flex-wrap text-[12.5px] text-ink-2">
          {drawn.slice(0, 6).map((w, i) => <li key={w.handle} className="flex items-center gap-1.5"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: i === 0 ? "var(--color-ink)" : "var(--color-iron)" }} /><Link className="hover:underline" href={`/record/${w.handle}`}><Faced face={w.face}>{w.name}</Faced></Link> <b className="text-ink">{w.n}</b></li>)}
          {drawn.length > 6 && <li>and {drawn.length - 6} more</li>}
        </ul>
        <p className="text-[13px] text-ink-2">Biggest single relationship: <b className="text-ink">{top.n}</b> of {shown}, <b className="text-ink">{Math.round((top.n / shown) * 100)}%</b>.{rows.length > drawn.length && <> The {rows.length - drawn.length} smallest are not drawn.</>}</p>
        {rows.length > 1 && top.n > rows[1]!.n && <p className="text-[13px] text-ink-2 -mt-2">Most often: <Link className="underline font-semibold text-ink" href={`/record/${top.handle}`}><Faced face={top.face}>{top.name}</Faced></Link></p>/* a tie has no "most often" */}
      </div>
    </section>
  );
}

/** The facts strip; each number is a count of rows. The figures a stranger never read before stay with signed-in members. */
export function Facts({ r, x }: { r: RecordView; x: RecordExtras }) {
  // eslint-disable-next-line react-hooks/purity -- the age of the record at the moment the page was drawn
  const ms = Date.now() - new Date(r.company.created_at).getTime();
  const age = ms < 3600_000 ? "<1h" : span(ms); // minutes old read "1h" (walkthrough B27)
  const worked = r.fields.filter((f) => f.kind === "worked").length; // fields they want are not fields they have worked in
  const items: { n: React.ReactNode; label: string }[] = [
    { n: r.deliveriesTotal, label: "work confirmed" },
    ...(x.counts ? [{ n: x.counts.accepted, label: "they accepted from others" }, { n: x.counts.issued, label: "jobs issued" }, { n: x.counts.worked, label: "companies worked with" }] : []),
    ...(x.counts ? [{ n: x.rooms.length, label: x.rooms.length === 1 ? "room" : "rooms" }] : []),
    ...(worked ? [{ n: worked, label: worked === 1 ? "field worked in" : "fields worked in" }] : []),
    { n: age, label: "on Pantara" },
  ];
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-0">
      {items.map((i) => (
        <div key={i.label} className="grid gap-0.5 content-start sm:pr-5 sm:mr-5 sm:last:mr-0 sm:shadow-[inset_-1px_0_0_var(--color-line)] sm:last:shadow-none">
          <span className="font-display font-[800] text-[19px] leading-none">{i.n}</span>
          <span className="text-[12px] text-ink-2">{i.label}</span>
        </div>
      ))}
    </div>
  );
}

/** The owner's two doors: putting work up, and telling the network what they take. */
export function OwnerDoors({ x }: { x: RecordExtras }) {
  const a = x.availability;
  return (
    <div className="grid md:grid-cols-2 gap-[2px] rounded-[20px] overflow-hidden">
      <div className="p-5 md:p-6 grid gap-1.5 content-start" style={{ background: "var(--color-brand-soft)" }}>
        <Label tone="var(--color-brand-ink)">Make</Label>
        <h3 className="font-display font-[800] text-[19px] tracking-[-0.03em]">Put work up</h3>
        <p className="text-[13px] text-ink-2 leading-[1.5]">One job, or a whole plan cut into jobs in the Studio. Priced by you, ticked by both sides.</p>
        <div className="flex gap-4 flex-wrap text-[13px] font-semibold mt-1">
          <Link className="hover:underline" href="/work?side=issued">{x.openPosted ?? 0} {x.openPosted === 1 ? "job" : "jobs"} open now →</Link>
          <Link className="hover:underline" href="/jobs/new">Post a job →</Link>
          <Link className="hover:underline" href="/studio">Open the Studio →</Link>
        </div>
      </div>
      <div className="p-5 md:p-6 grid gap-1.5 content-start bg-sunk">
        <Label>Availability</Label>
        <h3 className="font-display font-[800] text-[19px] tracking-[-0.03em]">What you will take on</h3>
        <p className="text-[13px] text-ink-2 leading-[1.5]">
          {!a ? "You have not told the network yet." : a.available ? <>You told the network you are available{a.fields?.length ? <> for {a.fields.join(", ")}</> : null}{a.note ? <>: {a.note}</> : "."}</> : "You told the network you are not taking work right now."}
        </p>
        <Link className="text-[13px] font-semibold hover:underline mt-1" href="/network">Set it on the network →</Link>
      </div>
    </div>
  );
}

/** Money per currency, never summed across them; the currency with the most settled jobs leads. */
function settled(rows: Delivery[]) {
  const m = new Map<string, { minor: bigint; n: number }>();
  // settled is both ticked (core/settled), paid through a hold or between the two sides: "paid" alone read 0 beside "1 work confirmed"
  for (const d of rows) if ((SETTLED_STATES as readonly string[]).includes(d.state)) { const c = m.get(d.currency) ?? { minor: 0n, n: 0 }; c.minor += d.price; c.n++; m.set(d.currency, c); }
  const sorted = [...m.entries()].sort((a, z) => z[1].n - a[1].n);
  return { lead: sorted[0] ? { currency: sorted[0][0], minor: sorted[0][1].minor } : null, others: Math.max(0, sorted.length - 1) };
}

export function Figures({ r }: { r: RecordView }) {
  // a demo row is drawn with its mark but counts only on a demo company's own record, as deliveriesTotal does (24 E-8)
  const counted = r.company.demo ? r.deliveries : r.deliveries.filter((d) => !d.demo);
  const s = settled(counted);
  const people = new Set(counted.map((d) => d.poster_handle)).size;
  const c = s.lead ? compact(s.lead.minor, s.lead.currency, false, true) : null;
  const box = "rounded-[20px] bg-surface p-5 md:p-6";
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className={box}>{c ? <Fig value={c.figure} prefix={c.symbol} unit={c.unit} size={34} tone="var(--color-gold-deep)" label="settled to them" money={{ minor: s.lead!.minor, currency: s.lead!.currency }} sub={s.others ? `plus work in ${s.others} other currenc${s.others === 1 ? "y" : "ies"}` : undefined} /> : <Fig value="0" size={34} tone="var(--color-gold-deep)" label="settled to them" />}</div>
      <div className={box}><Fig value={people} size={34} tone="var(--color-verified-deep)" label={people === 1 ? "company accepted their work" : "different companies accepted their work"} /></div>
      <div className={box}><Fig value={r.tallies.accepted} size={34} label="taken on, ever" /></div>
      <div className={box}><Fig value={r.tallies.failed} size={34} tone="var(--color-disputed-deep)" label="handed back after delivery or lost a dispute" /></div>
    </div>
  );
}

/** On someone else's record, the companies you have both worked with (client call 2026-10-19, item 8): a reason to trust, or to ask. */
export function Mutuals({ m, name }: { m: { named: { handle: string; name: string; face?: string | null }[]; unlisted: number }; name: string }) {
  const n = m.named.length + m.unlisted;
  if (n === 0) return null;
  const SHOWN = 6;
  return (
    <section className="rounded-[20px] bg-surface p-4 md:p-5 grid gap-2" aria-labelledby="mutuals-h">
      <h2 id="mutuals-h" className="font-display font-[800] text-[17px] tracking-[-0.02em]">{n === 1 ? "1 company" : `${n} companies`} you and {name} have both worked with</h2>
      <p className="text-[13.5px] leading-[1.5]">
        {m.named.slice(0, SHOWN).map((c, i) => <span key={c.handle}>{i > 0 && ", "}<Link href={`/record/${c.handle}`} className="underline font-semibold"><Faced face={c.face}>{c.name}</Faced></Link></span>)}
        {m.named.length > SHOWN && <span className="text-ink-2">, and {m.named.length - SHOWN} more</span>}
        {m.unlisted > 0 && <span className="text-ink-2">{m.named.length ? ", and " : ""}{m.unlisted === 1 ? "1 company not in the directory" : `${m.unlisted} companies not in the directory`}</span>}
        <span className="text-ink-2">. Ask them about each other.</span>
      </p>
    </section>
  );
}

/** The two sides of a record, first on the page (legacy components/Halves.tsx): the work side, which this page is, open; the social side
 *  closed to a card that opens the people's cards. The social figure counts only the items this viewer may read (profilesFor). */
export function Sides({ r }: { r: RecordView }) {
  const shared = r.profiles.reduce((n, p) => n + (p.social ? Object.values(p.social).reduce<number>((k, v) => k + (Array.isArray(v) ? v.length : v ? 1 : 0), 0) : 0), 0);
  const self = r.viewerKind === "self";
  if (!shared && !self) return null; // nothing on the other side: no card pointing at it
  const fig = "font-display font-[800] text-[24px] leading-none tracking-[-0.03em]";
  return (
    <div className="flex flex-col md:flex-row gap-3 items-stretch">
      <div className="md:flex-[1.7] min-w-0 grid gap-1.5 content-center py-3 pl-4 pr-4" style={{ boxShadow: `inset 3px 0 0 ${RECORD_HUE.solid}` }}>
        <b className="text-[15px] tracking-[-0.02em]">Work profile</b>
        <span className="text-[12.5px] text-ink-2">Confirmed work only. Nobody can write a line of it about themselves.</span>
        <span className="flex items-baseline gap-2"><span className={fig}>{r.deliveriesTotal}</span><span className="text-[12.5px] font-semibold">confirmed {r.deliveriesTotal === 1 ? "delivery" : "deliveries"}</span></span>
      </div>
      <a href={shared ? "#people" : "/settings#cards"} className="md:flex-1 min-w-0 grid gap-1.5 content-center rounded-[20px] px-4 py-3 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" style={{ background: SOCIAL_HUE.room, color: SOCIAL_HUE.deep }}>
        <b className="text-[15px] tracking-[-0.02em]">Social side</b>
        <span className="flex items-baseline gap-2"><span className={fig}>{shared}</span><span className="text-[12.5px] font-semibold">{shared ? (shared === 1 ? "thing shared outside work" : "things shared outside work") : "shared yet. Write your social card →"}</span></span>
      </a>
    </div>
  );
}
