"use client";
// Ongoing projects in the Studio sidebar and the scope banner (design/29 §Projects).
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { openProjectAction, openJobAction } from "@/app/_actions/agent";
import { burst } from "./burst";
import { Collapse, PinButton, ScrollList, SectionToggle, CARD, type PinState } from "./SideSection";
import { pinnedFirst } from "./sideList";
import { Chevron, DotMeter, DueChip, Head, Tile } from "./projectParts";

export type JobLite = { id: string; title: string; state: string; dueAt: number | null };
export type ProjectRow = { id: string; title: string; open: number; working: number; due: string | null; dueAt: number | null; worth: string; value: number; done: number; jobs: JobLite[] };
export type WorkRow = { id: string; code: string; title: string; due: string | null; dueAt: number | null; state: string; worth: string; value: number };
export type JobScope = { id: string; title: string; state: string; due: string | null; left: string | null; worth: string };

const SORTS = ["due", "value", "name"] as const;
type Sort = (typeof SORTS)[number];
const STORE = "pantara.studio.open-projects";
const OPEN = { dot: "bg-open", say: "open" };
const STATE: Record<string, { dot: string; say: string }> = {
  open: OPEN, accepted: { dot: "bg-brand", say: "in progress" },
  delivered: { dot: "bg-delivered", say: "delivered" }, disputed: { dot: "bg-disputed", say: "disputed" },
};
const pill = "rounded-[14px] transition-[transform,background-color] duration-150 motion-reduce:transition-none";

function order<T extends { title: string; dueAt: number | null; value: number }>(rows: T[], by: Sort) {
  const cmp = by === "name" ? (a: T, b: T) => a.title.localeCompare(b.title) : by === "value" ? (a: T, b: T) => b.value - a.value : (a: T, b: T) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity);
  return [...rows].sort(cmp);
}

/** The top of a conversation about one project. */
export function ScopeBanner({ scope }: { scope: ProjectRow }) {
  const total = scope.open + scope.working + scope.done;
  return (
    <div role="group" aria-label={`This conversation is about ${scope.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 border-b border-line bg-brand-soft">
      <Tile id={scope.id} label={scope.title} />
      <span className="text-[13px] font-semibold text-ink truncate max-w-[40ch]">{scope.title}</span>
      <DotMeter done={scope.done} working={scope.working} open={scope.open} />
      <span className="text-[12px] text-ink-2">
        {total > 0 && `${scope.working + scope.done}/${total} moving · `}{scope.open} open · {scope.working} in progress{scope.due ? ` · due ${scope.due}` : ""}{scope.worth ? ` · ${scope.worth}` : ""}
      </span>
      <Link href="/studio" className="ml-auto text-[12px] font-semibold text-ink underline underline-offset-2 hover:text-brand-ink">Leave project</Link>
    </div>
  );
}

/** The top of a conversation about one held job. */
export function JobBanner({ job }: { job: JobScope }) {
  return (
    <div role="group" aria-label={`This conversation is about ${job.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 border-b border-line bg-brand-soft">
      <Tile id={job.id} label={job.title} />
      <span className="text-[13px] font-semibold text-ink truncate max-w-[40ch]">{job.title}</span>
      <DotMeter done={0} working={1} open={0} />
      <span className="text-[12px] text-ink-2">{job.state}{job.due ? ` · due ${job.due}` : ""}{job.left ? ` (${job.left})` : ""} · {job.worth}</span>
      <Link href="/studio" className="ml-auto text-[12px] font-semibold text-ink underline underline-offset-2 hover:text-brand-ink">Leave job</Link>
    </div>
  );
}

export function ProjectRows(p: { projects: ProjectRow[]; work: WorkRow[]; activeId: string | null; activeJobId?: string | null; onOpen: () => void; open: Record<string, boolean>; onSection: (id: string) => void; pins: PinState }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [says, setSays] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const [pq, setPq] = useState(""); const [wq, setWq] = useState("");
  const [ps, setPs] = useState<Sort>("due"); const [ws, setWs] = useState<Sort>("due");
  useEffect(() => {
    const t = setTimeout(() => { // after hydration, so the server and first client render agree
      setNow(Date.now());
      try { const v = JSON.parse(localStorage.getItem(STORE) ?? "[]"); if (Array.isArray(v)) setOpened(v.filter((x) => typeof x === "string")); } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const toggle = (id: string, to: boolean) => setOpened((cur) => {
    const next = to ? [...new Set([...cur, id])] : cur.filter((x) => x !== id);
    try { localStorage.setItem(STORE, JSON.stringify(next)); } catch {}
    return next;
  });
  const open = async (e: React.MouseEvent<HTMLButtonElement>, id: string, job = false) => {
    setBusy(id); setSays("");
    void burst(e.currentTarget, job).catch(() => {});
    const out = await (job ? openJobAction(id) : openProjectAction(id)).catch(() => null);
    if (out?.ok) { p.onOpen(); router.push(`/studio?c=${(out.shows as { threadId: string }).threadId}`); } else setSays(out && !out.ok ? out.says : "That did not open. Try again.");
    setBusy(null);
  };
  const next = (s: Sort) => SORTS[(SORTS.indexOf(s) + 1) % SORTS.length] ?? "due";
  const has = (t: string, q: string) => t.toLowerCase().includes(q.trim().toLowerCase());
  const projects = pinnedFirst(order(p.projects.flatMap((r) => {
    if (!pq.trim() || has(r.title, pq)) return [r];
    const jobs = r.jobs.filter((j) => has(j.title, pq));
    return jobs.length ? [{ ...r, jobs }] : [];
  }), ps), p.pins.ids.project);
  const work = pinnedFirst(order(p.work.filter((w) => !wq.trim() || has(w.title, wq)), ws), p.pins.ids.job);

  return (
    <>
    <section className={`${CARD} mt-2`}>
      <Head title="Projects" lead={<SectionToggle id="projects" title="Projects" count={p.projects.length} open={p.open.projects !== false} onToggle={() => p.onSection("projects")} />} q={pq} setQ={setPq} sort={ps} onSort={() => setPs(next(ps))} />
      <Collapse id="projects" open={p.open.projects !== false}>
      <ScrollList label="Projects" open={p.open.projects !== false}>
      {p.projects.length === 0 && p.work.length === 0 && <p className="text-[12.5px] text-ink-3 px-2">Projects you post and jobs you take show here.</p>}
      {pq.trim() && projects.length === 0 && p.projects.length > 0 && <p className="text-[12.5px] text-ink-3 px-2">Nothing matches.</p>}
      {projects.map((r) => {
        const live = r.open + r.working;
        const active = r.id === p.activeId;
        const expanded = !!pq.trim() || opened.includes(r.id);
        return (
          <div key={r.id} onKeyDown={(e) => {
            if (!(e.target instanceof HTMLButtonElement) || !r.jobs.length) return;
            if (e.key === "ArrowRight") { e.preventDefault(); toggle(r.id, true); } else if (e.key === "ArrowLeft") { e.preventDefault(); toggle(r.id, false); }
          }}>
            <div className={`${pill} group/row flex items-center gap-1 pr-1 hover:-translate-y-px motion-reduce:hover:translate-y-0 ${active ? "bg-brand-soft" : "hover:bg-sunk"}`}>
              <button type="button" onClick={(e) => open(e, r.id)} disabled={busy === r.id} aria-current={active ? "page" : undefined} aria-busy={busy === r.id}
                className="min-w-0 flex-1 flex items-center gap-2.5 pl-2 py-1.5 text-left rounded-[14px] active:scale-[0.98] transition-transform motion-reduce:active:scale-100">
                <Tile id={r.id} label={r.title} />
                <span className="min-w-0 grid gap-1">
                  <span className={`text-[13px] truncate ${active ? "font-semibold text-ink" : "text-ink"}`}>{r.title}</span>
                  <span className="flex items-center gap-1.5 text-[11px] text-ink-3">
                    <DotMeter done={r.done} working={r.working} open={r.open} />
                    <span>{r.working + r.done}/{live + r.done} moving</span>
                    <DueChip at={r.dueAt} now={now} />
                  </span>
                </span>
              </button>
              <PinButton title={r.title} pinned={p.pins.ids.project.includes(r.id)} onToggle={() => p.pins.toggle("project", r.id)} />
              <span className="text-[11.5px] tabular-nums text-ink-3 px-1" aria-label={`${live} jobs`}>{live}</span>
              {r.jobs.length > 0 && (
                <button type="button" onClick={() => toggle(r.id, !opened.includes(r.id))} aria-expanded={expanded} aria-controls={`pj-${r.id}`} aria-label={`Jobs of ${r.title}`}
                  className="w-6 h-6 grid place-items-center rounded-md text-ink-3 hover:text-ink"><Chevron open={expanded} /></button>
              )}
            </div>
            {expanded && r.jobs.length > 0 && (
              <ul id={`pj-${r.id}`} className="ml-[22px] pl-2 border-l border-line grid gap-0.5 my-0.5 motion-safe:animate-[pop-in_160ms_ease-out]">
                {r.jobs.map((j) => {
                  const st = STATE[j.state] ?? OPEN;
                  return (
                    <li key={j.id}>
                      <button type="button" onClick={(e) => open(e, r.id)} disabled={busy === r.id}
                        className="w-full flex items-center gap-2 rounded-[10px] px-2 py-1 text-left hover:bg-sunk">
                        <span aria-hidden className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dot}`} />
                        <span className="sr-only">{st.say}: </span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">{j.title}</span>
                        <DueChip at={j.dueAt} now={now} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      <p role="status" className="px-2 text-[12px] text-ink-3">{says}</p>
      </ScrollList>
      </Collapse>
    </section>
    {p.work.length > 0 && (
        <section className={`${CARD} mt-2`}>
          <Head title="You are working on" lead={<SectionToggle id="work" title="You are working on" count={p.work.length} open={p.open.work !== false} onToggle={() => p.onSection("work")} />} q={wq} setQ={setWq} sort={ws} onSort={() => setWs(next(ws))} />
          <Collapse id="work" open={p.open.work !== false}>
          <ScrollList label="You are working on" open={p.open.work !== false}>
          {wq.trim() && work.length === 0 && <p className="text-[12.5px] text-ink-3 px-2">Nothing matches.</p>}
          {work.map((w) => {
            const active = w.id === p.activeJobId;
            const st = STATE[w.state] ?? OPEN;
            return (
              <div key={w.id} className={`${pill} group/row flex items-center gap-1 pr-1 hover:-translate-y-px motion-reduce:hover:translate-y-0 ${active ? "bg-brand-soft" : "hover:bg-sunk"}`}>
                <button type="button" onClick={(e) => open(e, w.id, true)} disabled={busy === w.id} aria-current={active ? "page" : undefined} aria-busy={busy === w.id}
                  className="min-w-0 flex-1 flex items-center gap-2.5 pl-2 py-1.5 text-left rounded-[14px] active:scale-[0.98] transition-transform motion-reduce:active:scale-100">
                  <Tile id={w.id} label={w.title} />
                  <span className="min-w-0 flex-1 grid gap-1">
                    <span className={`text-[13px] truncate ${active ? "font-semibold text-ink" : "text-ink"}`}>{w.title}</span>
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-3">
                      <span aria-hidden className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /><span>{st.say} · {w.worth}</span>
                      <DueChip at={w.dueAt} now={now} />
                    </span>
                  </span>
                </button>
                <PinButton title={w.title} pinned={p.pins.ids.job.includes(w.id)} onToggle={() => p.pins.toggle("job", w.id)} />
              </div>
            );
          })}
          </ScrollList>
          </Collapse>
        </section>
      )}
    </>
  );
}
