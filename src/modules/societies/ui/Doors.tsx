// The Societies head, in the house's look like the Market, Inbox and Wire (client call 2026-11-26, 43:51: "we haven't touched Society"):
// the name, one short line, New society inside the page, and the counts as one hairline strip, each a door. The drawn hall of doors went.
import Link from "next/link";
import type { societyDirectory } from "../society-queries";
import { noun } from "@/ui/words";
import "./societies.css";

type Dir = Awaited<ReturnType<typeof societyDirectory>>;

export function Doors({ d, canStart }: { d: Dir; canStart: boolean }) {
  const f = d.figures;
  const figs = [
    { href: "/societies#mine", figure: f.mine, label: f.mine === 1 ? "room you are in" : "rooms you are in" },
    { href: "/societies#open", figure: f.canEnter, label: f.canEnter === 1 ? "door you clear now" : "doors you clear now" },
    { href: "/societies#mine", figure: f.inYourRooms, label: `open ${noun(f.inYourRooms, "job")} in your rooms` },
    { href: "/societies#open", figure: f.rooms, label: `${noun(f.rooms, "room")} on Pantara` },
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
      <ul className="soc-strip grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {figs.map((x) => (
          <li key={x.label} className="bg-surface min-w-0">
            <Link href={x.href} className="grid gap-1 px-4 md:px-5 py-4 h-full transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
              <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{x.figure.toLocaleString("en-GB")}</b>
              <span className="text-[13px] text-ink-2">{x.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </header>
  );
}
