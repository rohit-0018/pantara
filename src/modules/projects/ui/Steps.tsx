// "The steps" (legacy/src/app/block/[id]): the jobs grouped by how deep in the chain they sit. Step 1 is everything that can begin
// today; each step says how many of its jobs have closed and what it is waiting on. Each row: its field, title, code, who holds it,
// its state, its price, its days, what it frees when it closes and what it cannot be taken before. The owner's link controls fold
// under each row; the order and adding a job sit together after the steps.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { H, Money, FieldMark } from "@/ui/proto";
import { JobMark } from "./chain";
import { Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import { addJobAction, removeJobAction, reorderAction, setDependencyAction, removeDependencyAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { stepWord } from "../steps";
import { ReorderList } from "./ReorderList";
import { WhyNot } from "@/ui/WhyNot";
import { Faced } from "@/ui/FaceName";
import { Tilt } from "@/ui/fx/Tilt";
import "./depth.css";

type Gate = { ok: true } | { ok: false; why: string };
type Job = ProjectView["jobs"][number];
const DONE = new Set(["confirmed", "paid"]);
const DAY = 86_400_000;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

function Days({ j, now }: { j: Job; now: number }) {
  if (DONE.has(j.state) || !j.deadline || !["open", "accepted", "delivered"].includes(j.state)) return <span className="text-[12px] text-ink-3 w-[52px] text-right">—</span>;
  const ms = new Date(j.deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY); // counted as every card counts (job-queries daysTo)
  return <span className={`text-[12px] w-[52px] text-right whitespace-nowrap ${d < 0 ? "text-disputed-deep font-semibold" : "text-ink-2"}`}>{d < 0 ? `${-d}d over` : `${d}d left`}</span>;
}

function Row({ j, p, gate, now, tz }: { j: Job; p: ProjectView; gate: () => Gate; now: number; tz: Fmt }) {
  const notes = [
    j.blockedBy.length > 0 && `Cannot be taken until ${and(j.blockedBy)} ${j.blockedBy.length > 1 ? "close" : "closes"}.`,
    j.unseenBlockers > 0 && `Waits on ${j.unseenBlockers} step${j.unseenBlockers === 1 ? "" : "s"} you cannot see.`,
  ].filter((x): x is string => !!x);
  return (
    <li className="grid gap-1.5 min-w-0">
      <Tilt max={3} className="rounded-[14px]">
      <div className={`step-row relative overflow-hidden rounded-[14px] border border-line bg-surface pl-4 pr-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-2 items-center transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-ink/20 motion-reduce:transition-none ${j.mine ? "outline outline-2 outline-ink" : ""}`}>
        <span aria-hidden className="absolute inset-0 fx-sheen" />
        <span aria-hidden className="absolute inset-y-0 left-0 w-[4px]" style={{ background: DONE.has(j.state) ? "var(--color-verified)" : j.hue_solid }} />
        <FieldMark id={j.field_id} name={j.field_name} hue={{ solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep }} size={30} />
        <span className="grid gap-1 min-w-0">
          <Link href={`/jobs/${j.code}`} className="text-[14px] font-semibold leading-[1.3] break-words hover:underline after:absolute after:inset-0 after:content-['']">{j.title}</Link>
          <span className="flex items-center gap-2 flex-wrap text-[12px] text-ink-2">
            <span className="font-mono text-ink-3">{j.code}</span>
            {j.holder_name ? <span className="inline-flex items-center gap-1.5 min-w-0"><span aria-hidden className="grid place-items-center w-[18px] h-[18px] rounded-full bg-sunk text-[9.5px] font-bold text-ink">{initials(j.holder_name)}</span><span className="truncate"><Faced face={j.holder_face}>{j.holder_name}</Faced></span></span> : <span className="text-ink-3">nobody holds it yet</span>}
            {j.mine && <span className="rounded-full bg-ink text-paper px-2 py-px text-[10.5px] font-semibold">yours</span>}
          </span>
        </span>
        <span className="col-span-2 sm:col-span-1 flex items-center gap-3 justify-end flex-wrap">
          <JobMark state={j.state} derived={j.derived} />
          <Money minor={j.price} currency={j.currency} size={14} />
          <Days j={j} now={now} />
        </span>
      </div>
      </Tilt>
      {(notes.length > 0 || j.frees > 0 || p.isOwner) && (
        <div className="flex gap-x-4 gap-y-1 flex-wrap items-start text-[12px] text-ink-2 pl-3.5">
          {notes.map((n) => <span key={n}>{n}</span>)}
          {j.frees > 0 && <span>Frees <b className="text-ink">{j.frees}</b> when it closes.</span>}
          {j.deadline && !DONE.has(j.state) && <span className="text-ink-3">due {fmtDate(j.deadline, tz)}</span>}
          {p.isOwner && <details className="basis-full sm:basis-auto">{/* the owner's link controls folded, so every row is not a select + Waits on + Unlink + Remove (26 V-31) */}
            <summary className="cursor-pointer font-semibold w-fit">What it waits on, or take it out</summary>
            <div className="mt-2 grid gap-2 max-w-[520px]">
              <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label={`${j.code} waits on`} className="py-1.5 w-full min-w-0">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.title.slice(0, 48)}</option>)}</Select></ActForm>
              {j.waitsOn.length > 0 && <div className="flex gap-2 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${p.jobs.find((x) => x.id === d.depends_on_job_id)?.code}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
              <ActForm gate={gate()} action={removeJobAction} submit="Take it out of the project" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /></ActForm>
            </div>
          </details>}
        </div>
      )}
    </li>
  );
}

export function Steps({ p, gate, tz, candidates, now }: { p: ProjectView; gate: () => Gate; tz: Fmt; candidates: { id: string; code: string; title: string }[]; /** the request's clock, read once by the page */ now: number }) {
  const g = gate();
  return (
    <section className="grid gap-4" aria-labelledby="steps-h">
      <H sub={p.jobs.length ? "Everything in step 1 can begin today." : undefined}><span id="steps-h">The steps</span></H>
      {p.unseen > 0 && <p className="text-[13px] text-ink-2">{p.unseen} step{p.unseen === 1 ? "" : "s"} not visible to you: {p.unseen === 1 ? "it is" : "they are"} offered to a room or a company you are not part of, so {p.unseen === 1 ? "it is" : "they are"} not shown or counted here.</p>}
      {p.jobs.length === 0 ? <p className="text-[13px] text-ink-2">{p.unseen ? "No step you can see." : "No jobs yet."}</p> : (
        <ol className="grid">{p.steps.map((rows, i) => {
          const closed = rows.filter((r) => DONE.has(r.state)).length;
          const free = rows.some((r) => r.derived === "open");
          const word = stepWord(rows, i);
          return (
            <li key={i} className="arrive grid md:grid-cols-[180px_minmax(0,1fr)] gap-x-6 gap-y-3 py-5" style={{ boxShadow: "inset 0 1px 0 var(--color-line)", "--delay": `${Math.min(i, 5) * 80}ms` } as React.CSSProperties}>
              <div className="grid gap-1 content-start">
                <span className="inline-flex items-center gap-2.5"><span aria-hidden className={`step-badge ${free && closed !== rows.length ? "is-free" : ""} grid place-items-center size-7 rounded-full font-mono text-[12px] font-bold text-paper`} style={{ "--badge": closed === rows.length ? "var(--color-verified)" : free ? rows.find((r) => r.derived === "open")!.hue_solid : "var(--color-ink-4)", background: "var(--badge)" } as React.CSSProperties}>{closed === rows.length ? "✓" : i + 1}</span><span className="text-[15px] font-semibold">Step {i + 1}</span></span>
                {word && <span className="text-[13px] text-ink-2 leading-[1.45]">{word}</span>}
                <span className="text-[12px] text-ink-3">{closed} of {rows.length} closed</span>
              </div>
              <ol className="grid gap-3 min-w-0">{rows.map((j) => <Row key={j.id} j={j} p={p} gate={gate} now={now} tz={tz} />)}</ol>
            </li>
          );
        })}</ol>
      )}
      {p.isOwner && !g.ok && <WhyNot why={g.why} />}
      {p.isOwner && (p.jobs.length > 1 || candidates.length > 0) && g.ok && (
        <div className="rounded-[20px] bg-sunk p-5 grid md:grid-cols-2 gap-6 items-start">
          {p.jobs.length > 1 && (
            <div className="grid gap-2 min-w-0">
              <div><div className="text-[14px] font-semibold">The order, first to last</div><p className="text-[12.5px] text-ink-2">Drag a job, or use its arrows. It saves as you move it. Within a step this is the order jobs are listed in.</p></div>
              <InstantForm action={reorderAction} className="grid gap-1.5">
                <input type="hidden" name="projectId" value={p.id} />
                <ReorderList key={p.jobs.map((j) => j.id).join(",")} name="order" items={p.jobs.map((j) => ({ id: j.id, code: j.code, title: j.title }))} />
              </InstantForm>
            </div>
          )}
          {candidates.length > 0 && (
            <ActForm gate={g} action={addJobAction} submit="Add it" tone="line" className="grid gap-2 content-start" follow={false}>
              <input type="hidden" name="projectId" value={p.id} />
              <label className="grid gap-1.5"><span className="text-[14px] font-semibold">Add one of your jobs</span><span className="text-[12.5px] text-ink-2">It joins at the end, waiting on nothing until you say so.</span><Select name="jobId" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></label>
            </ActForm>
          )}
        </div>
      )}
    </section>
  );
}
