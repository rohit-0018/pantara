import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyDirectory } from "@/modules/societies/society-queries";
import { Doors } from "@/modules/societies/ui/Doors";
import { RoomCard } from "@/modules/societies/ui/RoomCard";
import { doorWord } from "@/modules/societies/ui/door";
import { H, Empty } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Societies" };

export default async function Societies() {
  const actor = await viewer();
  const d = await societyDirectory(actor);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const mine = d.rooms.filter((s) => s.member);
  const rest = d.rooms.filter((s) => !s.member);
  const grid = "grid gap-3.5 grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-start";
  return (
    <div className="grid gap-11 pt-2">
      <Doors d={d} canStart={!!actor?.companyId} />
      {d.rooms.length === 0 ? <EmptyState title="No societies yet" what="Start the first: say what it is for and set its door." next={actor?.companyId ? { label: "Start a society", href: "/societies/new" } : { label: "Join Pantara", href: "/join" }} /> : (
        <>
          <section id="mine" className="grid gap-3.5 scroll-mt-20">
            <H>Your rooms</H>
            {mine.length === 0
              ? <Empty title="You are not in any room yet">Somebody has to let you in. {d.figures.canEnter} {d.figures.canEnter === 1 ? "room has a door" : "rooms have a door"} you clear now, and each one below says what it tests.</Empty>
              : <div className={grid}>{mine.map((s) => <RoomCard key={s.id} s={s} gate={!s.member && s.verdict?.clears ? gate() : canAct} />)}</div>}
          </section>
          <p className="text-[13px] text-ink-2 leading-[1.5]">
            {Object.entries(d.doors).map(([k, n], i) => <span key={k}>{i > 0 && " · "}<b className="font-semibold text-ink">{doorWord(k)}</b> {n}</span>)}
          </p>
          {rest.length > 0 && (
            <section id="open" className="grid gap-3.5 scroll-mt-20">
              <H sub="Each card says whether you clear its door before you apply.">In the directory</H>
              <div className={grid}>{rest.map((s) => <RoomCard key={s.id} s={s} gate={!s.member && s.verdict?.clears ? gate() : canAct} />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
