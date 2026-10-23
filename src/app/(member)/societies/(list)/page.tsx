import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyDirectory } from "@/modules/societies/society-queries";
import { Doors } from "@/modules/societies/ui/Doors";
import { RoomCard } from "@/modules/societies/ui/RoomCard";
import { doorWord } from "@/modules/societies/ui/door";
import { ButtonLink } from "@/ui/prim";
import { H, Empty } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import Link from "next/link";
import { readParams } from "@/core/params";

export const metadata = { title: "Societies" };

export default async function Societies({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  const { after } = await readParams(searchParams);
  const actor = await viewer();
  const d = await societyDirectory(actor, { after });
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const mine = d.rooms.filter((s) => s.member);
  const rest = d.rooms.filter((s) => !s.member);
  const grid = "grid gap-3.5 grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-start";
  return (
    <div className="grid gap-11 pt-2">
      <Doors d={d} canStart={canAct.ok} />
      {d.rooms.length === 0 ? <EmptyState title="No societies yet" what="Start the first: say what it is for and set its door." next={canAct.ok ? { label: "Start a society", href: "/societies/new" } : actor?.companyId ? undefined : { label: "Join Pantara", href: "/join" }} /> : (
        <>
          <section id="mine" className="grid gap-3.5 scroll-mt-20">
            <H>Your rooms</H>
            {mine.length === 0
              ? <Empty title="You are not in any room yet"><span className="block">{d.figures.canEnter} {d.figures.canEnter === 1 ? "room has a door" : "rooms have a door"} you clear now.</span>{d.figures.canEnter > 0 && <span className="block mt-3"><ButtonLink href="#open" tone="dark">See the rooms you can enter</ButtonLink></span>}</Empty>
              : <div className={grid}>{mine.map((s) => <RoomCard key={s.id} s={s} gate={!s.member && s.verdict?.clears ? gate() : canAct} />)}</div>}
            {/* how the doors divide across every room, in one line (pantara1 societies): each card already carries its own */}
            <p className="text-[13px] text-ink-2">Doors across every room: {Object.entries(d.doors).sort((a, b) => b[1] - a[1]).map(([k, n], i) => <span key={k}>{i > 0 && " · "}<b className="font-semibold tabular-nums">{n}</b> {doorWord(k)}</span>)}</p>
          </section>
          {rest.length > 0 && (
            <section id="open" className="grid gap-3.5 scroll-mt-20">
              <H sub="Rooms you are not in yet. Clear a door and you can join from the card.">Other rooms</H>
              <div className={grid}>{rest.map((s) => <RoomCard key={s.id} s={s} gate={!s.member && s.verdict?.clears ? gate() : canAct} />)}</div>
            </section>
          )}
          {/* every room can be reached, a page at a time (P3-8) */}
          {d.paged && <nav className="flex gap-4 justify-center text-[14px] font-semibold" aria-label="Pages">{after && <Link href="/societies" className="underline">← First rooms</Link>}{d.next && <Link href={`/societies?after=${d.next}#open`} className="underline">More rooms →</Link>}</nav>}
        </>
      )}
    </div>
  );
}
