"use client";
// The Projects list (2026-11-02, after Claude's projects page): a plain head with search, sort and New project, the company's own and
// the ones it is in as tabs, and a grid of light cards: a tile, the name, its code and jobs, the chain of its jobs, its worth and how far.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ProgressRing, Tile } from "@/modules/agent/ui/projectParts";
import { Chain } from "./chain";
import type { Segment } from "../project-queries";
import { SetUp } from "@/ui/UpLink";
import { Tilt } from "@/ui/fx/Tilt";
import { DeleteProject } from "@/modules/agent/ui/DeleteProject";

export type ProjectCard = { id: string; code: string; title: string; total: number; done: number; blocked: number; mine: number; unseen: number; worth: string; segments: Segment[]; owner: string | null; part: string | null; theirs: boolean;
  /** its plan's work not posted yet (design/35 cycle 2): bricks to post, Pantara AI's pieces, what the bricks come to */ plan?: { toPost: number; ai: { total: number; made: number; making: number }; planned: string } };
const SORTS = { recent: "Recent", name: "Name", progress: "Furthest along" } as const;
type Sort = keyof typeof SORTS;

export function ProjectsGrid({ cards, canMake, recent = [] }: { cards: ProjectCard[]; canMake: boolean; /** the member's latest Studio conversations */ recent?: { id: string; title: string }[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [tab, setTab] = useState<"all" | "yours" | "theirs">("all");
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
    <div className="grid gap-5">
      <div className="grid gap-5">
      <SetUp label="Studio" href="/studio" />
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Projects</h1>
        {canMake && <a href="#make" className="btn-depth btn-dark ml-auto shrink-0 whitespace-nowrap h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold inline-flex items-center gap-1.5 transition-[scale,opacity] hover:opacity-90 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><span aria-hidden className="text-[16px] leading-none">+</span>New project</a>}
      </div>
      </div>
      <div className="flex items-center gap-x-3 gap-y-2.5 flex-wrap">
        <label className="relative basis-full sm:basis-auto sm:flex-1 sm:max-w-[320px]">
          <span className="sr-only">Search projects</span>
          <Icon name="search" size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }} placeholder="Search projects"
            className="h-9 w-full rounded-full bg-surface border border-line pl-9 pr-3.5 text-[13px] text-ink placeholder:text-ink-3 outline-none transition-colors hover:border-ink/25 focus:border-ink" />
        </label>
        {theirs > 0 && (
          <div role="tablist" aria-label="Which projects" className="flex gap-1">
            {([["all", "All", cards.length], ["yours", "Yours", cards.length - theirs], ["theirs", "You're in", theirs]] as const).map(([k, label, n]) => (
              <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold ${tab === k ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`}>{label} <span className="opacity-70 tabular-nums">{n}</span></button>
            ))}
          </div>
        )}
        <fieldset className="sm:ml-auto flex items-center gap-2">
          <legend className="sr-only">Sort projects</legend>
          <span aria-hidden className="text-[12px] text-ink-3">Sort</span>
          <span className="inline-flex p-0.5 rounded-full bg-sunk">
            {(Object.keys(SORTS) as Sort[]).map((k) => (
              <label key={k} className="h-8 px-3 rounded-full inline-flex items-center text-[12.5px] font-semibold whitespace-nowrap cursor-pointer text-ink-2 transition-colors hover:text-ink has-[:checked]:bg-surface has-[:checked]:text-ink has-[:checked]:shadow-[0_1px_3px_rgba(29,19,32,0.14)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink motion-reduce:transition-none">
                <input type="radio" name="project-sort" value={k} checked={sort === k} onChange={() => setSort(k)} className="sr-only" />{SORTS[k]}
              </label>
            ))}
          </span>
        </fieldset>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
      {shown.length === 0 ? <p role="status" className="text-[13.5px] text-ink-3 py-6">{q.trim() ? "No project matches." : "Nothing here yet."}</p> : (
        <ul className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))]">
          {shown.map((c, i) => {
            // the whole work: posted jobs, the plan's bricks to post and Pantara AI's pieces; done is closed jobs and pieces made (design/35 cycle 2)
            const all = c.total + (c.plan?.toPost ?? 0) + (c.plan?.ai.total ?? 0), done = c.done + (c.plan?.ai.made ?? 0);
            const pct = all ? Math.round((done / all) * 100) : 0;
            const planned = (c.plan?.toPost ?? 0) + (c.plan?.ai.total ?? 0);
            return (
              <li key={c.id} className="arrive relative group/card" style={{ "--delay": `${Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
                <Tilt max={5} className="h-full rounded-[18px]">
                <Link href={`/projects/${c.code}`} className="group relative overflow-hidden h-full rounded-[18px] border border-line bg-surface p-4 grid gap-3 content-between shadow-[var(--lift-1)] hover:border-ink/25 hover:shadow-[var(--lift-2)] active:scale-[0.99] transition-[border-color,box-shadow,scale] duration-200 motion-reduce:transition-none">
                  <span aria-hidden className="absolute inset-0 fx-sheen" />
                  <span className="flex items-start gap-3 min-w-0">
                    <Tile id={c.id} label={c.title} size={36} />
                    <span className="grid gap-0.5 min-w-0 flex-1">
                      <span className="text-[14.5px] font-semibold text-ink leading-snug line-clamp-2 group-hover:underline underline-offset-2">{c.title}</span>
                      <span className="text-[12px] text-ink-3 break-words">
                        {c.total > 0 && <>{c.total} job{c.total === 1 ? "" : "s"}{c.blocked > 0 && ` · ${c.blocked} waiting`}{c.mine > 0 && ` · ${c.mine} yours`}</>}
                        {c.total > 0 && planned > 0 && " · "}
                        {planned > 0 && <>{planned} planned{c.plan!.ai.total > 0 && ` · Pantara AI made ${c.plan!.ai.made} of ${c.plan!.ai.total}`}</>}
                        {c.total === 0 && planned === 0 && "0 jobs"}
                      </span>
                      {c.theirs && c.owner && <span className="text-[12px] text-ink-2 break-words line-clamp-2">Run by {c.owner}{c.part && ` · your part: ${c.part}`}</span>}
                    </span>
                    {all > 0 && <ProgressRing pct={done / all} size={44} />}
                  </span>
                  {c.total > 0 ? <Chain segments={c.segments} height={6} light /> : <span className="text-[12px] text-ink-3">{c.unseen ? "No step you can see." : planned > 0 ? "Planned, nothing posted yet." : "Nothing planned yet."}</span>}
                  <span className="flex items-baseline justify-between gap-x-3 gap-y-0.5 flex-wrap text-[12.5px]">
                    <span className="font-semibold text-ink tabular-nums min-w-0 break-words">{c.worth || (c.plan?.planned ? <>{c.plan.planned} <span className="font-normal text-ink-3">planned</span></> : "None")}</span>
                    <span className="text-ink-2 tabular-nums whitespace-nowrap">{all ? `${pct}% · ${done} of ${all} done` : ""}</span>
                  </span>
                </Link>
                </Tilt>
                {!c.theirs && <DeleteProject projectId={c.id} title={c.title} className="absolute -right-2 -top-2 z-10 !size-7 rounded-full border border-line bg-surface shadow-[var(--lift-1)] opacity-0 transition-opacity group-hover/card:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none" panelClass="absolute inset-x-2 bottom-2 z-10 border border-line shadow-[var(--lift-2)]" />}
              </li>
            );
          })}
        </ul>
      )}
      <Glance cards={cards} recent={recent} />
      </div>
    </div>
  );
}

const eyebrow = "text-[12px] font-semibold text-ink-3";

/** The width beside the cards (client 2026-11-05: no blank side): the company's figures, and a way back to its Studio conversations. */
function Glance({ cards, recent }: { cards: ProjectCard[]; recent: { id: string; title: string }[] }) {
  const figures = [["Projects", cards.length], ["Jobs", cards.reduce((n, c) => n + c.total, 0)], ["Waiting", cards.reduce((n, c) => n + c.blocked, 0)]] as const;
  return (
    <aside aria-label="At a glance" className="arrive grid gap-4 rounded-[20px] border border-line bg-surface p-4 lg:sticky lg:top-[88px]" style={{ "--delay": "120ms" } as React.CSSProperties}>
      <section className="grid gap-2.5">
        <p className={eyebrow}>At a glance</p>
        <dl className="grid grid-cols-3 gap-2">
          {figures.map(([k, n]) => (
            <div key={k} className="rounded-[12px] bg-paper border border-line-2 px-2.5 py-2 grid">
              <dt className="order-2 text-[11.5px] text-ink-3">{k}</dt><dd className="order-1 font-display font-[800] text-[20px] leading-none tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      </section>
      {recent.length > 0 && (
        <section className="grid gap-1 border-t border-line-2 pt-4">
          <p className={`${eyebrow} mb-1`}>From the Studio</p>
          {recent.map((t) => (
            <Link key={t.id} href={`/studio?c=${t.id}`} title={t.title} className="truncate rounded-[10px] px-2.5 py-2 text-[13px] text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">{t.title}</Link>
          ))}
        </section>
      )}
      <Link href="/studio?new=1" className="btn-depth btn-dark h-9 rounded-full bg-ink text-paper text-[13px] font-semibold grid place-items-center transition-[scale] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Open the Studio</Link>
    </aside>
  );
}
