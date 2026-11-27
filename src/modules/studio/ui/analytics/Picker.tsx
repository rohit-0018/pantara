// Analytics needs a project (Kirill, 2026-11-22): the company's projects as square cards, each with its chain of steps as the projects
// list draws it; a press opens that project's analytics.
import Link from "next/link";
import { EmptyState } from "@/ui/EmptyState";
import { Icon } from "@/ui/icons";
import type { AnalyticsPick } from "../../analytics-queries";
import { ProjectMark } from "./Head";
import { GRID } from "./marks";
import { S, short } from "./format";

const LINK_HUE: Record<string, string> = { done: "var(--color-verified)", running: "var(--color-held)", open: "var(--color-open)", blocked: "var(--color-ink-4)", ended: "var(--color-mute)" };

export function Picker({ projects, missing, base = "/studio/analytics", what = "Business Analytics" }: { projects: AnalyticsPick[]; /** a ?project= that is not one of the company's */ missing: boolean;
  /** the page a pick opens, and its name: Analytics or Insights */ base?: string; what?: string }) {
  return (
    <div className="grid gap-4">
      {missing && <p role="status" className="text-[13px] text-ink-2">That project is not one of yours to read. Pick one below.</p>}
      {projects.length === 0 ? (
        <EmptyState title="No projects yet" what={`${what} reads one project at a time. Make one from jobs you posted, or plan one in the Studio.`} next={{ label: "Make a project", href: "/projects#make" }} />
      ) : (
        <ul aria-label="Your projects" className={GRID}>
          {projects.map((p, i) => (
            <li key={p.id} className="mk-cardwrap arrive" style={{ "--delay": `${120 + Math.min(i, 11) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
              <Link href={`${base}?project=${p.id}`} className="mk-card flex flex-col gap-4 h-full rounded-[20px] border border-line bg-surface p-5 sm:aspect-square focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" style={{ "--row-hue": p.hue } as React.CSSProperties}>
                <ProjectMark title={p.title} hue={p.hue} size={40} />
                <span className="grid gap-1 min-w-0">
                  <span className="text-[17px] font-semibold leading-snug text-ink line-clamp-2">{p.title}</span>
                  <span className="text-[12.5px] text-ink-3">{p.total ? `${p.done} of ${S(p.total, "job")} closed` : "No jobs yet"}</span>
                </span>
                <span className="flex-1" />
                {p.links.length > 0 && <span aria-hidden className="flex gap-[2px] h-2">{p.links.map((l, k) => <span key={k} className="flex-1 rounded-full" style={{ background: LINK_HUE[l] ?? "var(--color-ink-4)" }} />)}</span>}
                <span className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-ink-2 tabular-nums">{p.cost.map((c) => short(c.minor, c.currency)).join(" + ") || "Not priced"}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">Read it<Icon name="arrow" size={13} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
