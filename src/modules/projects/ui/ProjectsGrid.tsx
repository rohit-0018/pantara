"use client";
// The Projects list (2026-12-08, in the house's look of 2026-12-07: Money's overview and the Societies list): the name and New project; a
// toolbar with the company's own and the ones it is in as a segmented control, a search and the sort; the projects as ringed cards under
// a heading with its count, each leading with its name and how far it is, its jobs said as chips, the chain of its jobs and its worth at
// the foot; beside them a side column: the figures at a glance, how its jobs do on the market (handed in by the page) and the Studio.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ButtonLink } from "@/ui/prim";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { ProgressRing, Tile } from "@/modules/agent/ui/projectParts";
import { Chain } from "./chain";
import type { Segment } from "../project-queries";
import { SetUp } from "@/ui/UpLink";
import { DeleteProject } from "@/modules/agent/ui/DeleteProject";
import { H2, COUNT, CHIP, SIDE, SIDE_H, SQUARE } from "./look";
import "./list.css";

export type ProjectCard = { id: string; code: string; title: string; total: number; done: number; blocked: number; mine: number; unseen: number; worth: string; segments: Segment[]; owner: string | null; part: string | null; theirs: boolean;
  /** its plan's work not posted yet (design/35 cycle 2): bricks to post, Pantara AI's pieces, what the bricks come to */ plan?: { toPost: number; capital?: number; ai: { total: number; made: number; making: number }; planned: string; yoursDone?: number; yours?: number } };
const SORTS = { recent: "Recent", name: "Name", progress: "Furthest along" } as const;
type Sort = keyof typeof SORTS;
type Tab = "all" | "yours" | "theirs";
const HEADS: Record<Tab, string> = { all: "All projects", yours: "Your projects", theirs: "Projects you're in" };

/** A segmented control's button, as the Societies toolbar's (Finder) and PageTabs draw it; the picked one's ground slides to it. */
const SEG = "relative isolate shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ink motion-reduce:transition-none";
const SLIDE = "shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function ProjectsGrid({ cards, canMake, recent = [], side, invites }: { cards: ProjectCard[]; canMake: boolean; /** the member's latest Studio conversations */ recent?: { id: string; title: string }[];
  /** more side cards from the page: how the projects' jobs do on the market */ side?: React.ReactNode; /** the companies asking this one to take a part, drawn by the page */ invites?: React.ReactNode }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [tab, setTab] = useState<Tab>("all");
  useEffect(() => { // a load of /projects#make lands at the top, below which the form sits unseen (QA 2026-11-21)
    if (location.hash === "#make") requestAnimationFrame(() => document.getElementById("make")?.scrollIntoView({ block: "start" }));
  }, []);
  const theirs = cards.filter((c) => c.theirs).length;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const xs = cards.filter((c) => (tab === "all" || (tab === "theirs") === c.theirs) && (!t || c.title.toLowerCase().includes(t) || c.code.toLowerCase().includes(t)));
    const pct = (c: ProjectCard) => (c.total ? c.done / c.total : 0);
    return sort === "name" ? [...xs].sort((a, b) => a.title.localeCompare(b.title)) : sort === "progress" ? [...xs].sort((a, b) => pct(b) - pct(a)) : xs; // recent: as the server sent them
  }, [cards, q, sort, tab]);

  return (
    <div className="grid gap-7 min-w-0">
      <header className="arrive grid gap-5">
        <SetUp label="Studio" href="/studio" />
        <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Projects</h1>
          {canMake && <ButtonLink href="#make" plain><span aria-hidden className="text-[17px] leading-none">+</span>New project</ButtonLink>}
        </div>
      </header>
      {invites}
      <div className="arrive flex items-center justify-between gap-x-4 gap-y-3 flex-wrap min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <div className="flex items-center gap-x-3 gap-y-3 flex-wrap min-w-0">
          {theirs > 0 && (
            <div role="tablist" aria-label="Which projects" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
              {([["all", "All", cards.length], ["yours", "Yours", cards.length - theirs], ["theirs", "You're in", theirs]] as const).map(([k, label, n]) => (
                <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`${SEG} ${tab === k ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
                  {tab === k && <ActiveSlide id="prj-tab" color="var(--color-surface)" className={SLIDE} />}
                  {label}<span className={`tabular-nums rounded-full px-1.5 text-[11px] ${tab === k ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{n}</span>
                </button>
              ))}
            </div>
          )}
          <fieldset className="flex items-center min-w-0">
            <legend className="sr-only">Sort projects</legend>
            <span className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
              {(Object.keys(SORTS) as Sort[]).map((k) => (
                <label key={k} className={`${SEG} ${sort === k ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
                  {sort === k && <ActiveSlide id="prj-sort" color="var(--color-surface)" className={SLIDE} />}
                  <input type="radio" name="project-sort" value={k} checked={sort === k} onChange={() => setSort(k)} className="sr-only" />{SORTS[k]}
                </label>
              ))}
            </span>
          </fieldset>
        </div>
        <label className="relative block">
          <span className="sr-only">Search projects</span>
          <span aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"><Icon name="search" size={15} /></span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }} placeholder="Search" maxLength={80}
            className="h-10 w-[220px] max-w-full rounded-full bg-surface pl-10 pr-4 text-[13.5px] text-ink placeholder:text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition-shadow focus-visible:shadow-[inset_0_0_0_1.5px_var(--color-ink)] motion-reduce:transition-none" />
        </label>
      </div>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_340px] items-start min-w-0">
        <section aria-labelledby="projects-h" className="arrive grid gap-4 min-w-0" style={{ "--delay": "100ms" } as React.CSSProperties}>
          <h2 id="projects-h" className={H2}>{HEADS[tab]} <span key={shown.length} className={`${COUNT} arrive inline-block`}>{shown.length}</span></h2>
          {shown.length === 0 ? <p role="status" className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">{q.trim() ? "No project matches" : "None yet"}</p> : (
            <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch">
              {shown.map((c, i) => <Card key={c.id} c={c} i={i} />)}
            </ul>
          )}
        </section>
        <aside aria-label="At a glance" className="grid gap-4 content-start min-w-0 lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-104px)] lg:overflow-y-auto lg:overscroll-contain">
          <Glance cards={cards} />
          {side}
          <Studio recent={recent} />
        </aside>
      </div>
    </div>
  );
}

/** One project: its name and how far it is first and largest, its jobs as chips, the chain of its jobs, its worth and the count done. */
function Card({ c, i }: { c: ProjectCard; i: number }) {
  // the whole work: posted jobs, the plan's bricks to post and Pantara AI's pieces; done is closed jobs and pieces made (design/35 cycle 2)
  const all = c.total + (c.plan?.toPost ?? 0) + (c.plan?.capital ?? 0) + (c.plan?.ai.total ?? 0) + (c.plan?.yours ?? 0) + (c.plan?.yoursDone ?? 0), done = c.done + (c.plan?.ai.made ?? 0) + (c.plan?.yoursDone ?? 0);
  const planned = (c.plan?.toPost ?? 0) + (c.plan?.capital ?? 0) + (c.plan?.ai.total ?? 0);
  const chips = [
    c.total > 0 && <span key="j" className={`${CHIP} bg-sunk text-ink-2`}>{plural(c.total, "job")} posted</span>, // posted only; "x of y done" below is the whole work (tester 2026-12-12)
    c.blocked > 0 && <span key="w" className={`${CHIP} bg-sunk text-ink-2`}>{c.blocked} waiting</span>,
    c.mine > 0 && <span key="m" className={`${CHIP} bg-brand-soft text-brand-ink`}>{c.mine} yours</span>,
    planned > 0 && <span key="p" className={`${CHIP} bg-sunk text-ink-2`}>{planned} planned</span>,
    c.plan && c.plan.ai.total > 0 && <span key="a" className={`${CHIP} bg-sunk text-ink-2`}>Pantara AI {c.plan.ai.made} of {c.plan.ai.total}</span>,
    c.theirs && c.part && <span key="y" className={`${CHIP} bg-brand-soft text-brand-ink max-w-full`}><span className="truncate">Your part: {c.part}</span></span>,
  ].filter(Boolean);
  return (
    <li className="arrive relative group/card min-w-0" style={{ "--delay": `${120 + Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
      <Link href={`/projects/${c.code}`} className="prj-card group grid grid-rows-[auto_auto_1fr_auto] gap-4 h-full rounded-[20px] bg-surface p-5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span className="flex items-start gap-3 min-w-0">
          <Tile id={c.id} label={c.title} size={44} />
          <span className="grid gap-0.5 min-w-0 flex-1">
            <span className="font-display font-[800] text-[17px] tracking-[-0.025em] leading-tight text-ink line-clamp-2 break-words group-hover:underline underline-offset-2">{c.title}</span>
            {c.theirs && c.owner && <span className="text-[12.5px] text-ink-3 truncate">Run by {c.owner}</span>}
          </span>
          {all > 0 && <ProgressRing pct={done / all} size={48} />}
        </span>
        {chips.length > 0 && <span className="flex items-center gap-1.5 flex-wrap min-w-0">{chips}</span>}
        <span className="self-center min-w-0">
          {c.total > 0 ? <Chain segments={c.segments} height={6} light />
            : <span className={`${CHIP} bg-sunk text-ink-2`}>{c.unseen ? "No step you can see" : planned > 0 ? "Nothing posted yet" : "Nothing planned yet"}</span>}
        </span>
        <span className="flex items-baseline justify-between gap-x-3 gap-y-0.5 flex-wrap pt-4 border-t border-line text-[13px]">
          <span className="font-display font-[800] text-[18px] tracking-[-0.02em] leading-none text-ink tabular-nums min-w-0 break-words">
            {c.worth || (c.plan?.planned ? <>{c.plan.planned} <span className="font-sans font-semibold text-[12.5px] tracking-normal text-ink-3">planned</span></> : <span className="text-ink-3">None</span>)}
          </span>
          {all > 0 && <span className="text-ink-2 tabular-nums whitespace-nowrap">{done} of {all} done</span>}
        </span>
      </Link>
      {!c.theirs && <DeleteProject projectId={c.id} title={c.title} className="absolute -right-2 -top-2 z-10 !size-7 rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--color-line),var(--lift-1)] opacity-0 transition-opacity group-hover/card:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none" panelClass="absolute inset-x-2 bottom-2 z-10 border border-line shadow-[var(--lift-2)]" />}
    </li>
  );
}

/** The company's figures, as the Societies list's glance: three cells. */
function Glance({ cards }: { cards: ProjectCard[] }) {
  const figures = [{ n: cards.length, label: cards.length === 1 ? "Project" : "Projects" }, { n: cards.reduce((n, c) => n + c.total, 0), label: "Jobs posted" }, { n: cards.reduce((n, c) => n + c.blocked, 0), label: "Waiting" }];
  return (
    <section aria-labelledby="glance-h" className={`${SIDE} arrive`} style={{ "--delay": "140ms" } as React.CSSProperties}>
      <h2 id="glance-h" className={SIDE_H}>At a glance</h2>
      <ul className="grid grid-cols-3 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {figures.map((x) => (
          <li key={x.label} className="bg-surface grid gap-1 px-3 py-3 min-w-0">
            <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-ink">{x.n}</b>
            <span className="text-[12px] leading-tight text-ink-2">{x.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The Studio: the member's latest conversations, each a door back, and the way in. */
function Studio({ recent }: { recent: { id: string; title: string }[] }) {
  return (
    <section aria-labelledby="studio-h" className={`${SIDE} arrive`} style={{ "--delay": "220ms" } as React.CSSProperties}>
      <h2 id="studio-h" className={SIDE_H}>From the Studio {recent.length > 0 && <span className={COUNT}>{recent.length}</span>}</h2>
      {recent.length > 0 && (
        <ul className="grid -mx-2">
          {recent.map((t) => (
            <li key={t.id}>
              <Link href={`/studio?c=${t.id}`} title={t.title} className="flex items-center gap-3 rounded-[12px] px-2 py-2 min-w-0 transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none">
                <span aria-hidden className={SQUARE}><Icon name="ask" size={15} /></span>
                <span className="text-[14px] font-semibold text-ink truncate">{t.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ButtonLink href="/studio?new=1" tone="line" className="w-full">Open the Studio</ButtonLink>
    </section>
  );
}
