"use client";
// The Projects list (2026-11-02, after Claude's projects page): a plain head with search, sort and New project, the company's own and
// the ones it is in as tabs, and a grid of light cards: a tile, the name, its code and jobs, the chain of its jobs, its worth and how far.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Tile } from "@/modules/agent/ui/projectParts";
import { Chain } from "./chain";
import type { Segment } from "../project-queries";

export type ProjectCard = { id: string; code: string; title: string; total: number; done: number; blocked: number; mine: number; unseen: number; worth: string; segments: Segment[]; owner: string | null; part: string | null; theirs: boolean };
const SORTS = { recent: "Recent", name: "Name", progress: "Furthest along" } as const;
type Sort = keyof typeof SORTS;

export function ProjectsGrid({ cards, canMake }: { cards: ProjectCard[]; canMake: boolean }) {
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [sort, setSort] = useState<Sort>("recent");
  const [tab, setTab] = useState<"all" | "yours" | "theirs">("all");
  const theirs = cards.filter((c) => c.theirs).length;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const xs = cards.filter((c) => (tab === "all" || (tab === "theirs") === c.theirs) && (!t || c.title.toLowerCase().includes(t) || c.code.toLowerCase().includes(t)));
    const pct = (c: ProjectCard) => (c.total ? c.done / c.total : 0);
    return sort === "name" ? [...xs].sort((a, b) => a.title.localeCompare(b.title)) : sort === "progress" ? [...xs].sort((a, b) => pct(b) - pct(a)) : xs; // recent: as the server sent them
  }, [cards, q, sort, tab]);

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Projects</h1>
        <div className="ml-auto flex items-center gap-2">{/* a global h1 margin rule beats mr-auto on the title */}
        {searching ? (
          <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); setSearching(false); } }} onBlur={() => { if (!q) setSearching(false); }}
            placeholder="Search projects" aria-label="Search projects" style={{ outline: "none" }} className="h-9 w-56 rounded-full bg-surface border border-line px-3.5 text-[13px] focus:ring-2 focus:ring-brand/50" />
        ) : <button type="button" onClick={() => setSearching(true)} aria-label="Search projects" title="Search" className="w-9 h-9 grid place-items-center rounded-full text-ink-2 hover:bg-sunk"><Icon name="search" size={16} /></button>}
        <label className="relative">
          <span className="sr-only">Sort projects</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 appearance-none rounded-full bg-transparent hover:bg-sunk pl-3 pr-7 text-[13px] text-ink-2 cursor-pointer">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <span aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3 text-[10px]">▾</span>
        </label>
        {canMake && <a href="#make" className="h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90"><span aria-hidden className="text-[16px] leading-none">+</span>New project</a>}
        </div>
      </div>
      {theirs > 0 && (
        <div role="tablist" aria-label="Which projects" className="flex gap-1">
          {([["all", "All", cards.length], ["yours", "Yours", cards.length - theirs], ["theirs", "You're in", theirs]] as const).map(([k, label, n]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold ${tab === k ? "bg-ink text-paper" : "text-ink-2 hover:bg-sunk"}`}>{label} <span className="opacity-70 tabular-nums">{n}</span></button>
          ))}
        </div>
      )}
      {shown.length === 0 ? <p role="status" className="text-[13.5px] text-ink-3 py-6">{q.trim() ? "No project matches." : "Nothing here yet."}</p> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((c) => {
            const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
            return (
              <li key={c.id}>
                <Link href={`/projects/${c.code}`} className="group h-full rounded-[18px] border border-line bg-surface p-4 grid gap-3 content-between hover:border-ink/25 hover:shadow-[0_10px_30px_-18px_rgba(29,19,32,0.35)] transition-[border-color,box-shadow] motion-reduce:transition-none">
                  <span className="flex items-start gap-3 min-w-0">
                    <Tile id={c.id} label={c.title} size={36} />
                    <span className="grid gap-0.5 min-w-0 flex-1">
                      <span className="text-[14.5px] font-semibold text-ink leading-snug line-clamp-2 group-hover:underline underline-offset-2">{c.title}</span>
                      <span className="text-[12px] text-ink-3 truncate">
                        <span className="font-mono">{c.code}</span> · {c.total} job{c.total === 1 ? "" : "s"}{c.blocked > 0 && ` · ${c.blocked} waiting`}{c.mine > 0 && ` · ${c.mine} yours`}
                      </span>
                      {c.theirs && c.owner && <span className="text-[12px] text-ink-2 truncate">Run by {c.owner}{c.part && ` · your part: ${c.part}`}</span>}
                    </span>
                  </span>
                  {c.total > 0 ? <Chain segments={c.segments} height={6} light /> : <span className="text-[12px] text-ink-3">{c.unseen ? "No step you can see." : "No jobs in it yet."}</span>}
                  <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span className="font-semibold text-ink tabular-nums truncate">{c.worth || "—"}</span>
                    <span className="text-ink-2 tabular-nums whitespace-nowrap">{c.total ? `${pct}% · ${c.done} of ${c.total} closed` : ""}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
