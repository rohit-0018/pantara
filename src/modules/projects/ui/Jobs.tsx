// The project's jobs in order, each as a job card in its field's colour with its state, its holder, its deadline bar and what it
// waits on; the reader's own are outlined. The owner's acts (waits on, unlink, remove, reorder, add) sit with the row they change.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { JobCard, Label } from "@/ui/proto";
import { Field, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { OrderList } from "@/ui/OrderList";
import { addJobAction, removeJobAction, reorderAction, setDependencyAction, removeDependencyAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";

type Gate = { ok: true } | { ok: false; why: string };

export function Jobs({ p, gate, tz, candidates }: { p: ProjectView; gate: () => Gate; tz: Fmt; candidates: { id: string; code: string; title: string }[] }) {
  const blocked = p.jobs.filter((j) => j.blockedBy.length > 0);
  // a job is named by its title beside its code, everywhere a person has to tell one from another
  const titleOf = new Map(p.jobs.map((j) => [j.code, j.title]));
  const named = (c: string) => <><Link className="font-mono underline whitespace-nowrap" href={`/jobs/${c}`}>{c}</Link>{titleOf.get(c) && <> &ldquo;{titleOf.get(c)}&rdquo;</>}</>;
  return (
    <section className="grid gap-4">
      <div className="flex items-baseline gap-2 flex-wrap pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-brand)" }}>
        <h2 className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.035em]">Jobs in order</h2>
        <span className="font-mono text-[12px] text-ink-3">{p.jobs.length}</span>
      </div>
      {blocked.length > 0 && (
        <div className="rounded-[20px] bg-surface p-5 grid gap-2">
          <Label>What blocks what</Label>
          <ul className="grid gap-1.5 text-[13px]">{blocked.map((j) => <li key={j.id}>{named(j.code)} <span className="text-ink-2">cannot start until</span> {j.blockedBy.map((c, i) => <span key={c}>{i > 0 && ", "}{named(c)}</span>)} <span className="text-ink-2">{j.blockedBy.length === 1 ? "is" : "are"} confirmed</span></li>)}</ul>
        </div>
      )}
      {p.unseen > 0 && <p className="text-[13px] text-ink-2">{p.unseen} step{p.unseen === 1 ? "" : "s"} not visible to you: {p.unseen === 1 ? "it is" : "they are"} offered to a room or a company you are not part of, so {p.unseen === 1 ? "it is" : "they are"} not shown or counted here.</p>}
      {p.jobs.length === 0 ? <p className="text-[13px] text-ink-2">{p.unseen ? "No step you can see." : "No jobs yet."}</p> : (
        <ol className="grid gap-3.5 md:grid-cols-2 items-start">{p.jobs.map((j, i) => (
          <li key={j.id} className="grid min-w-0">
            <JobCard code={j.code} title={j.title} state={j.state} field={{ id: j.field_id, name: j.field_name, hue: { solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep } }}
              price={j.price} currency={j.currency} href={`/jobs/${j.code}`}
              deadline={["open", "accepted", "delivered"].includes(j.state) ? j.deadline : null} from={j.accepted_at ?? j.posted_at}
              note={j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}
              by={j.holder_name ? `taken by ${j.holder_name}` : "nobody has taken it yet"} byHref={j.holder_handle ? `/record/${j.holder_handle}` : undefined}
              className={j.mine ? "outline outline-2 outline-ink" : undefined}
              action={p.isOwner ? <details className="w-full text-[13px]">{/* the owner's link controls folded, so every card is not select + Waits on + Unlink + Remove (26 V-31) */}
                <summary className="cursor-pointer font-semibold text-ink-2 w-fit">Links and removal</summary>
                <div className="mt-2 grid gap-2">
                <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label="Waits on" className="py-1.5 w-full min-w-0">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.title.slice(0, 48)}</option>)}</Select></ActForm>
                <ActForm gate={gate()} action={removeJobAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /></ActForm>
                {p.isOwner && j.waitsOn.length > 0 && <div className="flex gap-2 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${p.jobs.find((x) => x.id === d.depends_on_job_id)?.code}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
                </div>
              </details> : undefined}>
              <div className="flex items-center gap-2 flex-wrap text-[12px]">
                <span className="font-mono text-ink-2">#{i + 1}</span>
                {j.mine && <span className="rounded-full bg-ink text-paper px-2 py-0.5 text-[11px] font-semibold">yours</span>}
                {j.derived === "blocked" && <span className="rounded-full bg-line px-2.5 py-0.5 text-[11.5px] font-semibold">Blocked · waits on an earlier job</span>}
              </div>
              {j.waitsOn.length > 0 && <div className="text-[12.5px] text-ink-2">waits on {j.waitsOn.map((c) => `${c} “${titleOf.get(c) ?? ""}”`).join(", ")}{j.blockedBy.length > 0 && <>, not confirmed yet: {j.blockedBy.join(", ")}</>}</div>}
              {j.unseenBlockers > 0 && <div className="text-[12.5px] text-ink-2">waits on {j.unseenBlockers} step{j.unseenBlockers === 1 ? "" : "s"} you cannot see, not confirmed yet</div>}
            </JobCard>
          </li>
        ))}</ol>
      )}
      {p.isOwner && (p.jobs.length > 1 || candidates.length > 0) && (
        <div className="rounded-[20px] bg-surface p-5 grid md:grid-cols-2 gap-5">
          {p.jobs.length > 1 && <ActForm gate={gate()} action={reorderAction} submit="Save order" tone="line" className="grid gap-2" follow={false}><input type="hidden" name="projectId" value={p.id} /><div className="min-w-0"><div className="text-[12.5px] text-ink-2 mb-1">Order, first to last</div><OrderList name="order" items={p.jobs.map((j) => ({ id: j.id, label: `${j.code} · ${j.title}` }))} /></div></ActForm>}
          {candidates.length > 0 && <ActForm gate={gate()} action={addJobAction} submit="Add" tone="line" className="flex gap-2 items-end flex-wrap content-start" follow={false}><input type="hidden" name="projectId" value={p.id} /><Field label="Add one of your jobs"><Select name="jobId" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></Field></ActForm>}
        </div>
      )}
    </section>
  );
}
