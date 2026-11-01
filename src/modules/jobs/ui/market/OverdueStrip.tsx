// The held work past its date, said on the Market (prototype · the O1 strip). Our accept rule does not stop a company holding overdue work
// (core/authz job.accept), so this is a nudge, not the prototype's "You cannot take on more work yet". Only drawn when there is some.
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";

export function OverdueStrip({ jobs }: { jobs: { code: string; title: string; daysOver: number }[] }) {
  if (!jobs.length) return null;
  const n = jobs.length; const worst = Math.max(...jobs.map((j) => j.daysOver));
  // the house grammar (hamilton/uiexperiment): a surface tinted toward the delivered hue with that hue as the left rule — not the
  // fixed light state-room, which stayed a light island on the night ground; the heading mixes the hue to the room's ink so it reads
  // on either theme (as Money's Road does), and the figures ride the sunk well
  return (
    <div className="rounded-[20px] px-5 py-4 flex justify-between gap-4 items-center flex-wrap"
      style={{ background: "color-mix(in srgb, var(--color-delivered) 12%, var(--color-surface))", boxShadow: "inset 5px 0 0 var(--color-delivered)" }}>
      <div className="grid gap-1 min-w-0 pl-2">
        <span className="text-[13.5px] font-bold" style={{ color: "color-mix(in srgb, var(--color-delivered) 45%, var(--color-ink))" }}>You hold work past its date</span>
        <span className="text-[13px] text-ink-2">{n} {n === 1 ? "job you hold is" : "jobs you hold are"} past {n === 1 ? "its" : "their"} deadline, the oldest by {worst} {worst === 1 ? "day" : "days"}. Browsing and taking are still open; deliver {n === 1 ? "it" : "them"} or hand {n === 1 ? "it" : "them"} back.</span>
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        {jobs.slice(0, 3).map((j) => (
          <Link key={j.code} href={`/jobs/${j.code}`} title={j.title} className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-[12px] font-mono bg-sunk text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]">
            <b>{j.code}</b><span className="text-ink-3">{j.daysOver}d over</span>
          </Link>
        ))}
        <ButtonLink href="/work" tone="line">All {n} in My Work</ButtonLink>
      </div>
    </div>
  );
}
