import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyDirectory, roomTrail, type DirectoryRoom } from "@/modules/societies/society-queries";
import { DOORS } from "@/modules/societies/doors";
import { Doors } from "@/modules/societies/ui/Doors";
import { RoomCard } from "@/modules/societies/ui/RoomCard";
import { joinRule } from "@/modules/societies/ui/JoinBox";
import { Finder, FinderGroup, FinderItem, type FinderKey } from "@/modules/societies/ui/Finder";
import { Glance, OpenJobs, Activity } from "@/modules/societies/ui/Glance";
import { DEFAULT_FMT } from "@/core/when";
import { EmptyState } from "@/ui/EmptyState";
import Link from "next/link";
import { readParams } from "@/core/params";

export const metadata = { title: "Societies" };

const GRID = "grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch";
/** what a card is matched on by the toolbar: its way of joining, and its name, owner and purpose */
const keyOf = (s: DirectoryRoom): FinderKey => ({ kind: s.door_kind, hay: `${s.name} ${s.owner_name} ${s.purpose}`.toLowerCase() });

// Societies (the owner 2026-12-07: "should be very easy to understand", then of the page cut down to its cards: "what happened to the
// other data in this page"): the name and New society; a toolbar that filters the cards by how to join and by a search; the societies you
// are in and the ones to find as cards, each saying who can join and what to press; and beside them the data the page carried before, as
// quiet side cards: the figures at a glance, the open jobs inside your societies, and what happened in them lately.
export default async function Societies({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  const { after } = await readParams(searchParams);
  const actor = await viewer();
  const [d, trail] = await Promise.all([societyDirectory(actor, { after }), roomTrail(actor)]);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const mine = d.rooms.filter((s) => s.member);
  const rest = d.rooms.filter((s) => !s.member);
  // the ways of joining in use on this page, in the order a new society is offered them
  const kinds = Object.keys(DOORS).map((k) => ({ id: k, name: joinRule(k, null).short, n: d.rooms.filter((r) => r.door_kind === k).length })).filter((k) => k.n > 0);
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <div className="arrive"><Doors canStart={canAct.ok} /></div>
      {d.rooms.length === 0 ? <EmptyState title="No societies yet" what="Start the first one." next={canAct.ok ? { label: "New society", href: "/societies/new" } : actor?.companyId ? undefined : { label: "Join Pantara", href: "/join" }} /> : (
        <Finder kinds={kinds} total={d.rooms.length}>
          <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_340px] items-start min-w-0">
            <div className="grid gap-10 min-w-0">
              {actor?.companyId && (
                <FinderGroup id="mine" title="Your societies" items={mine.map(keyOf)} total={after ? undefined : d.figures.mine}
                  empty={<p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">You haven&apos;t joined a society yet.</p>}>
                  {mine.length > 0 && <div className={GRID}>{mine.map((s) => <FinderItem key={s.id} {...keyOf(s)}><RoomCard s={s} gate={canAct} /></FinderItem>)}</div>}
                </FinderGroup>
              )}
              {rest.length > 0 && (
                <FinderGroup id="open" title="Find a society" items={rest.map(keyOf)}>
                  <div className={GRID}>{rest.map((s) => <FinderItem key={s.id} {...keyOf(s)}><RoomCard s={s} gate={s.verdict?.clears ? gate() : canAct} /></FinderItem>)}</div>
                </FinderGroup>
              )}
              {/* every society can be reached, a page at a time (P3-8) */}
              {d.paged && <nav className="flex gap-4 justify-center text-[14px] font-semibold" aria-label="Pages">{after && <Link href="/societies" className="underline">First page</Link>}{d.next && <Link href={`/societies?after=${d.next}#open`} className="underline">More societies</Link>}</nav>}
            </div>
            <aside aria-label="Societies at a glance" className="grid gap-4 content-start min-w-0">
              <Glance f={d.figures} member={!!actor?.companyId} />
              <OpenJobs rooms={d.rooms} total={d.figures.inYourRooms} />
              {actor?.companyId && <Activity rows={trail} tz={tz} />}
            </aside>
          </div>
        </Finder>
      )}
    </div>
  );
}
