// Home's diagram (Kirill's review, 2026-11-22: "charts, diagrams, and live status animations"): each running project as its chain of
// steps, done ones ticked, the one in hand ringing out, a late one in red, drawn in once the card is on screen (ui/motion Reveal: the
// line grows, the steps pop in turn). The whole card opens the project.
import Link from "next/link";
import { Reveal } from "@/ui/motion";
import { CountUp } from "@/ui/CountUp";
import { stateHue } from "@/ui/proto";

export type LiveProject = { id: string; code: string; title: string; done: number; due: string | null; jobs: { id: string; title: string; state: string; late: boolean }[] };

const SHOWN_DONE = 4, SHOWN_LIVE = 7;

export function ProjectsLive({ projects }: { projects: LiveProject[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((p, i) => {
        const total = p.done + p.jobs.length, pct = total ? Math.round((p.done / total) * 100) : 0;
        const now = p.jobs.find((j) => j.state === "accepted" || j.state === "delivered") ?? p.jobs[0];
        const live = p.jobs.slice(0, SHOWN_LIVE), doneShown = Math.min(p.done, SHOWN_DONE);
        const said = [`${p.done} done`, ...["accepted", "delivered", "disputed", "open"].map((s) => [s, p.jobs.filter((j) => j.state === s).length] as const).filter(([, n]) => n > 0).map(([s, n]) => `${n} ${stateHue(s).label.toLowerCase()}`)].join(", ");
        return (
          <li key={p.id} className="arrive mk-cardwrap min-w-0" style={{ "--delay": `${120 + Math.min(i, 5) * 60}ms` } as React.CSSProperties}>
            <Link href={`/projects/${p.code}`} className="mk-card grid gap-3 rounded-[20px] border border-line bg-surface p-4 min-w-0 h-full" style={{ "--row-hue": "var(--color-brand)" } as React.CSSProperties}>
              <span className="flex items-start justify-between gap-3 min-w-0">
                <span className="grid gap-0.5 min-w-0">
                  <span className="font-mono text-[11px] text-ink-3">{p.code}</span>
                  <span className="text-[15px] font-semibold leading-snug text-ink line-clamp-2">{p.title}</span>
                </span>
                <span className="shrink-0 text-right"><span className="font-display font-[800] text-[24px] leading-none tracking-[-0.03em] text-ink"><CountUp to={pct} />%</span><span className="block text-[11px] text-ink-3">done</span></span>
              </span>
              <Reveal className="relative flex items-center gap-1.5 py-1.5" >
                <span aria-hidden className="grow-x absolute inset-x-2 top-[calc(50%-1px)] h-[2px] rounded-full bg-line" />
                <span role="img" aria-label={said} className="relative flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: doneShown }, (_, k) => (
                    <span key={`d${k}`} aria-hidden className="pop grid place-items-center size-[18px] rounded-full bg-[var(--color-verified)]" style={{ "--i": k } as React.CSSProperties}>
                      <svg width="9" height="9" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  ))}
                  {p.done > SHOWN_DONE && <span aria-hidden className="pop text-[11px] font-semibold text-ink-3 px-0.5" style={{ "--i": SHOWN_DONE } as React.CSSProperties}>+{p.done - SHOWN_DONE}</span>}
                  {live.map((j, k) => {
                    const hue = j.late ? "var(--color-disputed)" : j.state === "open" ? "var(--color-ink-3)" : stateHue(j.state).solid;
                    const hot = j.state === "accepted" || j.late;
                    return (
                      <span key={j.id} title={`${j.title} · ${j.late ? "late" : stateHue(j.state).label}`} aria-hidden className="pop grid place-items-center size-[18px]" style={{ "--i": doneShown + 1 + k, color: hue } as React.CSSProperties}>
                        <span className={`size-[14px] rounded-full ${j.state === "open" ? "border-2 border-current bg-surface" : "bg-current"} ${hot ? "live-ring" : ""}`} />
                      </span>
                    );
                  })}
                  {p.jobs.length > SHOWN_LIVE && <span aria-hidden className="text-[11px] font-semibold text-ink-3">+{p.jobs.length - SHOWN_LIVE}</span>}
                </span>
              </Reveal>
              <span className="flex items-center justify-between gap-2 border-t border-line pt-2.5 text-[12.5px] min-w-0">
                <span className="truncate text-ink-2">{now ? <>{now.state === "open" ? "Next" : "Now"}: <b className="font-semibold text-ink">{now.title}</b></> : "Nothing in play"}</span>
                {p.due && <span className="shrink-0 text-ink-3">due {p.due}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
