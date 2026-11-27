// What you hold inside a project: finishing it late costs everybody behind you a start date, which a deadline sort cannot say.
// A flat surface card (2026-11-25, the house grammar; user "this is bad as well"): the project's sign in its hue and its title, the chain
// of its jobs (each segment its state's colour, the ones on your side at full strength, the rest dimmed) with what the colours mean, then
// two figures cut by a hairline: how many are yours and how many jobs closing them frees. No code: the title says which project.
import { Band } from "@/ui/proto";
import Link from "next/link";
import type { ProjectRoll, Side } from "../../work-queries";

const segment = (state: string) => state === "confirmed" || state === "paid" ? "var(--color-verified)" : state === "accepted" || state === "delivered" ? "var(--color-brand)" : state === "disputed" ? "var(--color-disputed)" : "color-mix(in srgb, var(--color-ink) 14%, transparent)";

export function Projects({ rolls, side }: { rolls: ProjectRoll[]; side: Side }) {
  if (rolls.length === 0) return null;
  return (
    <Band title="Inside a project" count={rolls.length} sub="Other people's start dates depend on these." stacked>
      <ul className="grid gap-3.5 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))]">
        {rolls.map((p, i) => {
          const done = p.segments.filter((s) => s.state === "confirmed" || s.state === "paid").length;
          return (
            <li key={p.code} className="arrive grid min-w-0" style={{ "--delay": `${Math.min(i, 5) * 50}ms` } as React.CSSProperties}>
              <Link href={`/projects/${p.code}`} className="group grid gap-4 content-start rounded-[22px] bg-surface border border-line p-5 text-ink transition-[border-color,box-shadow] duration-200 hover:border-[color:var(--color-ink-3)] hover:shadow-[var(--lift-1)] motion-reduce:transition-none">
                <span className="flex items-center gap-3 min-w-0">
                  <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={{ background: `color-mix(in srgb, ${p.hue} 16%, var(--color-surface))`, color: p.hue }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></svg>
                  </span>
                  <span className="grid gap-0.5 min-w-0 flex-1">
                    <span className="text-[15px] font-semibold leading-snug tracking-[-0.015em] line-clamp-2">{p.title}</span>
                    <span className="text-[12.5px] text-ink-2">{p.total} {p.total === 1 ? "job" : "jobs"} · {done} done</span>
                  </span>
                  <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
                </span>
                <span className="grid gap-2">
                  {/* the chain arrives as one piece from just left of its place, inside a clip, so no segment pokes past the card's edge or
                      slides over its neighbour on the way in (each segment used to travel on its own delay) */}
                  <span className="block overflow-hidden rounded-full">
                    <span className="grow-x flex gap-[3px]" aria-label={`${p.total} jobs in the project, ${p.yours} ${side === "held" ? "held by you" : "posted by you"}`} role="img" style={{ "--delay": `${Math.min(i, 5) * 50 + 120}ms` } as React.CSSProperties}>
                      {p.segments.map((s) => <span key={s.code} className="flex-1 h-2 rounded-full" style={{ background: segment(s.state), opacity: s.mine ? 1 : 0.35 }} />)}
                    </span>
                  </span>
                  {/* what the colours mean: each key a small rounded square, never a dot (user 2026-11-27) */}
                  <span aria-hidden className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-verified" />Done</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-brand" />In hand</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-[color:color-mix(in_srgb,var(--color-ink)_14%,transparent)]" />Waiting</span>
                    <span>Faded ones are not yours</span>
                  </span>
                </span>
                <span className="grid grid-cols-2 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
                  <span className="grid gap-1 bg-surface px-3.5 py-3 min-w-0">
                    <span className="text-[12px] font-medium text-ink-2">{side === "held" ? "You hold" : "You posted"}</span>
                    <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] tabular-nums">{p.yours} <span className="text-[13px] font-semibold tracking-normal text-ink-3">of {p.total}</span></span>
                  </span>
                  <span className="grid gap-1 bg-surface px-3.5 py-3 min-w-0">
                    <span className="text-[12px] font-medium text-ink-2">Closing {p.yours === 1 ? "it" : "them"} frees</span>
                    {p.frees > 0
                      ? <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] tabular-nums text-brand-ink">{p.frees} <span className="text-[13px] font-semibold tracking-normal text-ink-3">{p.frees === 1 ? "job" : "jobs"}</span></span>
                      : <span className="text-[13px] font-semibold leading-[20px] text-ink-2">Nothing waits</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Band>
  );
}
