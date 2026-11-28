"use client";
// The rows the Studio sidebar draws and the banners atop a project's or a held job's conversation (design/29 §Projects).
import Link from "next/link";
import { DotMeter, Tile } from "./projectParts";

export type JobLite = { id: string; title: string; state: string; dueAt: number | null };
export type SideBrick = { seq: number; title: string; ai: boolean; state: string; href: string };
export type ProjectRow = { id: string; title: string; open: number; working: number; due: string | null; dueAt: number | null; worth: string; value: number; done: number; jobs: JobLite[]; bricks?: SideBrick[] };
export type WorkRow = { id: string; code: string; title: string; due: string | null; dueAt: number | null; state: string; worth: string; value: number };
export type JobScope = { id: string; title: string; state: string; due: string | null; left: string | null; worth: string };

/** The top of a conversation about one project. */
/** A project with nothing posted, in words from its plan's bricks: how many are planned, and what Pantara AI made or is making. */
export function planWords(bricks: SideBrick[]): string {
  if (!bricks.length) return "Nothing planned yet";
  const ai = bricks.filter((b) => b.ai), made = ai.filter((b) => b.state === "made").length, making = ai.filter((b) => b.state === "making").length;
  return [`${bricks.length} planned, none posted yet`, ai.length ? `Pantara AI made ${made} of ${ai.length}${making ? `, ${making} being made` : ""}` : ""].filter(Boolean).join(" · ");
}

export function ScopeBanner({ scope }: { scope: ProjectRow }) {
  const total = scope.open + scope.working + scope.done;
  return (
    <div role="group" aria-label={`This conversation is about ${scope.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 border-b border-line bg-brand-soft">
      <span className="text-[12px] font-semibold text-ink-3">Chat about your project</span>
      <Tile id={scope.id} label={scope.title} />
      <Link href={`/studio?project=${scope.id}`} className="text-[13px] font-semibold text-ink truncate max-w-[40ch] hover:underline underline-offset-2" title="The project's home: its conversations and board">{scope.title}</Link>
      <DotMeter done={scope.done} working={scope.working} open={scope.open} />
      <span className="text-[12px] text-ink-2">
        {/* the whole work (design/35): posted jobs, and the plan's bricks not posted yet with Pantara AI's pieces; "0 open · 0 in progress"
            said nothing about a project planned in full (deep check 2026-11-28) */}
        {total > 0 ? <>{`${scope.working + scope.done}/${total} moving · `}{scope.open} open · {scope.working} in progress</> : planWords(scope.bricks ?? [])}{scope.due ? ` · due ${scope.due}` : ""}{scope.worth ? ` · ${scope.worth}` : ""}
      </span>
      <Link href={`/studio?project=${scope.id}`} title="Back to the whole project: all its conversations, plans and jobs" className="ml-auto text-[12px] font-semibold text-ink underline underline-offset-2 hover:text-brand-ink">Back to the project</Link>
    </div>
  );
}

/** The top of a conversation about one held job. */
export function JobBanner({ job }: { job: JobScope }) {
  return (
    <div role="group" aria-label={`This conversation is about ${job.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 border-b border-line bg-brand-soft">
      <span className="text-[12px] font-semibold text-ink-3">Chat about your job</span>
      <Tile id={job.id} label={job.title} />
      <span className="text-[13px] font-semibold text-ink truncate max-w-[40ch]">{job.title}</span>
      <DotMeter done={0} working={1} open={0} />
      <span className="text-[12px] text-ink-2">{job.state}{job.due ? ` · due ${job.due}` : ""}{job.left ? ` (${job.left})` : ""} · {job.worth}</span>
      <Link href="/studio?new=1" title="Close this chat; the job is not changed and stays yours" className="ml-auto text-[12px] font-semibold text-ink underline underline-offset-2 hover:text-brand-ink">Close job chat</Link>
    </div>
  );
}
