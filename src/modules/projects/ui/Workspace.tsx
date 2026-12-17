// A project's workspace (client call 2026-11-07, P14): what Pantara does itself apart from what goes to the market, each brick's status, and how a
// market brick will look on /market before it is posted, with its words and price open to change. Every brick Pantara AI can make carries
// the Market or Pantara AI switch (7 Nov call), here and in its details on the map.
import Link from "next/link";
import { fmt, toInputString } from "@/core/money";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { PriceFrom } from "@/modules/agent/ui/BrickParts";
import { AiSwitch } from "@/modules/agent/ui/board/AiSwitch";
import { MarketCard, type Facts } from "@/modules/jobs/ui/market/MarketCard";
import { editPlanBrickAction } from "@/app/_actions/projects";
import { postPlanAction } from "@/app/_actions/studio";
import { TICK_WORDS } from "@/core/tick-words";
import type { Brick, Workspace as Data } from "../workspace-queries";
import type { ProjectView } from "../project-queries";
import { BrickTags, MediumBrick } from "./brick/BrickCard";
import type { BrickExtra } from "./brick/extras";
import { DoneResult } from "./DoneResult";
import { doneSeqsOf, notReadyWhy } from "./map-model";

const NO_FACTS: Facts = { saved: new Set(), looks: new Map(), waits: new Map(), steps: new Map(), recut: new Map(), docs: new Map() };
const WORK: Record<string, { word: string; ink: string }> = { running: { word: "Working", ink: "text-brand-ink" }, done: { word: "Ready", ink: "text-verified-deep" }, failed: { word: "Did not finish", ink: "text-disputed-deep" } };

function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold ${cls}`}>{children}</span>;
}

function DoneByUs({ b, planId, x }: { b: Brick; planId?: string; x?: BrickExtra }) {
  const st = b.ai?.work ? WORK[b.ai.work.state] : null;
  const what = `${b.ai?.what ?? b.fieldName}${b.ai?.aiHours ? ` · about ${b.ai.aiHours} hour${b.ai.aiHours === 1 ? "" : "s"} for Pantara` : ""}`;
  return (
    <li className="min-w-0">
      <MediumBrick title={b.title} field={{ name: b.fieldName, solid: b.hue.solid, deep: b.hue.deep }} state={{ word: st?.word ?? "Not started", ink: st?.ink ?? "text-ink-2" }}
        ai={x?.ai} optional={b.optional} checks={x?.checks} note={<p className="text-[12.5px] text-ink-3 break-words">{what}</p>}>
        {b.ai && !b.ai.work && <AiSwitch ai={b.ai} seq={b.seq} planId={planId} />}
        {/* what got done opens here, with Merge beside it (client call 2026-11-26, 20:07) */}
        {b.ai?.work?.state === "done" && x?.result && <DoneResult workId={x.result.workId} title={b.title} />}
        {b.ai?.work?.state === "failed" && <Link href={b.ai.work.href} className="text-[13px] font-semibold text-brand-ink underline underline-offset-2 w-fit">See what happened</Link>}
      </MediumBrick>
    </li>
  );
}

/** A row can go out when it has a price, is not locked, the owner's own or Pantara's own, and everything it waits on is posted or made. */
const readyToPost = (b: Brick, done: Set<number>) => !b.postedJobId && b.price !== null && BigInt(b.price) > 0n && !b.capital?.locked && !b.locked && !b.yours && b.ai?.by !== "ai" && b.after.every((a) => done.has(a.seq));

function Post({ planId, seqs, label, tone }: { planId: string; seqs: number[]; label: string; tone: "dark" | "line" }) {
  return (
    <ActForm action={postPlanAction} submit={label} tone={tone} follow={false} busy="Posting" className="w-fit">
      <input type="hidden" name="planId" value={planId} />{seqs.map((q) => <input key={q} type="hidden" name="seqs" value={q} />)}
      <label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS}</label>
    </ActForm>
  );
}

function ToMarket({ b, planId, at, of, canEdit, ready, doneSeqs, poster, tz, x }: { b: Brick; planId: string; at: string; of: number; ready: boolean; doneSeqs: Set<number>; canEdit: boolean; poster: ProjectView; tz: Parameters<typeof MarketCard>[0]["tz"]; x?: BrickExtra }) {
  const posted = !!b.postedJobId;
  const price = b.price === null ? 0n : BigInt(b.price);
  const id = `${planId}-${b.seq}`;
  const facts: Facts = { ...NO_FACTS, steps: new Map([[id, { projectId: poster.id, code: poster.code, step: b.seq, of }]]),
    waits: b.after.length ? new Map([[id, { codes: b.after.map((a) => `#${a.seq}`), unseen: 0, depth: 1 }]]) : new Map() };
  return (
    <li className="rounded-[18px] border border-line bg-surface p-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] items-start">
      <div className="grid gap-2 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge cls={posted ? "bg-open-room text-open-deep" : "bg-sunk text-ink-2"}>{posted ? STATE_LABEL[b.jobState ?? ""] ?? b.jobState : b.yours ? (b.yours.done ? "Done" : "Yours") : b.capital?.locked || b.locked ? "Locked" : b.price === null ? "Needs a price" : !b.after.every((a) => doneSeqs.has(a.seq)) ? `Waits on ${b.after.filter((a) => !doneSeqs.has(a.seq)).map((a) => a.seq).join(", ")}` : "Ready to post"}</Badge>
          {/* the Pantara AI tag beside the Optional one (client call 2026-11-26, 07:18); before posting, the switch below says who does it */}
          <BrickTags ai={x?.ai} optional={b.optional} short={!posted && !!b.ai} />
          {posted && b.jobCode && <Link href={`/jobs/${b.jobCode}`} className="text-[12px] font-semibold text-ink-2 hover:underline">Open the job</Link>}
        </div>
        {!posted && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-2">
            {b.weeks ? <span>≈ {b.weeks} wk{b.weeksFrom === "default" ? " (rough)" : ""}</span> : null}
            <span aria-hidden>·</span>
            {b.after.length === 0 ? <span className="font-semibold text-verified-deep">Can start now</span> : <span>Waits on {b.after.map((a) => `${a.seq}. ${a.title}`).join(", ")}{b.after.every((a) => doneSeqs.has(a.seq)) ? " (posted)" : ""}</span>}
            <span aria-hidden>·</span>
            <span>{b.yours ? "Yours to do" : b.price === null ? "No price yet" : <>{fmt(BigInt(b.price), b.currency)}<span className="ml-1"><PriceFrom r={{ price: BigInt(b.price), priceFrom: b.priceFrom, priceSource: b.priceSource, suggested: b.suggested }} /></span></>}</span>
          </p>
        )}
        {!posted && b.ai && !b.locked && !b.yours && <AiSwitch ai={b.ai} seq={b.seq} planId={canEdit ? planId : undefined} />}
        {b.criteria.length > 0 && <ul className="grid gap-0.5 text-[12.5px] text-ink-2 list-disc pl-4">{b.criteria.slice(0, 4).map((c) => <li key={c}>{c}</li>)}</ul>}
        {!posted && canEdit && ready && <Post planId={planId} seqs={[b.seq]} label="Post this job" tone="dark" />}
        {!posted && canEdit && !ready && <p className="text-[12.5px] text-ink-3">{notReadyWhy(b)}</p>}
        {!posted && canEdit && <EditBrick b={b} planId={planId} at={at} />}
      </div>
      <div aria-label={`How "${b.title}" looks on the market`} className="min-w-0 pointer-events-none select-none" inert>
        <MarketCard canSave={false} tz={tz} facts={facts} preview unposted={!posted}
          typical={b.suggested ? { currency: b.suggested.currency, p25: null, p50: BigInt(b.suggested.price), p75: null, n: b.suggested.n, thin: false, sample: [], weeks: null } : undefined}
          hue={b.hue} j={{ id, code: b.jobCode ?? "Not posted yet", title: b.title, state: "open", field_id: b.fieldId, field_name: b.fieldName, hue_room: b.hue.room, hue_deep: b.hue.deep, price, currency: b.currency,
            deadline: null, posted_at: null, poster_name: poster.company_name, poster_handle: poster.company_handle, poster_score: null, poster_face: null, demo: false, company_id: poster.company_id }} />
      </div>
    </li>
  );
}

/** "Edit brick": a brick's title, price and scope, open to change until it is posted. */
function EditBrick({ b, planId, at }: { b: Brick; planId: string; at: string }) {
  return (
    <details className="mt-1">
      <summary className="tap-44 inline-flex w-fit items-center gap-1.5 h-9 px-3.5 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><span aria-hidden>✎</span>Edit brick</summary>
      <ActForm action={editPlanBrickAction} submit="Save" tone="dark" follow={false} className="grid gap-3 mt-3">
        <input type="hidden" name="planId" value={planId} /><input type="hidden" name="at" value={at} /><input type="hidden" name="seq" value={b.seq} />
        <Field label="Title"><Input name="title" required minLength={3} maxLength={160} defaultValue={b.title} /></Field>
        {b.ai?.by !== "ai" && <Field label={`Price (${b.currency})`} hint={b.suggested ? `Settled work like this paid ${fmt(BigInt(b.suggested.price), b.suggested.currency)} (${b.suggested.n} jobs).` : undefined}><Input name="price" inputMode="decimal" defaultValue={b.price === null ? "" : toInputString(b.price)} /></Field>}
        <Field label="What is in and out"><Textarea name="scope" rows={3} maxLength={600} defaultValue={b.scope ?? ""} className="!min-h-0" /></Field>
      </ActForm>
    </details>
  );
}

const doneOf = (w: Data) => doneSeqsOf([...w.done, ...w.market]);
const posting = (rows: { b: Brick; w: Data }[]) => [...new Set(rows.map(({ w }) => w))].map((w) => ({ w, seqs: rows.filter((r) => r.w === w && readyToPost(r.b, doneOf(w))).map((r) => r.b.seq) }));

/** An unposted market brick's controls, in its details on the map (Kirill, 2026-11-22): Pantara AI's switch where it can make it, post it
 *  when it can go, or change it first. */
export function BrickControls({ b, w, canEdit }: { b: Brick; w: Data; canEdit: boolean }) {
  if (!canEdit || b.postedJobId) return null;
  if (b.ai?.by === "ai") return b.ai.work ? null : <EditBrick b={b} planId={w.planId} at={w.at} />; // Pantara AI's brick changes until it is made (client call 2026-12-07, 01:06:12)
  const d = doneOf(w), ready = readyToPost(b, d);
  return (
    <div className="grid gap-2">
      {b.ai && !b.locked && !b.yours && <AiSwitch ai={b.ai} seq={b.seq} planId={w.planId} />}
      {ready ? <Post planId={w.planId} seqs={[b.seq]} label="Post this job" tone="dark" />
        : <p className="text-[12.5px] text-ink-3">{notReadyWhy(b)}</p>}
      <EditBrick b={b} planId={w.planId} at={w.at} />
    </div>
  );
}

export function Workspace({ ws, p, canEdit, tz, extras = {} }: { ws: Data[]; p: ProjectView; canEdit: boolean; tz: Parameters<typeof MarketCard>[0]["tz"]; /** each brick's look, checks and tags */ extras?: Record<string, BrickExtra> }) {
  const done = ws.flatMap((w) => w.done); const market = ws.flatMap((w) => w.market.map((b) => ({ b, w })));
  if (!done.length && !market.length) return null;
  return (
    <section aria-labelledby="ws-h" className="grid gap-5">
      <h2 id="ws-h" className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-none">Workspace</h2>
      {done.length > 0 && (
        <div className="grid gap-2.5"><h3 className="text-[12px] font-semibold text-ink-3">Done by Pantara</h3><ul className="grid gap-2.5 sm:grid-cols-2">{done.map((b) => <DoneByUs key={`${b.planId}-${b.seq}`} b={b} planId={canEdit ? b.planId : undefined} x={extras[b.postedJobId ?? `${b.planId}:${b.seq}`]} />)}</ul></div>
      )}
      {[{ title: "Capital · posted in the Capital tab", rows: market.filter(({ b }) => b.capital) }, { title: "Going to the market", rows: market.filter(({ b }) => !b.capital) }].filter((g) => g.rows.length > 0).map((g) => (
        <div key={g.title} className="grid gap-2.5"><h3 className="text-[12px] font-semibold text-ink-3">{g.title}</h3>
          {g.rows.some(({ b }) => b.capital?.locked) && <p className="text-[12.5px] text-ink-3">{g.rows.find(({ b }) => b.capital?.locked)!.b.capital!.why}</p>}
          {canEdit && posting(g.rows).map(({ w, seqs }) => seqs.length > 1 && <Post key={w.planId} planId={w.planId} seqs={seqs} label={`Post all ready (${seqs.length})`} tone="line" />)}
          <ul className="grid gap-3">{g.rows.map(({ b, w }) => { const d = doneOf(w); return <ToMarket key={`${b.planId}-${b.seq}`} b={b} planId={w.planId} at={w.at} of={w.done.length + w.market.length} canEdit={canEdit} ready={readyToPost(b, d)} doneSeqs={d} poster={p} tz={tz} x={extras[b.postedJobId ?? `${b.planId}:${b.seq}`]} />; })}</ul></div>
      ))}
    </section>
  );
}
