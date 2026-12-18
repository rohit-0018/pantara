"use client";
// "Run project" (client calls 2026-11-07, 2026-11-13; user 2026-11-27): two ticked lists, each job can be left out; one confirm names the credits.
// Each list says what happens to its ticked jobs, the bar at the foot says what the press does, and the press opens a review that runs
// nothing until Run now (user 2026-11-27: "run this project needs to be intuitive").
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { sayStarting } from "./run-context";
import { Icon } from "@/ui/icons";
import { fmt, withFee } from "@/core/money";
import { quoteRunAction, runWithEditsAction, markYoursAction, type RunQuote } from "@/app/_actions/project-map";
import { setByAction } from "@/app/_actions/studio";
import type { Brick } from "../workspace-queries";
import { runPlan, OPEN_BRICK, REVIEW_RUN, brickState, stalledHeld, takeReview, chainDues, type ReviewAsk } from "./map-model";
import { PostSheet, type SheetRow, type SheetEdit, type HeldWhen, type Route, type Room } from "./PostSheet";

const POLL_MS = 4000;
const FIRST = 6; // rows in view per lane before "Show all"
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

type Row = { /** Pantara AI's credits for it, where it is one of its own */ credits?: number | null; seq: number; title: string; waits: boolean; field: string; hue: string; price: string | null; currency: string; /** the lane it may be moved to, null when it must stay */ to: "ai" | "market" | null };
type Side = "ai" | "market";
/** Set while the lanes are being edited: a brick is dragged or moved to the other lane (client call 2026-12-07, 10:56 and 01:05:50). */
type Moving = { side: Side; drag: number | null; setDrag: (s: number | null) => void; move: (seq: number, to: Side) => void; landed: number | null };

/** What the ticked rows cost, one figure per currency, with Pantara's fee the buyer pays on top, as Money & profit says it (QA 18 Dec H8). */
function totalOf(rows: Row[], off: number[]) {
  const sums = rows.filter((r) => !off.includes(r.seq) && r.price !== null).reduce<Record<string, bigint>>((a, r) => ({ ...a, [r.currency]: (a[r.currency] ?? 0n) + withFee(BigInt(r.price!), r.currency) }), {});
  const all = Object.entries(sums).map(([c, v]) => fmt(v, c)).join(" + ");
  return all && `${all} with Pantara's fee`;
}

/** The drawn box over a hidden checkbox: persimmon with a tick when on, a bar when only some are, empty when off. */
function Box({ on, some = false, className = "" }: { on: boolean; some?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`grid place-items-center size-[18px] shrink-0 rounded-[6px] border text-[11px] font-bold transition-colors motion-reduce:transition-none ${on || some ? "bg-brand border-brand text-[#1b1420]" : "border-ink-3 bg-paper"} ${className}`}>
      {on ? "✓" : some ? <span className="w-2 h-0.5 rounded-full bg-current" /> : null}
    </span>
  );
}

const AiCan = () => <span className="inline-flex items-center gap-1 h-[18px] px-1.5 rounded-full border border-brand/40 text-[11px] font-semibold text-brand-ink"><Mark size={10} />Pantara AI can do this</span>;

/** A brick while the lanes are edited: held by its six dots and dragged across, or sent with its button; one that cannot move shows a lock. */
function Card({ r, moving }: { r: Row; moving: Moving }) {
  const to = r.to, dragged = moving.drag === r.seq;
  const stays = moving.side === "ai" ? "Stays with Pantara AI until it has a Market price" : "Pantara AI cannot make this, so it stays on the Market";
  return (
    <div draggable={!!to} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", r.title); moving.setDrag(r.seq); }} onDragEnd={() => moving.setDrag(null)}
      className={`group/card flex w-full h-full items-center gap-2 rounded-[12px] border pl-1.5 pr-2 py-2 text-[13px] transition-[border-color,box-shadow,opacity,translate] duration-200 motion-reduce:transition-none ${
        dragged ? "border-dashed border-ink/30 bg-transparent opacity-40"
        : to ? "border-line bg-surface cursor-grab active:cursor-grabbing hover:-translate-y-px hover:border-ink/25 hover:shadow-[0_6px_18px_-8px_rgb(0_0_0/0.35)] motion-reduce:hover:translate-y-0"
        : "border-line/60 bg-surface/50"} ${moving.landed === r.seq ? "ring-2 ring-brand ring-offset-2 ring-offset-sunk" : ""}`}>
      <span aria-hidden title={to ? "Drag to move" : stays} className={`grid place-items-center w-6 self-stretch shrink-0 rounded-[6px] ${to ? "text-ink-3 group-hover/card:text-ink group-hover/card:bg-sunk" : "text-ink-3/60"}`}>
        <Icon name={to ? "grip" : "lock"} size={to ? 16 : 14} />
      </span>
      <span className="min-w-0 flex-1 grid gap-1">
        <span className={`line-clamp-2 leading-snug font-medium ${to ? "text-ink" : "text-ink-2"}`} title={r.title}>{r.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-[11.5px] text-ink-3">
          <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: r.hue }} /><span className="truncate">{r.field}</span></span>
          {to === "ai" && <AiCan />}
          {r.price !== null && <span className="font-semibold tabular-nums text-ink-2">{fmt(BigInt(r.price), r.currency)}</span>}
        </span>
      </span>
      {to ? <button type="button" onClick={() => moving.move(r.seq, to)} aria-label={`Move ${r.title} to ${to === "ai" ? "Pantara AI" : "the Market"}`} title={to === "ai" ? "Move to Pantara AI" : "Move to the Market"}
        className="tap-44 shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 transition-colors motion-reduce:transition-none hover:text-ink hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        {to === "ai" ? <><Mark size={12} />To Pantara AI</> : <>To Market<Icon name="arrow" size={13} /></>}
      </button> : <span className="sr-only">{stays}</span>}
    </div>
  );
}

/** One lane: what happens to its ticked jobs, a select-all in its head, each job its own tick, a long lane folded after six. */
function Lane({ id, title, sub, allName, chip, rows, off, setOff, disabled, onOpen, moving }: { id: string; title: string; sub: string; allName: string; chip: React.ReactNode; rows: Row[]; off: number[]; setOff: (f: (o: number[]) => number[]) => void; disabled: boolean; /** set where a map can open the brick */ onOpen?: (seq: number) => void; moving?: Moving }) {
  const [all, setAll] = useState(false);
  const [over, setOver] = useState(false);
  const takes = !!moving && moving.drag !== null && !rows.some((r) => r.seq === moving.drag);
  const pick = useRef<HTMLInputElement>(null);
  const seqs = rows.map((r) => r.seq);
  const on = rows.filter((r) => !off.includes(r.seq)).length;
  const every = on === rows.length, some = on > 0 && !every;
  useEffect(() => { if (pick.current) pick.current.indeterminate = some; }, [some]); // "some ticked" has no attribute, only this property
  const credits = rows.filter((r) => !off.includes(r.seq) && r.credits).reduce((t, r) => t + (r.credits ?? 0), 0);
  const total = credits ? `${credits} credits` : totalOf(rows, off);
  const shown = all || moving ? rows : rows.slice(0, FIRST); // while editing every brick shows, so a moved one is never folded away
  return (
    <fieldset className={`@container grid gap-2.5 content-start min-w-0 rounded-[16px] bg-sunk p-3 outline-2 outline-offset-2 transition-[outline-color] motion-reduce:transition-none ${over ? "outline-brand" : takes ? "outline-dashed outline-ink/25" : "outline-transparent"}`} aria-labelledby={`${id}-h`} aria-describedby={`${id}-s`} disabled={disabled}
      onDragOver={(e) => { if (!takes) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(e) => { setOver(false); if (!takes) return; e.preventDefault(); moving.move(moving.drag!, moving.side); }}>
      <div className="flex items-start gap-2.5">
        {chip}
        <div className="grid gap-0.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2"><h3 id={`${id}-h`} className="text-[13.5px] text-ink">{title}</h3><span className="text-[12px] text-ink-3 tabular-nums">{`${on} of ${rows.length}${total ? ` · ${total}` : ""}`}</span></div>
          <p id={`${id}-s`} className="text-[12px] text-ink-2">{sub}</p>
        </div>
        {!moving && <label className="tap-44 shrink-0 inline-flex items-center gap-1.5 h-8 max-md:h-11 min-h-11 px-2.5 rounded-full text-[12px] font-semibold text-ink-2 cursor-pointer transition-colors motion-reduce:transition-none hover:bg-surface hover:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
          <input ref={pick} type="checkbox" className="sr-only" aria-label={allName} checked={every} onChange={(e) => setOff((o) => (e.target.checked ? o.filter((s) => !seqs.includes(s)) : [...new Set([...o, ...seqs])]))} />
          <Box on={every} some={some} />All
        </label>}
      </div>
      {moving && (takes || !rows.length) && <p aria-hidden className={`grid place-items-center rounded-[12px] border-2 border-dashed px-3 py-4 text-center text-[12.5px] font-semibold transition-colors motion-reduce:transition-none ${over ? "border-brand bg-brand-soft text-brand-ink" : "border-line text-ink-3"}`}>{takes ? (moving.side === "ai" ? "Drop here: Pantara AI makes it" : "Drop here: it goes to the Market") : (moving.side === "ai" ? "Drag a card Pantara AI can do here" : "Drag a card here to post it to the Market")}</p>}
      <ul className="grid gap-1.5 w-full @xl:grid-cols-2 @4xl:grid-cols-3">{/* a fieldset sizes its children to their content: the list and each row span the lane */}
        {shown.map((r) => {
          const ticked = !off.includes(r.seq);
          if (moving) return <li key={r.seq} className="min-w-0"><Card r={r} moving={moving} /></li>;
          return (
            <li key={r.seq} className="min-w-0">
              {/* the tick selects, the brick's name opens it (client call 2026-12-07, 01:06:12) */}
              <div className={`flex w-full h-full max-md:min-h-11 items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-[13px] transition-colors motion-reduce:transition-none hover:border-ink/25 ${ticked ? "bg-surface border-line" : "bg-transparent border-dashed border-line"}`}>
                <label className="tap-44 shrink-0 -my-1.5 -ml-1.5 p-1.5 max-md:min-h-11 max-md:min-w-11 max-md:grid max-md:place-items-center cursor-pointer rounded-[6px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
                  <input type="checkbox" className="sr-only" aria-label={`Include ${r.title}`} checked={ticked} onChange={(e) => setOff((o) => (e.target.checked ? o.filter((s) => s !== r.seq) : [...o, r.seq]))} />
                  <Box on={ticked} />
                </label>
                {(() => { const words = (<>
                  <span className={`line-clamp-2 leading-snug ${ticked ? "text-ink font-medium" : "text-ink-3"}`} title={r.title}>{r.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-[11.5px] text-ink-3">
                    <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: r.hue }} /><span className="truncate">{r.field}</span></span>
                    {r.to === "ai" && <AiCan />}
                    {r.waits && <span title="Posted once the Pantara AI job it waits on is done" className={`inline-flex items-center h-[18px] px-1.5 rounded-full text-[11px] font-semibold ${ticked ? "bg-brand-soft text-brand-ink" : "border border-dashed border-line"}`}>Waits for Pantara AI</span>}
                  </span>
                  </>);
                  return onOpen ? <button type="button" onClick={() => onOpen(r.seq)} title="Open this brick" className="min-w-0 flex-1 max-md:min-h-11 grid gap-1 text-left rounded-[6px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{words}</button>
                    : <span className="min-w-0 flex-1 grid gap-1">{words}</span>; })()}
                {r.price !== null ? <span className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${ticked ? "text-ink" : "text-ink-3"}`}>{fmt(BigInt(r.price), r.currency)}</span> : r.credits ? <span className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${ticked ? "text-ink-2" : "text-ink-3"}`}>{r.credits} credits</span> : null}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > FIRST && !moving && <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="tap-44 justify-self-start min-h-11 md:min-h-0 text-[12px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2">{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </fieldset>
  );
}

const KIND_INK = { making: "text-brand-ink", made: "text-verified-deep", waiting: "text-delivered-deep", market: "text-ink-2", next: "text-ink-3" } as const;
/** After the run: every brick on its lane with one state word (design/35). A failure is said once, in Made for this project; here it is only "Stopped". */
/** The owner's own jobs (Checklist 23): only they can do them, so they are never posted. Each comes with what to have ready and the official
 *  page where it is done; the owner marks it done here. */
function Yours({ planId, bricks, canEdit }: { planId: string; bricks: Brick[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [says, setSays] = useState<string | null>(null);
  const done = (seq: number) => start(async () => { const o = await markYoursAction({ planId, seq, done: true }); if (o.ok) router.refresh(); else setSays(o.says); });
  return (
    <div className="grid gap-2.5 rounded-[16px] border border-line bg-sunk p-3.5">
      <div className="grid gap-0.5">
        <h3 className="text-[14px] font-semibold text-ink">Yours to do</h3>
        <p className="text-[12.5px] text-ink-2">Only you can do {bricks.length === 1 ? "this" : "these"}, so {bricks.length === 1 ? "it is" : "they are"} never posted. What to have ready, and where to do it:</p>
      </div>
      <ul className="grid gap-2">
        {bricks.map((b) => (
          <li key={b.seq} className="grid gap-1.5 rounded-[12px] bg-surface px-3 py-2.5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <b className="text-[13.5px] text-ink min-w-0">{b.title}</b>
              {canEdit && <button type="button" disabled={busy} onClick={() => done(b.seq)} className="shrink-0 h-8 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink hover:bg-sunk">Mark done</button>}
            </div>
            {b.yours!.ready.length > 0 && <ul className="list-disc pl-5 text-[12.5px] text-ink-2">{b.yours!.ready.map((r) => <li key={r}>{r}</li>)}</ul>}
            {b.yours!.links.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]">{b.yours!.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">{l.label}</a>)}</p>}
          </li>
        ))}
      </ul>
      {says && <p role="alert" className="text-[12.5px] text-disputed-deep">{says}</p>}
    </div>
  );
}

/** What runAiWorks says while its pieces are made, and what replaces it once they have landed (Checklist 34.4). */
/** runAiWorks's sentence ("Pantara AI is making 2 pieces: 40 credits used, 28,821 left."), wherever it sits in the run's line */
export const MAKING_SAYS = /Pantara AI is making [^.]*\./;
export const FINISHED_SAYS = "Pantara AI has finished: what it made is on each brick and under Made for this project.";
/** The run's line once the count of pieces being made changes: the last one landing turns its "is making" sentence into where the work
 *  is; what it said of the Market jobs and the saved changes stays. */
export function afterRun(was: number, making: number, says: { ok: boolean; text: string } | null): { ok: boolean; text: string } | null {
  return was > 0 && making === 0 && says?.ok && MAKING_SAYS.test(says.text) ? { ok: true, text: says.text.replace(MAKING_SAYS, FINISHED_SAYS) } : says;
}

/** Market jobs that wait on the owner's own job: in no lane to post until it is marked done (QA 2026-12-14 A review). */
export function AfterYours({ bricks }: { bricks: Brick[] }) {
  return (
    <div className="grid gap-2 rounded-[16px] border border-dashed border-line p-3.5">
      <div className="grid gap-0.5">
        <h3 className="text-[14px] font-semibold text-ink">Waits on your own job</h3>
        <p className="text-[12.5px] text-ink-2">Mark it done first, then {bricks.length === 1 ? "this job" : "these jobs"} can be posted.</p>
      </div>
      <ul className="grid gap-1.5">{bricks.map((b) => <li key={b.seq} className="rounded-[12px] bg-sunk px-3 py-2 text-[13.5px] text-ink">{b.title}</li>)}</ul>
    </div>
  );
}

function Ran({ id, bricks }: { id: string; bricks: Brick[] }) {
  const [all, setAll] = useState(false);
  const lanes = [
    { key: "ai", title: "Pantara AI makes these", chip: <Mark size={20} />, rows: bricks.filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview") },
    { key: "mk", title: "On the Market", chip: <Icon name="market" size={18} className="text-ink" />, rows: bricks.filter((b) => b.ai?.by !== "ai" && b.postedJobId) },
  ].filter((l) => l.rows.length > 0);
  return (
    <div className={`grid gap-3 ${lanes.length > 1 ? "md:grid-cols-2" : ""}`}>
      {lanes.map((l) => {
        const made = l.rows.filter((b) => brickState(b).kind === "made").length;
        return (
          <section key={l.key} aria-labelledby={`${id}-${l.key}`} className="rounded-[16px] bg-sunk p-3 grid gap-1.5 content-start min-w-0">
            <div className="flex items-baseline gap-2 px-1 pb-1.5">{l.chip}<h3 id={`${id}-${l.key}`} className="text-[15px] text-ink">{l.title}</h3><span className="text-[12px] text-ink-3 tabular-nums">{l.key === "ai" ? `${made} of ${l.rows.length} made` : l.rows.length}</span></div>
            <ul className="grid gap-1.5">
              {(all ? l.rows : l.rows.slice(0, FIRST)).map((b) => { const st = brickState(b); return (
                <li key={b.seq} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface px-3 py-2.5 min-h-[52px] text-[13px]">
                  <span className="min-w-0 flex-1 grid gap-0.5"><span className="line-clamp-2 leading-snug font-medium text-ink" title={b.title}>{b.title}</span><span className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-3 min-w-0"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: b.hue.solid }} /><span className="truncate">{b.fieldName}</span></span></span>
                  <span className="shrink-0 grid text-right">{l.key === "mk" && b.price !== null && <span className="font-semibold tabular-nums text-ink">{fmt(BigInt(b.price), b.currency)}</span>}<span className={`text-[12px] font-semibold ${KIND_INK[st.kind]}`}>{st.word}</span></span>
                </li>); })}
            </ul>
            {l.rows.length > FIRST && <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="tap-44 justify-self-start min-h-11 px-1 text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2">{all ? "Show fewer" : `Show all ${l.rows.length}`}</button>}
          </section>
        );
      })}
    </div>
  );
}

/** Where a brick may be moved: Pantara AI's go to the Market; a Market one to Pantara AI only where it can make the whole piece. */
export const moveTo = (b: Brick): Side | null => (b.ai?.by === "ai" ? (b.ai.work?.state === "running" || !b.price || BigInt(b.price) <= 0n ? null : "market") : b.ai?.can && b.ai.mode === "full" && !b.postedJobId ? "ai" : null);

export function RunProject({ planId, at, dues = {}, bricks: given, canEdit, openable = false, rooms, locks }: { /** the societies this company is in, for who gets a job */ rooms?: Room[]; /** why some bricks are locked and what opens them */ locks?: string | null; planId: string; /** the plan as the page drew it, for the sheet's edits */ at: string; dues?: Record<number, string>; bricks: Brick[]; canEdit: boolean; /** the page has the project map */ openable?: boolean }) {
  const openBrick = !openable ? undefined : (seq: number) => window.dispatchEvent(new CustomEvent(OPEN_BRICK, { detail: `${planId}:${seq}` }));
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [landed, setLanded] = useState<number | null>(null); // the card just moved, lit for a moment where it lands
  useEffect(() => { if (landed === null) return; const t = setTimeout(() => setLanded(null), 1600); return () => clearTimeout(t); }, [landed]);
  const [moved, setMoved] = useState<{ of: Brick[]; by: Record<number, Side> }>({ of: given, by: {} }); // shown at once, dropped when the refreshed bricks arrive
  const bricks = useMemo(() => (moved.of !== given ? given : given.map((b): Brick => { const by = moved.by[b.seq]; return by && b.ai ? { ...b, ai: { ...b.ai, by } } : b; })), [moved, given]);
  const run = runPlan(bricks);
  const [busy, start] = useTransition();
  const [off, setOff] = useState<number[]>([]); // the jobs left out; every job is in until unticked
  const [quotes, setQuotes] = useState<{ list: RunQuote[]; total: number; skipped: { seq: number; says: string }[]; later: number; post: number[]; hold: number[] } | null>(null);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const review = useRef<HTMLButtonElement>(null), opened = useRef(false);
  const [fail, setFail] = useState<string | null>(null);
  const making = run.running.length;
  // the run's "is making" line, once nothing is being made, says where the work is (live check 2026-12-17: it stayed after both landed)
  const [was, setWas] = useState(making);
  if (was !== making) {
    setWas(making);
    const next = afterRun(was, making, says);
    if (next !== says) setSays(next);
  }
  useEffect(() => {
    if (!making) return;
    const t = setTimeout(() => router.refresh(), POLL_MS); // the next read waits for this one to land: a slow page never cancels its own refresh
    return () => clearTimeout(t);
  }, [making, router, bricks]);
  useEffect(() => { // the sheet's dialog holds focus while open; closing returns it to the button
    if (quotes) opened.current = true;
    else if (opened.current) { opened.current = false; review.current?.focus(); }
  }, [quotes]);
  const keep = (bs: { seq: number }[]) => bs.map((b) => b.seq).filter((s) => !off.includes(s));
  const plan = { start: keep(run.start), post: keep(run.post), hold: keep(run.held) };
  const anything = plan.start.length + plan.post.length + plan.hold.length > 0;
  const ask = () => start(async () => {
    setSays(null);
    const q = plan.start.length ? await quoteRunAction({ planId, seqs: plan.start }) : { ok: true as const, quotes: [], total: 0, skipped: [], later: 0 };
    if (!q.ok) { setSays({ ok: false, text: q.says }); return; }
    setQuotes({ list: q.quotes, total: q.total, skipped: q.skipped, later: q.later, post: plan.post, hold: plan.hold });
  });
  const atNow = useRef(at); // a refused run that saved the shown dates moves the plan's version (QA 2026-12-12 F1)
  useEffect(() => { atNow.current = at; }, [at]);
  const go = (edits: SheetEdit[], when: HeldWhen, to: Route[], confirmed: boolean) => start(async () => {
    sayStarting(quotes!.list.map((q) => `${planId}:${q.seq}`)); // the bricks read as being made at once, before the write returns
    setFail(null); // the jobs held for Pantara AI are the server's to post once their piece is done (studio.postAfterAi): nothing waits on this page
    const o = await runWithEditsAction({ planId, at: atNow.current, edits, quoteIds: quotes!.list.map((q) => q.quoteId), post: quotes!.post, hold: quotes!.hold, heldWhen: when, routes: to, confirmed });
    if (!o.ok) { sayStarting([]); if ("at" in o && typeof o.at === "string") atNow.current = o.at; setFail(o.says); return; } // the sheet stays open with what was refused, nothing is lost
    setSays({ ok: true, text: o.says });
    setOff([]);
    setQuotes(null);
    router.refresh();
  });
  const latest = useRef({ can: false, ask: () => {} });
  useEffect(() => { latest.current = { can: canEdit && !busy && !quotes && anything, ask }; });
  useEffect(() => { const on = (e: Event) => { if (takeReview((e as CustomEvent<ReviewAsk>).detail, planId, latest.current.can)) latest.current.ask(); }; window.addEventListener(REVIEW_RUN, on); return () => window.removeEventListener(REVIEW_RUN, on); }, [planId]);
  const title = (seq: number) => bricks.find((b) => b.seq === seq)?.title ?? `Brick ${seq}`;
  const chained = chainDues(bricks, dues);
  const move = (seq: number, to: Side) => {
    setDrag(null);
    const b = bricks.find((x) => x.seq === seq);
    if (busy || !b || moveTo(b) !== to) return;
    setMoved((m) => ({ of: given, by: { ...(m.of === given ? m.by : {}), [seq]: to } })); setSays(null); setLanded(seq);
    const undo = (text: string) => { setMoved((m) => ({ ...m, by: Object.fromEntries(Object.entries(m.by).filter(([s]) => Number(s) !== seq)) })); setSays({ ok: false, text }); };
    start(async () => {
      const o = await setByAction({ planId, seq, by: to }).catch(() => ({ ok: false as const, says: "That move was not saved; try again." }));
      if (!o.ok) { undo(o.says); return; }
      router.refresh();
    });
  };
  const moving = (side: Side): Moving | undefined => (editing ? { side, drag, setDrag, move, landed } : undefined);
  const row = (b: Brick, waits = false): Row => ({ seq: b.seq, title: b.title, field: b.fieldName, hue: b.hue.solid, price: b.price, currency: b.currency, waits, to: moveTo(b) });
  const aiRows: Row[] = run.start.map((b) => ({ ...row(b), price: null, credits: b.ai?.credits ?? null })); // Pantara AI's are paid in credits, quoted at the review
  const marketRows: Row[] = [...run.post.map((b) => row(b)), ...run.held.map((b) => row(b, true))];
  const both = aiRows.length > 0 && marketRows.length > 0;
  const going = plan.post.length + plan.hold.length, cost = totalOf(marketRows, off);
  const summary = [plan.start.length ? `Pantara AI makes ${n(plan.start.length, "job")}` : "", going ? `${plan.start.length ? going : n(going, "job")} ${going === 1 ? "goes" : "go"} to the Market${cost ? ` (${cost})` : ""}` : ""].filter(Boolean).join(" · ") || "Nothing ticked yet";
  const posted = bricks.filter((b) => b.postedJobId).length, started = bricks.filter((b) => b.ai?.by === "ai" && b.ai.work).length;
  const ranSays = posted + started > 0 ? `${posted ? `Posted ${n(posted, "job")}` : ""}${posted && started ? " and started " : started ? "Started " : ""}${started ? started : ""}${started ? " with Pantara AI" : ""}` : "Nothing is ready to run.";
  const does = both || aiRows.length || marketRows.length || making ? null : ranSays;
  const can = !!quotes && quotes.list.length + quotes.post.length + quotes.hold.length > 0;
  const id = `run-${planId}`;
  const btn = "h-10 max-md:h-11 inline-flex items-center justify-center rounded-full font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  const dark = `btn-depth btn-dark px-5 bg-ink text-paper text-[14px] disabled:opacity-50 ${btn}`;

  return (
    <section id="run" aria-labelledby={`${id}-h`} className="@container scroll-mt-4 rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-4">
      <div className="flex items-start gap-3">
        <div className="grid gap-1 flex-1 min-w-0">
          <h2 id={`${id}-h`} className="text-[15px] text-ink">Run this project</h2>
          {does && <p className="text-[13px] text-ink-2">{does}</p>}
          {making > 0 && <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink"><Mark size={14} className="mark-think" />Pantara AI is making {n(making, "job")} now.</p>}
        </div>
        {canEdit && !quotes && (aiRows.length > 0 || marketRows.length > 0) && <button type="button" onClick={() => { setEditing((e) => !e); setDrag(null); }} className={`shrink-0 px-4 text-[13px] ${editing ? "btn-depth btn-dark bg-ink text-paper" : "border border-line bg-surface text-ink transition-colors motion-reduce:transition-none hover:border-ink/30"} ${btn}`}>{editing ? "Done" : "Edit"}</button>}
      </div>
      {canEdit && !quotes && (aiRows.length > 0 || marketRows.length > 0) && <>
        {editing && <p role="status" className="rounded-[12px] border border-line bg-sunk px-3 py-2 text-[12.5px] leading-relaxed text-ink-2">Hold a card by <Icon name="grip" size={14} className="inline align-[-2px] text-ink" /> and drag it to the other side, or press its button. Cards with <Icon name="lock" size={13} className="inline align-[-2px] text-ink" /> stay where they are.</p>}
        <div className={`grid gap-3 ${both || editing ? "@3xl:grid-cols-2" : ""}`}>
          {(aiRows.length > 0 || editing) && <Lane id={`ai-${planId}`} title="Pantara AI makes these" sub="Starts now, paid in credits" allName="Select all jobs Pantara AI makes" chip={<Mark size={32} />} rows={aiRows} off={off} setOff={setOff} disabled={busy} onOpen={openBrick} moving={moving("ai")} />}
          {(marketRows.length > 0 || editing) && <Lane id={`mk-${planId}`} title="To post on the Market" sub="People can take them once posted" allName="Select all jobs to post on the Market" chip={<span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] border border-line bg-surface text-ink"><Icon name="market" /></span>} rows={marketRows} off={off} setOff={setOff} disabled={busy} onOpen={openBrick} moving={moving("market")} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
          <p id={`${id}-sum`} className={`flex-1 min-w-[min(100%,14rem)] text-[13.5px] ${anything ? "font-medium text-ink" : "text-ink-3"}`}>{summary}</p>
          <button ref={review} type="button" disabled={busy || !anything} onClick={ask} aria-describedby={`${id}-sum`} className={`w-full @md:w-auto ${dark}`}>{busy ? "Checking…" : "Review and run"}</button>
        </div>
      </>}
      {quotes && <PostSheet open onClose={() => { if (!busy) { setQuotes(null); setFail(null); } }} market={[...quotes.post, ...quotes.hold].flatMap((seq): SheetRow[] => { const b = bricks.find((x) => x.seq === seq); return b ? [{ seq, title: b.title, field: b.fieldName, licence: b.licence, hue: b.hue.solid, price: b.price ?? "0", currency: b.currency, scope: b.scope, criteria: b.criteria, measures: b.measures ?? [], access: b.access ?? [], due: chained[seq]!, dueSet: !!dues[seq], waits: quotes.hold.includes(seq), stalled: quotes.hold.includes(seq) && stalledHeld(bricks, seq, quotes.list.map((q) => q.seq)) }] : []; })}
        unpriced={run.unpriced.map((b) => ({ seq: b.seq, title: b.title, field: b.fieldName, hue: b.hue.solid }))} ai={{ titles: quotes.list.map((q) => title(q.seq)), credits: quotes.total, model: quotes.list.find((q) => q.model)?.model }} rooms={rooms} busy={busy} says={fail} onConfirm={go} />}
      {run.yours.length > 0 && <Yours planId={planId} bricks={run.yours} canEdit={canEdit} />}
      {run.afterYours.length > 0 && <AfterYours bricks={run.afterYours} />}
      {!(aiRows.length || marketRows.length) && !quotes && bricks.length > 0 && <Ran id={id} bricks={bricks} />}
      {run.locked.length > 0 && <p className="text-[12.5px] text-ink-2"><Icon name="lock" size={13} className="inline align-[-2px] text-ink" /> {locks ?? `${n(run.locked.length, "job")} ${run.locked.length === 1 ? "is" : "are"} locked past your plan's limit.`} <a href="/premium" className="font-semibold text-ink underline underline-offset-2">See plans</a></p>}
      {run.unpriced.length > 0 && <p className="text-[12.5px] text-ink-2">{n(run.unpriced.length, "job")} still {run.unpriced.length === 1 ? "needs" : "need"} a price before {run.unpriced.length === 1 ? "it" : "they"} can be posted.</p>}
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[13px] ${says.ok ? "text-ink-2" : "text-disputed-deep"}`}>{says.text}</p>}
    </section>
  );
}
