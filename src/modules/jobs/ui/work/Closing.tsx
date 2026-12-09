// The plan cap that bounds how many posted jobs you can have open, as one small pill in My Work's control row (client call 2026-11-26,
// 32:18: "a nice animation, but can we have it maybe next to it to not occupy space?"). It was a card of its own at the foot of the page,
// in the left half of an empty row, its bar growing from nothing (StackBar's scaleX(0): blank on its first frames, at the bottom left).
// Here the bar is drawn at its true length from the first frame and slides in from under its track's left edge (.grow-x inside a clip).
import Link from "next/link";
import type { WorkBoard } from "../../work-queries";
import { Reveal } from "@/ui/motion";

export function CapMeter({ s }: { s: WorkBoard["standing"] }) {
  if (!Number.isFinite(s.openCap)) return null; // a plan with no cap has nothing to say here (it printed "Infinity")
  const shown = Math.min(s.openPosted, s.openCap);
  const pct = s.openCap > 0 ? Math.round((shown / s.openCap) * 100) : 0;
  const full = s.openPosted >= s.openCap;
  return (
    // no plan is called Premium (26 C-21): the door is Plans
    <Link href="/premium" data-cap title={`${s.plan} keeps ${s.openCap} posted jobs open at once. A bigger plan lifts it.`}
      className="inline-flex items-center gap-2.5 min-h-9 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink">
      <span className="whitespace-nowrap"><b className={`tabular-nums ${full ? "text-disputed-deep" : "text-ink"}`}>{s.openPosted}</b> of {s.openCap} open jobs</span>
      {/* it slides in once seen (ui/motion Reveal replay), not as My Work mounts under the split */}
      <Reveal as="span" replay role="img" aria-label={`${s.openPosted} of ${s.openCap} open jobs on ${s.plan}`} className="relative block w-14 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--color-line)" }}>
        <span className="grow-x absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: full ? "var(--color-disputed)" : "var(--color-brand)", "--delay": "200ms" } as React.CSSProperties} />
      </Reveal>
    </Link>
  );
}
