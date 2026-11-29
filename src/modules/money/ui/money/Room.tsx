// "If you can balance it and take on another brick" (client call 2026-11-26, 37:14 to 37:22): one card that says how much another job the
// company can take on, today and once what is coming in lands, and what lands next. Read from money/room.ts; nothing here moves money.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Room as RoomRow, Landing } from "../../room";

const WAITS: Record<Landing["waits"], string> = { "being sent": "on its way to you", "your client's confirmation": "when your client confirms", "your delivery": "when you deliver and it is confirmed" };
const day = (d: Date | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null);

export function Room({ rooms, landing }: { rooms: RoomRow[]; landing: Landing[] }) {
  if (!rooms.length) return null;
  return (
    <section id="room" aria-labelledby="room-h" className="grid gap-4 rounded-[20px] border border-line bg-surface p-5 scroll-mt-24">
      <h2 id="room-h" className="text-[15px] font-semibold text-ink">Room for another job</h2>
      {rooms.map((r) => (
        <div key={r.currency} className="grid gap-2">
          <p className="text-[28px] font-display font-[700] tracking-[-0.02em] text-ink tabular-nums">{fmt(r.room > 0n ? r.room : 0n, r.currency)}</p>
          <p className="text-[14px] text-ink-2">
            {r.now > 0n ? <>Up to <b className="text-ink">{fmt(r.now, r.currency)}</b> today, from money you have here.</> : r.room > 0n ? <>Nothing today; up to <b className="text-ink">{fmt(r.room, r.currency)}</b> once what is coming in lands.</> : <>No room yet: what you still have to pay in is more than what is coming.</>}
          </p>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2 tabular-nums">
            <div className="flex gap-1.5"><dt>In hand</dt><dd className="font-semibold text-ink">{fmt(r.inHand, r.currency)}</dd></div>
            <div className="flex gap-1.5"><dt title="What lands in your balance, after Pantara's fee">Coming in, after fees</dt><dd className="font-semibold text-verified-deep">{fmt(r.comingIn, r.currency)}</dd></div>
            <div className="flex gap-1.5"><dt title="Jobs you still have to pay in for, and invoices owed to Pantara">Still to pay in</dt><dd className="font-semibold text-disputed-deep">{fmt(r.toPayIn, r.currency)}</dd></div>
          </dl>
        </div>
      ))}
      {landing.length > 0 && (
        <div className="grid gap-1.5">
          <p className="text-[12.5px] font-semibold text-ink-2">What lands next</p>
          <ul className="grid gap-1">
            {landing.slice(0, 3).map((l) => (
              <li key={l.code} className="text-[13.5px] text-ink-2"><b className="text-ink tabular-nums">{fmt(l.amount, l.currency)}</b> from <Link href={`/jobs/${l.code}`} className="font-semibold text-ink underline underline-offset-2">{l.title}</Link>, {WAITS[l.waits]}{day(l.due) ? ` (due ${day(l.due)})` : ""}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
