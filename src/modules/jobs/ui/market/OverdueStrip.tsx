// The held work past its date, said on the Market (prototype · the O1 strip). Our accept rule does not stop a company holding overdue work
// (core/authz job.accept), so this is a nudge, not the prototype's "You cannot take on more work yet". Only drawn when there is some.
import Link from "next/link";
import { ButtonLink } from "@/ui/prim";

export function OverdueStrip({ jobs }: { jobs: { code: string; title: string; daysOver: number }[] }) {
  if (!jobs.length) return null;
  const n = jobs.length; const worst = Math.max(...jobs.map((j) => j.daysOver));
  return (
    <div className="rounded-[20px] px-5 py-4 flex justify-between gap-4 items-center flex-wrap" style={{ background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>
      <div className="grid gap-1 min-w-0">
        <span className="text-[13.5px] font-bold">You hold work past its date</span>
        <span className="text-[13px] text-ink-2">{n} {n === 1 ? "job you hold is" : "jobs you hold are"} past {n === 1 ? "its" : "their"} deadline, the oldest by {worst} {worst === 1 ? "day" : "days"}. Browsing and taking are still open; deliver {n === 1 ? "it" : "them"} or hand {n === 1 ? "it" : "them"} back.</span>
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        {jobs.slice(0, 3).map((j) => (
          <Link key={j.code} href={`/jobs/${j.code}`} title={j.title} className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-[12px] font-mono" style={{ background: "var(--color-surface)", color: "var(--color-delivered-deep)" }}>
            <b>{j.code}</b><span>{j.daysOver}d over</span>
          </Link>
        ))}
        <ButtonLink href="/work" tone="line">All {n} in My Work</ButtonLink>
      </div>
    </div>
  );
}
