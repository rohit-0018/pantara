"use client";
// The parts of an assistant turn and the states around it, shared by the Studio (StudioChat) and the project's Studio column (AskStudio),
// so the two chats draw a turn the same way (user 2026-11-26: the project's Studio does everything the main Studio does).
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { Icon } from "@/ui/icons";
import { MarkThinking } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { sourceWord } from "@/modules/assistant/ui/Thread";
import { ProposalCard, type CardState } from "./ProposalCard";
import { JobCards, PlanCards } from "./JobCards";
import { BoardPart } from "./board/BoardPart";
import { NextCard } from "./board/NextCard";
import { UndoButton } from "./board/UndoButton";
import { BoardSummary } from "./board/BoardSummary";
import { OpenProject } from "./board/DecompMap";
import { WorkPart } from "./WorkPart";
import { ChartPart } from "./board/ChartPart";
import { answerMessage, optionsOf, togglePick, ALL_OF_THESE, DONT_KNOW } from "../ask";
import { stepsOf, isPiece, workWords } from "./steps";

export type ChatTurn = { id: string; role: "member" | "assistant"; body: string; parts: Part[]; sources?: Source[]; live?: boolean };

const FOLD = 6; // blocks of a reply in view before "Show more"
export const CHIP = "rounded-full border border-ink/20 bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_1px_0_rgba(29,19,32,0.08)] transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-ink/45 hover:shadow-[0_6px_14px_-8px_rgba(29,19,32,0.4)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function Waiting({ status, secs }: { status: string | null; secs: number }) {
  const [at, setAt] = useState({ s: status, i: 0 }); // each new line starts on its own words, then rotates (client call 2026-11-13)
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setInterval(() => setAt((a) => ({ s: status, i: a.s === status ? a.i + 1 : 1 })), 2400); return () => clearInterval(t); }, [status]);
  const { words, task } = workWords(status);
  const word = words[(at.s === status ? at.i : 0) % words.length];
  return (
    <span role="status">
      <span className="sr-only">Working…</span>
      <MarkThinking size={28} task={task}><span aria-hidden className="inline-flex items-baseline gap-2"><span key={word} className="work-word">{word}…</span>{secs > 2 && <span className="font-mono text-[11.5px] font-normal text-ink-3 tabular-nums">{secs}s</span>}</span></MarkThinking>
    </span>
  );
}

export function Turn({ t, canvasPlanId, threadId, latest, proposals, onChip, busy, cutCost }: { cutCost?: number; t: ChatTurn; canvasPlanId?: string; threadId: string | null; /** the newest answer, nothing running */ latest: boolean; proposals: Record<string, CardState>; onChip: (c: string) => void; busy: boolean }) {
  return (
    <>
      {t.parts.map((x, i) => {
        // a reply's words in a bubble of their own, the member's mirrored (user 2026-11-25): the surface with a hairline, its corner by the Studio's mark
        if (x.type === "text") return x.text.trim() ? <div key={i} className="justify-self-start max-w-[92%] rounded-[20px] rounded-tl-[6px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3 text-[14.5px] leading-[1.6] text-ink break-words"><Steps text={x.text} lead={i === t.parts.findIndex((y) => y.type === "text")} /></div> : null;
        if (x.type === "tool") return <div key={i} className="grid gap-2"><Working line={x.line} sources={x.sources} />{x.jobs && x.jobs.length > 0 && <JobCards jobs={x.jobs} />}{x.plan && x.plan.length > 0 && <PlanCards rows={x.plan} />}</div>;
        if (x.type === "proposal") return <ProposalCard key={x.id} id={x.id} act={x.act} tier={x.tier} title={x.title} lines={x.lines} changes={x.changes} job={x.job} bricks={x.bricks} yes={x.yes} no={x.no} initial={proposals[x.id] ?? null} auto={latest && !!x.auto} cost={cutCost} />;
        if (x.type === "did" && x.proposalId) return null; // the card above says it
        if (x.type === "board" && x.compact && t.parts[i - 1]?.type === "did" && !(t.parts[i - 1] as Extract<Part, { type: "did" }>).proposalId) return null; // said in the receipt above
        if (x.type === "board") return <BoardPart key={i} part={x} canvasPlanId={canvasPlanId} threadId={threadId} />;
        if (x.type === "chart") return <ChartPart key={i} chart={x.chart} canvasPlanId={canvasPlanId} />;
        if (x.type === "work") return <WorkPart key={x.workId} workId={x.workId} />;
        if (x.type === "next") return <NextCard key={i} part={x} canvasPlanId={canvasPlanId} onSay={onChip} live={latest} />;
        if (x.type === "did") { const n = t.parts[i + 1]; return <Receipt key={i} x={x} board={n?.type === "board" && n.compact ? n.board : null} undo={x.undo ? <UndoButton id={x.undo} initial={proposals[x.undo] ?? null} /> : null} />; }
        if (x.type === "chips" && !t.live && busy) return null;
        return null;
      })}
    </>
  );
}

/** What an edit did, as one small card (user 2026-11-25: "this is messy"): a tick in a tile, the first sentence as its line (a long new order
 *  said as that, the numbers kept in the title), the plan's figures under it once (the board line that followed it folds in here), and the
 *  ways on as pills that never break: open the board, open the project, undo. */
function Receipt({ x, board, undo }: { x: Extract<Part, { type: "did" }>; board: Extract<Part, { type: "board" }>["board"] | null; undo: React.ReactNode }) {
  const said = x.says.replace(/the order is now #\d+(?:, #\d+){3,}/, "the jobs are in their new order");
  const cut = said.search(/[.!?]\s/);
  const head = cut > 0 ? said.slice(0, cut + 1) : said;
  // the plan's size and cost are said by the board line when it is here, so the sentence that repeats them goes
  const rest = (cut > 0 ? said.slice(cut + 2) : "").replace(board ? /\s*The plan is [^.]*\.\s*$/ : /$^/, "").trim();
  const pill = "inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-sunk text-[12px] font-semibold text-ink whitespace-nowrap transition-colors hover:bg-line";
  return (
    <div role="status" className="grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 max-w-[620px] rounded-[16px] bg-surface border border-line px-3.5 py-3">
      <span aria-hidden className={`grid place-items-center size-8 shrink-0 rounded-[10px] ${x.ok ? "bg-verified-room text-verified-deep" : "bg-disputed-room text-disputed-deep"}`}><Icon name={x.ok ? "check" : "x"} size={15} /></span>
      <span className="grid gap-0.5 min-w-0">
        <span className={`text-[13.5px] font-semibold leading-snug ${x.ok ? "text-ink" : "text-disputed-deep"}`} title={said !== x.says ? x.says : undefined}>{head}</span>
        {rest && <span className="text-[12.5px] leading-snug text-ink-2">{rest}</span>}
        {board && <BoardSummary board={board} compact />}
      </span>
      {(x.href || board || undo) && (
        <span className="col-start-2 sm:col-start-auto flex items-center gap-1.5 flex-wrap">
          {x.href && <Link href={x.href} className={pill}>Open it<Icon name="arrow" size={12} /></Link>}
          {board && <OpenProject planId={board.planId} small />}
          {undo}
        </span>
      )}
    </div>
  );
}

/** A long reply as its key line, the rest folded into steps that come in one after another when opened (client call 2026-11-07). */
function Steps({ text, lead }: { text: string; lead: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { lead: key, steps } = stepsOf(text);
  if (!steps.length) return <Prose text={text} lead={lead} fold={isPiece(text) ? undefined : FOLD} />;
  return (
    <div className="grid gap-2.5">
      <Prose text={key} lead={lead} />
      {open && <ol id={id} className="grid gap-2 border-l-2 border-line pl-3.5 text-[13.5px] text-ink-2">{steps.map((s, i) => <li key={i} className="step-in" style={{ "--delay": `${Math.min(i, 8) * 110}ms` } as React.CSSProperties}><Prose text={s} /></li>)}</ol>}
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="justify-self-start text-[12.5px] font-semibold text-ink underline underline-offset-2 hover:no-underline">{open ? "Show less" : `Show more · ${steps.length} step${steps.length === 1 ? "" : "s"}`}</button>
    </div>
  );
}

/** The questions as a panel, one at a time (client call 2026-11-07): ↑↓ and Enter or a number pick, ←→ move, Esc folds it; answers go as one message. */
export function AskChips({ ask, send }: { ask: Extract<Part, { type: "ask" }>; send: (m: string) => void }) {
  const qs = ask.questions;
  const [at, setAt] = useState(0);
  const [hi, setHi] = useState(0);
  const [shut, setShut] = useState(false);
  const [picked, setPicked] = useState<Record<number, string[]>>({});
  const [other, setOther] = useState<Record<number, string>>({});
  const list = useRef<HTMLUListElement>(null);
  const sendBtn = useRef<HTMLButtonElement>(null);
  const id = useId();
  const x = qs[at]!;
  const opts = optionsOf(x);
  const firstOwn = opts.findIndex((o) => o === ALL_OF_THESE || o === DONT_KNOW);
  const has = (p: Record<number, string[]>, o: Record<number, string>, k: number) => !!(p[k]?.length || o[k]?.trim());
  const done = qs.filter((_, k) => has(picked, other, k)).length;
  const ready = done >= 1; // a question left unanswered goes as skipped: the cut assumes it and says so (QA 2026-11-14)
  const finish = () => send(answerMessage(qs, picked, other));
  const go = (k: number) => { setAt(Math.max(0, Math.min(qs.length - 1, k))); setHi(0); };
  const onward = (p: Record<number, string[]>, o: Record<number, string>) => {
    const k = [...qs.keys()].find((j) => j > at && !has(p, o, j)) ?? [...qs.keys()].find((j) => !has(p, o, j));
    if (k === undefined) requestAnimationFrame(() => sendBtn.current?.focus()); else go(k);
  };
  const choose = (o: string) => {
    const p = { ...picked, [at]: togglePick(picked[at] ?? [], o, x.multi) };
    setPicked(p);
    if (x.multi) return;
    const t = { ...other, [at]: "" }; setOther(t); // one answer: a pick replaces what was typed
    onward(p, t);
  };
  const type = (v: string) => { setOther((o) => ({ ...o, [at]: v })); if (!x.multi && v.trim()) setPicked((p) => ({ ...p, [at]: [] })); };
  useEffect(() => { if (!shut) list.current?.focus({ preventScroll: true }); }, [at, shut]);
  const onKey = (e: React.KeyboardEvent) => {
    const n = Number(e.key);
    if (e.key === "ArrowDown") setHi((i) => (i + 1) % opts.length);
    else if (e.key === "ArrowUp") setHi((i) => (i <= 0 ? opts.length - 1 : i - 1));
    else if (e.key === "Home") setHi(0);
    else if (e.key === "End") setHi(opts.length - 1);
    else if (e.key === "ArrowRight" && at < qs.length - 1) go(at + 1);
    else if (e.key === "ArrowLeft" && at > 0) go(at - 1);
    else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ready) finish();
    else if (e.key === "Enter" || e.key === " ") choose(opts[hi]!);
    else if (n >= 1 && n <= Math.min(9, opts.length)) { setHi(n - 1); choose(opts[n - 1]!); }
    else if (e.key === "Escape") { setShut(true); document.getElementById("studio-box")?.focus(); }
    else return;
    e.preventDefault();
  };
  if (shut) return (
    <div className="flex gap-3 flex-wrap items-center justify-center">
      <button type="button" onClick={() => setShut(false)} className={CHIP}>Answer {qs.length === 1 ? "the question" : `the questions · ${qs.length - done} left`}</button>
      <button type="button" onClick={() => send(ask.skip)} className="text-[12.5px] text-ink-3 underline hover:text-ink">{ask.skip}</button>
    </div>
  );
  return (
    <section aria-label="Questions before the cut" className="ask-panel justify-self-center w-full max-w-[640px] rounded-[22px] border border-line bg-paper shadow-[0_18px_50px_-20px_rgba(29,19,32,0.45)] p-4 md:p-5 grid gap-3">
      <header className="grid gap-1">
        {qs.length > 1 && <span className="text-[12.5px] font-semibold text-ink-3 tabular-nums">Question {at + 1} of {qs.length}</span>}
        <h2 id={`${id}-q`} className="text-[16px] font-semibold text-ink leading-snug">{x.q}{x.multi && <span className="font-normal text-ink-3"> (pick any)</span>}</h2>
      </header>
      <ul key={at} ref={list} role="listbox" tabIndex={0} aria-labelledby={`${id}-q`} aria-multiselectable={x.multi || undefined} aria-activedescendant={`${id}-${at}-${hi}`} onKeyDown={onKey}
        className="grid gap-1 max-h-[min(46dvh,420px)] overflow-y-auto overscroll-contain rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-ink/30 p-0.5">
        {opts.map((o, i) => {
          const on = !!picked[at]?.includes(o);
          const mine = o === ALL_OF_THESE || o === DONT_KNOW;
          return (
            <li key={o} id={`${id}-${at}-${i}`} role="option" aria-selected={on} onClick={() => { setHi(i); choose(o); }} onMouseEnter={() => setHi(i)} style={{ animationDelay: `${i * 40}ms` }}
              className={`ask-opt cursor-pointer select-none min-h-12 rounded-[14px] border px-3.5 py-2.5 flex items-center gap-3 text-[14.5px] ${i === firstOwn && i > 0 ? "mt-1.5" : ""} ${on ? "border-brand bg-brand-soft text-ink font-semibold" : i === hi ? "border-ink/25 bg-sunk text-ink" : "border-transparent text-ink-2"}`}>
              <span aria-hidden className={`shrink-0 w-6 h-6 grid place-items-center text-[12px] font-mono ${x.multi ? "rounded-[7px]" : "rounded-full"} ${on ? "bg-brand text-paper" : "bg-sunk text-ink-3 border border-line"}`}>{on ? <span className="ask-tick font-bold">✓</span> : i < 9 ? i + 1 : ""}</span>
              <span className={`min-w-0 break-words ${mine && !on ? "text-ink-3" : ""}`}>{o}</span>
            </li>
          );
        })}
      </ul>
      <label className={`flex items-center gap-2 rounded-[14px] border border-dashed px-3.5 min-h-12 text-[14px] ${other[at]?.trim() ? "border-brand bg-brand-soft" : "border-brand/60"} focus-within:border-solid focus-within:border-brand`}>
        <span aria-hidden className="text-ink-3">✎</span>
        <input key={at} value={other[at] ?? ""} onChange={(e) => type(e.target.value)} maxLength={1000} placeholder="Something else? Type it" aria-label={`Your own answer: ${x.q}`} style={{ outline: "none" }} className="flex-1 min-w-0 bg-transparent text-ink placeholder:text-ink-3"
          onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); list.current?.focus(); } else if (e.key === "Enter" && !e.nativeEvent.isComposing && other[at]?.trim()) { e.preventDefault(); if (ready && at === qs.length - 1) finish(); else onward(picked, other); } }} />
      </label>
      <div className="flex gap-3 flex-wrap items-center">
        {qs.length > 1 && (
          <span className="inline-flex items-center gap-2 text-[12px] text-ink-3 tabular-nums" aria-live="polite">
            <span aria-hidden className="w-16 h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full w-full origin-left rounded-full bg-brand transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${done / qs.length})` }} /></span>
            {done} of {qs.length} answered
          </span>
        )}
        <button type="button" onClick={() => send(ask.skip)} className="text-[12.5px] text-ink-3 underline hover:text-ink">{ask.skip}</button>
        <span className="ml-auto flex gap-2">
          {at > 0 && <button type="button" onClick={() => go(at - 1)} className="btn-depth tap-44 rounded-full border border-line px-3.5 py-1.5 text-[12.5px] hover:bg-sunk">Back</button>}
          {at < qs.length - 1 && <button type="button" onClick={() => go(at + 1)} className="btn-depth tap-44 rounded-full border border-line px-3.5 py-1.5 text-[12.5px] hover:bg-sunk">Next</button>}
          <button ref={sendBtn} key={ready ? "ready" : "not"} type="button" disabled={!ready} onClick={finish} className={`tap-44 rounded-full bg-ink text-paper px-4 py-1.5 text-[13px] font-semibold disabled:opacity-40 ${ready ? "ready-pop" : ""}`}>Send answers</button>
        </span>
      </div>
    </section>
  );
}

/** The replies a turn offers, as the questions panel draws its options (user 2026-11-26: "big interactive reply"; the dashed chips were too
 *  small to read as the answer): a row each that sends it as said, a pencil that puts it in the box to change first, and a line for your
 *  own. 1 to 4 pick from the keyboard. */
export function ReplyPicker({ items, send, edit, disabled }: { items: string[]; send: (m: string) => void; edit: (m: string) => void; disabled?: boolean }) {
  const [own, setOwn] = useState("");
  const id = useId();
  const onKey = (e: React.KeyboardEvent) => {
    const n = Number(e.key);
    if ((e.target as HTMLElement).tagName === "INPUT" || !(n >= 1 && n <= items.length)) return;
    e.preventDefault(); send(items[n - 1]!);
  };
  return (
    <section aria-labelledby={`${id}-h`} onKeyDown={onKey} className="ask-panel justify-self-center w-full max-w-[640px] rounded-[22px] border border-line bg-paper shadow-[0_18px_50px_-20px_rgba(29,19,32,0.45)] p-4 md:p-5 grid gap-3">
      <h2 id={`${id}-h`} className="text-[16px] font-semibold text-ink leading-snug">Pick a reply</h2>
      <ul className="grid gap-1" aria-label="Pick and edit">
        {items.map((o, i) => (
          <li key={o} className="ask-opt group/rep flex items-stretch rounded-[14px] border border-transparent hover:border-ink/25 hover:bg-sunk focus-within:border-ink/25 focus-within:bg-sunk" style={{ animationDelay: `${i * 40}ms` }}>
            <button type="button" disabled={disabled} onClick={() => send(o)} className="flex-1 min-w-0 min-h-12 flex items-center gap-3 px-3.5 py-2.5 text-left text-[14.5px] text-ink outline-none disabled:opacity-50">
              <span aria-hidden className="shrink-0 w-6 h-6 grid place-items-center rounded-full bg-sunk text-ink-3 border border-line text-[12px] tabular-nums transition-colors group-hover/rep:bg-brand group-hover/rep:text-[#1b1420] group-hover/rep:border-brand">{i + 1}</span>
              <span className="min-w-0 break-words">{o}</span>
            </button>
            <button type="button" disabled={disabled} onClick={() => edit(o)} aria-label={`Fill the reply box: ${o}`} title="Change it before sending"
              className="shrink-0 self-center mr-1.5 size-9 grid place-items-center rounded-full text-ink-3 hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50">
              <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); if (own.trim()) send(own.trim()); }}
        className={`flex items-center gap-2 rounded-[14px] border border-dashed pl-3.5 pr-1.5 min-h-12 text-[14px] ${own.trim() ? "border-brand bg-brand-soft" : "border-brand/60"} focus-within:border-solid focus-within:border-brand`}>
        <span aria-hidden className="text-ink-3">✎</span>
        <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={1000} placeholder="Something else? Type it" aria-label="Your own reply" style={{ outline: "none" }} className="flex-1 min-w-0 bg-transparent text-ink placeholder:text-ink-3" />
        {own.trim() && <button type="submit" disabled={disabled} className="shrink-0 rounded-full bg-ink text-paper px-3.5 h-9 text-[13px] font-semibold disabled:opacity-50">Send</button>}
      </form>
    </section>
  );
}

function Working({ line, sources }: { line: string; sources: Source[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-1.5">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={!sources.length}
        className="justify-self-start inline-flex items-center gap-2 text-[12.5px] text-ink-3 hover:text-ink disabled:hover:text-ink-3">
        {line}{sources.length > 0 && <span aria-hidden>{open ? "▾" : "▸"}</span>}
      </button>
      {open && <div className="flex gap-1.5 flex-wrap pl-3.5">{sources.slice(0, 12).map((s, i) => {
        const chip = "btn-depth rounded-full bg-surface border border-line px-2.5 py-0.5 text-[11.5px] hover:bg-sunk";
        // a web source opens in its own tab, the conversation stays (client call 2026-11-24, 46:10)
        return /^https?:\/\//i.test(s.href)
          ? <a key={`${s.id}-${i}`} href={s.href} target="_blank" rel="noopener noreferrer" className={chip}>{sourceWord(s.table)} · {s.label}<span className="sr-only"> (opens in a new tab)</span></a>
          : /^\/(?![/\\])/.test(s.href) ? <Link key={`${s.id}-${i}`} href={s.href} className={chip}>{sourceWord(s.table)} · {s.label}</Link>
          : <span key={`${s.id}-${i}`} className={chip}>{sourceWord(s.table)} · {s.label}</span>;
      })}{sources.length > 12 && <span className="text-[11.5px] text-ink-3 self-center">+{sources.length - 12} more</span>}</div>}
    </div>
  );
}
