"use client";
// The Studio's left column (design/29 §Sidebar): New conversation and Search on top, then Pinned, Projects, You are working on,
// Conversations and Earlier plans as flat groups that fold, the one column scrolling.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { openJobAction, deleteThreadAction } from "@/app/_actions/agent";
import { Icon, type IconName } from "@/ui/icons";
import { Chevron, Tile } from "./projectParts";
import { PinButton, type PinState } from "./SideSection";
import { SearchResults, useSideSearch } from "./SideSearch";
import { ThreadRow, type Thread } from "./ThreadRow";
import { AGES } from "./sideList";
import type { ProjectRow, WorkRow } from "./ProjectRows";

export type { Thread };
type Plan = { id: string; label: string; state: string };
const SHOWN = 20; // conversations in view before "View all"
const ROW = "group/row flex items-center gap-1 rounded-[10px] pr-1 min-h-8";
const LINK = "min-w-0 flex-1 flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-left text-[13px]";
const STATE: Record<string, string> = { accepted: "in progress", delivered: "delivered", disputed: "disputed" };

function Nav(p: { icon: IconName; label: string; onClick?: () => void; href?: string; pressed?: boolean }) {
  const cls = `w-full flex items-center gap-2.5 rounded-[10px] px-2 h-8 text-[13.5px] text-ink hover:bg-sunk ${p.pressed ? "bg-sunk" : ""}`;
  const body = <><span aria-hidden className="text-ink-2"><Icon name={p.icon} size={15} /></span>{p.label}</>;
  return p.href ? <Link href={p.href} onClick={p.onClick} className={cls}>{body}</Link> : <button type="button" onClick={p.onClick} aria-pressed={p.pressed} className={cls}>{body}</button>;
}

function Group(p: { id: string; title: string; count?: number; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="mt-4 first:mt-1" aria-labelledby={`sg-${p.id}`}>
      <button id={`sg-${p.id}`} type="button" onClick={p.onToggle} aria-expanded={p.open} aria-controls={`side-${p.id}`}
        className="flex items-center gap-1 px-2 pb-1 text-[12px] font-semibold text-ink-3 hover:text-ink">
        {p.title}{p.count !== undefined && <span className="font-normal tabular-nums">· {p.count}</span>}<span className="ml-0.5"><Chevron open={p.open} /></span>
      </button>
      {p.open && <div id={`side-${p.id}`} className="grid gap-px">{p.children}</div>}
    </section>
  );
}

export function Sidebar(p: {
  threads: Thread[]; threadId: string | null; projects: ProjectRow[]; work: WorkRow[]; plans: Plan[];
  projectId: string | null; jobId: string | null; open: Record<string, boolean>; onSection: (id: string) => void; pins: PinState;
  onNavigate: () => void; onClose: () => void; onFold: () => void;
}) {
  const router = useRouter();
  const search = useSideSearch();
  const [searching, setSearching] = useState(false);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [delSays, setDelSays] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (searching) field.current?.focus(); }, [searching]);
  const go = () => { p.onNavigate(); search.setQ(""); setSearching(false); };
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
    <div key={r.id} className={`${ROW} ${r.id === p.projectId ? "bg-sunk" : "hover:bg-sunk"}`}>
      <Link href={`/studio?project=${r.id}`} onClick={go} aria-current={r.id === p.projectId ? "page" : undefined} title={r.title} className={LINK}>
        <Tile id={r.id} label={r.title} size={20} /><span className={`truncate ${r.id === p.projectId ? "font-semibold" : ""}`}>{r.title}</span>
        <span className="ml-auto text-[11px] tabular-nums text-ink-3" aria-label={`${r.open + r.working} jobs live`}>{r.open + r.working}</span>
      </Link>
      <PinButton title={r.title} pinned={pinned.project.has(r.id)} onToggle={() => p.pins.toggle("project", r.id)} />
    </div>
  );
  const workRow = (w: WorkRow) => (
    <div key={w.id} className={`${ROW} ${w.id === p.jobId ? "bg-sunk" : "hover:bg-sunk"}`}>
      <button type="button" onClick={() => void openJob(w.id)} disabled={busy === w.id} aria-busy={busy === w.id} aria-current={w.id === p.jobId ? "page" : undefined} title={`${w.title} · ${STATE[w.state] ?? w.state} · ${w.worth}`} className={LINK}>
        <Tile id={w.id} label={w.title} size={20} /><span className={`truncate ${w.id === p.jobId ? "font-semibold" : ""}`}>{w.title}</span>
        <span className="ml-auto shrink-0 text-[11px] text-ink-3 whitespace-nowrap">{STATE[w.state] ?? w.state}</span>
      </button>
      <PinButton title={w.title} pinned={pinned.job.has(w.id)} onToggle={() => p.pins.toggle("job", w.id)} />
    </div>
  );
  const threadRow = (t: Thread) => (
    <ThreadRow key={t.id} t={t} current={t.id === p.threadId} pinned={pinned.thread.has(t.id)} onGo={go} onPin={() => p.pins.toggle("thread", t.id)}
      deleting={del === t.id} onDelete={() => setDel(t.id)} onCancelDelete={() => setDel(null)} onConfirmDelete={() => void forget(t.id)} />
  );
  const inView = all ? threads : threads.slice(0, SHOWN);

  return (
    <>
      <div className="shrink-0 grid gap-px mb-1">
        <div className="flex items-center gap-1">
          <Link href="/studio?new=1" onClick={go} className="flex-1 min-w-0 flex items-center gap-2.5 rounded-[10px] px-2 h-9 text-[13.5px] font-semibold text-ink hover:bg-sunk">
            <span aria-hidden className="shrink-0 w-5 h-5 grid place-items-center rounded-full bg-ink text-paper text-[14px] leading-none">+</span><span className="truncate">New conversation</span>
          </Link>
          <button type="button" onClick={p.onClose} aria-label="Close" className="md:hidden w-9 h-9 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button>
          <button type="button" onClick={p.onFold} aria-label="Fold the conversations away" title="Fold away" className="hidden md:grid w-8 h-8 place-items-center rounded-full hover:bg-sunk text-ink-3">«</button>
        </div>
        <Link href="/projects#make" onClick={go} title="Make a project from jobs you posted" className="flex items-center gap-2.5 rounded-[10px] px-2 h-8 text-[13.5px] font-semibold text-ink hover:bg-sunk">
          <span aria-hidden className="w-5 h-5 grid place-items-center rounded-full border border-ink text-[13px] leading-none">+</span>New project
        </Link>
        <Nav icon="search" label="Search" pressed={searching} onClick={() => { setSearching(!searching); if (searching) search.setQ(""); }} />
        {searching && (
          <input ref={field} type="search" value={search.q} onChange={(e) => search.setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { search.setQ(""); setSearching(false); } }}
            placeholder="Conversations, projects, jobs, plans" aria-label="Search conversations, projects, jobs and plans" style={{ outline: "none" }}
            className="mx-1 my-1 h-8 rounded-[10px] bg-sunk px-3 text-[13px] text-ink placeholder:text-ink-3 focus:ring-2 focus:ring-inset focus:ring-brand/60" />
        )}
        <Nav icon="folder" label="Projects" href="/projects" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] pr-0.5">
        {search.on ? <SearchResults found={search.found} onOpen={go} /> : <>
          {nPinned > 0 && (
            <Group id="pinned" title="Pinned" open={p.open.pinned !== false} onToggle={() => p.onSection("pinned")}>
              {byPin("project", p.projects).map(projectRow)}{byPin("job", p.work).map(workRow)}{byPin("thread", live).map(threadRow)}
            </Group>
          )}
          <Group id="projects" title="Projects" count={p.projects.length} open={p.open.projects !== false} onToggle={() => p.onSection("projects")}>
            {projects.length === 0 ? <p className="px-2 text-[12.5px] text-ink-3">Projects you post show here.</p> : projects.filter((r) => !pinned.project.has(r.id)).map(projectRow)}
          </Group>
          {p.work.length > 0 && (
            <Group id="work" title="You are working on" count={p.work.length} open={p.open.work !== false} onToggle={() => p.onSection("work")}>
              {[...p.work].sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity)).filter((w) => !pinned.job.has(w.id)).map(workRow)}
            </Group>
          )}
          <Group id="conversations" title="Conversations" count={threads.length} open={p.open.conversations !== false} onToggle={() => p.onSection("conversations")}>
            {delSays && <p role="alert" className="px-2 text-[12px] text-disputed-deep">{delSays}</p>}
            {live.length === 0 && <p className="px-2 text-[12.5px] text-ink-3">Your conversations show here.</p>}
            <nav aria-label="Your conversations" className="grid gap-px">
              {AGES.map((age) => { const rows = inView.filter((t) => (t.age ?? "Older") === age); return rows.length > 0 && (
                <div key={age} role="group" aria-label={age} className="grid gap-px">
                  <span className="px-2 pt-2 pb-0.5 text-[11px] text-ink-3 first:pt-0">{age}</span>{rows.map(threadRow)}
                </div>
              ); })}
            </nav>
            {threads.length > SHOWN && <button type="button" onClick={() => setAll(!all)} className="justify-self-start px-2 py-1 text-[12px] text-ink-3 hover:text-ink">{all ? "Show fewer" : "View all"}</button>}
          </Group>
          {p.plans.length > 0 && (
            <Group id="plans" title="Earlier plans" count={p.plans.length} open={!!p.open.plans} onToggle={() => p.onSection("plans")}>
              {p.plans.map((pl) => <Link key={pl.id} href={`/studio/${pl.id}`} onClick={go} className="rounded-[10px] px-2 py-1.5 text-[13px] text-ink-2 hover:bg-sunk truncate">{pl.label}<span className="text-ink-3"> · {pl.state}</span></Link>)}
            </Group>
          )}
        </>}
      </div>
    </>
  );
}
