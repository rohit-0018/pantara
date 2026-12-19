// "If you can balance it and take on another brick" (client call 2026-11-26, 37:14 to 37:22): one card that says how much another job the
// company can take on, today and once what is coming in lands, and what lands next. Read from money/room.ts; nothing here moves money.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Room as RoomRow, Landing } from "../../room";

const WAITS: Record<Landing["waits"], string> = { "being sent": "on its way to you", "your client's confirmation": "when your client confirms", "your delivery": "when you deliver and it is confirmed" };
const day = (d: Date | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null);

// 2026-12-03 (the user: "clean money page fully"): the figure leads on its own, the line under it, the three parts as small tiles beside it,
// and what lands next as rows with their amounts at the end, so the card reads in one look.
export function Room({ rooms, landing }: { rooms: RoomRow[]; landing: Landing[] }) {
  if (!rooms.length) return null;
  return (
    <section id="room" aria-labelledby="room-h" className="grid gap-5 rounded-[24px] border border-line bg-surface p-5 md:p-6 scroll-mt-24">
      <h2 id="room-h" className="text-[13.5px] font-semibold text-ink-2">Room for another job</h2>
      {rooms.map((r) => (
        <div key={r.currency} className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-x-8 gap-y-4 items-center">
          <div className="grid gap-1.5 min-w-0">
            <p className="text-[36px] md:text-[44px] font-display font-[800] tracking-[-0.04em] leading-none text-ink tabular-nums [overflow-wrap:anywhere]">{fmt(r.room > 0n ? r.room : 0n, r.currency)}</p>
            <p className="text-[14px] text-ink-2 max-w-[46ch]">
              {r.now > 0n ? <>Up to <b className="text-ink">{fmt(r.now, r.currency)}</b> today, from money you have here.</> : r.room > 0n ? <>Nothing today; up to <b className="text-ink">{fmt(r.room, r.currency)}</b> once what is coming in lands.</> : <>No room yet: what you still have to pay in is more than what is coming.</>}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-2 tabular-nums min-w-0">
            {([["In hand", r.inHand, "var(--color-ink)", "var(--color-sunk)", null], ["Coming in, after fees", r.comingIn, "var(--color-verified-deep)", "var(--color-verified-room)", "What lands in your balance, after Pantara's fee"],
              ["Still to pay in", r.toPayIn, "var(--color-brand-ink)", "var(--color-brand-soft)", "Jobs you still have to pay in for, and invoices owed to Pantara"]] as const).map(([k, v, ink, room, title]) => (
              <div key={k} className="grid gap-1 content-between rounded-[14px] px-3 py-2.5 min-w-0" style={{ background: room }}>
                <dt className="text-[12px] text-ink-2 leading-tight" title={title ?? undefined}>{k}</dt>
                <dd className="text-[15px] md:text-[16px] font-[800] tracking-[-0.02em] [overflow-wrap:anywhere]" style={{ color: ink }}>{fmt(v, r.currency)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {landing.length > 0 && (
        <div className="grid gap-2">
          <p className="text-[12.5px] font-semibold text-ink-2">What lands next</p>
          <ul className="grid gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
            {landing.slice(0, 3).map((l) => (
              <li key={l.code} className="bg-surface grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2.5 min-w-0">
                <span className="grid min-w-0">
                  <Link href={`/jobs/${l.code}`} className="text-[13.5px] font-semibold text-ink sm:truncate hover:underline underline-offset-2">{l.title}</Link>
                  <span className="text-[12.5px] text-ink-2 sm:truncate first-letter:uppercase">{WAITS[l.waits]}{day(l.due) ? ` (due ${day(l.due)})` : ""}</span>
                </span>
                <b className="text-[14px] font-[800] text-verified-deep tabular-nums">{fmt(l.amount, l.currency)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
