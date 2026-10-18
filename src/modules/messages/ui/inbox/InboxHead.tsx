// The Inbox's opening line (prototype legacy/src/app/inbox/page.tsx): how long the oldest thing has waited, the question, one
// loud door to the answers, and the three figures at the right. The counter sentence under the figures is the one the journeys read.
import Link from "next/link";
import { Label } from "@/ui/proto";

export function InboxHead({ oldest, oldestId, waiting, requests, unread, rooms, archived }: { oldest: string | null; oldestId: string | null; waiting: number; requests: number; unread: number; rooms: number; archived: boolean }) {
  return (
    <header className="flex items-end justify-between gap-5 flex-wrap px-0.5 pb-1">
      <div className="grid gap-1.5 min-w-0">
        <span className="inline-flex items-center gap-2.5">
          <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center" style={{ background: "var(--color-d-fe)" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
          </span>
          <Label className="tracking-[0.16em]">{oldest ? <>Oldest has waited <span className="text-ink-2">{oldest}</span></> : archived ? "Inbox · archived" : "Inbox"}</Label>
        </span>
        <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.035em] text-[30px] md:text-[44px]">What needs an answer</h1>
        <p className="text-[13px] text-ink-2 max-w-[52ch] leading-[1.5]">Messages with other companies, and a room for every job you are in.</p>
        <div className="flex gap-2.5 flex-wrap pt-1.5">
          {waiting > 0 && <Link href={oldestId ? `#${oldestId}` : "#waiting"} className="inline-flex items-center min-h-12 px-6 rounded-full bg-brand text-ink text-[15px] font-semibold hover:bg-brand-lo">Answer it{oldest ? ` · waited ${oldest}` : ""}</Link>}
          <Link href="/inbox/requests" className="inline-flex items-center min-h-12 px-5 rounded-full bg-sunk text-ink text-[14px] font-semibold hover:bg-line">Requests{requests ? ` · ${requests}` : ""}</Link>
        </div>
      </div>
      {/* the counters once, as one line with the figures in bold: big figures above the same sentence said everything twice (26 V-30) */}
      <p className="text-[13px] text-ink-2 max-w-[44ch] md:text-right leading-[1.6]"><b className="font-display font-[800] text-[22px] text-ink align-[-2px]">{waiting}</b> request{waiting === 1 ? "" : "s"} waiting on you · <b className="font-display font-[800] text-[22px] text-ink align-[-2px]">{unread}</b> unread · <b className="font-display font-[800] text-[22px] text-ink align-[-2px]">{rooms}</b> job {rooms === 1 ? "room" : "rooms"}, opened when a job was accepted</p>
    </header>
  );
}
