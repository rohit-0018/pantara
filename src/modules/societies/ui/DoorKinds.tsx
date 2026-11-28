// How a company gets into a room (pantara1 societies, "By invitation · By application · By a stated bar"; 2026-11-28): every door a room may
// set, each with its mark, what it asks in a line and how many rooms on Pantara use it, the ones in use first. The words are the door
// registry's (DOORS), the counts every room's, not only this page's.
import Link from "next/link";
import { noun } from "@/ui/words";
import { DOORS, DoorMark } from "./door";
import { Reveal } from "@/ui/motion";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function DoorKinds({ doors, canStart }: { doors: Record<string, number>; canStart: boolean }) {
  const kinds = Object.entries(DOORS).map(([k, d]) => ({ k, d, n: doors[k] ?? 0 })).sort((a, z) => z.n - a.n);
  return (
    <section id="doors" aria-labelledby="doors-h" className="rounded-[20px] bg-surface border border-line p-4 md:p-6 grid gap-3 content-start scroll-mt-20 min-w-0">
      <div className="grid gap-1">
        <h2 id="doors-h" className="text-[15px] font-[650] leading-snug">The doors</h2>
        <p className="text-[13px] text-ink-2">Each room sets one, and it decides who gets in.</p>
      </div>
      <Reveal><ul className="grid divide-y divide-line-2">
        {kinds.map(({ k, d, n }, i) => (
          <li key={k} className="rv-rise grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 py-3 first:pt-1 last:pb-0" style={{ "--i": i } as React.CSSProperties}>
            <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[11px] bg-sunk text-ink"><DoorMark kind={k} ink="currentColor" /></span>
            <div className="flex flex-col gap-1 min-w-0">
              <b className="block text-[14px] font-semibold leading-tight text-ink">{cap(d.setTo)}</b>
              <span className="block text-[12.5px] leading-[1.4] text-ink-2">{d.explains}</span>
            </div>
            <span className={`inline-flex items-baseline gap-1 text-[12.5px] whitespace-nowrap ${n ? "text-ink" : "text-ink-3"}`}><b className="font-display font-[800] text-[18px] leading-none tabular-nums">{n}</b>{noun(n, "room")}</span>
          </li>
        ))}
      </ul></Reveal>
      {canStart && <Link href="/societies/new" className="justify-self-start text-[13px] font-semibold underline underline-offset-4 decoration-line hover:decoration-ink">Start a room with one of these</Link>}
    </section>
  );
}
