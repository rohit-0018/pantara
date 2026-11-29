// A project's head (Kirill, 2026-11-22: much less on it): how far it is as a ring, its name (no code: the house shows none), where it stands, what the objective
// says beyond the title (a title cut inside a word hands the whole word on, review 2026-11-17), its span from first post to last due date,
// the owner's trust score where the viewer may see it, and two doors: Edit details (the one place the brief, the documents and the order
// change, and where the project is deleted) and Analytics. One quiet line says how its jobs do on the market, to its owner, and
// the companies' average Trust Score, to anyone (client calls 2026-11-07 and 2026-11-13). The page's parent is named in the top bar (user
// 2026-11-16), not a breadcrumb row.
import type { PlanFigures } from "../plan-figures";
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
  /** the site scan, where the plan includes it */ scan: string | null };
const STATE: Record<string, { solid: string; ink: string }> = {
  forming: { solid: "var(--color-mute)", ink: "text-ink-2" }, open: { solid: "var(--color-open)", ink: "text-open-deep" },
  running: { solid: "var(--color-brand)", ink: "text-brand-ink" }, blocked: { solid: "var(--color-delivered)", ink: "text-delivered-deep" },
  done: { solid: "var(--color-verified)", ink: "text-verified-deep" },
};
const pill = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 whitespace-nowrap";
const door = "btn-depth h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-sunk";
// Analytics and SEO & GEO (said Scan its site until Kirill's call of 2026-11-24, 38:48) are House's (user 2026-11-26: "analytics and insights should be premium buttons, marked"): drawn as House's
// badge is (globals .house-badge, .house-row), with its crown
const premium = "house-badge house-row h-9 px-3.5 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5";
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
  ].filter(Boolean);
  if (!facts.length && !m.askers) return null;
  return (
    <div className="@3xl:col-span-2 flex items-center gap-x-3 gap-y-2 flex-wrap border-t border-line pt-3 text-[12.5px] text-ink-3">
      {m.askers > 0 && (
        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full font-semibold text-brand-ink bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))]">
          {plural(m.askers, "company", "companies")} waiting on your yes{m.askedJobs > 1 ? `, on ${m.askedJobs} jobs` : ""}
        </span>
      )}
      {facts.length > 0 && <span className="flex items-center gap-x-2 gap-y-1 flex-wrap min-w-0">{facts.flatMap((f, i) => (i ? [<span key={`d${i}`} aria-hidden>·</span>, f] : [f]))}</span>}
    </div>
  );
}

export function ProjectHead({ p, canAsk, score = null, span = null, tz, edit, aiWorking = false, market = null, plan }: {
  p: ProjectView; /** the owner may act here: change its details, delete it */ canAsk: boolean; score?: number | null; span?: Span; tz?: Fmt;
  /** the drawer's content: the brief, the documents and the order for whoever may change them */ edit?: React.ReactNode; aiWorking?: boolean; market?: Market | null;
  /** the plan's bricks not posted yet and Pantara AI's pieces: the ring counts the whole work (design/35 cycle 2) */ plan?: PlanFigures;
}) {
  const st = STATE[p.state] ?? STATE.forming!;
  const all = p.figures.total - p.figures.stopped + (plan?.toPost ?? 0) + (plan?.ai.total ?? 0); // stopped is not work to do (design/38 #6)
  const pct = all ? (p.figures.closed + (plan?.ai.made ?? 0)) / all : 0;
  const about = p.objective ? beyond(p.title, p.objective) : "";
  return (
    <header className="@container grid gap-3">
      <SetUp label="Projects" href="/projects" />
      <div className="arrive rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-start">{/* split by the card's own width, so a wide Studio never squeezes the title (user 2026-11-26) */}
        <div className="flex items-center gap-4 min-w-0">
          <span className="hidden @lg:contents"><ProgressRing pct={pct} size={64} /></span>
          <div className="grid gap-1.5 min-w-0">
            <span className="flex items-center gap-2 flex-wrap text-[12px]">
              <span className="@lg:hidden inline-flex items-center h-6 px-2.5 rounded-full bg-sunk font-semibold text-ink tabular-nums">{Math.round(pct * 100)}% done</span>
              <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full font-semibold ${st.ink}`} style={{ background: `color-mix(in srgb, ${st.solid} 16%, var(--color-surface))` }}>
                <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: st.solid }} />{stateWord("project", p.state)}
              </span>
              {aiWorking && <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full font-semibold text-brand-ink bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))]">Pantara AI working</span>}
              {span && span.overdue > 0 && <span className="inline-flex items-center h-6 px-2.5 rounded-full font-semibold text-disputed-deep bg-[color-mix(in_srgb,var(--color-disputed)_14%,var(--color-surface))]">{span.overdue} late</span>}
            </span>
            {/* the title in two lines, the objective in one with More (user 2026-11-24: "too much text") */}
            <h1 title={p.title} className={`line-clamp-3 @lg:line-clamp-2 break-words font-display font-[800] ${p.title.length > 60 ? "text-[22px] md:text-[24px]" : "text-[26px] md:text-[30px]"} leading-[1.15] tracking-[-0.035em] text-ink`}>{p.title}</h1>
            {about && <div className="text-[13.5px] leading-[1.5] text-ink-2 max-w-[78ch]"><Clamp lines={1}>{about}</Clamp></div>}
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
        <div className="flex flex-wrap gap-2 [&>:not(dialog)]:justify-center [&>:not(dialog)]:whitespace-nowrap [&>:not(dialog)]:grow @md:[&>:not(dialog)]:grow-0 @3xl:justify-end">{/* the doors wrap on a narrow card, never clipped (client call 2026-11-26, 13:16) */}
          <EditDrawer title={p.title} label={canAsk ? "Edit details" : "Details"}>
            {edit}
            {p.isOwner && canAsk && <div className="pt-6 border-t border-line"><DeleteProject projectId={p.id} title={p.title} variant="button" to="/projects" /></div>}
          </EditDrawer>
          {/* Insights beside Analytics, both House's (client: "analytics and insights should be premium buttons"; design/38 #16) */}
          {p.isOwner && <Link href={`/studio/insights?project=${p.id}`} className={premium} title="Part of House"><Icon name="crown" size={13} />Insights</Link>}
          {p.isOwner && <Link href={`/studio/analytics?project=${p.id}`} className={premium} title="Part of House"><Icon name="crown" size={13} />Analytics</Link>}
          {market?.scan && <a href={market.scan} className={premium} title="Part of House"><Icon name="crown" size={13} />SEO & GEO</a>}
        </div>
        {market && <MarketLine m={market} />}
      </div>
    </header>
  );
}
