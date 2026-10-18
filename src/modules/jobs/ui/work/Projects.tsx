// What you hold inside a project: finishing it late costs everybody behind you a start date, which a deadline sort cannot say.
import Link from "next/link";
import { Band } from "@/ui/proto";
import type { ProjectRoll, Side } from "../../work-queries";

const segment = (state: string) => state === "confirmed" || state === "paid" ? "var(--color-verified)" : state === "accepted" || state === "delivered" || state === "disputed" ? "var(--color-brand)" : "var(--color-oink-3)";

export function Projects({ rolls, side }: { rolls: ProjectRoll[]; side: Side }) {
  if (rolls.length === 0) return null;
  return (
    <Band title="Inside a project" count={rolls.length} sub="Other people's start dates depend on these.">
      <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {rolls.map((p) => (
          <Link key={p.code} href={`/projects/${p.code}`} className="rounded-[20px] bg-brand-deep text-oink p-5 grid gap-3 content-start hover:bg-brand-deep2 transition-colors" style={{ boxShadow: `inset 5px 0 0 ${p.hue}` }}>
            <span className="flex items-baseline gap-2 pl-2 flex-wrap min-w-0"><span className="font-mono text-[11.5px] text-oink-2 whitespace-nowrap">{p.code}</span><span className="text-[15px] font-semibold tracking-[-0.02em]">{p.title}</span></span>
            <span className="flex gap-[3px] pl-2" aria-label={`${p.total} jobs in the project`} role="img">
              {p.segments.map((s) => <span key={s.code} title={s.code} className="flex-1 h-2 rounded-[2px]" style={{ background: segment(s.state), outline: s.mine ? "2px solid var(--color-oink)" : undefined, outlineOffset: 1 }} />)}
            </span>
            <span className="text-[13px] text-oink-2 pl-2 leading-[1.5]">
              You {side === "held" ? "hold" : "posted"} <b className="text-oink">{p.yours}</b> of {p.total}.{" "}
              {p.frees > 0
                ? <>Closing {p.yours === 1 ? "it" : "them"} frees <b className="text-oink">{p.frees}</b> {p.frees === 1 ? "job" : "jobs"} for other people.</>
                : <>Nothing in the project is waiting on {p.yours === 1 ? "it" : "them"}.</>}
            </span>
          </Link>
        ))}
      </div>
    </Band>
  );
}
