"use client";
// The parts of an assistant turn and the states around it, shared by the Studio (StudioChat) and the project's Studio column (AskStudio),
// so the two chats draw a turn the same way (user 2026-11-26: the project's Studio does everything the main Studio does).
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { toneOf } from "./highlight";
import { track } from "@/ui/track";
import Link from "next/link";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { isOfficial, officialFirst } from "@/core/official";
import { Icon } from "@/ui/icons";
import { Mark, MarkThinking } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { sourceWord } from "@/modules/assistant/ui/Thread";
import { ProposalCard, SAID_YES, type CardState } from "./ProposalCard";
import { JobCards, PlanCards } from "./JobCards";
import { BoardPart } from "./board/BoardPart";
import { NextCard } from "./board/NextCard";
import { UndoButton } from "./board/UndoButton";
import { BoardSummary } from "./board/BoardSummary";
import { OpenProject } from "./board/DecompMap";
import { WorkPart } from "./WorkPart";
import { WorkGroup } from "./WorkGroup";
import { REPLY_EVENT, type ReplyTo } from "./reply";
import { ChartPart } from "./board/ChartPart";
import "./turn.css";
import { answerMessage, optionsOf, ALL_OF_THESE, DONT_KNOW } from "../ask";
import { workWords } from "./steps";
import { START, doneOf, dropWalk, goTo, keepWalk, nextOpen, onwardFrom, pickIn, typeIn, walkKey, walkOf, type Walk } from "./askWalk";
import { MailCard } from "@/modules/connectors/ui/MailCard";
import { ChatCard } from "@/modules/connectors/ui/ChatCard";
import { PostCard } from "@/modules/connectors/ui/PostCard";
import { AllowCard } from "@/modules/connectors/ui/AllowCard";
import { useSentHere } from "@/modules/connectors/ui/mailDraft";
import { afterSend } from "@/modules/connectors/words";
import "./answer.css";

export type ChatTurn = { id: string; role: "member" | "assistant"; body: string; parts: Part[]; sources?: Source[]; live?: boolean; /** other versions of this message (design/31 G9) */ versions?: { at: number; of: number; ids: (string | null)[] };
  /** how a reply streamed here ended early, said once under it (Kirill 2026-12-08): Stop pressed; the stream dropped after the server took the
   *  message ("lost"); or it never reached the server ("unsent") */ end?: "stopped" | "lost" | "unsent" };

/** ‹ 2 / 3 › under a message with other versions (design/31 G9, branching as in Claude): each arrow puts that version back in place. */
export function Versions({ v, disabled, onGo }: { v: NonNullable<ChatTurn["versions"]>; disabled: boolean; onGo: (branchId: string) => void }) {
  const go = (i: number) => { const id = v.ids[i]; if (id) onGo(id); };
  const arrow = "grid place-items-center size-6 rounded-full text-[13px] text-ink-3 hover:bg-sunk hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <span role="group" aria-label="Versions of this message" className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 tabular-nums">
      <button type="button" aria-label="Previous version" disabled={disabled || v.at === 0} onClick={() => go(v.at - 1)} className={arrow}>‹</button>
      <span aria-live="polite">{v.at + 1} / {v.of}</span>
      <button type="button" aria-label="Next version" disabled={disabled || v.at === v.of - 1} onClick={() => go(v.at + 1)} className={arrow}>›</button>
    </span>
  );
}

/** A reply's bubble, the surface with a hairline and its corner by the Studio's mark: words, a search's finds, a made picture or file (2026-11-28). */
const BUBBLE = "justify-self-start max-w-[92%] rounded-[20px] rounded-tl-[6px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]";
export const CHIP = "rounded-full border border-ink/20 bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_1px_0_rgba(29,19,32,0.08)] transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-ink/45 hover:shadow-[0_6px_14px_-8px_rgba(29,19,32,0.4)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/** The Studio working on a reply. `stage`: nothing of the reply is drawn yet, so it waits in the middle of the empty space with its bold line
 *  (client call 2026-11-26, 17:24 to 17:32, 26:17); once words are there it is the one compact line under them. */
export function Waiting({ status, secs }: { status: string | null; secs: number }) {
  const [at, setAt] = useState({ s: status, i: 0 }); // each new line starts on its own words, then rotates (client call 2026-11-13)
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setInterval(() => setAt((a) => ({ s: status, i: a.s === status ? a.i + 1 : 1 })), 2400); return () => clearInterval(t); }, [status]);
  const { words, task } = workWords(status);
  const word = words[(at.s === status ? at.i : 0) % words.length];
  const secsNote = secs > 2 && <span className="text-[12px] font-medium text-ink-3 tabular-nums">{secs}s</span>;
  return (
    <span role="status">
      <span className="sr-only">Working…</span>
      <MarkThinking size={28} task={task}><span aria-hidden className="inline-flex items-baseline gap-2"><span key={word} className="work-word font-bold">{word}…</span>{secsNote}</span></MarkThinking>
    </span>
  );
}

/** A template the Studio offered (design/32): its own researched questions, the same panel as the Templates window, or build from scratch. */
export const FROM_SCRATCH = "Build mine from scratch";
function TemplateOffer({ x, live, onTemplate, onChip }: { x: Extract<Part, { type: "template" }>; live: boolean; onTemplate?: (label: string) => void; onChip: (c: string) => void }) {
  return (
    <section aria-label={`Template: ${x.title}`} className="justify-self-start w-full max-w-[520px] rounded-[18px] bg-surface shadow-[inset_0_0_0_1.5px_var(--color-line)] p-4 grid gap-3">
      <div className="grid gap-1">
        <span className="text-[12px] font-semibold text-brand-ink">A template fits, its research done</span>
        <h3 className="font-display font-[800] text-[18px] leading-tight tracking-[-0.02em] text-ink">{x.title}</h3>
        <p className="text-[13px] text-ink-2">{x.jobs} jobs{x.questions > 0 ? ` · ${x.questions} quick question${x.questions === 1 ? "" : "s"} fit it to you, then it opens as a project` : " · it opens as a project"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!live || !onTemplate} onClick={() => onTemplate?.(x.label)} className="btn-depth btn-dark h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold disabled:opacity-50">{x.questions > 0 ? "Answer its questions" : "Use this template"}</button>
        <button type="button" disabled={!live} onClick={() => onChip(FROM_SCRATCH)} className={`${CHIP} h-10 disabled:opacity-50`}>{FROM_SCRATCH}</button>
      </div>
    </section>
  );
}

/** The pieces a turn made, once each, in order. */
export const workIds = (parts: Part[]): string[] => [...new Set(parts.flatMap((x) => (x.type === "work" ? [x.workId] : [])))];

export function Turn({ t, canvasPlanId, threadId, latest, proposals, onChip, onTemplate, busy, cutCost }: { cutCost?: number; t: ChatTurn; canvasPlanId?: string; threadId: string | null; /** the newest answer, nothing running */ latest: boolean; proposals: Record<string, CardState>; onChip: (c: string) => void; /** a template offered here: open its questions */ onTemplate?: (label: string) => void; busy: boolean }) {
  const sentHere = useSentHere(t.parts.flatMap((x) => (x.type === "mail" ? [x.id] : [])));
  const mailSent = sentHere || t.parts.some((x) => x.type === "mail" && x.sent);
  const trail = t.parts.filter((x): x is Extract<Part, { type: "tool" }> => x.type === "tool" && !x.jobs?.length && !x.plan?.length);
  const firstTrail = t.parts.findIndex((x) => x.type === "tool" && !x.jobs?.length && !x.plan?.length);
  const batch = t.parts.filter((x): x is Extract<Part, { type: "proposal" }> => x.type === "proposal" && x.act === "studio.runAiWork");
  return (
    <>
      {t.parts.map((x, i) => {
        // what the Studio looked at, folded to one quiet line where the first of it was (owner 2026-11-28: "unclear what we see")
        if (x.type === "tool" && !x.jobs?.length && !x.plan?.length) return i === firstTrail ? <ToolTrail key={i} parts={trail} /> : null;
        // two or more of Pantara AI's jobs to make: one card with a line each and Make all (owner 2026-11-28)
        if (x.type === "proposal" && x.act === "studio.runAiWork" && batch.length > 1) return x.id === batch[0]!.id ? <AiBatch key={x.id} cards={batch} proposals={proposals} live={latest} /> : null;
        // a reply's words on the surface with a hairline, so whose words are whose shows at a glance (owner 2026-12-05)
        if (x.type === "text") return x.text.trim() ? <div key={i} className="answer justify-self-start max-w-[92%] rounded-[20px] rounded-tl-[6px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3"><Steps text={afterSend(x.text, mailSent)} lead={i === t.parts.findIndex((y) => y.type === "text")} /></div> : null;
        if (x.type === "tool") return <div key={i} className="grid gap-2"><Working line={x.line} sources={x.sources} />{x.jobs && x.jobs.length > 0 && <JobCards jobs={x.jobs} />}{x.plan && x.plan.length > 0 && <PlanCards rows={x.plan} />}</div>;
        if (x.type === "proposal") return <ProposalCard key={x.id} id={x.id} planId={x.planId} act={x.act} tier={x.tier} versions={x.versions} title={x.title} lines={x.lines} changes={x.changes} job={x.job} bricks={x.bricks} yes={x.yes} no={x.no} initial={proposals[x.id] ?? null} auto={latest && !!x.auto} cost={cutCost} />;
        if (x.type === "did" && x.proposalId) return null; // the card above says it
        if (x.type === "board" && x.compact && t.parts[i - 1]?.type === "did" && !(t.parts[i - 1] as Extract<Part, { type: "did" }>).proposalId) return null; // said in the receipt above
        if (x.type === "board") return <BoardPart key={i} part={x} canvasPlanId={canvasPlanId} threadId={threadId} />;
        if (x.type === "chart") return <ChartPart key={i} chart={x.chart} canvasPlanId={canvasPlanId} />;
        // two or more pieces are one card, a row each; the live line says how far they are
        if (x.type === "work") {
          const ids = workIds(t.parts);
          if (ids.length < 2) return <WorkPart key={x.workId} workId={x.workId} />;
          return x.workId === ids[0] ? <WorkGroup key={x.workId} ids={ids} /> : null;
        }
        if (x.type === "elsewhere") return <NewProjectPill key={i} ask={x.ask} />;
        if (x.type === "image") return <MadeImage key={x.fileId} fileId={x.fileId} name={x.name} />;
        if (x.type === "file") return <MadeFile key={x.fileId} fileId={x.fileId} name={x.name} bytes={x.bytes} />;
        // the workspace's commands one after another, drawn as one terminal (design/31 G11; Jamie, 2026-12-01)
        if (x.type === "terminal") return t.parts[i - 1]?.type === "terminal" ? null : <Terminal key={i} runs={runOf(t.parts, i)} />;
        if (x.type === "preview") return <PreviewLink key={i} url={x.url} port={x.port} />;
        if (x.type === "mail") return <MailCard key={i} m={x} />;
        if (x.type === "chat") return <ChatCard key={x.id} m={x} />;
        if (x.type === "post") return <PostCard key={x.id} m={x} />;
        if (x.type === "allow") return <AllowCard key={x.id} m={x} threadId={threadId} live={latest} />;
        if (x.type === "results") return <ResultCards key={i} part={x} />;
        if (x.type === "template") return <TemplateOffer key={i} x={x} live={latest} onTemplate={onTemplate} onChip={onChip} />;
        if (x.type === "next") return <NextCard key={i} part={x} canvasPlanId={canvasPlanId} onSay={onChip} live={latest} />;
        if (modelOnly(x)) return null; // a refusal meant for the model, never shown (see modelOnly)
        if (x.type === "did" && x.act === "studio_makePiece" && batch.length > 1 && /price in credits comes next/.test(x.says)) return null; // the batch card shows the price
        if (x.type === "did") { const n = t.parts[i + 1]; return <Receipt key={i} x={x} board={n?.type === "board" && n.compact ? n.board : null} undo={x.undo ? <UndoButton id={x.undo} initial={proposals[x.undo] ?? null} /> : null} />; }
        if (x.type === "chips" && !t.live && busy) return null;
        return null;
      })}
      {t.role === "assistant" && <SourceStrip sources={t.parts.flatMap((x) => (x.type === "tool" ? x.sources : []))} />}
      {t.role === "assistant" && !t.live && (() => { const words = t.parts.map((x) => x.type === "text" ? x.text : "").filter(Boolean).join("\n\n"); return words.trim() && <div className="flex items-center justify-self-start -mt-1.5 -ml-1"><CopyReply text={words} /><ReplyButton who="Studio" text={words} /></div>; })()}
    </>
  );
}

/** A picture the Studio's code drew (design/31 G1), served to this person only from /f; opens full size in a new tab. */
/** A made picture or file's two ways on, as small pills (2026-11-28: the reply's bubble, "25 is also bad, fix it"). */
const PILL = "inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors hover:bg-sunk motion-reduce:transition-none";
const DOWN = <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>;

function MadeImage({ fileId, name }: { fileId: string; name: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <figure className={`${BUBBLE} p-2 grid gap-2 w-fit`}>
      <a href={`/f/${fileId}`} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-[14px] bg-sunk">
        {broken
          ? <span className="grid place-items-center gap-1.5 w-[280px] max-w-full h-[180px] text-ink-3"><Icon name="doc" size={22} /><span className="text-[12.5px]">The picture did not load</span></span>
          // eslint-disable-next-line @next/next/no-img-element -- the person's own stored picture, gated by /f
          : <img src={`/f/${fileId}`} alt={name} loading="lazy" onError={() => setBroken(true)} className="block max-h-[480px] w-auto max-w-full" />}
      </a>
      <figcaption className="flex items-center justify-between gap-3 px-1.5 pb-0.5">
        <span className="min-w-0 truncate text-[13px] font-semibold text-ink">{name}</span>
        <span className="flex shrink-0 gap-1.5">
          <a href={`/f/${fileId}`} target="_blank" rel="noopener noreferrer" className={PILL}>Open</a>
          <a href={`/f/${fileId}`} download={name} onClick={() => track("studio.download", { ext: name.split(".").pop() ?? "" })} className={PILL}>{DOWN}Download</a>
        </span>
      </figcaption>
    </figure>
  );
}

const size = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** A file the Studio's code wrote (a spreadsheet, a CSV, a document), downloaded from /f under the name it was given. */
function MadeFile({ fileId, name, bytes }: { fileId: string; name: string; bytes: number }) {
  const ext = name.includes(".") ? name.split(".").pop()!.toUpperCase().slice(0, 4) : "FILE";
  return (
    <div className={`${BUBBLE} flex items-center gap-3 px-3 py-3 w-fit min-w-[260px]`}>
      <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-sunk text-[10.5px] font-bold tracking-[0.04em] text-ink-2">{ext}</span>
      <span className="grid min-w-0 flex-1"><span className="truncate text-[13.5px] font-semibold text-ink">{name}</span><span className="text-[12px] text-ink-3">{size(bytes)}</span></span>
      <a href={`/f/${fileId}`} download={name} className={PILL}>{DOWN}Download</a>
    </div>
  );
}

type Run = Extract<Part, { type: "terminal" }>;
/** The terminal parts that follow one another from `i`. */
function runOf(parts: Part[], i: number): Run[] {
  const out: Run[] = [];
  for (let j = i; j < parts.length && parts[j]!.type === "terminal"; j++) out.push(parts[j] as Run);
  return out;
}

/** What the code workspace ran: one calm line, the commands and output a click away (owner 2026-12-03: "why are the terminal commands showing up in the chat?"). */
export function Terminal({ runs }: { runs: Run[] }) {
  const running = runs.some((r) => r.exitCode === null);
  const failed = runs.filter((r) => r.exitCode !== null && r.exitCode !== 0).length;
  const n = `${runs.length} step${runs.length === 1 ? "" : "s"}`;
  return (
    <div className="grid gap-1.5 justify-self-stretch max-w-[92%]">
      <details className="group overflow-hidden rounded-[14px] bg-[#14161a] text-[#d7dae0] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
        <summary className="tap-44 flex min-h-11 cursor-pointer select-none list-none items-center gap-2 px-3 py-2 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white [&::-webkit-details-marker]:hidden">
          <span>{running ? "Building in the workspace…" : failed ? "Worked in the workspace" : "Built and checked in the workspace"} · {n}</span>
          <span className="ml-auto text-[12px] text-[#8b919c] underline-offset-2 group-hover:underline"><span className="group-open:hidden">Show the steps</span><span className="hidden group-open:inline">Hide the steps</span></span>
        </summary>
        <div className="grid gap-2 border-t border-white/5 px-3 py-2.5 font-mono text-[12px] leading-[1.5] max-h-[420px] overflow-auto">
          {runs.map((r, k) => {
            const lines = r.out.split("\n");
            const bad = r.exitCode !== null && r.exitCode !== 0;
            return (
              <div key={k} className="grid gap-0.5">
                <div className="whitespace-pre-wrap break-all"><span className="text-[#3ddc84] select-none">$ </span>{r.cmd}</div>
                {r.out.trim() && (lines.length > 12
                  ? <details><summary className="cursor-pointer text-[#8b919c] select-none">{lines.length} lines of output</summary><pre className="whitespace-pre-wrap break-all text-[#b9bec7]">{r.out}</pre></details>
                  : <pre className="whitespace-pre-wrap break-all text-[#b9bec7]">{r.out}</pre>)}
                {bad && <div className="text-[#ff7b72]">exit {r.exitCode}</div>}
                {r.exitCode === null && <div className="text-[#8b919c]">running</div>}
              </div>
            );
          })}
        </div>
      </details>
      {failed > 0 && <p role="status" className="px-1 text-[12.5px] text-disputed-deep">{failed === 1 ? "One step did not work" : `${failed} steps did not work`}</p>}
    </div>
  );
}

/** The running app's link. It answers while the workspace is awake and wakes it when opened (E2B auto-resume). */
function PreviewLink({ url, port }: { url: string; port: number }) {
  const host = (() => { try { return new URL(url).host; } catch { return url; } })();
  return (
    <div className={`${BUBBLE} flex items-center gap-3 px-3 py-3 w-fit min-w-[260px] max-w-[92%]`}>
      <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-sunk text-[15px]">▶</span>
      <span className="grid min-w-0 flex-1"><span className="text-[13.5px] font-semibold text-ink">Your app is running</span><span className="truncate text-[12px] text-ink-3" title={host}>Port {port} · {host}</span></span>
      <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => track("studio.preview_open", { port })} className={PILL}>Open it</a>
    </div>
  );
}

/** The box on a new conversation, filled with the member's own ask, never sent by itself (call 2026-12-07). */
export const newProjectHref = (ask: string) => `/studio?new=1&ask=${encodeURIComponent(ask.slice(0, 500))}`;
export function NewProjectPill({ ask }: { ask: string }) {
  return <Link href={newProjectHref(ask)} className="tap-44 justify-self-start inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Start a new project with this <Icon name="arrow" size={13} /></Link>;
}

/** Reply to a message: the words chosen in it, or all of it, go above the box (user 2026-12-08). */
export function ReplyButton({ who, text, className = "copy-btn" }: { who: ReplyTo["who"]; text: string; className?: string }) {
  const at = useRef<HTMLButtonElement>(null);
  const reply = () => {
    const sel = window.getSelection();
    const own = at.current?.closest("li");
    const picked = sel && !sel.isCollapsed && own?.contains(sel.anchorNode) && own.contains(sel.focusNode) ? sel.toString().trim() : "";
    track("studio.reply");
    at.current?.dispatchEvent(new CustomEvent<ReplyTo>(REPLY_EVENT, { detail: { who, text: picked || text }, bubbles: true }));
  };
  return (
    <button ref={at} type="button" onMouseDown={(e) => e.preventDefault()} onClick={reply} aria-label={`Reply to this ${who === "you" ? "message" : "reply"}`} title="Reply" className={className}>
      <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
    </button>
  );
}

/** Copy a finished reply's words, as Claude's own chat does (user 2026-11-26). */
function CopyReply({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  if (!text.trim()) return null;
  const copy = () => { track("studio.copy"); return navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {}); };
  return (
    <button type="button" onClick={copy} aria-label="Copy this reply" title={done ? "Copied" : "Copy"} data-done={done || undefined} className="copy-btn">
      <span aria-hidden className="copy-ico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" /></svg></span>
      <span aria-hidden className="copy-tick"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
      <span className="copy-word" role="status">{done ? "Copied" : ""}</span>
    </button>
  );
}

/** What an edit did, as one small card (user 2026-11-25: "this is messy"): a tick in a tile, the first sentence as its line (a long new order
 *  said as that, the numbers kept in the title), the plan's figures under it once (the board line that followed it folds in here), and the
 *  ways on as pills that never break: open the board, open the project, undo. */
/** A refusal written for the model, not the member (Kirill 2026-12-01, two red cards: "You already asked this piece's questions and the member
 *  answered. Do not ask again: quote the piece now (studio_quoteAiWork ...)", "Cut the other goal as its own plan with studio_decompose"):
 *  it names a tool or speaks of "the member". The server hands every refusal of a turn that made nothing to the thread (agent/loop); the
 *  thread never draws these, so the member reads the reply alone. */
const FOR_MODEL = /\b[a-z]+_[a-z][A-Za-z]+\b|\bthe member\b/;
export const modelOnly = (x: Part) => x.type === "did" && !x.ok && FOR_MODEL.test(x.says);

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
          {x.href && (/^https:\/\/(docs|drive)\.google\.com\//.test(x.href) ? <a href={x.href} target="_blank" rel="noopener noreferrer" className={pill}>Open in Drive<Icon name="arrow" size={12} /></a> : <Link href={x.href} className={pill}>Open it<Icon name="arrow" size={12} /></Link>)}
          {board && <OpenProject planId={board.planId} small />}
          {undo}
        </span>
      )}
    </div>
  );
}

/** A reply in full, as Claude shows one (user 2026-11-26: the premises it found were folded away as "steps"). Each highlighted phrase is
 *  given its meaning's colour from its own words (highlight.ts, answer.css; Kirill 2026-12-08), after every render, so words streaming in
 *  are coloured as they land. Prose draws the words; the colour is a data attribute on what it drew, never markup from the answer. */
function Steps({ text, lead }: { text: string; lead: boolean }) {
  const at = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    at.current?.querySelectorAll<HTMLElement>("b, strong").forEach((b) => { const t = toneOf(b.textContent ?? ""); if (b.dataset.tone !== t) b.dataset.tone = t; });
  });
  return <div ref={at}><Prose text={text} lead={lead} /></div>;
}

/** Suggested replies drawn as the same panel as the questions (user 2026-11-26: one look for every choice); old turns without a question use their last one. */
export function asAsk(t: ChatTurn | null | undefined): Extract<Part, { type: "ask" }> | undefined {
  const ask = t?.parts.find((x) => x.type === "ask") as Extract<Part, { type: "ask" }> | undefined;
  if (ask) return ask;
  const r = t?.parts.find((x) => x.type === "replies") as Extract<Part, { type: "replies" }> | undefined;
  if (!r?.items.length) return undefined;
  const said = t!.parts.map((x) => x.type === "text" ? x.text : "").join("\n");
  return { type: "ask", questions: [{ q: r.q ?? said.match(/[^.!?\n]*\?/g)?.at(-1)?.trim() ?? "Pick one, or type your own", options: r.items }], skip: "" };
}

/** The questions as a panel, one at a time (client call 2026-11-07): ↑↓ and Enter or a number pick, ←→ move, Esc folds it; answers go as one message.
 *  Where the member is stays with the questions (askWalk), so the panel drawn again for the same questions (the streamed turn swapped for the
 *  stored one, a new conversation drawn under its id) opens where they were (client call 2026-11-26, 26:39 to 27:06). `held`: a reply is still
 *  coming, so Send queues the answer and the panel says so; the chat sends it when the reply ends (client call 2026-11-26, 21:20 to 21:38). */
export function AskChips({ ask, send, scope, held, queued, onUnqueue, compact }: { ask: Extract<Part, { type: "ask" }>; send: (m: string) => void;
  /** a narrow column or the Dock (design/34 cycle 5): tighter rows, a shorter list, the own-answer box behind a link, so the answer stays in view */ compact?: boolean;
  /** the conversation, so the same questions in another one start afresh */ scope?: string; /** a reply is on its way: Send queues */ held?: boolean;
  /** this panel's answer waits for the reply to end */ queued?: boolean; onUnqueue?: () => void }) {
  const qs = ask.questions;
  const key = walkKey(qs, scope);
  const [walk, setWalk] = useState<Walk>(() => walkOf(key) ?? START);
  const [hi, setHi] = useState(0);
  const [shut, setShut] = useState(false);
  const [typing, setTyping] = useState(false); // compact: the own-answer box opened by its link
  const list = useRef<HTMLUListElement>(null);
  const sendBtn = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { picked, other } = walk;
  const at = Math.min(walk.at, qs.length - 1);
  const x = qs[at]!;
  const reply = !ask.skip; // suggested replies: the answer alone goes, no "I don't know", the box keeps focus
  const opts = reply ? x.options : optionsOf(x);
  const firstOwn = opts.findIndex((o) => o === ALL_OF_THESE || o === DONT_KNOW);
  const done = doneOf(qs, walk);
  const all = done === qs.length;
  // Send goes once every question has its answer: "I did two and it said send", then the third could not be answered (client call 2026-11-26,
  // 26:44, 27:01; live Studio test 2026-11-30: it sent at 1 of 4). Pressed before that, it takes the member to the first question still open,
  // never a dead button. Each question has "I don't know", and the round has its skip link.
  const ready = all;
  const sendOrShow = () => { if (all) { finish(); return; } const k = nextOpen(qs, { ...walk, at: -1 }); if (k !== undefined) go(k); }; // the first still open, from the top
  const skip = ask.skip.replace(/\s*[–—]\s*/g, ": "); // shown without a dash; the words sent stay the server's own
  const move = (w: Walk) => { setWalk(w); keepWalk(key, w); };
  const answer = reply ? [...(picked[0] ?? []), other[0]?.trim()].filter(Boolean).join(", ") : answerMessage(qs, picked, other);
  const finish = () => { dropWalk(key); send(answer); };
  const skipAll = () => { dropWalk(key); send(ask.skip); };
  const go = (k: number) => { move(goTo(qs, walk, k)); setHi(0); };
  const ahead = (r: { walk: Walk; all: boolean }) => { move(r.walk); if (r.walk.at !== at) setHi(0); if (r.all) requestAnimationFrame(() => sendBtn.current?.focus()); };
  const choose = (o: string) => ahead(pickIn(qs, { ...walk, at }, o));
  const type = (v: string) => move(typeIn(qs, { ...walk, at }, v));
  useEffect(() => {
    if (shut || reply || queued) return;
    // a member writing in the chat box as the panel comes is left there (it can come while a reply is still on its way)
    const a = document.activeElement;
    if (a instanceof HTMLTextAreaElement && a.value.trim()) return;
    list.current?.focus({ preventScroll: true });
  }, [at, shut, reply, queued]);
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
  if (held && queued) return (
    <div role="status" className="ask-panel justify-self-center w-full max-w-[640px] rounded-[18px] border border-line bg-surface px-4 py-3 flex items-center gap-3">
      <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="check" size={14} /></span>
      <span className="min-w-0 flex-1 grid">
        <b className="text-[13.5px] font-semibold text-ink">Queued, it goes when this reply ends</b>
        <span className="text-[12.5px] text-ink-3 truncate" title={answer}>{reply || qs.length === 1 ? answer : `${done} of ${qs.length} answered`}</span>
      </span>
      {onUnqueue && <button type="button" onClick={onUnqueue} className="btn-depth tap-44 shrink-0 rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-semibold hover:bg-sunk">Change</button>}
    </div>
  );
  if (shut) return (
    <div className="flex gap-3 flex-wrap items-center justify-center">
      <button type="button" onClick={() => setShut(false)} className={CHIP}>Answer {qs.length === 1 ? "the question" : `the questions · ${qs.length - done} left`}</button>
      {ask.skip && <button type="button" onClick={skipAll} className="text-[12.5px] text-ink-3 underline hover:text-ink">{skip}</button>}
    </div>
  );
  return (
    <section aria-label={reply ? "Pick an answer" : "Questions before the cut"} className={`ask-panel justify-self-center w-full max-w-[640px] rounded-[22px] border border-line bg-paper shadow-[0_18px_50px_-20px_rgba(29,19,32,0.45)] ${compact ? "p-3 gap-2" : "p-4 md:p-5 gap-3"} grid`}>
      <header className="grid gap-1">
        {qs.length > 1 && <span className="text-[12.5px] font-semibold text-ink-3 tabular-nums">Question {at + 1} of {qs.length}</span>}
        <h2 id={`${id}-q`} className={`${compact ? "text-[14.5px]" : "text-[16px]"} font-semibold text-ink leading-snug`}>{x.q}{x.multi && <span className="font-normal text-ink-3"> (pick any)</span>}</h2>
      </header>
      <ul key={at} ref={list} role="listbox" tabIndex={0} aria-labelledby={`${id}-q`} aria-multiselectable={x.multi || undefined} aria-activedescendant={`${id}-${at}-${hi}`} onKeyDown={onKey}
        className={`grid ${compact ? "gap-0.5 max-h-[min(30dvh,240px)]" : "gap-1 max-h-[min(46dvh,420px)]"} overflow-y-auto overscroll-contain rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-ink/30 p-0.5`}>
        {opts.map((o, i) => {
          const on = !!picked[at]?.includes(o);
          const mine = o === ALL_OF_THESE || o === DONT_KNOW;
          return (
            <li key={o} id={`${id}-${at}-${i}`} role="option" aria-selected={on} onClick={() => { setHi(i); choose(o); }} onMouseEnter={() => setHi(i)} style={{ animationDelay: `${i * 40}ms` }}
              className={`ask-opt cursor-pointer select-none ${compact ? "min-h-10 rounded-[12px] px-2.5 py-1.5 gap-2.5 text-[13.5px]" : "min-h-12 rounded-[14px] px-3.5 py-2.5 gap-3 text-[14.5px]"} border flex items-center ${i === firstOwn && i > 0 ? "mt-1.5" : ""} ${on ? "border-brand bg-brand-soft text-ink font-semibold" : i === hi ? "border-ink/25 bg-sunk text-ink" : "border-transparent text-ink-2"}`}>
              <span aria-hidden className={`shrink-0 w-6 h-6 grid place-items-center text-[12px] font-semibold tabular-nums ${x.multi ? "rounded-[7px]" : "rounded-full"} ${on ? "bg-brand text-paper" : "bg-sunk text-ink-3 border border-line"}`}>{on ? <span className="ask-tick font-bold">✓</span> : i < 9 ? i + 1 : ""}</span>
              <span className={`min-w-0 break-words ${mine && !on ? "text-ink-3" : ""}`}>{o}</span>
            </li>
          );
        })}
      </ul>
      {compact && !typing && !other[at]?.trim() ? <button type="button" onClick={() => setTyping(true)} className="justify-self-start text-[12.5px] font-semibold text-brand-ink hover:underline">✎ Type my own answer</button> : <label className={`flex items-center gap-2 rounded-[14px] border border-dashed px-3.5 ${compact ? "min-h-10 text-[13.5px]" : "min-h-12 text-[14px]"} ${other[at]?.trim() ? "border-brand bg-brand-soft" : "border-brand/60"} focus-within:border-solid focus-within:border-brand`}>
        <span aria-hidden className="text-ink-3">✎</span>
        <input key={at} autoFocus={compact && typing} value={other[at] ?? ""} onChange={(e) => type(e.target.value)} maxLength={1000} placeholder="Something else? Type it" aria-label={`Your own answer: ${x.q}`} style={{ outline: "none" }} className="flex-1 min-w-0 bg-transparent text-ink placeholder:text-ink-3"
          onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); list.current?.focus(); } else if (e.key === "Enter" && !e.nativeEvent.isComposing && other[at]?.trim()) { e.preventDefault(); if (ready && at === qs.length - 1) finish(); else ahead(onwardFrom(qs, { ...walk, at })); } }} />
      </label>}
      <div className="flex gap-3 flex-wrap items-center">
        {qs.length > 1 && (
          <span id={`${id}-left`} className="inline-flex items-center gap-2 text-[12px] text-ink-3 tabular-nums" aria-live="polite">
            <span aria-hidden className="w-16 h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full w-full origin-left rounded-full bg-brand transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${done / qs.length})` }} /></span>
            {done} of {qs.length} answered
          </span>
        )}
        {ask.skip && <button type="button" onClick={skipAll} className="text-[12.5px] text-ink-3 underline hover:text-ink">{skip}</button>}
        <span className="ml-auto flex gap-2">
          {at > 0 && <button type="button" onClick={() => go(at - 1)} className="btn-depth tap-44 rounded-full border border-line px-3.5 py-1.5 text-[12.5px] hover:bg-sunk">Back</button>}
          {at < qs.length - 1 && <button type="button" onClick={() => go(at + 1)} className="btn-depth tap-44 rounded-full border border-line px-3.5 py-1.5 text-[12.5px] hover:bg-sunk">Next</button>}
          {/* it pops once every question has its answer, not at the first one (call 2026-11-26, 26:44: "I did two and it said send") */}
          <button ref={sendBtn} key={all ? "all" : "not"} type="button" onClick={sendOrShow} aria-describedby={all ? undefined : `${id}-left`} className={`tap-44 rounded-full bg-ink text-paper px-4 py-1.5 text-[13px] font-semibold disabled:opacity-40 ${all ? "ready-pop" : ""}`}>Send answers</button>
        </span>
      </div>
    </section>
  );
}


/** The web pages an answer used, under it and in sight, as Claude shows its sources (live e2e 2026-11-28: eight sources folded behind
 *  "searched the web ▸" read as an answer with none). Each a chip with its site, opening in its own tab; the first eight, then the rest. */
const hostOf = (href: string) => { try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return href; } };
// Official pages first and marked (Checklist 30: "Use official sources first and show them").
function SourceStrip({ sources }: { sources: Source[] }) {
  const [all, setAll] = useState(false);
  const web = officialFirst(sources.filter((s, i) => /^https?:\/\//i.test(s.href) && sources.findIndex((x) => x.href === s.href) === i));
  const official = web.filter((s) => isOfficial(s.href)).length;
  if (!web.length) return null;
  const shown = all ? web : web.slice(0, 8);
  return (
    <nav aria-label="Sources" className="justify-self-start max-w-[92%] flex flex-wrap items-center gap-1.5">
      <span className="text-[12px] font-semibold text-ink-3 mr-0.5">Sources{official > 0 && <span className="font-normal"> · {official} official</span>}</span>
      {shown.map((s, i) => (
        <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" title={s.label}
          className="btn-depth inline-flex items-center gap-1.5 max-w-[240px] rounded-full bg-surface border border-line pl-1 pr-2.5 py-0.5 text-[11.5px] text-ink-2 hover:bg-sunk hover:text-ink">
          <span aria-hidden className="grid place-items-center size-4 shrink-0 rounded-full bg-sunk text-[9.5px] font-semibold text-ink-3 tabular-nums">{i + 1}</span>
          <span className="truncate">{hostOf(s.href)}</span>{isOfficial(s.href) && <span className="shrink-0 text-[10.5px] font-semibold text-ink">official</span>}<span className="sr-only">: {s.label} (opens in a new tab)</span>
        </a>
      ))}
      {web.length > 8 && !all && <button type="button" onClick={() => setAll(true)} className="text-[11.5px] text-ink-3 underline hover:text-ink">+{web.length - 8} more</button>}
    </nav>
  );
}

/** What a search found, as cards (design/34 cycle 7; owner 2026-11-28: "a list without an image or anything"): its picture, its own page,
 *  a few facts and why it fits, the best one marked. The grid lays itself out by the room it has: two or three across in the Studio,
 *  one in a column or on a phone. A card without a picture (or one that will not load) shows its site's first letter instead. */
function ResultCards({ part }: { part: Extract<Part, { type: "results" }> }) {
  return (
    <section aria-label={part.title} className={`${BUBBLE} p-3.5 grid gap-3 min-w-0 w-full`}>
      <header className="flex items-baseline justify-between gap-3 px-0.5">
        <b className="text-[14px] font-semibold text-ink">{part.title}</b>
        <span className="shrink-0 text-[12px] text-ink-3 tabular-nums">{part.items.length} found</span>
      </header>
      <ul className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        {part.items.map((it, i) => <ResultCard key={it.url} it={it} best={part.best === i} />)}
      </ul>
    </section>
  );
}
function ResultCard({ it, best }: { it: Extract<Part, { type: "results" }>["items"][number]; best: boolean }) {
  const [broken, setBroken] = useState(false);
  // the best is first and the whole row wide, its picture beside its facts, tinted and badged (Xeeno 2026-11-28)
  return (
    // main's layout for the best (Xeeno 2026-11-28: the whole row, its picture beside its facts), without the ring or the tint (user
    // 2026-11-28: "remove the orange border"): its badge says it
    <li className={`group relative grid content-start overflow-hidden rounded-[16px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] ${best ? "col-span-full sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" : ""}`}>
      <div className={`relative bg-sunk overflow-hidden ${best ? "aspect-[16/9] sm:aspect-auto sm:min-h-[180px]" : "aspect-[16/9]"}`}>
        {it.image && !broken
          // eslint-disable-next-line @next/next/no-img-element -- a picture through Pantara's signed link (/api/studio/img), never an outside address
          ? <img src={it.image} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
          : <span aria-hidden className="absolute inset-0 grid place-items-center font-display font-[800] text-[34px] text-ink-3 uppercase">{(it.host || it.name).charAt(0)}</span>}
        {best && <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-1 text-[12px] font-bold text-[#1b1420] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.4)]">★ Best match</span>}
      </div>
      <div className="grid gap-1.5 p-3">
        <a href={it.url} target="_blank" rel="noopener noreferrer" className={`${best ? "text-[15.5px]" : "text-[13.5px]"} font-semibold leading-snug text-ink line-clamp-2 after:absolute after:inset-0 hover:underline`}>{it.name}<span className="sr-only"> (opens {it.host} in a new tab)</span></a>
        <span className="text-[11.5px] text-ink-3 truncate">{it.host} ↗</span>
        {it.facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
            {it.facts.map((f) => <div key={f.label} className="min-w-0"><dt className="text-ink-3 truncate">{f.label}</dt><dd className="font-semibold text-ink line-clamp-2 break-words" title={f.value}>{f.value}</dd></div>)}
          </dl>
        )}
        {it.note && <p className="text-[12.5px] leading-[1.45] text-ink-2 line-clamp-3">{it.note}</p>}
      </div>
    </li>
  );
}

/** What the Studio looked at this turn, as one quiet line: the first thing, and how many more; open it for each with its sources. */
function ToolTrail({ parts }: { parts: Extract<Part, { type: "tool" }>[] }) {
  const [open, setOpen] = useState(false);
  if (!parts.length) return null;
  const say = (l: string) => l.charAt(0).toUpperCase() + l.slice(1);
  return (
    <div className="grid gap-1.5">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="justify-self-start inline-flex items-center gap-1.5 text-[12px] text-ink-3 hover:text-ink">
        {say(parts[0]!.line)}{parts.length > 1 ? ` and ${parts.length - 1} more` : ""}<span aria-hidden>{open ? "▾" : "▸"}</span>
      </button>
      {open && <div className="grid gap-1.5 pl-3">{parts.map((p, i) => <Working key={i} line={say(p.line)} sources={p.sources} />)}</div>}
    </div>
  );
}

const creditsOf = (title: string) => Number(/(\d+) credits?/.exec(title)?.[1] ?? 0);
/** Pantara AI's jobs to make, as one card: a line each with Make and Skip, and Make all for what is still waiting (owner 2026-11-28: a card
 *  per job with its own buttons filled the project's panel). Make all presses each line's own Make, so each is confirmed and charged alone. */
function AiBatch({ cards, proposals, live }: { cards: Extract<Part, { type: "proposal" }>[]; proposals: Record<string, CardState>; live: boolean }) {
  const [all, setAll] = useState(false);
  const waiting = cards.filter((c) => (proposals[c.id]?.state ?? "pending") === "pending");
  const credits = waiting.reduce((n, c) => n + creditsOf(c.title), 0);
  return (
    <section aria-label={`Pantara AI can make ${cards.length} pieces`} className="grid gap-1 rounded-[18px] border border-line bg-surface px-3.5 pt-3 pb-3 max-w-[560px]">
      <header className="flex items-center gap-2 text-[13px] font-semibold text-ink"><Mark size={16} />Ready to make</header>
      <div className="grid divide-y divide-line">
        {cards.map((c) => <ProposalCard key={c.id} compact id={c.id} act={c.act} tier={c.tier} title={c.title} lines={c.lines} initial={proposals[c.id] ?? null} />)}
      </div>
      {live && !all && waiting.length > 1 && (
        <button type="button" onClick={() => { setAll(true); for (const c of waiting) window.dispatchEvent(new CustomEvent(SAID_YES, { detail: c.id })); }}
          className="btn-depth mt-1.5 h-10 inline-flex items-center justify-center gap-1.5 rounded-full bg-brand text-[#1b1420] text-[13.5px] font-semibold">Make all {waiting.length}{credits > 0 && <span className="font-medium opacity-80">· {credits} credits</span>}</button>
      )}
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
      {open && <div className="flex gap-1.5 flex-wrap pl-3.5">{officialFirst(sources).slice(0, 12).map((s, i) => {
        const chip = "btn-depth rounded-full bg-surface border border-line px-2.5 py-0.5 text-[11.5px] hover:bg-sunk";
        // a web source opens in its own tab, the conversation stays (client call 2026-11-24, 46:10)
        return /^https?:\/\//i.test(s.href)
          ? <a key={`${s.id}-${i}`} href={s.href} target="_blank" rel="noopener noreferrer" className={chip}>{sourceWord(s.table)} · {s.label}{isOfficial(s.href) && <b className="font-semibold"> · official</b>}<span className="sr-only"> (opens in a new tab)</span></a>
          : /^\/(?![/\\])/.test(s.href) ? <Link key={`${s.id}-${i}`} href={s.href} className={chip}>{sourceWord(s.table)} · {s.label}</Link>
          : <span key={`${s.id}-${i}`} className={chip}>{sourceWord(s.table)} · {s.label}</span>;
      })}{sources.length > 12 && <span className="text-[11.5px] text-ink-3 self-center">+{sources.length - 12} more</span>}</div>}
    </div>
  );
}
