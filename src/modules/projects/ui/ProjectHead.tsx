// A project's head (Kirill, 2026-11-22: much less on it): how far it is as a ring, its name and code, where it stands, what the objective
// says beyond the title (a title cut inside a word hands the whole word on, review 2026-11-17), its span from first post to last due date,
// the owner's trust score where the viewer may see it, and three doors: Edit details (the one place the brief, the documents and the order
// change, and where the project is deleted), Analytics and the Studio. One quiet line says how its jobs do on the market, to its owner, and
// the companies' average Trust Score, to anyone (client calls 2026-11-07 and 2026-11-13). The page's parent is named in the top bar (user
// 2026-11-16), not a breadcrumb row.
import Link from "next/link";
import type { Fmt } from "@/core/when";
import { Icon } from "@/ui/icons";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";
import { SetUp } from "@/ui/UpLink";
import { ProgressRing } from "@/modules/agent/ui/projectParts";
import { DeleteProject } from "@/modules/agent/ui/DeleteProject";
import type { ProjectView } from "../project-queries";
import type { projectSpan } from "../glance";
import { EditDrawer } from "./EditDrawer";
import { Clamp } from "./Clamp";

type Span = ReturnType<typeof projectSpan>;
/** How the project's jobs do on the market, for its owner: counts only, nobody named. */
export type Market = { views: number; viewers: number; week: number; offers: number; /** companies waiting on the owner's yes */ askers: number; askedJobs: number;
  /** the average Trust Score of the companies in it that show one to this viewer */ score: { value: number; n: number } | null; /** the site scan, where the plan includes it */ scan: string | null };
const STATE: Record<string, { solid: string; ink: string }> = {
  forming: { solid: "var(--color-mute)", ink: "text-ink-2" }, open: { solid: "var(--color-open)", ink: "text-open-deep" },
  running: { solid: "var(--color-brand)", ink: "text-brand-ink" }, blocked: { solid: "var(--color-delivered)", ink: "text-delivered-deep" },
  done: { solid: "var(--color-verified)", ink: "text-verified-deep" },
};
const pill = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 whitespace-nowrap";
const door = "btn-depth h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-sunk";
const plural = (k: number, one: string, many: string) => `${k.toLocaleString("en-GB")} ${k === 1 ? one : many}`;

function day(d: Date, tz: Fmt) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz.timezone }).format(d);
}

/** What the objective says beyond the title, which is often cut from it: nothing when the title already carries it. */
function beyond(title: string, objective: string): string {
  const t = title.toLowerCase(), o = objective.toLowerCase();
  let c = 0; while (c < t.length && c < o.length && t[c] === o[c]) c++;
  if (/\w/.test(o[c - 1] ?? "") && /[\w-]/.test(o[c] ?? "")) c = o.lastIndexOf(" ", c) + 1; // a title cut inside "fit-out" hands the whole word on
  if (c < Math.min(40, o.length)) return objective;
  const next = objective.slice(c).replace(/^[\s.!?…]+/, "").trim(); // a clipped title keeps the rest of its sentence
  return next.length < 30 || next.length < objective.length * 0.2 ? "" : next;
}

function MarketLine({ m }: { m: Market }) {
  const facts = [
    m.views > 0 && <span key="v" title="A view is one company opening one of its jobs on one day; your own company's looks are not counted.">{plural(m.views, "view", "views")} by {plural(m.viewers, "company", "companies")}{m.week > 0 ? `, ${m.week.toLocaleString("en-GB")} this week` : ""}</span>,
    m.offers > 0 && <span key="o">{plural(m.offers, "offer", "offers")} of other terms</span>,
    m.score && <span key="s" title={`Across ${plural(m.score.n, "company", "companies")} in it`}>companies in it average Trust <b className="text-ink-2 tabular-nums">{m.score.value}</b></span>,
  ].filter(Boolean);
  if (!facts.length && !m.askers && !m.scan) return null;
  return (
    <div className="xl:col-span-2 flex items-center gap-x-3 gap-y-2 flex-wrap border-t border-line pt-3 text-[12.5px] text-ink-3">
      {m.askers > 0 && (
        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full font-semibold text-brand-ink bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))]">
          <span aria-hidden className="size-1.5 rounded-full bg-brand" />{plural(m.askers, "company", "companies")} waiting on your yes{m.askedJobs > 1 ? `, on ${m.askedJobs} jobs` : ""}
        </span>
      )}
      {facts.length > 0 && <span className="flex items-center gap-x-2 gap-y-1 flex-wrap min-w-0">{facts.flatMap((f, i) => (i ? [<span key={`d${i}`} aria-hidden>·</span>, f] : [f]))}</span>}
      {m.scan && <a href={m.scan} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline underline-offset-2"><Icon name="search" size={13} />Scan its site</a>}
    </div>
  );
}

export function ProjectHead({ p, canAsk, score = null, span = null, tz, edit, aiWorking = false, market = null }: {
  p: ProjectView; /** the owner may act here: change its details, delete it */ canAsk: boolean; score?: number | null; span?: Span; tz?: Fmt;
  /** the drawer's content: the brief, the documents and the order for whoever may change them */ edit?: React.ReactNode; aiWorking?: boolean; market?: Market | null;
}) {
  const st = STATE[p.state] ?? STATE.forming!;
  const pct = p.figures.total ? p.figures.closed / p.figures.total : 0;
  const about = p.objective ? beyond(p.title, p.objective) : "";
  return (
    <header className="grid gap-3">
      <SetUp label="Projects" href="/projects" />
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
            <Clamp as="h1" className={`font-display font-[800] ${p.title.length > 60 ? "text-[22px] md:text-[26px]" : "text-[26px] md:text-[32px]"} leading-[1.05] tracking-[-0.035em] text-ink`}>{p.title}</Clamp>
            {about && <div className="text-[13.5px] leading-[1.5] text-ink-2 max-w-[78ch]"><Clamp lines={2}>{about}</Clamp></div>}
            <span className="flex items-center gap-2 flex-wrap pt-0.5">
              {span && tz && (span.from || span.to) && (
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
          <EditDrawer title={p.title} label={canAsk ? "Edit details" : "Details"}>
            {edit}
            {p.isOwner && canAsk && <div className="pt-6 border-t border-line"><DeleteProject projectId={p.id} title={p.title} variant="button" to="/projects" /></div>}
          </EditDrawer>
          {p.isOwner && <Link href={`/studio/analytics?project=${p.id}`} className={door}><Icon name="chart" size={14} />Analytics</Link>}
          {p.isOwner && <Link href={`/studio?project=${p.id}`} className="btn-depth h-9 px-4 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-bold inline-flex items-center gap-1.5 hover:bg-brand-lo">Open in the Studio<Icon name="arrow" size={14} /></Link>}
        </div>
        {market && <MarketLine m={market} />}
      </div>
    </header>
  );
}
