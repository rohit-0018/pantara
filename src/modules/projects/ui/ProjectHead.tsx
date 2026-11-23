// A project's head (Kirill, 2026-11-22: much less on it): the trail, how far it is as a ring, its name and code, where it stands, its
// span from first post to last due date, the owner's trust score where the viewer may see it, and three doors: Edit details (the one
// place the brief and the order change), Analytics and the Studio.
import Link from "next/link";
import type { Fmt } from "@/core/when";
import { Icon } from "@/ui/icons";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";
import { ProgressRing } from "@/modules/agent/ui/projectParts";
import type { ProjectView } from "../project-queries";
import type { projectSpan } from "../glance";
import { Crumbs } from "./Crumbs";
import { EditDrawer } from "./EditDrawer";

type Span = ReturnType<typeof projectSpan>;
const STATE: Record<string, { solid: string; ink: string }> = {
  forming: { solid: "var(--color-mute)", ink: "text-ink-2" }, open: { solid: "var(--color-open)", ink: "text-open-deep" },
  running: { solid: "var(--color-brand)", ink: "text-brand-ink" }, blocked: { solid: "var(--color-delivered)", ink: "text-delivered-deep" },
  done: { solid: "var(--color-verified)", ink: "text-verified-deep" },
};
const pill = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 whitespace-nowrap";
const door = "btn-depth h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-sunk";

function day(d: Date, tz: Fmt) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz.timezone }).format(d);
}

export function ProjectHead({ p, score, span, tz, edit, canEdit, aiWorking }: { p: ProjectView; score: number | null; span: Span; tz: Fmt; /** the drawer's content: the brief, and the order for whoever may change it */ edit: React.ReactNode; canEdit: boolean; aiWorking: boolean }) {
  const st = STATE[p.state] ?? STATE.forming!;
  const pct = p.figures.total ? p.figures.closed / p.figures.total : 0;
  return (
    <header className="grid gap-3">
      <Crumbs trail={[{ label: "Studio", href: "/studio" }, { label: "Projects", href: "/projects" }, { label: p.title }]} />
      <div className="arrive rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
        <div className="flex items-center gap-4 min-w-0">
          <ProgressRing pct={pct} size={64} />
          <div className="grid gap-1.5 min-w-0">
            <span className="flex items-center gap-2 flex-wrap text-[12px]">
              <span className="font-mono text-ink-3">{p.code}</span>
              <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full font-semibold ${st.ink}`} style={{ background: `color-mix(in srgb, ${st.solid} 16%, var(--color-surface))` }}>
                <span aria-hidden className="size-1.5 rounded-full" style={{ background: st.solid }} />{stateWord("project", p.state)}
              </span>
              {aiWorking && <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full font-semibold text-brand-ink bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))]"><span aria-hidden className="size-1.5 rounded-full bg-brand animate-pulse motion-reduce:animate-none" />Pantara AI working</span>}
              {span && span.overdue > 0 && <span className="inline-flex items-center h-6 px-2.5 rounded-full font-semibold text-disputed-deep bg-[color-mix(in_srgb,var(--color-disputed)_14%,var(--color-surface))]">{span.overdue} late</span>}
            </span>
            <h1 title={p.title} className={`font-display font-[800] ${p.title.length > 60 ? "text-[22px] md:text-[26px] line-clamp-2" : "text-[26px] md:text-[32px]"} leading-[1.05] tracking-[-0.035em] break-words text-ink`}>{p.title}</h1>
            <span className="flex items-center gap-2 flex-wrap pt-0.5">
              {span && (span.from || span.to) && (
                <span className={pill}>
                  <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" /></svg>
                  {span.from && span.to ? `${day(span.from, tz)} → ${day(span.to, tz)}` : span.to ? `Due ${day(span.to, tz)}` : `Since ${day(span.from!, tz)}`}
                  {span.daysLeft !== null && <b className={span.daysLeft < 0 ? "text-disputed-deep" : "text-ink"}>· {span.daysLeft < 0 ? `${-span.daysLeft}d over` : `${span.daysLeft}d left`}</b>}
                </span>
              )}
              {score !== null && (
                <Link href={`/record/${p.company_handle}`} className={`${pill} hover:border-[color-mix(in_srgb,var(--color-gold)_60%,transparent)] transition-colors`} title="The owner's trust score">
                  <Icon name="shield" size={13} className="text-[color:var(--color-gold-ink)]" />Trust <b className="text-ink tabular-nums">{score}</b><span className="text-ink-3 font-normal">/100</span>
                </Link>
              )}
              <span className="text-[12.5px] text-ink-3">run by <Link className="font-semibold text-ink-2 hover:underline" href={`/record/${p.company_handle}`}><Faced face={p.company_face}>{p.company_name}</Faced></Link></span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap xl:justify-end">
          <EditDrawer title={p.title} label={canEdit ? "Edit details" : "Details"}>{edit}</EditDrawer>
          {p.isOwner && <Link href={`/studio/analytics?project=${p.id}`} className={door}><Icon name="chart" size={14} />Analytics</Link>}
          {p.isOwner && <Link href={`/studio?project=${p.id}`} className="btn-depth h-9 px-4 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-bold inline-flex items-center gap-1.5 hover:bg-brand-lo">Open in the Studio<Icon name="arrow" size={14} /></Link>}
        </div>
      </div>
    </header>
  );
}
