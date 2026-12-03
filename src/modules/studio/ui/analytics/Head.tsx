// The analytics and Insights pages' slim head: the question the picker answers, or the project read, with a switcher and the way to the project
// itself. Flat: no room, no gradient. Where it sits (Studio / Business Analytics, House) is the top bar's, so the page does not say it
// again, and the project's code is in its link, not its head (2026-11-25).
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ProjectSwitch } from "./ProjectSwitch";
import { LINE } from "./marks";

/** SEO & GEO lives inside Analytics (user 2026-11-26: "seo geo should be inside analytics, not separate buttons in studio"): the door to it
 *  in the head, beside the project's own. */
function SeoDoor({ project }: { project?: string }) {
  // opened for the project read here (the user, 2026-12-03: "SEO GEO with reference to the project we clicked before")
  return <Link href={`/seo/site${project ? `?project=${project}` : ""}`} title="How engines and assistants see your site" className={`group/move ${LINE}`}><Icon name="search" size={13} />SEO &amp; GEO<Icon name="arrow" size={13} /></Link>;
}

/** House's two pages read one project each (call 2026-11-26: "two buttons, Insights and Business Analytics"): each head has the door to the
 *  other, for the same project when one is open. */
export type Place = "analytics" | "insights";
export const PLACES: Record<Place, { title: string; base: string; icon: "chart" | "eye" }> = {
  analytics: { title: "Business Analytics", base: "/studio/analytics", icon: "chart" },
  insights: { title: "Insights", base: "/studio/insights", icon: "eye" },
};
function Doors({ place, project }: { place: Place; project?: string }) {
  const other = PLACES[place === "analytics" ? "insights" : "analytics"];
  return (
    <>
      {place === "analytics" && <SeoDoor project={project} />}
      <Link href={`${other.base}${project ? `?project=${project}` : ""}`} className={`group/move ${LINE}`}><Icon name={other.icon} size={13} />{other.title}<Icon name="arrow" size={13} /></Link>
    </>
  );
}

/** The project's mark: its first letter on a tint of its lead field's colour. */
export function ProjectMark({ title, hue, size = 44 }: { title: string; hue: string; size?: number }) {
  return (
    <span aria-hidden className="hue-ink shrink-0 grid place-items-center rounded-[12px] font-display font-[800] uppercase" style={{ width: size, height: size, fontSize: size * 0.42, background: `color-mix(in srgb, ${hue} 20%, var(--color-surface))`, "--hue-ink": hue } as React.CSSProperties}>
      {title.trim()[0] ?? "·"}
    </span>
  );
}

export function PickHead({ line, place = "analytics" }: { line: string; place?: Place }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-5 border-b border-line">
      <div className="grid gap-3 min-w-0">
        <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[0.95] tracking-[-0.04em] text-ink">{PLACES[place].title}</h1>
        <p className="text-[14px] text-ink-2">{line}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2"><Doors place={place} /></div>
    </header>
  );
}

export function ProjectHead({ p, facts, hue, projects, place = "analytics" }: { p: { id: string; code: string; title: string }; facts: string[]; hue: string; projects: { id: string; code: string; title: string }[]; place?: Place }) {
  return (
    <header className="grid gap-4 pb-6 border-b border-line">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProjectMark title={p.title} hue={hue} size={52} />
          <div className="min-w-0 grid gap-1.5">
            <h1 title={p.title} className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.1] tracking-[-0.035em] text-ink truncate">{p.title}</h1>{/* one line; the whole title on hover (user 2026-11-24) */}
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
              {facts.map((f, i) => <span key={f} className="contents">{i > 0 && <span aria-hidden>·</span>}<span>{f}</span></span>)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ProjectSwitch current={p.id} projects={projects} base={PLACES[place].base} />
          <Doors place={place} project={p.id} />
          <Link href={`/projects/${p.code}`} className={`group/move ${LINE}`}>Open project<Icon name="arrow" size={13} /></Link>
        </div>
      </div>
    </header>
  );
}
