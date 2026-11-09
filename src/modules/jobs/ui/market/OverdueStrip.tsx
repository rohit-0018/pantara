// The held work past its date, said on the Market (prototype · the O1 strip). Our accept rule does not stop a company holding overdue work
// (core/authz job.accept), so this is a nudge, not the prototype's "You cannot take on more work yet". Only drawn when there is some.
import Link from "next/link";

export function OverdueStrip({ jobs }: { jobs: { code: string; title: string; daysOver: number }[] }) {
  if (!jobs.length) return null;
  const n = jobs.length; const worst = Math.max(...jobs.map((j) => j.daysOver));
  // an alert, not a card (2026-11-09): the warning on an amber tile that breathes, the sentence beside it, then the late jobs as chips
  // and the way to all of them, under the sentence (the Market's middle column is narrow). A faint amber wash from the left over the theme's own surface, so it reads at night and in the light theme
  const late = "color-mix(in srgb, var(--color-delivered) 50%, var(--color-ink))";
  return (
    <div className="mk-lift ov-alert grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 items-center rounded-[22px] p-4 pr-5"
      style={{ background: "linear-gradient(100deg, color-mix(in srgb, var(--color-delivered) 16%, var(--color-surface)) 0%, var(--color-surface) 60%)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-delivered) 30%, transparent)", viewTransitionName: "market-overdue", viewTransitionClass: "market-part" } as React.CSSProperties}>
      <span aria-hidden className="ov-badge relative grid place-items-center w-11 h-11 rounded-[14px] text-[#1b1420]" style={{ background: "var(--color-delivered)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4.5" /><path d="M12 17.2v.01" /></svg>
      </span>
      <div className="grid gap-0.5 min-w-0">
        <span className="text-[15px] font-bold tracking-[-0.01em]">Due past deadline!</span>
        {/* words only, as asked (2026-11-08): Accept does not yet refuse a company holding late work (DEVIATIONS) */}
        <span className="text-[13px] text-ink-2 leading-[1.45]">You can&apos;t accept more jobs till you sort {n === 1 ? "this" : "these"} out. {n === 1 ? `1 job is ${worst} ${worst === 1 ? "day" : "days"} late.` : `${n} jobs are late, the oldest by ${worst} ${worst === 1 ? "day" : "days"}.`}</span>
      </div>
      <div className="col-span-2 sm:col-span-1 sm:col-start-2 flex gap-2 flex-wrap items-center">
        {jobs.slice(0, 3).map((j) => (
          <Link key={j.code} href={`/jobs/${j.code}`} title={j.title} className="inline-flex items-center gap-2 h-9 pl-3 pr-3.5 rounded-[12px] bg-sunk hover:bg-[color-mix(in_srgb,var(--color-delivered)_18%,transparent)] transition-colors">
            <span aria-hidden className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--color-delivered)" }} />
            <span className="font-mono text-[12px] font-bold">{j.code}</span>
            <span className="text-[12px] font-semibold" style={{ color: late }}>{j.daysOver}d late</span>
          </Link>
        ))}
        <Link href="/work" className="inline-flex items-center gap-1 h-9 px-2 text-[13px] font-semibold hover:underline">All {n} in My Work<span aria-hidden>→</span></Link>
      </div>
    </div>
  );
}
