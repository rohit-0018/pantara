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
    <div className="mk-lift rounded-[20px] px-5 py-4 flex justify-between gap-4 items-center flex-wrap"
      style={{ background: "var(--color-surface)", boxShadow: "inset 4px 0 0 var(--color-delivered), inset 0 0 0 1px color-mix(in srgb, var(--color-delivered) 32%, transparent)", viewTransitionName: "market-overdue", viewTransitionClass: "market-part" } as React.CSSProperties}>
      <div className="grid gap-1 min-w-0 pl-2">
        <span className="inline-flex items-center gap-2 text-[13.5px] font-bold" style={{ color: "color-mix(in srgb, var(--color-delivered) 45%, var(--color-ink))" }}>
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d="M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4.5" /><path d="M12 17.2v.01" /></svg>
          Due past deadline!
        </span>
        {/* words only, as asked (2026-11-08): Accept does not yet refuse a company holding late work (DEVIATIONS) */}
        <span className="text-[13px] text-ink-2">You can&apos;t accept more jobs till you sort {n === 1 ? "this" : "these"} out. {n === 1 ? `1 job is ${worst} ${worst === 1 ? "day" : "days"} late.` : `${n} jobs are late, the oldest by ${worst} ${worst === 1 ? "day" : "days"}.`}</span>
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
