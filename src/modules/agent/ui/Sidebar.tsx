"use client";
// The Studio's left column (design/29 §Sidebar): New conversation and Search on top, House's two pages (Insights and Business Analytics)
// together in one box (HouseBox), then Pinned, Projects, Conversations and Earlier plans as flat groups that fold, the one column scrolling.
// The jobs a member is working on left the column (user 2026-11-24); a pinned one still shows under Pinned. 2026-11-28 ("make these look
// better"): each group a card with its name in the body's weight and its count in a soft chip, rows a step taller, a row's pin and bin only
// on its hover (always on a touch screen), no count drawn where there is none, and each earlier plan with its mark and its state as a tag.
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { openJobAction, deleteThreadAction } from "@/app/_actions/agent";
import { Icon } from "@/ui/icons";
import { Mark, MarkThinking } from "@/ui/Mark";
import { useHouse } from "@/ui/PaidPlan";
import { Chevron, Tile } from "./projectParts";
import type { SideBrick } from "./ProjectRows";
import { PinButton, type PinState } from "./SideSection";
import { SearchResults, useSideSearch } from "./SideSearch";
import { AutoList } from "@/ui/fx/AutoList";
import { ThreadRow, rowTone, type Thread } from "./ThreadRow";
import { DeleteProject } from "./DeleteProject";
import { AGES } from "./sideList";
import type { ProjectRow, WorkRow } from "./ProjectRows";
import { HouseBox } from "./HouseBox";
import "./sidebar.css";

export type { Thread };
type Plan = { id: string; label: string; state: string };
const SHOWN = 20; // conversations in view before "View all"
const PROJECTS_SHOWN = 6; // projects in view before "View all", the live ones first (call 2026-11-29, 30:35: "so it doesn't overwhelm you")
const ROW = "group/row flex items-center gap-1 rounded-[12px] pr-1 min-h-9 transition-colors duration-150 motion-reduce:transition-none";
const LINK = "min-w-0 flex-1 flex items-center gap-2.5 rounded-[12px] px-2 py-2 text-left text-[13.5px] text-ink";
/** what a row may do (pin, bin): out of the way until the row is hovered or focused, always there on a touch screen */
const ON_HOVER = "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity motion-reduce:transition-none";
const PLAN: Record<string, string> = { draft: "Draft", posted: "Posted" };
const STATE: Record<string, string> = { accepted: "in progress", delivered: "delivered", disputed: "disputed" };
const TONE: Record<string, string> = { accepted: "bg-open-room text-open-deep", delivered: "bg-verified-room text-verified-deep", disputed: "bg-disputed-room text-disputed-deep" };
const PILL = "ml-auto shrink-0 inline-flex items-center h-5 rounded-full px-2 text-[11px] font-semibold tabular-nums whitespace-nowrap";

const QUICK = "btn-depth flex-1 min-w-0 h-8 rounded-full border border-line bg-surface inline-flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-ink-2 transition-colors hover:text-ink hover:border-ink/25 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none";

type IconName = Parameters<typeof Icon>[0]["name"];

function Group(p: { id: string; title: string; icon: IconName; count?: number; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="side-group" aria-labelledby={`sg-${p.id}`}>
      <button id={`sg-${p.id}`} type="button" onClick={p.onToggle} aria-expanded={p.open} aria-controls={`side-${p.id}`}
        className="w-full flex items-center gap-2.5 rounded-[12px] px-1.5 h-10 text-[13.5px] font-semibold text-ink transition-colors hover:bg-sunk/70 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none">
        <span aria-hidden className="side-ico"><Icon name={p.icon} size={13} /></span>{p.title}
        {p.count !== undefined && <span className="inline-flex items-center h-5 rounded-full bg-sunk px-2 text-[11.5px] font-semibold tabular-nums text-ink-2">{p.count}</span>}
        <span className="ml-auto grid place-items-center size-6 text-ink-3"><Chevron open={p.open} /></span>
      </button>
      {p.open && <AutoList id={`side-${p.id}`} className="arrive grid gap-px pt-0.5" style={{ "--rise": "4px" } as React.CSSProperties}>{p.children}</AutoList>}
    </section>
  );
}

export function Sidebar(p: {
  canvasPlanId?: string; threads: Thread[]; threadId: string | null; projects: ProjectRow[]; work: WorkRow[]; plans: Plan[];
  projectId: string | null; jobId: string | null; open: Record<string, boolean>; onSection: (id: string) => void; pins: PinState;
  onNavigate: () => void; onClose: () => void; onFold: () => void;
  /** the project House's pages open on: the one the Studio has open (its conversation, its home or its plan's), if any */ readProject?: string | null;
}) {
  const router = useRouter();
  const search = useSideSearch();
  const house = useHouse(); // without House, Insights and Business Analytics show their lock
  const [all, setAll] = useState(false);
  const [allProjects, setAllProjects] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [unfold, setUnfold] = useState<string | null>(null); // one project's bricks open under it
  const [del, setDel] = useState<string | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [delSays, setDelSays] = useState<string | null>(null);
  const go = () => { p.onNavigate(); search.setQ(""); };
  const openJob = async (id: string) => {
    setBusy(id);
    const out = await openJobAction(id).catch(() => null);
    setBusy(null);
    if (out?.ok) { go(); router.push(`/studio?c=${(out.shows as { threadId: string }).threadId}`); }
  };

  const forget = async (id: string) => {
    setDel(null); setDelSays(null); setGone((g) => [...g, id]);
    const o = await deleteThreadAction(id).catch(() => null);
    if (!o?.ok) { setGone((g) => g.filter((x) => x !== id)); setDelSays(o?.says ?? "That conversation could not be deleted. Try again."); return; }
    if (id === p.threadId) router.replace("/studio?new=1"); else router.refresh();
  };

  const pinned = { project: new Set(p.pins.ids.project), job: new Set(p.pins.ids.job), thread: new Set(p.pins.ids.thread) };
  const at = (k: "project" | "job" | "thread", id: string) => p.pins.ids[k].indexOf(id);
  const byPin = <T extends { id: string }>(k: "project" | "job" | "thread", xs: T[]) => xs.filter((x) => pinned[k].has(x.id)).sort((a, b) => at(k, a.id) - at(k, b.id));
  // live projects first by due date, then the rest (no jobs yet, or all done) newest first, as the server sent them
  const projects = [...p.projects].sort((a, b) => Number(b.open + b.working > 0) - Number(a.open + a.working > 0) || (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
  const live = p.threads.filter((t) => !gone.includes(t.id));
  const threads = live.filter((t) => !pinned.thread.has(t.id));
  const nPinned = byPin("project", p.projects).length + byPin("job", p.work).length + byPin("thread", live).length;

  const projectRow = (r: ProjectRow) => (
    <div key={r.id} className={`${ROW} flex-wrap pl-0.5 ${rowTone(r.id === p.projectId)}`}>
      {/* the fold arrow leads the row, its width kept when there is none so tiles align (user 2026-11-26) */}
      {r.bricks?.length ? <button type="button" onClick={() => setUnfold(unfold === r.id ? null : r.id)} aria-expanded={unfold === r.id} aria-label={`${unfold === r.id ? "Hide" : "Show"} the bricks of ${r.title}`} className="shrink-0 size-6 grid place-items-center rounded-md text-ink-3 hover:text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink"><Chevron open={unfold === r.id} /></button> : <span aria-hidden className="shrink-0 size-6" />}
      <Link href={`/studio?project=${r.id}`} onClick={go} aria-current={r.id === p.projectId ? "page" : undefined} title={r.title} className={`${LINK} !pl-1`}>
        <Tile id={r.id} label={r.title} size={20} /><span className={`truncate ${r.id === p.projectId ? "font-semibold" : ""}`}>{r.title}</span>
        {r.open + r.working > 0 && <span className={`${PILL} bg-brand-soft text-brand-ink`} aria-label={`${r.open + r.working} jobs live`}>{r.open + r.working} live</span>}
      </Link>
      <PinButton title={r.title} pinned={pinned.project.has(r.id)} onToggle={() => p.pins.toggle("project", r.id)} />
      <DeleteProject projectId={r.id} title={r.title} after={() => { if (r.id === p.projectId) router.replace("/studio?new=1"); else router.refresh(); }} className={ON_HOVER} panelClass="basis-full mb-1" />
      {unfold === r.id && r.bricks && <Bricks bricks={r.bricks} onGo={go} />}
    </div>
  );
  const workRow = (w: WorkRow) => (
    <div key={w.id} className={`${ROW} ${rowTone(w.id === p.jobId)}`}>
      <button type="button" onClick={() => void openJob(w.id)} disabled={busy === w.id} aria-busy={busy === w.id} aria-current={w.id === p.jobId ? "page" : undefined} title={`${w.title} · ${STATE[w.state] ?? w.state} · ${w.worth}`} className={LINK}>
        <Tile id={w.id} label={w.title} size={20} /><span className={`truncate ${w.id === p.jobId ? "font-semibold" : ""}`}>{w.title}</span>
        <span className={`${PILL} ${TONE[w.state] ?? "text-ink-3"}`}>{STATE[w.state] ?? w.state}</span>
      </button>
      <PinButton title={w.title} pinned={pinned.job.has(w.id)} onToggle={() => p.pins.toggle("job", w.id)} />
    </div>
  );
  const threadRow = (t: Thread) => (
    <ThreadRow key={t.id} t={t} current={t.id === p.threadId} pinned={pinned.thread.has(t.id)} onGo={go} onPin={() => p.pins.toggle("thread", t.id)}
      deleting={del === t.id} onDelete={() => setDel(t.id)} onCancelDelete={() => setDel(null)} onConfirmDelete={() => void forget(t.id)} />
  );
  const inView = all ? threads : threads.slice(0, SHOWN);
  const unpinned = projects.filter((r) => !pinned.project.has(r.id));
  const projectsInView = allProjects ? unpinned : unpinned.slice(0, PROJECTS_SHOWN);

  return (
    <>
      <div className="shrink-0 grid gap-2 mb-3">
        {/* a breath under New conversation before Search (user 2026-12-01: "give some margin bottom below the new conversation button") */}
        <div className="flex items-center gap-1 mb-2">
          <Link href="/studio?new=1" onClick={go} className="btn-depth btn-dark flex-1 min-w-0 h-10 rounded-full bg-ink text-paper inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold transition-[scale,opacity] hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <span aria-hidden className="text-[18px] leading-none">+</span><span className="truncate">New conversation</span>
          </Link>
          <button type="button" onClick={p.onClose} aria-label="Close" className="md:hidden w-10 h-10 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button>
          <button type="button" onClick={p.onFold} aria-label="Fold the conversations away" title="Fold away" className="hidden md:grid w-9 h-9 place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink">«</button>
        </div>
        <label className="relative block">
          <span className="sr-only">Search conversations, projects, jobs and plans</span>
          <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input type="search" value={search.q} onChange={(e) => search.setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") search.setQ(""); }} placeholder="Search the Studio"
            className="h-9 w-full rounded-full border border-line bg-surface pl-8 pr-3 text-[13px] text-ink placeholder:text-ink-3 outline-none transition-colors hover:border-ink/25 focus:border-ink motion-reduce:transition-none" />
        </label>
        <HouseBox project={p.readProject ?? null} house={house} onGo={go} />
        {/* every piece Pantara AI made, on a page of its own: a plain row under House's buttons, on every plan, a breath apart from them
            (user 2026-11-27: "give some gap between house and made by pantara ai") */}
        <Link href="/studio/made" onClick={go} className="group/made btn-depth mt-2 h-9 rounded-full border border-line bg-surface inline-flex items-center gap-2 pl-2 pr-3 text-[12.5px] font-semibold text-ink-2 transition-colors hover:text-ink hover:border-ink/25 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none">
          <Mark size={20} /><span className="truncate">Made by Pantara AI</span>
          <Icon name="arrow" size={12} className="ml-auto shrink-0 transition-transform duration-200 group-hover/made:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
        <div className="flex gap-1.5">
          <Link href="/projects" onClick={go} className={QUICK}><Icon name="folder" size={14} />Projects</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a client navigation never sets :target, so the make form stayed hidden (QA 2026-11-21) */}
          <a href="/projects#make" onClick={go} title="Make a project from jobs you posted" className={QUICK}><span aria-hidden className="text-[15px] leading-none">+</span>New project</a>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] pr-0.5 -mx-1 px-1 pt-1 [mask-image:linear-gradient(to_bottom,transparent,#000_10px,#000_calc(100%-16px),transparent)]">
        {search.on ? <SearchResults found={search.found} onOpen={go} /> : <>
          {nPinned > 0 && (
            <Group id="pinned" title="Pinned" icon="bolt" open={p.open.pinned !== false} onToggle={() => p.onSection("pinned")}>
              {byPin("project", p.projects).map(projectRow)}{byPin("job", p.work).map(workRow)}{byPin("thread", live).map(threadRow)}
            </Group>
          )}
          <Group id="projects" title="Projects" icon="folder" count={p.projects.length} open={p.open.projects !== false} onToggle={() => p.onSection("projects")}>
            {projects.length === 0 ? <p className="px-2 text-[12.5px] text-ink-3">Projects you post show here.</p> : projectsInView.map(projectRow)}
            {unpinned.length > PROJECTS_SHOWN && <button type="button" onClick={() => setAllProjects(!allProjects)} className="justify-self-start px-2 py-1 text-[12px] text-ink-3 hover:text-ink">{allProjects ? "Show fewer" : `View all ${unpinned.length}`}</button>}
          </Group>
          <Group id="conversations" title="Conversations" icon="ask" count={threads.length} open={p.open.conversations !== false} onToggle={() => p.onSection("conversations")}>
            {delSays && <p role="alert" className="px-2 text-[12px] text-disputed-deep">{delSays}</p>}
            {live.length === 0 && <p className="px-2 text-[12.5px] text-ink-3">Your conversations show here.</p>}
            <AutoList as="nav" aria-label="Your conversations" className="grid gap-px">
              {AGES.map((age) => { const rows = inView.filter((t) => (t.age ?? "Older") === age); return rows.length > 0 && (
                <div key={age} role="group" aria-label={age} className="grid gap-px">
                  <span className="px-2 pt-2.5 pb-1 text-[11px] font-medium text-ink-3 first:pt-0.5">{age}</span>{rows.map(threadRow)}
                </div>
              ); })}
            </AutoList>
            {threads.length > SHOWN && <button type="button" onClick={() => setAll(!all)} className="justify-self-start px-2 py-1 text-[12px] text-ink-3 hover:text-ink">{all ? "Show fewer" : "View all"}</button>}
          </Group>
          {p.plans.length > 0 && (
            <Group id="plans" title="Earlier plans" icon="doc" count={p.plans.length} open={!!p.open.plans} onToggle={() => p.onSection("plans")}>
              {p.plans.map((pl) => (
                <Link key={pl.id} href={`/studio/${pl.id}`} onClick={go} title={pl.label} className="flex items-center gap-2.5 min-h-9 rounded-[12px] px-2 py-2 text-[13.5px] text-ink hover:bg-sunk/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none">
                  <span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-[8px] bg-sunk text-ink-3"><Icon name="doc" size={12} /></span>
                  <span className="truncate">{pl.label}</span>
                  <span className={`${PILL} ${pl.state === "posted" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{PLAN[pl.state] ?? pl.state}</span>
                </Link>
              ))}
            </Group>
          )}
        </>}
      </div>
    </>
  );
}

const BRICK_STATE: Record<string, string> = { build: "Build it", making: "Making", made: "Made", "to post": "To post", open: "Posted", accepted: "In progress", delivered: "Delivered", confirmed: "Done", paid: "Done" };
const BRICK_TONE: Record<string, string> = { build: "bg-brand text-[#1b1420]", made: "bg-verified-room text-verified-deep", confirmed: "bg-verified-room text-verified-deep", paid: "bg-verified-room text-verified-deep", open: "bg-open-room text-open-deep", accepted: "bg-open-room text-open-deep", delivered: "bg-verified-room text-verified-deep" };
const BRICK_SHOWN = 6;
/** A project's bricks under its row, a tree under its arrow: what Pantara AI makes first, then what goes to the market (user 2026-11-26). */
function Bricks({ bricks, onGo }: { bricks: SideBrick[]; onGo: () => void }) {
  const here = usePathname();
  const [more, setMore] = useState<Record<string, boolean>>({});
  const group = (key: string, label: string, xs: SideBrick[], ai: boolean) => {
    if (xs.length === 0) return null;
    const shown = more[key] ? xs : xs.slice(0, BRICK_SHOWN);
    return (
      <li className={`grid gap-px rounded-[10px] py-1 ${ai ? "bg-[color-mix(in_srgb,var(--color-brand)_7%,transparent)]" : ""}`}>
        <span className={`flex items-center gap-1.5 px-2 pb-0.5 text-[11px] font-semibold ${ai ? "text-brand-ink" : "text-ink-3"}`}>{/* sentence case, no monospace (house look) */}
          {ai && <Mark size={14} />}{label}<span className="tabular-nums">· {xs.length}</span>
        </span>
        <ul className="grid gap-px">{shown.map((b) => (
          <li key={b.seq}><Link href={b.href} onClick={onGo} title={b.title} aria-current={b.href === here ? "page" : undefined} className="flex items-center gap-2 rounded-lg px-2 py-1 text-[12.5px] text-ink-2 transition-colors duration-150 hover:bg-sunk hover:text-ink aria-[current=page]:bg-sunk aria-[current=page]:font-semibold aria-[current=page]:text-ink focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none">
            <span className="truncate flex-1 min-w-0">{b.title}</span>
            {b.state === "making" ? <MarkThinking task size={14} className="shrink-0 text-[10.5px] font-semibold text-ink-3"><span className="text-[10.5px] font-semibold text-ink-3">Making</span></MarkThinking>
              : <span className={`shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-semibold whitespace-nowrap ${BRICK_TONE[b.state] ?? "border border-line text-ink-3"}`}>{BRICK_STATE[b.state] ?? b.state}</span>}
          </Link></li>))}</ul>
        {xs.length > BRICK_SHOWN && <button type="button" onClick={() => setMore({ ...more, [key]: !more[key] })} className="justify-self-start px-2 py-0.5 text-[11.5px] text-ink-3 hover:text-ink">{more[key] ? "Show fewer" : `Show ${xs.length - BRICK_SHOWN} more`}</button>}
      </li>
    );
  };
  return <ul aria-label="Bricks" className="basis-full grid gap-1.5 ml-[2.125rem] border-l border-line pl-2 pb-1.5 mb-0.5">{group("ai", "Pantara AI", bricks.filter((b) => b.ai), true)}{group("market", "To the market", bricks.filter((b) => !b.ai), false)}</ul>;
}
