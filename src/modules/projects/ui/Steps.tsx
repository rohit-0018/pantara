// "The steps" (legacy/src/app/block/[id]): the jobs grouped by how deep in the chain they sit. Step 1 is everything that can begin
// today; each step says how many of its jobs have closed and what it is waiting on. Each job is the medium brick (client call
// 2026-11-26, 30:51: "medium is for stuff like in the project"): its picture, field, price, title, where it stands, who holds it, its
// days, its checks and tags, and what it cannot be taken before. The owner's link controls fold under each row and open again in a
// brick's details on the map (Kirill, 2026-11-22); reordering moved into Edit details. No job code is shown: a job is named by its title.
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { H } from "@/ui/proto";
import { Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { addJobAction, removeJobAction, setDependencyAction, removeDependencyAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { stepWord } from "../steps";
import { WhyNot } from "@/ui/WhyNot";
import { Faced } from "@/ui/FaceName";
import { MediumBrick, jobState } from "./brick/BrickCard";
import type { BrickExtra } from "./brick/extras";
import { shortName } from "./map/arrange";

type Gate = { ok: true } | { ok: false; why: string };
type Job = ProjectView["jobs"][number];
const DONE = new Set(["confirmed", "paid"]);
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);
const LIVE = new Set(["open", "accepted", "delivered"]);
const DAY = 86_400_000;
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

/** The days a live job has left, counted as every card counts them (job-queries daysTo), or its date. */
function dueOf(j: Job, now: number, tz: Fmt): string | null {
  if (!j.deadline || DONE.has(j.state) || ENDED.has(j.state)) return null;
  if (!LIVE.has(j.state)) return `due ${fmtDate(j.deadline, tz)}`;
  const ms = new Date(j.deadline).getTime() - now, d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY);
  return d < 0 ? `${-d}d over` : `${d}d left`;
}

function Row({ j, p, gate, now, tz, x }: { j: Job; p: ProjectView; gate: () => Gate; now: number; tz: Fmt; x?: BrickExtra }) {
  const titleOf = (code: string) => p.jobs.find((o) => o.code === code)?.title ?? "an earlier step";
  // a step it waits on that was withdrawn or expired will never close: said, with the way out (design/38 #15)
  const gone = j.blockedBy.filter((c) => ["withdrawn", "expired", "handed_back", "taken_down"].includes(p.jobs.find((o) => o.code === c)?.state ?? ""));
  const waits = j.blockedBy.filter((c) => !gone.includes(c)).map(titleOf);
  const note = waits.length || gone.length || j.unseenBlockers ? (
    <p className="text-[12px] text-ink-2 leading-[1.45] break-words">
      {waits.length > 0 && `Cannot be taken until ${and(waits)} ${waits.length > 1 ? "close" : "closes"}.`}
      {gone.length > 0 && `${waits.length ? " " : ""}It waits on ${and(gone.map(titleOf))}, which ${gone.length > 1 ? "were" : "was"} withdrawn or expired: re-post ${gone.length > 1 ? "them" : "it"}, or remove the arrow on the map.`}
      {j.unseenBlockers > 0 && `${waits.length ? " " : ""}Waits on ${j.unseenBlockers} step${j.unseenBlockers === 1 ? "" : "s"} you cannot see.`}
    </p>
  ) : null;
  return (
    <li className="grid gap-1.5 min-w-0 content-start">
      <MediumBrick title={j.title} href={`/jobs/${j.code}`} field={{ name: j.field_name, solid: j.hue_solid, deep: j.hue_deep }} price={fmt(j.price, j.currency)}
        state={jobState(j)} holder={j.holder_name ? <Faced face={j.holder_face}>{j.holder_name}</Faced> : null} due={dueOf(j, now, tz)}
        ai={x?.ai} optional={x?.optional} checks={x?.checks} mine={j.mine} note={note} />
      {(j.frees > 0 || p.isOwner) && (
        <div className="flex gap-x-4 gap-y-1 flex-wrap items-start text-[12px] text-ink-2 pl-3.5">
          {j.frees > 0 && <span>Frees <b className="text-ink">{j.frees}</b> when it closes.</span>}
          {p.isOwner && <details className="basis-full">{/* the owner's link controls folded, so every row is not a select + Waits on + Unlink + Remove (26 V-31) */}
            <summary className="cursor-pointer font-semibold w-fit">What it waits on, or take it out</summary>
            <div className="mt-2 max-w-[520px]"><LinkControls j={j} p={p} gate={gate} /></div>
          </details>}
        </div>
      )}
    </li>
  );
}

/** The owner's controls over one step: what it waits on, unlinking, taking it out. In the steps list and in a brick's details on the map. */
export function LinkControls({ j, p, gate }: { j: Job; p: ProjectView; gate: () => Gate }) {
  return (
    <div className="grid gap-2">
      <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label={`${j.title} waits on`} className="py-1.5 w-full min-w-0">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.title.slice(0, 60)}</option>)}</Select></ActForm>
      {j.waitsOn.length > 0 && <div className="flex gap-2 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${shortName(p.jobs.find((x) => x.id === d.depends_on_job_id)?.title ?? "it")}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
      <ActForm gate={gate()} action={removeJobAction} submit="Take it out of the project" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /></ActForm>
    </div>
  );
}

/** Adding one of the company's own jobs to the project: it joins at the end, waiting on nothing. */
export function AddJob({ p, gate, candidates }: { p: ProjectView; gate: { ok: true } | { ok: false; why: string }; candidates: { id: string; code: string; title: string }[] }) {
  if (!candidates.length) return null;
  return (
    <ActForm gate={gate} action={addJobAction} submit="Add it" tone="line" className="grid gap-2 content-start" follow={false}>
      <input type="hidden" name="projectId" value={p.id} />
      <label className="grid gap-1.5"><span className="text-[14px] font-semibold">Add one of your jobs</span><span className="text-[12.5px] text-ink-2">It joins at the end, waiting on nothing until you say so.</span><Select name="jobId" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</Select></label>
    </ActForm>
  );
}

export function Steps({ p, gate, tz, candidates, now, extras = {} }: { p: ProjectView; gate: () => Gate; tz: Fmt; candidates: { id: string; code: string; title: string }[]; /** the request's clock, read once by the page */ now: number; /** each brick's look, checks and tags */ extras?: Record<string, BrickExtra> }) {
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
                <span className="inline-flex items-center gap-2.5"><span aria-hidden className="grid place-items-center size-7 rounded-[9px] text-[12px] font-bold text-paper tabular-nums" style={{ background: closed === rows.length ? "var(--color-verified)" : free ? rows.find((r) => r.derived === "open")!.hue_solid : "var(--color-ink-4)" }}>{closed === rows.length ? "✓" : i + 1}</span><span className="text-[15px] font-semibold">Step {i + 1}</span></span>
                {word && <span className="text-[13px] text-ink-2 leading-[1.45]">{word}</span>}
                <span className="text-[12px] text-ink-3">{closed} of {rows.length} closed</span>
              </div>
              <ol className="grid gap-3 min-w-0 sm:grid-cols-2 2xl:grid-cols-3">{rows.map((j) => <Row key={j.id} j={j} p={p} gate={gate} now={now} tz={tz} x={extras[j.id]} />)}</ol>
            </li>
          );
        })}</ol>
      )}
      {p.isOwner && !g.ok && <WhyNot why={g.why} />}
      {p.isOwner && candidates.length > 0 && g.ok && <div className="rounded-[20px] bg-sunk p-5 max-w-[560px]"><AddJob p={p} gate={g} candidates={candidates} /></div>}
    </section>
  );
}
