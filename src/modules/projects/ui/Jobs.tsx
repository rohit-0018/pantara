// A project's jobs, once (2026-11-15; replaces Workspace, "The steps" and "The order" lists): grouped by step, each a row that opens. Bricks still in a plan
// and bricks Pantara AI makes sit after the steps, so every job of the project is in one list.
import type { Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Select } from "@/ui/prim";
import { Mark } from "@/ui/Mark";
import { WhyNot } from "@/ui/WhyNot";
import { addJobAction } from "@/app/_actions/projects";
import type { Workspace } from "../workspace-queries";
import type { ProjectView } from "../project-queries";
import { stepWord } from "../steps";
import { AiBrickRow, BrickRow, JobRow, Post, readyToPost, type Gate } from "./JobRows";
import { OrderMode } from "./OrderMode";
import { ReorderForm } from "./ReorderForm";
import "./project.css";

const DONE = new Set(["confirmed", "paid"]);

function Group({ id, badge, title, sub, meta, open = true, children }: { id: string; badge: React.ReactNode; title: string; sub?: string; meta?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <details open={open} className="pj-fold group/g">
        <summary className="flex items-center gap-3 py-2 cursor-pointer list-none rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
          {badge}
          <span className="grid min-w-0 flex-1"><h3 id={id} className="text-[15px] font-semibold leading-tight">{title}</h3>{sub && <span className="text-[12.5px] text-ink-3 truncate">{sub}</span>}</span>
          {meta && <span className="text-[12px] text-ink-3 tabular-nums shrink-0">{meta}</span>}
          <svg className="pj-chev text-ink-3 shrink-0" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M3 4.5 6 7.5l3-3" /></svg>
        </summary>
        <ol className="grid gap-2 pt-1 pb-3 min-w-0">{children}</ol>
      </details>
    </section>
  );
}

const Num = ({ done, free, color, n, glyph }: { done: boolean; free: boolean; color: string; n: number; glyph?: React.ReactNode }) => (
  <span aria-hidden className={`step-badge ${free && !done ? "is-free" : ""} grid place-items-center size-7 rounded-full font-mono text-[12px] font-bold text-paper shrink-0`} style={{ "--badge": color, background: "var(--badge)" } as React.CSSProperties}>{glyph ?? (done ? "✓" : n)}</span>
);

export function Jobs({ p, ws, gate, tz, candidates, now, canEdit }: { p: ProjectView; ws: Workspace[]; gate: () => Gate; tz: Fmt; candidates: { id: string; code: string; title: string }[]; now: number; canEdit: boolean }) {
  const g = gate();
  const bricks = ws.flatMap((w) => (w.bricks ?? [...w.done, ...w.market]).map((b) => ({ b, w })));
  const byJob = new Map(bricks.filter(({ b }) => b.postedJobId).map(({ b }) => [b.postedJobId!, b]));
  const doneOf = (w: Workspace) => new Set((w.bricks ?? [...w.done, ...w.market]).filter((b) => b.postedJobId || b.ai?.by === "ai").map((b) => b.seq));
  const unposted = bricks.filter(({ b }) => !b.postedJobId && b.ai?.by !== "ai");
  const made = bricks.filter(({ b }) => !b.postedJobId && b.ai?.by === "ai");
  const readyBy = [...new Set(unposted.map(({ w }) => w))].map((w) => ({ w, seqs: unposted.filter((r) => r.w === w && readyToPost(r.b, doneOf(w))).map((r) => r.b.seq) })).filter((r) => r.seqs.length > 1);
  const total = p.jobs.length + unposted.length + made.length;
  const reorder = p.isOwner && g.ok && p.jobs.length > 1 ? <ReorderForm p={p} /> : null;
  const add = p.isOwner && g.ok && candidates.length > 0 ? (
    <details className="pj-fold group/add basis-full order-last sm:order-none sm:basis-auto">
      <summary className="btn-depth pj-press list-none cursor-pointer h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold inline-flex items-center gap-1.5 hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="text-[16px] leading-none">+</span>Add one of your jobs</summary>
      <ActForm gate={g} action={addJobAction} submit="Add it" tone="dark" className="grid gap-2 pt-3 max-w-[520px]" follow={false}>
        <input type="hidden" name="projectId" value={p.id} />
        <label className="grid gap-1.5"><span className="text-[12.5px] text-ink-2">It joins at the end, waiting on nothing until you say so.</span><Select name="jobId" aria-label="Add one of your jobs" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></label>
      </ActForm>
    </details>
  ) : null;
  const lead = (
    <div className="grid gap-0.5 mr-auto min-w-0">
      <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">Jobs</h2>
      <p className="text-[12.5px] text-ink-3">{total ? `${total} in all. Everything in step 1 can begin today.` : "Nothing here yet."}</p>
    </div>
  );
  const list = (
    <div className="grid gap-2 min-w-0">
      {p.unseen > 0 && <p className="text-[13px] text-ink-2">{p.unseen} step{p.unseen === 1 ? "" : "s"} not visible to you: {p.unseen === 1 ? "it is" : "they are"} offered to a room or a company you are not part of, so {p.unseen === 1 ? "it is" : "they are"} not shown or counted here.</p>}
      {total === 0 && <p className="rounded-[18px] border border-dashed border-line bg-surface p-6 text-[13.5px] text-ink-2">{p.unseen ? "No step you can see." : "No jobs yet. Ask the Studio to cut this project into jobs, or add one of your own."}</p>}
      {p.steps.map((rows, i) => {
        const closed = rows.filter((r) => DONE.has(r.state)).length, free = rows.find((r) => r.derived === "open"), all = closed === rows.length;
        return (
          <Group key={i} id={`step-${i + 1}`} title={`Step ${i + 1}`} sub={stepWord(rows, i) || undefined} meta={`${closed} of ${rows.length} closed`}
            badge={<Num n={i + 1} done={all} free={!!free} color={all ? "var(--color-verified)" : free ? free.hue_solid : "var(--color-ink-3)"} />}>
            {rows.map((j) => <JobRow key={j.id} j={j} brick={byJob.get(j.id)} p={p} gate={gate} now={now} tz={tz} />)}
          </Group>
        );
      })}
      {unposted.length > 0 && (
        <Group id="unposted" title="Not posted yet" sub="In the plan, going to the market or Capital" meta={`${unposted.length}`} badge={<Num n={0} done={false} free={false} color="var(--color-ink-3)" glyph="+" />}>
          {canEdit && readyBy.map(({ w, seqs }) => <li key={w.planId} className="pb-1"><Post planId={w.planId} seqs={seqs} label={`Post all ready (${seqs.length})`} tone="line" /></li>)}
          {unposted.map(({ b, w }) => <BrickRow key={`${b.planId}-${b.seq}`} b={b} planId={w.planId} at={w.at} of={w.done.length + w.market.length} canEdit={canEdit} ready={readyToPost(b, doneOf(w))} doneSeqs={doneOf(w)} poster={p} tz={tz} />)}
        </Group>
      )}
      {made.length > 0 && (
        <Group id="made" title="Done by Pantara AI" sub="Made by Pantara itself, not posted" meta={`${made.length}`} badge={<Num n={0} done={false} free={false} color="var(--color-brand)" glyph={<Mark size={16} />} />}>
          {made.map(({ b, w }) => <AiBrickRow key={`${b.planId}-${b.seq}`} b={b} planId={canEdit ? w.planId : undefined} />)}
        </Group>
      )}
      {p.isOwner && !g.ok && <WhyNot why={g.why} />}
    </div>
  );
  return <OrderMode lead={<>{lead}{add}</>} list={list} reorder={reorder} />;
}

