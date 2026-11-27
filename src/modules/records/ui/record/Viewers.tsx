// Who opened the record, as its own people read it (Plans p2 "BEING SEEN", p4 "Browsing privately"; SPEC l.98).
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { Figure } from "@/ui/prim";
import type { RecordView } from "../../queries";

export function Viewers({ v, tz }: { v: NonNullable<RecordView["views"]>; tz: Fmt | string }) {
  return (
    <div className="rounded-[20px] bg-surface p-4 w-full text-ink grid gap-2">
      <Figure value={v.n} label={`opened your record in ${v.days} days`} source={v.countries.length ? `from ${v.countries.join(", ")}` : "country unknown"} />
      {v.countries.length > 0 && <a href="https://db-ip.com" className="text-[11px] text-ink-2 underline">IP Geolocation by DB-IP</a>}
      {v.who && (v.who.length ? (
        <ul className="grid gap-1 text-[13px] min-w-0">
          {v.who.map((w) => (
            <li key={w.key} className="flex gap-x-2 flex-wrap [overflow-wrap:anywhere]">
              <span>{w.line ?? <><b className="font-semibold">{w.name}</b>{w.company && <> of <Link href={`/record/${w.company.handle}`} className="underline">{w.company.name}</Link></>}</>}</span>
              <span className="text-ink-2">{fmtDate(w.at, tz)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-[13px] text-ink-2">Nobody who shows who they are has opened it yet; those browsing fully privately are only counted.</p>)}
      {v.weeks && <Weeks weeks={v.weeks} days={v.days} tz={tz} />}
      {v.weeksWhy && <p className="text-[12.5px] text-ink-2">{v.weeksWhy}</p>}
      {v.why && <p className="text-[12.5px] text-ink-2">{v.why} <Link href="/premium" className="underline font-semibold text-ink">See the plans</Link></p>}
    </div>
  );
}

type Week = NonNullable<NonNullable<RecordView["views"]>["weeks"]>[number];
const at = (w: Week) => `${w.week}T12:00:00Z`; // the Monday itself in any zone

/** Your views and searches over time, a week a bar; the table under it says the same in words (Plans p2 "BEING SEEN"). */
function Weeks({ weeks, days, tz }: { weeks: Week[]; days: number; tz: Fmt | string }) {
  const rows = [{ key: "views", label: "Opened your record", hue: "var(--color-brand)" }, { key: "searches", label: "Came up in searches", hue: "var(--color-verified)" }] as const;
  return (
    <div className="grid gap-2 border-t border-line pt-3 min-w-0">
      <p className="text-[13px] font-semibold">Your views and searches, a week at a time, over {days} days</p>
      {rows.map((r) => { const peak = Math.max(0, ...weeks.map((w) => w[r.key])); const max = Math.max(1, peak); const total = weeks.reduce((t, w) => t + w[r.key], 0); return (
        <div key={r.key} className="grid gap-1 min-w-0">
          <span className="text-[12px] text-ink-2">{r.label}: {total} · most in a week {peak}</span>
          <div aria-hidden className="flex items-end gap-px h-10">
            {weeks.map((w) => <div key={w.week} className="flex-1 min-w-0 rounded-t-[2px]" title={`${fmtDate(at(w), tz)}: ${w[r.key]}`} style={{ height: `${Math.max(4, (w[r.key] / max) * 100)}%`, background: r.hue, opacity: w[r.key] ? 1 : 0.25 }} />)}
          </div>
        </div>); })}
      <details className="text-[12.5px]">
        <summary className="cursor-pointer text-ink-2 underline">The weeks as a table</summary>
        <div tabIndex={0} role="region" aria-label="The weeks as a table" className="overflow-x-auto max-h-64 mt-1">
          <table className="w-full text-left">
            <caption className="sr-only">Each week from its Monday: times your record was opened and times your company came up in searches</caption>
            <thead><tr><th scope="col" className="font-semibold pr-3">Week of</th><th scope="col" className="font-semibold pr-3">Opened</th><th scope="col" className="font-semibold">In searches</th></tr></thead>
            <tbody>{[...weeks].reverse().map((w) => <tr key={w.week}><th scope="row" className="font-normal pr-3">{fmtDate(at(w), tz)}</th><td className="pr-3 tabular-nums">{w.views}</td><td className="tabular-nums">{w.searches}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
