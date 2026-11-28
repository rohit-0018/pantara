// The Societies head, in the house's look like the Market, Inbox and Wire (client call 2026-11-26, 43:51: "we haven't touched Society"):
// the name, one short line, New society inside the page, and the counts as one hairline strip, each a door. The drawn hall of doors went.
// 2026-11-28 (the user, from pantara1's societies): the counts in two strips, the reader's own (rooms they are in, doors they clear, open
// work inside) and the platform's (rooms, memberships held, work behind a door); a visitor with no company reads the platform's alone.
import Link from "next/link";
import type { societyDirectory } from "../society-queries";
import { noun } from "@/ui/words";
import { CountFigure } from "@/ui/motion";
import "./societies.css";

type Dir = Awaited<ReturnType<typeof societyDirectory>>;

type Fig = { href: string; figure: number; label: string };

/** Three figures as one hairline strip, each a door into the page. */
function Strip({ figs }: { figs: Fig[] }) {
  return (
    <ul className="soc-strip grid grid-cols-3 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
      {figs.map((x) => (
        <li key={x.label} className="bg-surface min-w-0">
          <Link href={x.href} className="grid gap-1 px-4 md:px-5 py-4 h-full transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
            <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums"><CountFigure text={x.figure.toLocaleString("en-GB")} /></b>
            <span className="text-[13px] leading-[1.35] text-ink-2">{x.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Doors({ d, canStart, member = true }: { d: Dir; canStart: boolean; /** the reader acts for a company: its own strip shows */ member?: boolean }) {
  const f = d.figures;
  const yours: Fig[] = [
    { href: "/societies#mine", figure: f.mine, label: f.mine === 1 ? "room you are in" : "rooms you are in" },
    { href: "/societies#open", figure: f.canEnter, label: f.canEnter === 1 ? "door you clear now" : "doors you clear now" },
    { href: "/societies#behind", figure: f.inYourRooms, label: `open ${noun(f.inYourRooms, "job")} inside` },
  ];
  const all: Fig[] = [
    { href: "/societies#open", figure: f.rooms, label: noun(f.rooms, "room") },
    { href: "/societies#open", figure: f.memberships, label: noun(f.memberships, "membership") + " held" },
    { href: "/societies#doors", figure: f.behindDoor, label: `${noun(f.behindDoor, "job")} behind a door` },
  ];
  return (
    <header className="grid gap-5">
      <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Societies</h1>
          <p className="text-[14px] text-ink-2 max-w-[60ch]">Rooms of companies in one line of work, with jobs only members see.</p>
        </div>
        {canStart && (
          <Link href="/societies/new" className="btn-depth inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[14px] font-semibold whitespace-nowrap hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <span aria-hidden className="text-[17px] leading-none">+</span>New society
          </Link>
        )}
      </div>
      <div className={member ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
        {member && <div className="grid gap-2 min-w-0"><p className="px-1 text-[13px] font-semibold text-ink-2">Your rooms</p><Strip figs={yours} /></div>}
        <div className="grid gap-2 min-w-0"><p className="px-1 text-[13px] font-semibold text-ink-2">On Pantara</p><Strip figs={all} /></div>
      </div>
    </header>
  );
}
