// One job, one row (2026-11-15 redesign): a line that says what it is, who does it, where it stands and what it costs, and opens to what can be done
// with it. Three kinds share the shell: a job already posted, a brick still in a plan (posts from here), and a brick Pantara AI makes.
import Link from "next/link";
import { fmt, toInputString } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { FieldMark, Money } from "@/ui/proto";
import { Mark } from "@/ui/Mark";
import { Faced } from "@/ui/FaceName";
import { PriceFrom } from "@/modules/agent/ui/BrickParts";
import { AiSwitch } from "@/modules/agent/ui/board/AiSwitch";
import { RunAiWorkButton } from "@/modules/studio/ui/AiWork";
import { MarketCard, type Facts } from "@/modules/jobs/ui/market/MarketCard";
import { editPlanBrickAction, removeJobAction, setDependencyAction, removeDependencyAction } from "@/app/_actions/projects";
import { postPlanAction } from "@/app/_actions/studio";
import { TICK_WORDS } from "@/core/tick-words";
import type { Brick } from "../workspace-queries";
import type { ProjectView } from "../project-queries";
import { JobMark } from "./chain";
import { notReadyWhy } from "./map-model";
import "./project.css";

export type Gate = { ok: true } | { ok: false; why: string };
type Job = ProjectView["jobs"][number];
const DONE = new Set(["confirmed", "paid"]);
const DAY = 86_400_000;
const NO_FACTS: Facts = { saved: new Set(), looks: new Map(), waits: new Map(), steps: new Map(), recut: new Map(), docs: new Map() };
const WORK: Record<string, { word: string; cls: string }> = { running: { word: "Working", cls: "bg-brand-soft text-brand-ink" }, done: { word: "Ready", cls: "bg-verified-room text-verified-deep" }, failed: { word: "Did not finish", cls: "bg-disputed-room text-disputed-deep" } };
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

/** A row can go out when it has a price, is not locked, the owner's own or Pantara's own, and everything it waits on is posted or made. */
export const readyToPost = (b: Brick, done: Set<number>) => !b.postedJobId && b.price !== null && BigInt(b.price) > 0n && !b.capital?.locked && !b.locked && !b.yours && b.ai?.by !== "ai" && b.after.every((a) => done.has(a.seq));

export function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap ${cls}`}>{children}</span>;
}

function Who({ kind, name }: { kind: "market" | "ai" | "capital" | "holder" | "owner" | "professional"; name?: React.ReactNode }) {
  if (kind === "owner") return <span className="font-semibold text-ink">You</span>;
  if (kind === "professional") return <span>Licensed professional</span>;
  if (kind === "ai") return <span className="inline-flex items-center gap-1 text-brand-ink font-semibold"><Mark size={13} />Pantara AI</span>;
  if (kind === "capital") return <span className="font-semibold text-held-deep">Capital</span>;
  if (kind === "holder") return <span className="inline-flex items-center gap-1.5 min-w-0"><span className="truncate">{name}</span></span>;
  return <span>Market</span>;
}

function Shell({ accent, mine, field, title, code, who, wait, chip, price, children }: {
  accent: string; mine?: boolean; field: React.ReactNode; title: string; code: React.ReactNode; who: React.ReactNode; wait?: string | null; chip: React.ReactNode; price: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <li className="pj-in">
      <details style={{ "--spine": accent } as React.CSSProperties} className={`pj-fold pj-row group relative overflow-hidden rounded-[16px] border border-line bg-surface ${mine ? "outline outline-2 outline-ink -outline-offset-1" : ""}`}>
        <summary className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 pl-4 pr-3.5 py-3 cursor-pointer list-none transition-colors hover:bg-sunk/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="pj-spine absolute inset-y-0 left-0 w-[4px]" style={{ background: accent }} />
          {field}
          <span className="grid gap-0.5 min-w-0">
            <span className="text-[14.5px] font-semibold leading-[1.3] truncate">{title}</span>
            <span className="flex items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-2 min-w-0 flex-wrap">
              <span className="font-mono text-ink-3 tabular-nums">{code}</span><span aria-hidden className="text-ink-4">·</span>{who}
              {wait && <><span aria-hidden className="text-ink-4 hidden sm:inline">·</span><span className="text-ink-3 truncate max-w-full sm:max-w-[26ch]">{wait}</span></>}
            </span>
          </span>
          <span className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
            {chip}<span className="tabular-nums min-w-[4.5rem] text-right">{price}</span>
            <svg className="pj-chev hidden sm:block text-ink-3" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M3 4.5 6 7.5l3-3" /></svg>
          </span>
        </summary>
        <div className="border-t border-line px-4 py-4 grid gap-4 min-w-0 bg-paper/50">{children}</div>
      </details>
    </li>
  );
}

const Cap = ({ children }: { children: React.ReactNode }) => <h4 className="text-[12px] font-semibold text-ink-3">{children}</h4>;
const Checks = ({ items }: { items: string[] }) => items.length === 0 ? null : (
  <div className="grid gap-1.5"><Cap>Done when</Cap>
    <ul className="grid gap-1 text-[13px] text-ink-2">{items.slice(0, 6).map((c) => <li key={c} className="flex gap-2"><svg aria-hidden className="mt-[3px] shrink-0 text-ink-4" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="4.8" /><path d="m4 6.2 1.5 1.5L8.2 4.8" /></svg><span>{c}</span></li>)}</ul>
  </div>
);

function Days({ j, now }: { j: Job; now: number }) {
  if (DONE.has(j.state) || !j.deadline || !["open", "accepted", "delivered"].includes(j.state)) return null;
  const ms = new Date(j.deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY); // counted as every card counts (job-queries daysTo)
  return <span className={d < 0 ? "text-disputed-deep font-semibold" : ""}>{d < 0 ? `${-d} days over` : `${d} days left`}</span>;
}

export function JobRow({ j, brick, p, gate, now, tz }: { j: Job; brick?: Brick; p: ProjectView; gate: () => Gate; now: number; tz: Fmt }) {
  const notes = [
    // a step it waits on that ended will never close: said, with the way out (design/38 #15)
    j.blockedBy.some((c) => ["withdrawn", "expired", "handed_back", "taken_down"].includes(p.jobs.find((o) => o.code === c)?.state ?? "")) && `It waits on a step that was withdrawn or expired: re-post it, or remove the arrow on the map.`,
    j.blockedBy.length > 0 && `Cannot be taken until ${and(j.blockedBy)} ${j.blockedBy.length > 1 ? "close" : "closes"}.`,
    j.unseenBlockers > 0 && `Waits on ${j.unseenBlockers} step${j.unseenBlockers === 1 ? "" : "s"} you cannot see.`,
  ].filter((x): x is string => !!x);
  const kind = j.holder_name ? "holder" : brick?.capital ? "capital" : "market";
  return (
    <Shell accent={DONE.has(j.state) ? "var(--color-verified)" : j.hue_solid} mine={j.mine} title={j.title} code={j.code}
      field={<FieldMark id={j.field_id} name={j.field_name} hue={{ solid: j.hue_solid, room: j.hue_room, deep: j.hue_deep }} size={30} />}
      who={<Who kind={kind} name={<Faced face={j.holder_face}>{j.holder_name}</Faced>} />} wait={j.blockedBy.length ? `waits on ${j.blockedBy.join(", ")}` : null}
      chip={<JobMark state={j.state} derived={j.derived} />} price={<Money minor={j.price} currency={j.currency} size={14} />}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-2">
        {j.mine && <span className="rounded-full bg-ink text-paper px-2 py-px text-[10.5px] font-semibold">yours</span>}
        {!j.holder_name && <span className="text-ink-3">nobody holds it yet</span>}
        {j.deadline && !DONE.has(j.state) && <span>due {fmtDate(j.deadline, tz)}</span>}
        <Days j={j} now={now} />
        {j.frees > 0 && <span>Frees <b className="text-ink">{j.frees}</b> when it closes.</span>}
        {notes.map((n) => <span key={n}>{n}</span>)}
        <Link href={`/jobs/${j.code}`} className="btn-depth btn-dark pj-press ml-auto h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold inline-flex items-center">Open job</Link>
      </div>
      {brick && <Checks items={brick.criteria} />}
      {p.isOwner && (
        <div className="grid gap-2.5 max-w-[560px]"><Cap>What it waits on</Cap>
          <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label={`${j.code} waits on`} className="py-1.5 w-full min-w-0">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.title.slice(0, 48)}</option>)}</Select></ActForm>
          {j.waitsOn.length > 0 && <div className="flex gap-2 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${p.jobs.find((x) => x.id === d.depends_on_job_id)?.code}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
          <ActForm gate={gate()} action={removeJobAction} submit="Take it out of the project" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /></ActForm>
        </div>
      )}
    </Shell>
  );
}

export function Post({ planId, seqs, label, tone }: { planId: string; seqs: number[]; label: string; tone: "dark" | "line" }) {
  return (
    <ActForm action={postPlanAction} submit={label} tone={tone} follow={false} busy="Posting" className="w-fit">
      <input type="hidden" name="planId" value={planId} />{seqs.map((q) => <input key={q} type="hidden" name="seqs" value={q} />)}
      <label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label>
    </ActForm>
  );
}

export function BrickRow({ b, planId, at, of, canEdit, ready, doneSeqs, poster, tz }: { b: Brick; planId: string; at: string; of: number; ready: boolean; doneSeqs: Set<number>; canEdit: boolean; poster: ProjectView; tz: Fmt }) {
  const price = b.price === null ? 0n : BigInt(b.price);
  const id = `${planId}-${b.seq}`;
  const waits = b.after.filter((a) => !doneSeqs.has(a.seq));
  const facts: Facts = { ...NO_FACTS, steps: new Map([[id, { projectId: poster.id, code: poster.code, step: b.seq, of }]]), waits: b.after.length ? new Map([[id, { codes: b.after.map((a) => `#${a.seq}`), unseen: 0, depth: 1 }]]) : new Map() };
  const status = b.yours ? (b.yours.done ? "Done" : "Yours") : b.capital?.locked || b.locked ? "Locked" : b.price === null ? "Needs a price" : waits.length ? `Waits on ${waits.map((a) => a.seq).join(", ")}` : "Ready to post";
  const kind = b.capital ? "capital" : b.ai?.by === "ai" ? "ai" : b.yours || b.doer?.who === "owner" ? "owner" : b.doer?.who === "professional" ? "professional" : "market";
  return (
    <Shell accent={b.hue.solid} title={b.title} code={`#${b.seq}`} who={<Who kind={kind} />} wait={b.after.length ? `after ${b.after.map((a) => `#${a.seq}`).join(", ")}` : null}
      field={<FieldMark id={b.fieldId} name={b.fieldName} hue={b.hue} size={30} />}
      chip={<Badge cls={status === "Ready to post" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}>{status}</Badge>}
      price={b.yours ? null : b.price === null ? <span className="text-[12px] text-ink-3">no price</span> : <Money minor={price} currency={b.currency} size={14} />}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-2">
        {b.weeks ? <span>about {Math.round(b.weeks * 10) / 10} week{b.weeks === 1 ? "" : "s"}{b.weeksFrom === "default" ? " (rough)" : ""}</span> : null}
        {b.after.length === 0 ? <span className="font-semibold text-verified-deep">Can start now</span> : <span>Waits on {b.after.map((a) => `${a.seq}. ${a.title}`).join(", ")}{waits.length === 0 ? " (posted)" : ""}</span>}
        {b.price !== null && !b.yours && <span>{fmt(BigInt(b.price), b.currency)}<span className="ml-1"><PriceFrom r={{ price: BigInt(b.price), priceFrom: b.priceFrom, priceSource: b.priceSource, suggested: b.suggested }} /></span></span>}
        {b.capital?.locked && b.capital.why && <span className="text-ink-3">{b.capital.why}</span>}
      </div>
      {b.doer && <p className="text-[12.5px] text-ink-2"><b className="font-semibold text-ink">Who does it: {b.doer.label}.</b> {b.doer.why}</p>}
      {b.ai && !b.locked && !b.yours && <AiSwitch ai={b.ai} seq={b.seq} planId={canEdit ? planId : undefined} quote={canEdit ? <RunAiWorkButton planId={planId} seq={b.seq} mode={b.ai.mode} oneTap /> : undefined} />}
      <Checks items={b.criteria} />
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          {ready ? <Post planId={planId} seqs={[b.seq]} label="Post this job" tone="dark" /> : !b.capital?.locked && b.ai?.by !== "ai" && <p className="text-[12.5px] text-ink-3">{notReadyWhy({ ...b, after: waits })}</p>}
        </div>
      )}
      {canEdit && (
        <details className="pj-fold rounded-[14px] border border-line bg-surface">
          <summary className="px-3.5 py-2.5 text-[13px] font-semibold text-brand-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:underline">Change before posting</summary>
          <ActForm action={editPlanBrickAction} submit="Save" tone="dark" follow={false} className="grid gap-3 px-3.5 pb-3.5">
            <input type="hidden" name="planId" value={planId} /><input type="hidden" name="at" value={at} /><input type="hidden" name="seq" value={b.seq} />
            <Field label="Title"><Input name="title" required minLength={3} maxLength={160} defaultValue={b.title} /></Field>
            <Field label={`Price (${b.currency})`} hint={b.suggested ? `Settled work like this paid ${fmt(BigInt(b.suggested.price), b.suggested.currency)} (${b.suggested.n} jobs).` : undefined}><Input name="price" inputMode="decimal" defaultValue={b.price === null ? "" : toInputString(b.price)} /></Field>
            <Field label="What is in and out"><Textarea name="scope" rows={3} maxLength={600} defaultValue={b.scope ?? ""} className="!min-h-0" /></Field>
          </ActForm>
        </details>
      )}
      <details className="pj-fold rounded-[14px] border border-line bg-surface">
        <summary className="px-3.5 py-2.5 text-[13px] font-semibold text-ink-2 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:text-ink">How it looks on the market</summary>
        <div aria-label={`How "${b.title}" looks on the market`} className="px-3.5 pb-3.5 max-w-[340px] pointer-events-none select-none" inert>
          <MarketCard canSave={false} tz={tz} facts={facts} preview unposted
            typical={b.suggested ? { currency: b.suggested.currency, p25: null, p50: BigInt(b.suggested.price), p75: null, n: b.suggested.n, thin: false, sample: [], weeks: null } : undefined}
            hue={b.hue} j={{ id, code: "Not posted yet", title: b.title, state: "open", field_id: b.fieldId, field_name: b.fieldName, hue_room: b.hue.room, hue_deep: b.hue.deep, price, currency: b.currency,
              deadline: null, posted_at: null, poster_name: poster.company_name, poster_handle: poster.company_handle, poster_score: null, poster_face: null, demo: false, company_id: poster.company_id }} />
        </div>
      </details>
    </Shell>
  );
}

export function AiBrickRow({ b, planId }: { b: Brick; planId?: string }) {
  const w = b.ai?.work ? WORK[b.ai.work.state] : null;
  return (
    <Shell accent={b.hue.solid} title={b.title} code={`#${b.seq}`} who={<Who kind="ai" />} wait={b.ai?.what ?? b.fieldName}
      field={<FieldMark id={b.fieldId} name={b.fieldName} hue={b.hue} size={30} />}
      chip={<Badge cls={w?.cls ?? "bg-sunk text-ink-2"}>{b.ai?.work?.state === "running" && <Mark size={11} className="mark-think" />}{w?.word ?? "Not started"}</Badge>}
      price={<span className="text-[12px] text-ink-3">{b.ai?.aiHours ? `~${b.ai.aiHours} h` : "by Pantara"}</span>}>
      <p className="text-[12.5px] text-ink-2">{b.ai?.what ?? b.fieldName}{b.ai?.aiHours ? ` · about ${b.ai.aiHours} hour${b.ai.aiHours === 1 ? "" : "s"} for Pantara` : ""}</p>
      {b.ai && !b.ai.work && <AiSwitch ai={b.ai} seq={b.seq} planId={planId} />}
      {b.ai && b.ai.work?.state !== "running" && b.ai.work?.state !== "done" && planId && <RunAiWorkButton planId={planId} seq={b.seq} mode={b.ai.mode} oneTap />}
      {b.ai?.work && b.ai.work.state !== "running" && <Link href={b.ai.work.href} className="text-[13px] font-semibold text-brand-ink underline underline-offset-2 w-fit">{b.ai.work.state === "done" ? "Open the result" : "See what happened"}</Link>}
      <Checks items={b.criteria} />
    </Shell>
  );
}

