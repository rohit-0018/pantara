// The work behind the reader's doors (pantara1 societies, "Where the work went"; 2026-11-28): the open jobs in the rooms they are in as one
// bar split by room, each part as wide as its share and in the room's colour, its key under it; the rooms they are not in by name and door
// alone, since an outsider gets no count, not a zero (SPEC §Societies · 11, U5).
import Link from "next/link";
import type { DirectoryRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { DoorMark, doorWord } from "./door";
import { Reveal, CountFigure } from "@/ui/motion";

const SHOWN = 8;

export function Behind({ rooms, total }: { rooms: DirectoryRoom[]; total: number }) {
  const mine = rooms.filter((r) => r.member).sort((a, z) => (z.openWork ?? 0) - (a.openWork ?? 0));
  const others = rooms.filter((r) => !r.member);
  if (mine.length === 0) return null;
  const parts = mine.filter((r) => (r.openWork ?? 0) > 0);
  return (
    // it plays once as it comes into view: the total counts, the bar sweeps in, the rooms step in after it, the doors you are outside pop
    <section id="behind" aria-labelledby="behind-h" className="rounded-[20px] bg-surface border border-line p-4 md:p-6 scroll-mt-20 min-w-0"><Reveal className="grid gap-4 min-w-0">
      <div className="flex items-baseline justify-between gap-x-4 gap-y-1 flex-wrap">
        <h2 id="behind-h" className="text-[15px] font-[650] leading-snug">Open work behind your doors</h2>
        <span className="text-[13px] text-ink-2"><b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink tabular-nums mr-1"><CountFigure text={String(total)} /></b>open {noun(total, "job")} in {mine.length} {noun(mine.length, "room")}</span>
      </div>
      {parts.length > 0 ? (
        <div className="flex gap-[2px] h-3.5 w-full" role="img" aria-label={`Open work in your rooms: ${parts.map((r) => `${r.name} ${r.openWork}`).join(", ")}`}>
          <span aria-hidden className="grow-x flex gap-[2px] h-full w-full" style={{ "--i": 0, animationDuration: "1000ms" } as React.CSSProperties}>{parts.map((r) => <span key={r.id} title={`${r.name} · ${r.openWork}`} className="h-full first:rounded-l-full last:rounded-r-full" style={{ flexGrow: r.openWork ?? 0, flexBasis: 0, background: r.hue.solid }} />)}</span>
        </div>
      ) : <div className="h-3.5 rounded-full bg-sunk" aria-hidden />}
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
        {mine.map((r, i) => (
          <li key={r.id} className="rv-rise inline-flex items-center gap-1.5 min-w-0" style={{ "--i": Math.min(i, 8) + 4 } as React.CSSProperties}>
            <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: r.hue.solid }} />
            <Link href={`/societies/${r.slug}`} className="font-semibold text-ink hover:underline truncate">{r.name}</Link>
            <b className="font-semibold text-ink-2 tabular-nums">{r.openWork ?? 0}</b>
          </li>
        ))}
      </ul>
      {parts.length === 0 && <p className="text-[13px] text-ink-2">Nothing is open in your rooms right now. A job a member posts to a room shows here.</p>}
      {others.length > 0 && (
        <div className="grid gap-2 pt-3 border-t border-line-2">
          <p className="text-[12.5px] text-ink-2">Rooms you are not in show no figure, only their door:</p>
          <ul className="flex flex-wrap gap-1.5">
            {others.slice(0, SHOWN).map((r, i) => (
              <li key={r.id} className="pop" style={{ "--i": i + 10 } as React.CSSProperties}><Link href={`/societies/${r.slug}`} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-sunk text-[12.5px] font-semibold text-ink hover:bg-[color:var(--tint-brand)]"><DoorMark kind={r.door_kind} ink="currentColor" />{r.name}<span className="font-normal text-ink-2">{doorWord(r.door_kind)}</span></Link></li>
            ))}
            {others.length > SHOWN && <li className="inline-flex items-center h-8 px-2 text-[12.5px] text-ink-3"><a href="#open" className="underline underline-offset-2">and {others.length - SHOWN} more</a></li>}
          </ul>
        </div>
      )}
    </Reveal></section>
  );
}
