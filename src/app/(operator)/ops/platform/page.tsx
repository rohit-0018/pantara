import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { platformStatus, activityDay } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Meta, Mono, Pill } from "@/ui/prim";
import { stateWord, cronWords } from "@/ui/labels";
import { operatorOnly } from "@/app/(operator)/ops/guard";
import { scanningOn } from "@/core/scan";

export const metadata = { title: "Platform" };

export default async function Platform() {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const [s, day] = await Promise.all([platformStatus(), activityDay()]);
  return (
    <div className="grid gap-5">
      <Room>
        <Display>Platform</Display>
        <Lead className="mt-2">Background tasks, schedules, file scanning, mail, backups and the last restore drill, read from the database and the host.</Lead>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-[13px]">
          <Card tone="sunk"><Meta>Last 24 h · events</Meta><div className="mt-1 text-[20px] font-semibold">{day.events}</div></Card>
          <Card tone="sunk"><Meta>Faults</Meta><div className="mt-1 text-[20px] font-semibold">{day.faults}</div><div className="text-ink-3">{day.events ? `${(100 * day.faultRate).toFixed(2)}% of events` : "no events"}</div></Card>
          <Card tone="sunk"><Meta>Mail</Meta><div className="mt-1 text-[20px] font-semibold">{day.mailSent}</div><div className="text-ink-3">{day.mailFailed} failed</div></Card>
          <Card tone="sunk"><Meta>Jobs</Meta><div className="mt-1 text-[13px]">{day.posted} posted · {day.accepted} accepted · {day.confirmed} confirmed · {day.paid} paid</div></Card>
        </div>
        <div className="grid md:grid-cols-2 gap-3 mt-5">
          <Card tone="sunk"><Meta>Last backup</Meta>{s.backup ? <div className="text-[13.5px] mt-1">{fmtDateTime(s.backup.at, when)} · {s.backup.ok ? "ok" : "failed"} · {(s.backup.bytes / 1e6).toFixed(1)} MB · {s.backup.where}{s.backup.note && <> · {s.backup.note}</>}</div> : <div className="text-[13.5px] mt-1 text-ink font-semibold">No backup has been recorded on this host.</div>}</Card>
          <Card tone="sunk"><Meta>Last restore drill</Meta>{s.drill ? <div className="text-[13.5px] mt-1">{fmtDateTime(s.drill.at, when)} · {s.drill.ok ? "restored" : "FAILED"} in {s.drill.seconds} s · {Object.entries(s.drill.tables).map(([t, [a, b]]) => `${t} ${a}/${b}`).join(", ")}{s.drill.note && <> · {s.drill.note}</>}</div> : <div className="text-[13.5px] mt-1 text-ink font-semibold">No restore has been drilled on this host.</div>}</Card>
        </div>
      </Room>
      <Room>
        <Meta>Background tasks</Meta>
        {s.queue.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">No background tasks yet.</p> : <>
          <table className="mt-2 w-full text-[13px] max-md:hidden"><thead><tr className="text-left text-ink-3"><th>Kind</th><th>Waiting</th><th>Failed</th><th>Done</th><th>Last done</th></tr></thead><tbody>{s.queue.map((q) => <tr key={q.kind} className="border-t border-line"><td className="py-1"><Mono>{q.kind}</Mono></td><td>{q.waiting}</td><td>{q.failed}</td><td>{q.done}</td><td>{q.last_done ? fmtDateTime(q.last_done, when) : "Not yet"}</td></tr>)}</tbody></table>
          {/* a phone reads each task as a row of its own: five columns in 300px ran the headings together and wrapped every date */}
          <ul className="mt-2 grid md:hidden text-[13px]">{s.queue.map((q) => (
            <li key={q.kind} className="grid gap-1 py-2.5 border-t border-line first:border-t-0">
              <Mono className="break-all">{q.kind}</Mono>
              <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-ink-2 tabular-nums"><span>Waiting {q.waiting}</span><span>Failed {q.failed}</span><span>Done {q.done}</span></span>
              <span className="text-[12.5px] text-ink-3">{q.last_done ? `Last done ${fmtDateTime(q.last_done, when)}` : "Not run yet"}</span>
            </li>
          ))}</ul>
        </>}
        {s.failedJobs.length > 0 && <ul className="mt-3 grid gap-1 text-[12.5px]">{s.failedJobs.map((j) => <li key={j.id}><Mono>{j.kind}</Mono> · {j.attempts} attempts · {j.error}</li>)}</ul>}
      </Room>
      <Room>
        <Meta>Schedules</Meta>
        <ul className="mt-2 grid gap-1 text-[13px]">{s.schedules.map((x) => <li key={x.name}><Mono>{x.name}</Mono> · {cronWords(x.cron)} · last run {x.last_run_at ? fmtDateTime(x.last_run_at, when) : "never"} {!x.enabled && <Pill>off</Pill>}</li>)}</ul>
      </Room>
      <Room>
        <Meta>File scanning</Meta>
        <p className="mt-2 text-[13px]">{scanningOn() ? <><Pill>on</Pill> Every upload is checked by ClamAV before it is stored; one that cannot be checked is refused.</> : <><Pill>off</Pill> CLAMAV_HOST is not set: uploads are type-checked and size-capped, not scanned for malware, and are stored as unscanned.</>}</p>
      </Room>
      <Room>
        <Meta>Mail</Meta>
        <div className="mt-2 text-[13px]">{s.outbox.map((o) => <span key={o.state} className="mr-3"><Pill>{stateWord("outbox", o.state)}</Pill> {o.n}</span>)}{s.outbox.length === 0 && "No mail has been queued."}</div>
        {s.failedMail.length > 0 && <ul className="mt-3 grid gap-1 text-[12.5px]">{s.failedMail.map((m) => <li key={m.id}>{m.to_email} · {m.template} · {m.attempts} attempts · {m.error}</li>)}</ul>}
      </Room>
    </div>
  );
}
