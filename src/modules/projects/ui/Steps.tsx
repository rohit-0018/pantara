// "The steps" (legacy/src/app/block/[id]): the jobs grouped by how deep in the chain they sit. Step 1 is everything that can begin
// today; each step says how many of its jobs have closed and what it is waiting on. Each row: its field, title, code, who holds it,
// its state, its price, its days, what it frees when it closes and what it cannot be taken before. The owner's link controls fold
// under each row and open again in a brick's details on the map (Kirill, 2026-11-22); reordering moved into Edit details.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { H } from "@/ui/proto";
import { MarketCard, type Facts } from "@/modules/jobs/ui/market/MarketCard";
import { Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { addJobAction, removeJobAction, setDependencyAction, removeDependencyAction } from "@/app/_actions/projects";
import type { ProjectView } from "../project-queries";
import { stepWord } from "../steps";
import { WhyNot } from "@/ui/WhyNot";
import { Faced } from "@/ui/FaceName";

type Gate = { ok: true } | { ok: false; why: string };
type Job = ProjectView["jobs"][number];
const DONE = new Set(["confirmed", "paid"]);
const DAY = 86_400_000;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

function Days({ j, now }: { j: Job; now: number }) {
  if (DONE.has(j.state) || !j.deadline || !["open", "accepted", "delivered"].includes(j.state)) return <span aria-hidden className="text-[12px] text-ink-3 w-[52px] text-right">·</span>;
  const ms = new Date(j.deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY); // counted as every card counts (job-queries daysTo)
  return <span className={`text-[12px] w-[52px] text-right whitespace-nowrap ${d < 0 ? "text-disputed-deep font-semibold" : "text-ink-2"}`}>{d < 0 ? `${-d}d over` : `${d}d left`}</span>;
}

// each row is the Market's brick (client call 2026-11-24, 36:53): the same card a posted job wears on /market, with who holds it at its foot
function Row({ j, p, gate, now, tz, step, of }: { j: Job; p: ProjectView; gate: () => Gate; now: number; tz: Fmt; step: number; of: number }) {
  const hue = { solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep };
  const waits = j.blockedBy.length || j.unseenBlockers ? new Map([[j.id, { codes: j.blockedBy.map((code) => ({ code })), unseen: j.unseenBlockers, depth: 1 }]]) : new Map();
  const facts: Facts = { funded: new Set(), saved: new Set(), looks: new Map(), waits, steps: new Map([[j.id, { projectId: p.id, code: p.code, step, of, opens: false }]]), recut: new Map() };
  const holder = (
    <span className="flex items-center gap-2 flex-wrap text-[12px] text-ink-2 border-t border-line pt-2.5">
      {j.holder_name ? <span className="inline-flex items-center gap-1.5 min-w-0"><span aria-hidden className="grid place-items-center w-[18px] h-[18px] rounded-full bg-sunk text-[9.5px] font-bold text-ink">{initials(j.holder_name)}</span><span className="truncate"><Faced face={j.holder_face}>{j.holder_name}</Faced></span></span> : <span className="text-ink-3">nobody holds it yet</span>}
      {j.mine && <span className="rounded-full bg-ink text-paper px-2 py-px text-[10.5px] font-semibold">yours</span>}
      <span className="ml-auto"><Days j={j} now={now} /></span>
    </span>
  );
  return (
    <li className="grid gap-1.5 min-w-0 content-start">
      <div className={`h-full rounded-[20px] transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none ${j.mine ? "outline outline-2 outline-ink" : ""}`}>
        <MarketCard j={{ id: j.id, code: j.code, title: j.title, state: j.state, field_id: j.field_id, field_name: j.field_name, hue_room: j.hue_room, hue_deep: j.hue_deep, price: j.price, currency: j.currency,
          deadline: j.deadline, posted_at: j.posted_at, poster_name: p.company_name, poster_handle: p.company_handle, poster_score: null, poster_face: p.company_face, demo: false, visibility: j.visibility, company_id: p.company_id }}
          hue={hue} facts={facts} tz={tz} canSave={false} action={holder} />
      </div>
      {(j.frees > 0 || p.isOwner || (j.deadline && !DONE.has(j.state))) && (
        <div className="flex gap-x-4 gap-y-1 flex-wrap items-start text-[12px] text-ink-2 pl-3.5">
          {j.frees > 0 && <span>Frees <b className="text-ink">{j.frees}</b> when it closes.</span>}
          {j.deadline && !DONE.has(j.state) && <span className="text-ink-3">due {fmtDate(j.deadline, tz)}</span>}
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
      <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label={`${j.code} waits on`} className="py-1.5 w-full min-w-0">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.title.slice(0, 48)}</option>)}</Select></ActForm>
      {j.waitsOn.length > 0 && <div className="flex gap-2 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${p.jobs.find((x) => x.id === d.depends_on_job_id)?.code}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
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
      <label className="grid gap-1.5"><span className="text-[14px] font-semibold">Add one of your jobs</span><span className="text-[12.5px] text-ink-2">It joins at the end, waiting on nothing until you say so.</span><Select name="jobId" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></label>
    </ActForm>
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
                <span className="inline-flex items-center gap-2.5"><span aria-hidden className="grid place-items-center size-7 rounded-full font-mono text-[12px] font-bold text-paper" style={{ background: closed === rows.length ? "var(--color-verified)" : free ? rows.find((r) => r.derived === "open")!.hue_solid : "var(--color-ink-4)" }}>{closed === rows.length ? "✓" : i + 1}</span><span className="text-[15px] font-semibold">Step {i + 1}</span></span>
                {word && <span className="text-[13px] text-ink-2 leading-[1.45]">{word}</span>}
                <span className="text-[12px] text-ink-3">{closed} of {rows.length} closed</span>
              </div>
              <ol className="grid gap-3 min-w-0 sm:grid-cols-2 xl:grid-cols-3">{rows.map((j) => <Row key={j.id} j={j} p={p} gate={gate} now={now} tz={tz} step={i + 1} of={p.steps.length} />)}</ol>
            </li>
          );
        })}</ol>
      )}
      {p.isOwner && !g.ok && <WhyNot why={g.why} />}
      {p.isOwner && candidates.length > 0 && g.ok && <div className="rounded-[20px] bg-sunk p-5 max-w-[560px]"><AddJob p={p} gate={g} candidates={candidates} /></div>}
    </section>
  );
}
