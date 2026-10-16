// The strips under the hero (legacy/src/app/record/[handle]/page.tsx): who accepted the work as one bar per counterparty, the facts
// in a row of small figures, the owner's two doors (put work up, what you will accept), the figures that matter, and how the score
// is made of its four parts.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { span } from "@/modules/jobs/work-queries";
import { H, Label, Fig, compact } from "@/ui/proto";
import type { RecordView } from "../../queries";
import type { RecordExtras } from "../../record-queries";

type Delivery = RecordView["deliveries"][number];

/** One bar per company that ticked work, tallest first; the tallest is drawn in ink, the rest in iron. */
export function WhoAccepted({ r }: { r: RecordView }) {
  const by = new Map<string, { name: string; handle: string; n: number }>();
  for (const d of r.deliveries) { const e = by.get(d.poster_handle) ?? { name: d.poster_name, handle: d.poster_handle, n: 0 }; e.n++; by.set(d.poster_handle, e); }
  const rows = [...by.values()].sort((a, z) => z.n - a.n);
  if (rows.length === 0) return null;
  const top = rows[0]!; const shown = r.deliveries.length; const drawn = rows.slice(0, 40);
  return (
    <section className="grid gap-3">
      <H level={3}>Who accepted it</H>
      <div className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-3">
        <div className="flex items-end gap-[3px] h-[52px]" role="group" aria-label={`${rows.length} companies accepted work, the most from one is ${top.n}`}>
          {drawn.map((w, i) => <Link key={w.handle} href={`/record/${w.handle}`} title={`${w.name} · ${w.n}`} className="flex-1 min-w-[4px] max-w-[48px] rounded-t-[8px] rounded-b-[2px] hover:opacity-90" style={{ height: `${Math.max(14, Math.round((w.n / top.n) * 100))}%`, background: i === 0 ? "var(--color-ink)" : "var(--color-iron)" }} />)}
        </div>
        <p className="text-[13px] text-ink-2">Biggest single relationship: <b className="text-ink">{top.n}</b> of {shown}, <b className="text-ink">{Math.round((top.n / shown) * 100)}%</b>.{rows.length > drawn.length && <> The {rows.length - drawn.length} smallest are not drawn.</>}</p>
        <p className="text-[12.5px] text-ink-3">Most often: <Link className="underline" href={`/record/${top.handle}`}>{top.name}</Link></p>
      </div>
    </section>
  );
}

/** The facts strip; each number is a count of rows. The figures a stranger never read before stay with signed-in members. */
export function Facts({ r, x }: { r: RecordView; x: RecordExtras }) {
  // eslint-disable-next-line react-hooks/purity -- the age of the record at the moment the page was drawn
  const age = span(Date.now() - new Date(r.company.created_at).getTime());
  const items: { n: React.ReactNode; label: string }[] = [
    { n: r.deliveriesTotal, label: "work confirmed" },
    ...(x.counts ? [{ n: x.counts.accepted, label: "they accepted from others" }, { n: x.counts.issued, label: "jobs issued" }, { n: x.counts.worked, label: "companies worked with" }] : []),
    ...(x.counts ? [{ n: x.rooms.length, label: x.rooms.length === 1 ? "room" : "rooms" }] : []),
    ...(r.fields.length ? [{ n: r.fields.length, label: r.fields.length === 1 ? "field" : "fields" }] : []),
    { n: age, label: "on Pantara" },
  ];
  return (
    <div className="flex flex-wrap gap-y-3">
      {items.map((i) => (
        <div key={i.label} className="grid gap-0.5 pr-5 mr-5 last:mr-0" style={{ boxShadow: "inset -1px 0 0 var(--color-line)" }}>
          <span className="font-mono font-bold text-[19px] leading-none">{i.n}</span>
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
  for (const d of rows) if (d.state === "paid") { const c = m.get(d.currency) ?? { minor: 0n, n: 0 }; c.minor += d.price; c.n++; m.set(d.currency, c); }
  const sorted = [...m.entries()].sort((a, z) => z[1].n - a[1].n);
  return { lead: sorted[0] ? { currency: sorted[0][0], minor: sorted[0][1].minor } : null, others: Math.max(0, sorted.length - 1) };
}

export function Figures({ r }: { r: RecordView }) {
  const s = settled(r.deliveries);
  const people = new Set(r.deliveries.map((d) => d.poster_handle)).size;
  const c = s.lead ? compact(s.lead.minor, s.lead.currency) : null;
  const box = "rounded-[20px] bg-surface p-5 md:p-6";
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className={box}>{c ? <Fig value={c.figure} prefix={c.symbol} unit={c.unit} size={34} tone="var(--color-gold-deep)" label="settled to them" sub={s.others ? `plus work in ${s.others} other currenc${s.others === 1 ? "y" : "ies"}` : undefined} /> : <Fig value="0" size={34} tone="var(--color-gold-deep)" label="settled to them" />}</div>
      <div className={box}><Fig value={people} size={34} tone="var(--color-verified-deep)" label={people === 1 ? "company accepted their work" : "different companies accepted their work"} /></div>
      <div className={box}><Fig value={r.tallies.accepted} size={34} label="taken on, ever" /></div>
      <div className={box}><Fig value={r.tallies.failed} size={34} tone="var(--color-disputed-deep)" label="handed back after delivery or lost a dispute" /></div>
    </div>
  );
}

/** How the score is made: four parts, each with its ceiling and what fed it. */
export function Standing({ r, tz }: { r: RecordView; tz: Fmt | string }) {
  if (!r.score) return null; // the hero already says who it is shown to
  const c = r.score.components;
  const last = r.scoreHistory[0];
  const parts = [
    { pts: c.identity?.points ?? 0, of: 20, name: "identity", why: `${c.identity?.emailProven ? "email proven" : "email unproven"}${c.identity?.identityPassed ? ", person checked" : ""}${c.identity?.entityPassed ? ", entity checked" : ""}` },
    { pts: c.profile?.points ?? 0, of: 30, name: "profile", why: `${c.profile ? Object.values(c.profile.grounds).filter(Boolean).length : 0} of the 6 facts filled in` },
    { pts: c.delivery?.points ?? 0, of: 50, name: "delivery", why: `${c.delivery?.confirmed ?? 0} confirmed job${(c.delivery?.confirmed ?? 0) === 1 ? "" : "s"}, ${c.delivery?.failures ?? 0} failed, with ${c.delivery?.counterparties ?? 0} compan${(c.delivery?.counterparties ?? 0) === 1 ? "y" : "ies"}` },
    { pts: c.paying?.points ?? 0, of: 25, name: "paying", why: c.paying?.posted ? `${c.paying.onTime} of ${c.paying.posted} holds funded on time${c.paying.posted < 3 ? "; counts from the third job you post" : ""}` : "counts from the third job you post" },
  ];
  return (
    <section className="grid gap-3">
      <H sub="Facts you supply yourself count for at most 50 of the 100; the rest is confirmed work and paying on time.">How the score is made</H>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {parts.map((p) => (
          <div key={p.name} className="rounded-[20px] bg-surface p-5 grid gap-2 content-start">
            <span className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-none">{p.pts}<span className="text-[15px] text-ink-3">/{p.of}</span></span>
            <div className="h-1.5 rounded-full bg-sunk overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.round((p.pts / p.of) * 100)}%`, background: "var(--color-d-in)" }} /></div>
            <span className="text-[12.5px] font-semibold">{p.name}</span>
            <span className="text-[12px] text-ink-2 leading-[1.4]">{p.why}</span>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-3">Vouches never move it.{last && <> Last moved {fmtDate(last.at, tz)} to {last.score}.</>} <Link className="underline" href={`/record/${r.company.handle}/history`}>History</Link></p>
    </section>
  );
}
