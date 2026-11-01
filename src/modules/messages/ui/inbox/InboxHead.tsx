// The Inbox's opening line, recut as the dark counter (hamilton/uiexperiment): how long the oldest thing has waited, the question,
// one loud door to the answers on the left, and the counter sentence on the right where a counter keeps its till. The sentence is
// kept word for word: it is the one the journeys read. `compact` is the same line above one open conversation (/inbox/<id>):
// smaller, no room, and not the page's h1, which is the conversation's.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";

export function InboxHead({ oldest, oldestId, waiting, unread, rooms, archived, compact = false }: { oldest: string | null; oldestId: string | null; waiting: number; unread: number; rooms: number; archived: boolean; compact?: boolean }) {
  const mark = (
    <span aria-hidden className="w-6 h-6 rounded-[7px] grid place-items-center shrink-0" style={{ background: "var(--color-d-fe)" }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
    </span>
  );
  const counters = (bold: string) => (
    <>
      <b className={bold}>{waiting}</b> request{waiting === 1 ? "" : "s"} waiting on you · <b className={bold}>{unread}</b> unread · <b className={bold}>{rooms}</b> job {rooms === 1 ? "room" : "rooms"}, opened when a job was accepted
    </>
  );
  if (compact) return (
    <header className="flex items-end justify-between gap-5 flex-wrap px-0.5 pb-1">
      <div className="grid gap-1.5 min-w-0">
        <span className="inline-flex items-center gap-2.5">
          {mark}
          <Label className="tracking-[0.16em]">{oldest ? <>Oldest has waited <span className="text-ink-2">{oldest}</span></> : archived ? "Inbox · archived" : "Inbox"}</Label>
        </span>
        <p className="font-display font-[800] leading-[1] tracking-[-0.04em] text-[22px] md:text-[26px]">What needs an answer</p>
      </div>
      <p className="text-[12.5px] text-ink-2 max-w-[56ch] md:text-right leading-[1.6] [&_b]:!text-[17px]">{counters("font-display font-[800] text-[22px] text-ink align-[-2px]")}</p>
    </header>
  );
  return (
    <PRoom tone="dark" as="header" className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="grid gap-2.5 max-w-[56ch]">
          <span className="inline-flex items-center gap-2.5">
            {mark}
            <Label className="tracking-[0.16em]">{oldest ? <>Oldest has waited <span style={{ color: "var(--room-ink-2)" }}>{oldest}</span></> : archived ? "Inbox · archived" : "Inbox"}</Label>
          </span>
          <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[30px] md:text-[40px] [text-wrap:balance]">What needs an answer</h1>
          <p className="text-[14.5px] md:text-[15.5px] leading-[1.5] max-w-[52ch]">Messages with other companies, and a room for every job you are in.</p>
          {/* the screen's one loud control, to the oldest decision in the Requests view; the ink literal because the night room flips --color-ink */}
          {waiting > 0 && <div className="flex gap-2.5 flex-wrap pt-1"><Link href={`/inbox?view=requests${oldestId ? `#${oldestId}` : "#waiting"}`} className="inline-flex items-center min-h-12 px-6 rounded-full bg-brand text-[#1b1420] text-[15px] font-semibold hover:bg-brand-lo">Answer it{oldest ? ` · waited ${oldest}` : ""}</Link></div>}
        </div>
        {/* the counters once, as one line with the figures in bold: big figures above the same sentence said everything twice (26 V-30) */}
        <p className="text-[13px] max-w-[44ch] md:text-right leading-[1.6]" style={{ color: "var(--room-ink-2)" }}>{counters("font-display font-[800] text-[22px] align-[-2px] text-[color:var(--room-ink)]")}</p>
      </div>
    </PRoom>
  );
}
