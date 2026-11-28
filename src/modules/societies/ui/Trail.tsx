// What happened lately in the reader's own rooms (pantara1 societies, "The trail"; 2026-11-28): one list cut by hairlines, each line who did
// what in which room and when, the company and the room each opening their page. Read from the acts' events (roomTrail), rooms the reader is
// in only; a removal is said, never its reason.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import type { TrailRow } from "../society-queries";
import { Faced } from "@/ui/FaceName";
import { doorWord } from "./door";
import { Reveal } from "@/ui/motion";

/** The kind of a line, as its tile says it. */
const TAG: Record<string, string> = { created: "Opened", admitted: "Joined", left: "Left", role_changed: "Runners", door_changed: "Door", transferred: "Handed on" };

function Line({ r }: { r: TrailRow }) {
  const room = <Link href={`/societies/${r.room.slug}`} className="font-semibold text-ink hover:underline">{r.room.name}</Link>;
  const who = r.company ? <Link href={`/record/${r.company.handle}`} className="font-semibold text-ink hover:underline"><Faced face={r.company.face}>{r.company.name}</Faced></Link> : <span className="font-semibold text-ink">A company</span>;
  switch (r.kind) {
    case "created": return <>{room} opened</>;
    case "admitted": return <>{who} came into {room}</>;
    case "left": return r.removed ? <>{who} was removed from {room}</> : <>{who} left {room}</>;
    case "role_changed": return r.admin ? <>{who} now helps run {room}</> : <>{who} no longer runs {room}</>;
    case "door_changed": return <>{room}&apos;s door is now {r.door ? doorWord(r.door) : "changed"}</>;
    case "transferred": return <>{room} is now run by {who}</>;
    default: return <>{room} changed</>;
  }
}

export function Trail({ rows, tz }: { rows: TrailRow[]; tz: Fmt | string }) {
  return (
    <section aria-labelledby="trail-h" className="rounded-[20px] bg-surface border border-line p-4 md:p-6 grid gap-3 content-start min-w-0">
      <div className="grid gap-1">
        <h2 id="trail-h" className="text-[15px] font-[650] leading-snug">Lately in your rooms</h2>
        <p className="text-[13px] text-ink-2">Who came in, who left and what changed, newest first.</p>
      </div>
      {rows.length === 0 ? <p className="text-[13px] text-ink-2">Nothing has happened in your rooms yet.</p> : (
        <Reveal><ol className="grid divide-y divide-line-2">
          {rows.map((r, i) => (
            <li key={r.id} style={{ "--i": i } as React.CSSProperties} className="rv-rise grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 first:pt-1 last:pb-0 text-[13.5px] leading-[1.4]">
              <span className={`justify-self-start inline-flex items-center justify-center h-6 min-w-[68px] px-2.5 rounded-full text-[11.5px] font-semibold leading-none ${r.kind === "left" && r.removed ? "bg-disputed-room text-disputed-deep" : "bg-sunk text-ink-2"}`}>{r.kind === "left" && r.removed ? "Removed" : TAG[r.kind] ?? "Changed"}</span>
              <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]"><Line r={r} /></span>
              <span className="text-[12px] text-ink-3 whitespace-nowrap">{fmtDate(r.at, tz)}</span>
            </li>
          ))}
        </ol></Reveal>
      )}
    </section>
  );
}
