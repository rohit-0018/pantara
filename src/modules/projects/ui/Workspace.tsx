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
import type { Brick, Workspace as Data } from "../workspace-queries";
import type { ProjectView } from "../project-queries";

const NO_FACTS: Facts = { funded: new Set(), saved: new Set(), looks: new Map(), waits: new Map(), steps: new Map(), recut: new Map() };
const WORK: Record<string, { word: string; cls: string }> = { running: { word: "Working", cls: "bg-brand-soft text-brand-ink" }, done: { word: "Ready", cls: "bg-verified-room text-verified-deep" }, failed: { word: "Did not finish", cls: "bg-disputed-room text-disputed-deep" } };

function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2.5 h-6 inline-flex items-center text-[11.5px] font-semibold ${cls}`}>{children}</span>;
}

function DoneByUs({ b, planId }: { b: Brick; planId?: string }) {
  const w = b.ai?.work ? WORK[b.ai.work.state] : null;
  return (
    <li className="rounded-[16px] border border-line bg-surface p-4 grid gap-2">
      <div className="flex items-start gap-3"><span aria-hidden className="mt-1 inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: b.hue.solid }} /><span className="font-semibold text-[14px] leading-snug flex-1 min-w-0">{b.title}</span>
        <Badge cls={w?.cls ?? "bg-sunk text-ink-2"}>{w?.word ?? "Waiting to start"}</Badge></div>
      <p className="text-[12.5px] text-ink-3">{b.ai?.what ?? b.fieldName}{b.ai?.aiHours ? ` · about ${b.ai.aiHours} hour${b.ai.aiHours === 1 ? "" : "s"} for Pantara` : ""}</p>
      {b.ai && !b.ai.work && <AiSwitch ai={b.ai} seq={b.seq} planId={planId} />}
      {b.ai?.work && b.ai.work.state !== "running" && <Link href={b.ai.work.href} className="text-[13px] font-semibold text-brand-ink underline underline-offset-2 w-fit">{b.ai.work.state === "done" ? "Open the result" : "See what happened"}</Link>}
    </li>
  );
}

/** A row can go out when it has a price, is not locked capital or Pantara's own, and everything it waits on is posted or made. */
const readyToPost = (b: Brick, done: Set<number>) => !b.postedJobId && b.price !== null && BigInt(b.price) > 0n && !b.capital?.locked && b.ai?.by !== "ai" && b.after.every((a) => done.has(a.seq));

function Post({ planId, seqs, label, tone }: { planId: string; seqs: number[]; label: string; tone: "dark" | "line" }) {
  return (
    <ActForm action={postPlanAction} submit={label} tone={tone} follow={false} busy="Posting" className="w-fit">
      <input type="hidden" name="planId" value={planId} />{seqs.map((q) => <input key={q} type="hidden" name="seqs" value={q} />)}
    </ActForm>
  );
}

function ToMarket({ b, planId, at, of, canEdit, ready, doneSeqs, poster, tz }: { b: Brick; planId: string; at: string; of: number; ready: boolean; doneSeqs: Set<number>; canEdit: boolean; poster: ProjectView; tz: Parameters<typeof MarketCard>[0]["tz"] }) {
  const posted = !!b.postedJobId;
  const price = b.price === null ? 0n : BigInt(b.price);
  const id = `${planId}-${b.seq}`;
  const facts: Facts = { ...NO_FACTS, steps: new Map([[id, { projectId: poster.id, code: poster.code, step: b.seq, of }]]),
    waits: b.after.length ? new Map([[id, { codes: b.after.map((a) => `#${a.seq}`), unseen: 0, depth: 1 }]]) : new Map() };
  return (
    <li className="rounded-[18px] border border-line bg-surface p-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] items-start">
      <div className="grid gap-2 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge cls={posted ? "bg-open-room text-open-deep" : "bg-sunk text-ink-2"}>{posted ? STATE_LABEL[b.jobState ?? ""] ?? b.jobState : b.capital?.locked ? "Locked" : b.price === null ? "Needs a price" : !b.after.every((a) => doneSeqs.has(a.seq)) ? `Waits on ${b.after.filter((a) => !doneSeqs.has(a.seq)).map((a) => a.seq).join(", ")}` : "Ready to post"}</Badge>
          {posted && b.jobCode && <Link href={`/jobs/${b.jobCode}`} className="font-mono text-[12px] text-ink-3 hover:underline">{b.jobCode}</Link>}
        </div>
        {!posted && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-2">
            {b.weeks ? <span>≈ {b.weeks} wk{b.weeksFrom === "default" ? " (rough)" : ""}</span> : null}
            <span aria-hidden>·</span>
            {b.after.length === 0 ? <span className="font-semibold text-verified-deep">Can start now</span> : <span>Waits on {b.after.map((a) => `${a.seq}. ${a.title}`).join(", ")}{b.after.every((a) => doneSeqs.has(a.seq)) ? " (posted)" : ""}</span>}
            <span aria-hidden>·</span>
            <span>{b.price === null ? "No price yet" : <>{fmt(BigInt(b.price), b.currency)}<span className="ml-1"><PriceFrom r={{ price: BigInt(b.price), priceFrom: b.priceFrom, priceSource: b.priceSource, suggested: b.suggested }} /></span></>}</span>
          </p>
        )}
        {!posted && b.ai && <AiSwitch ai={b.ai} seq={b.seq} planId={canEdit ? planId : undefined} />}
        {b.criteria.length > 0 && <ul className="grid gap-0.5 text-[12.5px] text-ink-2 list-disc pl-4">{b.criteria.slice(0, 4).map((c) => <li key={c}>{c}</li>)}</ul>}
        {!posted && canEdit && ready && <Post planId={planId} seqs={[b.seq]} label="Post this job" tone="dark" />}
        {!posted && canEdit && !ready && <p className="text-[12.5px] text-ink-3">{b.capital?.locked ? b.capital.why : b.price === null ? "Set a price to post it." : b.after.length ? "Post what it waits on first." : ""}</p>}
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

/** "Change before posting": a brick's title, price and scope, open to change until it is posted. */
function EditBrick({ b, planId, at }: { b: Brick; planId: string; at: string }) {
  return (
    <details className="mt-1">
      <summary className="text-[13px] font-semibold text-brand-ink cursor-pointer w-fit">Change before posting</summary>
      <ActForm action={editPlanBrickAction} submit="Save" tone="dark" follow={false} className="grid gap-3 mt-3">
        <input type="hidden" name="planId" value={planId} /><input type="hidden" name="at" value={at} /><input type="hidden" name="seq" value={b.seq} />
        <Field label="Title"><Input name="title" required minLength={3} maxLength={160} defaultValue={b.title} /></Field>
        <Field label={`Price (${b.currency})`} hint={b.suggested ? `Settled work like this paid ${fmt(BigInt(b.suggested.price), b.suggested.currency)} (${b.suggested.n} jobs).` : undefined}><Input name="price" inputMode="decimal" defaultValue={b.price === null ? "" : toInputString(b.price)} /></Field>
        <Field label="What is in and out"><Textarea name="scope" rows={3} maxLength={600} defaultValue={b.scope ?? ""} className="!min-h-0" /></Field>
      </ActForm>
    </details>
  );
}

const doneOf = (w: Data) => new Set([...w.done, ...w.market].filter((b) => b.postedJobId || b.ai?.by === "ai").map((b) => b.seq));
const posting = (rows: { b: Brick; w: Data }[]) => [...new Set(rows.map(({ w }) => w))].map((w) => ({ w, seqs: rows.filter((r) => r.w === w && readyToPost(r.b, doneOf(w))).map((r) => r.b.seq) }));

/** An unposted market brick's controls, in its details on the map (Kirill, 2026-11-22): Pantara AI's switch where it can make it, post it
 *  when it can go, or change it first. */
export function BrickControls({ b, w, canEdit }: { b: Brick; w: Data; canEdit: boolean }) {
  if (!canEdit || b.postedJobId || b.ai?.by === "ai") return null;
  const d = doneOf(w), ready = readyToPost(b, d);
  return (
    <div className="grid gap-2">
      {b.ai && <AiSwitch ai={b.ai} seq={b.seq} planId={w.planId} />}
      {ready ? <Post planId={w.planId} seqs={[b.seq]} label="Post this job" tone="dark" />
        : <p className="text-[12.5px] text-ink-3">{b.capital?.locked ? b.capital.why : b.price === null ? "Set a price to post it." : b.after.length ? "Post what it waits on first." : ""}</p>}
      <EditBrick b={b} planId={w.planId} at={w.at} />
    </div>
  );
}

export function Workspace({ ws, p, canEdit, tz }: { ws: Data[]; p: ProjectView; canEdit: boolean; tz: Parameters<typeof MarketCard>[0]["tz"] }) {
  const done = ws.flatMap((w) => w.done); const market = ws.flatMap((w) => w.market.map((b) => ({ b, w })));
  if (!done.length && !market.length) return null;
  return (
    <section aria-labelledby="ws-h" className="grid gap-5">
      <h2 id="ws-h" className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-none">Workspace</h2>
      {done.length > 0 && (
        <div className="grid gap-2.5"><h3 className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Done by Pantara</h3><ul className="grid gap-2.5 sm:grid-cols-2">{done.map((b) => <DoneByUs key={`${b.planId}-${b.seq}`} b={b} planId={canEdit ? b.planId : undefined} />)}</ul></div>
      )}
      {[{ title: "Capital · posted in the Capital tab", rows: market.filter(({ b }) => b.capital) }, { title: "Going to the market", rows: market.filter(({ b }) => !b.capital) }].filter((g) => g.rows.length > 0).map((g) => (
        <div key={g.title} className="grid gap-2.5"><h3 className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">{g.title}</h3>
          {g.rows.some(({ b }) => b.capital?.locked) && <p className="text-[12.5px] text-ink-3">{g.rows.find(({ b }) => b.capital?.locked)!.b.capital!.why}</p>}
          {canEdit && posting(g.rows).map(({ w, seqs }) => seqs.length > 1 && <Post key={w.planId} planId={w.planId} seqs={seqs} label={`Post all ready (${seqs.length})`} tone="line" />)}
          <ul className="grid gap-3">{g.rows.map(({ b, w }) => { const d = doneOf(w); return <ToMarket key={`${b.planId}-${b.seq}`} b={b} planId={w.planId} at={w.at} of={w.done.length + w.market.length} canEdit={canEdit} ready={readyToPost(b, d)} doneSeqs={d} poster={p} tz={tz} />; })}</ul></div>
      ))}
    </section>
  );
}
