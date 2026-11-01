// What you hold inside a project: finishing it late costs everybody behind you a start date, which a deadline sort cannot say.
// Drawn as a normal surface card (hamilton/uiexperiment) — the project's hue down the left, the same ground and hover as every other
// card — with a slim chain of its jobs: each segment its state's colour, the ones you hold at full strength, the rest dimmed.
import { Band } from "@/ui/proto";
import Link from "next/link";
import type { ProjectRoll, Side } from "../../work-queries";

const segment = (state: string) => state === "confirmed" || state === "paid" ? "var(--color-verified)" : state === "accepted" || state === "delivered" ? "var(--color-brand)" : state === "disputed" ? "var(--color-disputed)" : "var(--color-line)";

export function Projects({ rolls, side }: { rolls: ProjectRoll[]; side: Side }) {
  if (rolls.length === 0) return null;
  return (
    <Band title="Inside a project" count={rolls.length} sub="Other people's start dates depend on these." stacked>
      <div className="flex flex-wrap gap-3.5 items-stretch">
        {rolls.map((p) => (
          // the wrapper carries the hover (its box never moves); the card lifts and rings from mk-card, the rule composes via mk-rule
          <div key={p.code} className="mk-cardwrap grid min-w-0 basis-[320px] grow max-w-[480px]" style={{ "--row-hue": p.hue } as React.CSSProperties}>
            <Link href={`/projects/${p.code}`} className="mk-card mk-rule rounded-[20px] bg-surface text-ink p-5 grid gap-3 content-start h-full">
              <span className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="font-mono text-[11.5px] text-ink-3 whitespace-nowrap">{p.code}</span>
                <span className="text-[15px] font-semibold tracking-[-0.02em]">{p.title}</span>
              </span>
              <span className="flex gap-[3px]" aria-label={`${p.total} jobs in the project`} role="img">
                {p.segments.map((s) => <span key={s.code} title={s.code} className="flex-1 h-2 rounded-full" style={{ background: segment(s.state), opacity: s.mine ? 1 : 0.4 }} />)}
              </span>
              <span className="text-[13px] text-ink-2 leading-[1.5]">
                You {side === "held" ? "hold" : "posted"} <b className="text-ink">{p.yours}</b> of {p.total}.{" "}
                {p.frees > 0
                  ? <>Closing {p.yours === 1 ? "it" : "them"} frees <b className="text-ink">{p.frees}</b> {p.frees === 1 ? "job" : "jobs"} for other people.</>
                  : <>Nothing in the project is waiting on {p.yours === 1 ? "it" : "them"}.</>}
              </span>
            </Link>
          </div>
        ))}
      </div>
    </Band>
  );
}
