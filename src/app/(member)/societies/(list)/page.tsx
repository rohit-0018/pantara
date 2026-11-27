import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyDirectory } from "@/modules/societies/society-queries";
import { Doors } from "@/modules/societies/ui/Doors";
import { RoomCard } from "@/modules/societies/ui/RoomCard";
import { doorWord } from "@/modules/societies/ui/door";
import { EmptyState } from "@/ui/EmptyState";
import Link from "next/link";
import { readParams } from "@/core/params";

export const metadata = { title: "Societies" };

const GRID = "grid gap-3 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch";

// Societies in the house's look, like the Market, Inbox and Wire (client call 2026-11-26, 43:51: "we haven't touched Society"): a plain
// head with New society inside the page, the counts as one hairline strip, then your rooms and the others as flat cards.
export default async function Societies({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  const { after } = await readParams(searchParams);
  const actor = await viewer();
  const d = await societyDirectory(actor, { after });
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const mine = d.rooms.filter((s) => s.member);
  const rest = d.rooms.filter((s) => !s.member);
  const doors = Object.entries(d.doors).sort((a, b) => b[1] - a[1]);
  return (
    <div className="grid gap-10 pt-2 min-w-0">
      <div className="arrive"><Doors d={d} canStart={canAct.ok} /></div>
      {d.rooms.length === 0 ? <EmptyState title="No societies yet" what="Start the first: say what it is for and set its door." next={canAct.ok ? { label: "New society", href: "/societies/new" } : actor?.companyId ? undefined : { label: "Join Pantara", href: "/join" }} /> : (
        <>
          <section id="mine" aria-labelledby="mine-h" className="arrive grid gap-3.5 scroll-mt-20" style={{ "--delay": "60ms" } as React.CSSProperties}>
            <h2 id="mine-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Your rooms{mine.length ? ` · ${mine.length}` : ""}</h2>
            {mine.length === 0
              ? <div className="rounded-[18px] bg-surface border border-line px-5 py-4 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
                  <span className="text-ink-2">You are not in any room yet. {d.figures.canEnter} {d.figures.canEnter === 1 ? "room has a door" : "rooms have a door"} you clear now.</span>
                  {d.figures.canEnter > 0 && <Link href="#open" className="font-semibold underline underline-offset-2">See them</Link>}
                </div>
              : <div className={GRID}>{mine.map((s) => <RoomCard key={s.id} s={s} gate={canAct} />)}</div>}
          </section>
          {rest.length > 0 && (
            <section id="open" aria-labelledby="open-h" className="arrive grid gap-3.5 scroll-mt-20" style={{ "--delay": "100ms" } as React.CSSProperties}>
              <div className="grid gap-1.5">
                <h2 id="open-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Other rooms · {rest.length}</h2>
                <p className="text-[13.5px] text-ink-2">Clear a door and you can join from the card.</p>
              </div>
              <div className={GRID}>{rest.map((s) => <RoomCard key={s.id} s={s} gate={s.verdict?.clears ? gate() : canAct} />)}</div>
            </section>
          )}
          {/* how the doors divide across every room, in one line (pantara1 societies): each card already carries its own */}
          {doors.length > 0 && <p className="text-[13px] text-ink-3">Doors across every room: {doors.map(([k, n], i) => <span key={k}>{i > 0 && " · "}<b className="font-semibold text-ink-2 tabular-nums">{n}</b> {doorWord(k)}</span>)}</p>}
          {/* every room can be reached, a page at a time (P3-8) */}
          {d.paged && <nav className="flex gap-4 justify-center text-[14px] font-semibold" aria-label="Pages">{after && <Link href="/societies" className="underline">First rooms</Link>}{d.next && <Link href={`/societies?after=${d.next}#open`} className="underline">More rooms</Link>}</nav>}
        </>
      )}
    </div>
  );
}
