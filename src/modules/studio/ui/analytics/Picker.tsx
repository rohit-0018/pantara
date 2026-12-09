// Analytics needs a project (Kirill, 2026-11-22): the company's projects as cards, each with its chain of steps as the projects list draws
// it; a press opens that project's analytics. 2026-11-28 ("make the cards look proper here"): no longer square, which left each card an empty
// middle; the mark beside the name, the jobs as one hairline strip, the chain of steps, and the price with Read it at the foot.
import Link from "next/link";
import { EmptyState } from "@/ui/EmptyState";
import { Icon } from "@/ui/icons";
import { CountFigure, Reveal } from "@/ui/motion";
import type { AnalyticsPick } from "../../analytics-queries";
import { ProjectMark } from "./Head";
import { GRID } from "./marks";
import { S, short } from "./format";
import { pickFigures } from "./figures";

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
          {projects.map((p, i) => {
            // the whole work, as the project page counts it (design/35 cycles 1-2): posted jobs, plan bricks not posted yet, Pantara AI's pieces
            const { all, closed, notPosted, worth, planned } = pickFigures(p);
            return (
            <li key={p.id} className="mk-cardwrap arrive" style={{ "--delay": `${120 + Math.min(i, 11) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
              <Link href={`${base}?project=${p.id}`} className="mk-card group/pick flex flex-col gap-4 h-full rounded-[20px] border border-line bg-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" style={{ "--row-hue": p.hue } as React.CSSProperties}>
                <span className="flex items-center gap-3 min-w-0">
                  <ProjectMark title={p.title} hue={p.hue} size={44} />
                  <span className="grid gap-0.5 min-w-0">
                    <span className="text-[16.5px] font-semibold leading-snug text-ink truncate">{p.title}</span>
                    <span className="text-[12.5px] text-ink-3">{all ? `${closed} of ${all} done${notPosted ? ` · ${notPosted} not posted yet` : ""}` : "Nothing planned yet"}</span>
                  </span>
                </span>
                <span className="grid grid-cols-3 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
                  {([["Jobs", all], ["Done", closed], ["Held up", p.blocked]] as const).map(([l, v]) => (
                    <span key={l} className="bg-surface grid gap-0.5 px-3 py-2.5 min-w-0"><b className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] tabular-nums"><CountFigure text={String(v)} ms={700} /></b><span className="text-[12px] text-ink-3">{l}</span></span>
                  ))}
                </span>
                {p.links.length > 0
                  // the chain's links grow in turn from the left once the card is seen (ui/motion Reveal)
                  ? <Reveal as="span" aria-hidden className="flex gap-[2px] h-1.5">{p.links.map((l, k) => <span key={k} className="grow-x flex-1 rounded-full" style={{ background: LINK_HUE[l] ?? "var(--color-ink-4)", "--i": Math.min(k * 0.5, 7) } as React.CSSProperties} />)}</Reveal>
                  : <span aria-hidden className="h-1.5 rounded-full bg-sunk" />}
                <span className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-line-2 text-[13px]">
                  <span className="text-ink-2 tabular-nums">{worth.map((c) => short(BigInt(c.minor), c.currency)).join(" + ") || "Not priced"}{planned ? " planned" : ""}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">Read it<Icon name="arrow" size={13} className="transition-transform group-hover/pick:translate-x-0.5 motion-reduce:transition-none" /></span>
                </span>
              </Link>
            </li>
          ); })}
        </ul>
      )}
    </div>
  );
}
