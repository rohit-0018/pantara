"use client";
// The Studio as a conversation (design/29 §The screen): conversations on the left, the thread in the middle, the plan on the canvas at
// the right once there is one. The composer is the one control: `/` for what the agent can do, `@` a company, `J-` a job, `#` a field or
// a trade; Enter sends, Shift+Enter breaks the line, Esc stops a turn. Words stream as they are written; a write is a card to confirm.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { track } from "@/ui/track";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Part } from "@/core/agent/turns";
import { nextTurnMeter, fileChars, withTyped, windowOf, type ContextMeter } from "../context";
import { IMAGE_EXT } from "@/core/documents";
import { ContextRing } from "./ContextRing";
import { ProjectPill } from "./ProjectPill";
import type { Source } from "@/core/ports/engine";
import { useFormCompany } from "@/ui/FormCompany";
import { Icon, type IconName } from "@/ui/icons";
import { ButtonLink } from "@/ui/prim";
import { Mark, MarkThinking } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { sourceWord } from "@/modules/assistant/ui/Thread";
import { SAID_YES, type CardState } from "./ProposalCard";
import { modelOnly, Turn, Waiting, AskChips, CHIP, asAsk, Versions, ReplyButton, type ChatTurn } from "./TurnParts";
import { REPLY_EVENT, withReply, splitReply, type ReplyTo } from "./reply";
import { readTurn, foldTurn, waitingCard } from "./turnStream";
import { YES } from "../ask";
import { JobCards, PlanCards } from "./JobCards";
import { BoardPart } from "./board/BoardPart";
import { NextCard } from "./board/NextCard";
import { Sidebar, type Thread } from "./Sidebar";
import { ProjectHome, type ProjectThread } from "./ProjectHome";
import { openProjectAction } from "@/app/_actions/agent";
import { ASK_KEY } from "@/modules/projects/ui/AskStudio";
import { UndoButton } from "./board/UndoButton";
import { BoardSummary } from "./board/BoardSummary";
import { OpenProject } from "./board/DecompMap";
import { DictateButton } from "./DictateButton";
import { fitBox } from "./ChatBox";
import { TemplateCards } from "./TemplateCards";
import { startTemplateAction, templateCardAction, switchBranchAction } from "@/app/_actions/agent";
import { TemplateFlow } from "@/modules/studio/ui/templates/TemplateFlow";
import { founderFacts, mergeFacts, type FounderFacts } from "../founder";
import type { TemplateCard as TplCard } from "@/modules/studio/ui/templates/shape";
import { WorkPart } from "./WorkPart";
import type { StarterCard } from "../starters";
import "./openings.css";
import { ModelPick } from "./ModelPick";
import { useDictation } from "./useDictation";
import { STUDIO_SAY } from "./AskAbout";
import { Bookmarks } from "./Bookmarks";
import { WorkPanel } from "./WorkPanel";
import { DrivePanel } from "./DrivePanel";
import { PanelTabs, type PlanTab, type PanelTab } from "./PlanTabs";
import { googleItems, type GKind } from "@/modules/connectors/ui/driveItems";
import type { DriveHere } from "@/modules/connectors/queries";
import { OPEN_WORK, type OpenWork } from "./useWorkLive";
import { MadeHere, piecesOf, usePieces, type MadeExtra } from "./MadeHere";
import { openWork } from "./WorkPart";
import type { Bookmark } from "../bookmarks";
import { OPEN_BOARD } from "./CanvasJobs";
import { ResizeGrip } from "./projectParts";
import { useSections, usePins } from "./SideSection";
import { LAST_COOKIE } from "./sideList";
import { latestPair, memberCount, sentCount } from "./retry";
import { TurnEnd, resendable, stoppedTurn } from "./Failed";
import { ScopeBanner, JobBanner, type ProjectRow, type WorkRow, type JobScope } from "./ProjectRows";
import type { Suggestion } from "../suggest";
import type { Opening } from "../next";
import { AttachButton, AttachedFiles, pickFiles, type Picked } from "./Attach";
import type { ModelChoice } from "@/core/engine/models";
import { weighed } from "@/core/engine/model-pick";
import { answerMessage, optionsOf, togglePick, ALL_OF_THESE, DONT_KNOW } from "../ask";
import { stepsOf, isPiece, workWords } from "./steps";
import type { Pins } from "../queries";
import type { Goal } from "../schema";
import { GoalPick, GoalTag, withContext } from "./GoalPick";
import { ChartPart } from "./board/ChartPart";
import { WaitStage } from "./WaitStage";
import { walkKey } from "./askWalk";
import { isPostAsk } from "@/modules/projects/glance";
import { askReviewRun } from "@/modules/projects/ui/map-model";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";

const ADD_JOB = "Add a job";
const G_WORD: Record<GKind, string> = { doc: "Doc", sheet: "Sheet", slides: "Slides", file: "in Drive", mail: "Draft" };
const G_ICON: Record<GKind, IconName> = { doc: "doc", sheet: "chart", slides: "doc", file: "folder", mail: "inbox" };
/** An empty project column (design/34 cycle 2): what it knows, and the project's own moves to start from, then adding a job. */
function ColumnIntro({ lead, addJob, asks, disabled, onAsk }: { lead?: string; addJob: boolean; asks: string[]; disabled: boolean; onAsk: (a: string) => void }) {
  return (
    <div className="arrive grid gap-2.5 rounded-[18px] border border-line bg-surface p-4 m-1 mt-3">
      <span className="flex items-center gap-2.5"><span aria-hidden className="grid place-items-center size-9 rounded-[12px] bg-brand-soft"><Mark size={18} /></span><b className="text-[14.5px] font-semibold text-ink leading-snug">{addJob ? "This project\u2019s Studio" : "The Studio"}</b></span>
      {lead && <p className="text-[12.5px] leading-[1.5] text-ink-2">{lead}</p>}
      <ul aria-label="Start with" className="grid gap-1.5 mt-0.5">
        {[...asks.slice(0, 3), ...(addJob ? [ADD_JOB] : [])].map((a) => (
          <li key={a}>
            <button type="button" disabled={disabled} onClick={() => onAsk(a)} className="group w-full flex items-center gap-2.5 text-left rounded-[12px] bg-sunk px-3 py-2.5 text-[13px] font-medium text-ink cursor-pointer transition-colors hover:bg-brand-soft disabled:opacity-50">
              <span className="min-w-0 flex-1">{a}</span>
              <span aria-hidden className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A conversation's last send, kept across the remount its first reply causes (/studio?c=…): the new chat never offers its choice again. */
const SENT = new Map<string, number>();

const DRAFT = "studio-draft";
/** What was being typed when a new conversation is drawn again under its id (sessionStorage: this tab only; it can be refused). */
function keepDraft(threadId: string, text: string) { try { if (text.trim()) sessionStorage.setItem(DRAFT, JSON.stringify({ threadId, text })); else sessionStorage.removeItem(DRAFT); } catch { /* storage refused: nothing kept */ } }
function takeDraft(threadId: string | null): string | null {
  try { const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null") as { threadId?: string; text?: string } | null; if (!d || !threadId || d.threadId !== threadId) return null; sessionStorage.removeItem(DRAFT); return d.text ?? null; } catch { return null; }
}

export type { ChatTurn };
type Gate = { ok: true } | { ok: false; why: string };
type Queued = { m: string; key: string };

/** The trade a message is sent with: only a pick from the list still in its own words; edited, it is the member's own goal (QA 15 Dec Q15-8). */
export const tradeToSend = (picked: { fill: string; template: string } | null, text: string) => (picked && picked.fill === text ? picked.template : undefined);
const KIND: Record<Suggestion["kind"], { word: string; icon: IconName }> = { do: { word: "Ask the Studio", icon: "bolt" }, start: { word: "Template", icon: "all" }, company: { word: "Company", icon: "building" }, job: { word: "Job", icon: "work" }, field: { word: "Field", icon: "sprout" }, recent: { word: "You asked before", icon: "ask" } };
/** The words of a suggestion the member's words start, in bold: what matched is what reads first. */
function Matched({ text, query }: { text: string; query: string }) {
  const qs = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  if (!qs.length) return <>{text}</>;
  return <>{text.split(/(\s+)/).map((w, i) => { const k = w.toLowerCase().replace(/[^a-z0-9]/g, ""); const hit = k && qs.some((q) => k.startsWith(q)); return hit ? <b key={i} className="font-semibold text-ink">{w}</b> : <span key={i}>{w}</span>; })}</>;
}
/** The typeahead as a small menu over the box (design/29, reworked 2026-11-28): each line an icon for what it is, the words with what matched in
 *  bold, its detail at the right; under "/" it is the Studio's command list. Keys: ↑↓ choose, Tab or Enter fill, Esc close. */
function SuggestList({ items, pick, slash, query, onPick, onHover }: { items: Suggestion[]; pick: number; slash: boolean; query: string; onPick: (s: Suggestion) => void; onHover: (i: number) => void }) {
  return (
    <div className="suggest-pop absolute bottom-full mb-2 inset-x-0 z-20 rounded-[18px] border border-line bg-paper shadow-[0_18px_48px_-16px_rgba(29,19,32,0.4)] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5 text-[11.5px] text-ink-3">
        <span className="font-semibold">{slash ? "What the Studio can do" : "Suggestions"}</span>
        <span aria-hidden className="hidden sm:inline">↑↓ to choose · Tab to fill · Esc to close</span>
      </div>
      <ul id="studio-suggest" role="listbox" aria-label="Suggestions" className="px-1.5 pb-1.5 grid gap-0.5 max-h-[min(340px,42dvh)] overflow-y-auto overscroll-contain">
        {items.map((s, i) => (
          <li key={`${s.kind}-${s.label}-${i}`} role="option" aria-selected={i === pick}>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(s)} onMouseEnter={() => onHover(i)}
              className={`w-full text-left rounded-[12px] px-2 py-1.5 flex items-center gap-3 transition-colors ${i === pick ? "bg-sunk" : "hover:bg-sunk/60"}`}>
              <span aria-hidden className={`grid place-items-center size-8 shrink-0 rounded-[10px] ${s.kind === "do" || s.kind === "start" ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink-2"}`}><Icon name={(s.icon as IconName | undefined) ?? KIND[s.kind].icon} size={14} /></span>
              <span className="min-w-0 flex-1 grid">
                <span className="text-[13.5px] text-ink-2 truncate"><Matched text={s.label} query={query} /></span>
                <span className="text-[11.5px] text-ink-3 truncate">{s.about ?? `${KIND[s.kind].word}${s.hint ? ` · ${s.hint}` : ""}`}</span>
              </span>
              {i === pick && <span aria-hidden className="shrink-0 rounded-[6px] border border-line px-1.5 py-px text-[10.5px] font-semibold text-ink-3">Tab</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
/** A part a turn draws in the thread (words, a card, a board); the choices and the next steps sit by the box instead. */
const drawn = (x: Part) => (x.type === "text" ? !!x.text.trim() : !["chips", "ask", "replies"].includes(x.type) && !(x.type === "did" && x.proposalId) && !modelOnly(x));
const uid = () => crypto.randomUUID();

export function StudioChat(p: { /** words to start the box with, from a link (an AI-answers opportunity, G5): filled, never sent */ ask?: string;
  threads: Thread[]; threadId: string | null; turns: ChatTurn[]; proposals: Record<string, CardState>;
  /** a turn of this conversation is still being answered on the server, from a tab since closed (design/31 G8) */ running?: boolean;
  starters: Opening[]; serverDictation?: boolean; cost: { turn: number; cut: number; /** a turn with files attached */ doc?: number; /** credits left this month, for the meter (Checklist 33); absent: not said */ balance?: number }; gate: Gate;
  canvas: React.ReactNode | null; /** the plan the canvas shows */ canvasPlanId?: string; /** the project the canvas shows, when the pieces share one */ canvasProjectId?: string; bookmarks?: Bookmark[]; plans: { id: string; label: string; state: string }[]; planSays?: string;
  /** the conversation's plans, a project's pieces as one; and what Pantara saved to the member's Drive from them (owner 2026-12-05) */ tabs?: PlanTab[]; drive?: DriveHere[];
  sections: Record<string, boolean>; pins: Pins; projects: ProjectRow[]; work: WorkRow[]; scope: ProjectRow | null; jobScope: JobScope | null;
  /** a project's home: no conversation open, its conversations listed and its board beside */ projectHome?: { project: ProjectRow & { code: string }; threads: ProjectThread[] } | null;
  /** a ?project= that did not open, said as one line */ missing?: string | null;
  /** what this conversation is for, when the member said */ goal?: Goal | null;
  /** the platform templates the empty start screen offers (the starter ones of the client call 2026-11-13 among them), and whether a model
   *  cuts them (so the answers shape the jobs) */ templates?: TemplateCard[]; aiCuts?: boolean;
  /** every template a tile in the ideas ring may open, the starters included (QA 16 Dec 6) */ flowCards?: TemplateCard[];
  /** the starter templates behind the Templates button (Rohit, client call 2026-11-13) */ starterCards?: StarterCard[];
  /** the business memory: the founder's own words from earlier conversations (Checklist 26) */ memory?: FounderFacts;
  /** the next turn's context as the server assembles it (loop.ts contextFor) */ meter?: ContextMeter | null;
  /** the models a member may pick, and the one picked; `fallback`: the model a turn uses when the server lists none */ models?: { choices: ModelChoice[]; picked: string; fallback?: string; best?: boolean };
  /** whose Google account the Studio reads and drafts mail as, beside the model picker (client chat 2026-12-02) */ connector?: React.ReactNode;
  /** the project of the plan on the canvas, when it has one: Insights and Business Analytics open on it (client call 2026-11-26, 11:48) */ planProject?: string | null;
  /** drawn as the narrow column beside a project (design/34 cycle 2): the conversation alone, no sides, its intro the project's own moves */
  column?: { /** a project's column; none in the Dock */ projectId?: string; title: string; suggestions: string[]; /** the Dock: the page it is asked from (design/34 cycle 3) */ screen?: { path: string; name: string }; /** the intro's words */ lead?: string };
}) {
  const router = useRouter();
  const as = useFormCompany();
  const [threadId, setThreadId] = useState(p.threadId);
  const [turns, setTurns] = useState<ChatTurn[]>(p.turns);
  // what a template's questions need not ask: the business memory, then this conversation's own words (Checklist 26)
  const known = useMemo(() => mergeFacts(p.memory ?? {}, founderFacts(turns.filter((t) => t.role === "member").map((t) => t.body).join("\n"))), [p.memory, turns]);
  const [sentTo, setSentTo] = useState(() => (p.threadId ? SENT.get(p.threadId) ?? 0 : 0));
  const behind = memberCount(turns) < sentTo;
  const [busy, setBusy] = useState(false);
  // the page read before the server kept the send: read it again until it holds it, for two minutes at most (QA 2026-12-10 #7)
  useEffect(() => {
    if (!behind || busy) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 40) clearInterval(t); else router.refresh(); }, 3000);
    return () => clearInterval(t);
  }, [behind, busy, router]);
  const [goal, setGoal] = useState<Goal | null>(p.goal ?? null);
  const [model, setModel] = useState(p.models?.picked ?? "");
  const [other, setOther] = useState<string | null>(null); // "Something else": its words ride on the first message (client call 2026-11-07)
  const [text, setText] = useState(p.ask ?? "");
  // a new conversation is drawn again under its own id once its first answer ends; words typed meanwhile are carried over (live e2e 2026-11-28)
  useEffect(() => { const d = takeDraft(p.threadId); if (d) setText((t) => t || d); }, [p.threadId]);
  const [files, setFiles] = useState<Picked[]>([]); // attached to the next message only (Attach.tsx)
  // the model's memory the next turn fills, typed words and attached files included (ContextRing, context.ts)
  const [served, setServed] = useState<ContextMeter | null>(p.meter ?? null);
  const [creditsLeft, setCreditsLeft] = useState<number | null>(typeof p.cost.balance === "number" ? p.cost.balance : null); // the one credit meter (Checklist 33), kept by each turn's own count // the server's own count, after each turn (Kirill, Telegram 2026-12-07)
  const meter = useMemo(() => served ? withTyped({ ...served, model: model || p.models?.fallback || served.model, window: windowOf(model || p.models?.fallback || served.model) }, text.length, files.reduce((n, f) => n + fileChars({ kind: IMAGE_EXT.test(f.name) ? "image" : /\.pdf$/i.test(f.name) ? "pdf" : "text", bytes: f.bytes }), 0)) : nextTurnMeter(turns.map((t) => ({ role: t.role, body: t.body })), model || p.models?.fallback, text.length, {
    kind: p.jobScope ? "job" : p.scope || p.column?.projectId ? "project" : "studio",
    plans: new Set((p.bookmarks ?? []).filter((b) => b.kind === "plan" && b.planId).map((b) => b.planId)).size,
    pieces: new Set((p.bookmarks ?? []).filter((b) => b.kind === "piece" && b.planId).map((b) => b.planId)).size,
    fileChars: files.reduce((n, f) => n + fileChars({ kind: IMAGE_EXT.test(f.name) ? "image" : /\.pdf$/i.test(f.name) ? "pdf" : "text", bytes: f.bytes }), 0) }),
  [served, turns, model, p.models?.fallback, text, files, p.jobScope, p.scope, p.column?.projectId, p.bookmarks]);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [fileStatus, setFileStatus] = useState<string | null>(null); // a large PDF being read in the browser (pdf-text.ts)
  const [over, setOver] = useState(false); // files dragged over the box (client call 2026-11-13)
  const [items, setItems] = useState<Suggestion[]>([]);
  const [pick, setPick] = useState(-1);
  const [picked, setPicked] = useState<{ fill: string; template: string } | null>(null); // a trade chosen from the list, cut from as written while the words are its own
  const [side, setSide] = useState(false);
  const [piece, setPiece] = useState<string | null>(null); // the piece open beside the chat
  const [gOpen, setGOpen] = useState<string | null>(null); // a Google item open beside the chat
  const [newest, setNewest] = useState(false);
  // unsaved edits in the panel's editor: a swap asks in the panel first, and nothing opens over them by itself (review 2026-12-05)
  const unsaved = useRef(false);
  const [swap, setSwap] = useState<(() => void) | null>(null);
  const onEditing = useCallback((d: boolean) => { unsaved.current = d; if (!d) setSwap(null); }, []);
  const at = useRef<string | null>(null);
  useEffect(() => { at.current = gOpen ? `g:${gOpen}` : piece; }, [gOpen, piece]);
  const leave = useCallback((to: string | null, go: () => void) => {
    if (to === at.current) return;
    if (unsaved.current) setSwap(() => () => { unsaved.current = false; setSwap(null); go(); }); else go();
  }, []);
  // a link to another page asks in the panel too while the editor has unsaved edits (review 2026-12-05)
  useEffect(() => {
    const ask = (e: MouseEvent) => {
      if (!unsaved.current || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.origin !== window.location.origin || a.getAttribute("href")!.startsWith("#") || a.closest(".ProseMirror")) return;
      e.preventDefault(); e.stopPropagation();
      const to = a.pathname + a.search + a.hash;
      setSwap(() => () => { unsaved.current = false; setSwap(null); setPiece(null); setGOpen(null); router.push(to); });
      setRight(true); setSheet(true);
    };
    document.addEventListener("click", ask, true);
    return () => document.removeEventListener("click", ask, true);
  }, [router]);
  useEffect(() => { if (p.canvasProjectId && !unsaved.current) setPiece(null); }, [p.canvasProjectId]); // pieces put into one project show that project, not the last piece (final pass 2026-12-03)
  const sec = useSections(p.sections);
  const pins = usePins(p.pins);
  const [sheet, setSheet] = useState(false);
  const [secs, setSecs] = useState(0);
  const [status, setStatus] = useState<string | null>(null); // what the agent is doing right now, while it lasts
  // an answer picked in the panel while a reply is still coming waits for it to end, then goes (client call 2026-11-26, 21:20 to 21:38)
  const [queued, setQueued] = useState<Queued | null>(null);
  const queue = useRef<Queued | null>(null); // the same, read where the turn ends
  const flush = useRef<Queued | null>(null); // taken from the queue when the turn ended: sent once its state is down
  const [answered, setAnswered] = useState<string | null>(null); // the panel whose answer is the message on its way
  const [opening, setOpening] = useState<string | null>(null); // a template opening as a project
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  const asked = useRef(0);
  const filled = useRef(false); // a question a brick put in the box is already worded: no typeahead over it

  // the server's conversation is the truth once a turn is over: a refresh after a Confirm or a turn brings its parts and cards back
  const sending = useRef(false); // set in send itself: a render's `busy` can be stale, and a props change mid-turn wiped the turn just sent
  useEffect(() => { if (!sending.current) { setTurns(p.turns); setThreadId(p.threadId); } }, [p.turns, p.threadId]);
  useEffect(() => { // the chat's own scroller, never the page (a phone's project page must not jump)
    let el = end.current?.parentElement ?? null;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);
  useEffect(() => { if (!busy) return; setSecs(0); const t = setInterval(() => setSecs((n) => n + 1), 1000); return () => clearInterval(t); }, [busy]);
  useEffect(() => { if (p.column || window.matchMedia("(max-width:1023px)").matches) return; box.current?.focus({ preventScroll: true }); }, [threadId]); // eslint-disable-line react-hooks/exhaustive-deps -- never steals focus or scroll in a column or on a phone
  // the open conversation, so /studio opened again (the rail, Back, another page's link) comes back to it; a new one forgets it
  const homeId = p.projectHome?.project.id ?? null;
  const col = !!p.column;
  /** the project new words open a conversation in: its home, or the column's project */
  const inProject = homeId ?? p.column?.projectId ?? null;
  // only a conversation with something said in it is worth coming back to: an empty one opened from a job or a project leaves the last one as it was
  const spoken = turns.length > 0;
  useEffect(() => {
    if (threadId && !spoken) return;
    const at = threadId ? `c:${threadId}` : homeId ? `p:${homeId}` : "";
    document.cookie = `${LAST_COOKIE}=${at}; path=/; max-age=${at ? 2592000 : 0}; samesite=lax`;
  }, [threadId, homeId, spoken]);
  useEffect(() => {
    const say = (e: Event) => { filled.current = true; setText((e as CustomEvent<string>).detail); setSheet(false); requestAnimationFrame(() => box.current?.focus()); };
    const reveal = () => { setSheet(true); setRight(true); };
    const show = (e: Event) => {
      const d = (e as CustomEvent<OpenWork>).detail;
      if (d.auto && unsaved.current) return;
      leave(d.workId, () => { setPiece(d.workId); setNewest(!!d.newest); setGOpen(null); });
      setRight(true); if (!d.auto) setSheet(true);
    };
    window.addEventListener(STUDIO_SAY, say); window.addEventListener(OPEN_BOARD, reveal); window.addEventListener(OPEN_WORK, show);
    return () => { window.removeEventListener(STUDIO_SAY, say); window.removeEventListener(OPEN_BOARD, reveal); window.removeEventListener(OPEN_WORK, show); };
  }, [leave]);
  useEffect(() => { if (box.current) fitBox(box.current); }, [text, turns.length]); // its placeholder changes once the first turn is in

  // the typeahead: a lookup a pause, the latest answer wins
  useEffect(() => {
    const q = text;
    const slash = q.startsWith("/");
    if (filled.current || (!q.trim() && !slash)) { filled.current = false; asked.current++; setItems([]); setPick(-1); return; } // a lookup still out is dropped, never reopens the list
    const n = ++asked.current;
    const t = setTimeout(async () => {
      try {
        const after = turns.some((x) => x.role === "assistant" && !x.live); // words may point back at an answer ("create a plan for this")
        const r = await fetch(`/api/studio/suggest?q=${encodeURIComponent(slash ? q.slice(1) : q)}${slash ? "&slash=1" : ""}${after ? "&after=1" : ""}`, { cache: "no-store" });
        const j = (await r.json()) as { items: Suggestion[] };
        if (n === asked.current && document.activeElement === box.current) { setItems(j.items); setPick(-1); } // only while the box is being typed in
      } catch { /* a missed lookup is no suggestion, never an error */ }
    }, slash ? 0 : 140);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps -- the turns are read when the words change, not a lookup of their own

  // reopened while its answer is still being written (design/31 G8): say so, and read the page again until it is kept
  // it follows the answer as it is written (turn/resume), then reads the page for the kept turn; the stream gone, it reads it again in 3 s
  const following = useRef(false);
  useEffect(() => {
    if (!p.running || sending.current || !p.threadId || following.current) return; // its own setBusy must not re-run it: busy is not a dependency
    following.current = true;
    const ac = new AbortController();
    const live: ChatTurn = { id: uid(), role: "assistant", body: "", parts: [], live: true };
    const edit = (f: (t: ChatTurn) => ChatTurn) => setTurns((all) => all.map((t) => (t.id === live.id ? f(t) : t)));
    void (async () => {
      try {
        const res = await fetch(`/api/studio/turn/resume?threadId=${p.threadId}`, { signal: ac.signal });
        if (res.status === 200 && (res.headers.get("content-type") ?? "").includes("text/event-stream")) {
          setTurns((t) => [...t, live]); setBusy(true);
          await readTurn(res, (event, data) => { if (event !== "thread") foldTurn(event, data, edit, setStatus); });
        }
      } catch { if (!ac.signal.aborted) await new Promise((r) => setTimeout(r, 3000)); }
      finally { if (!ac.signal.aborted) { following.current = false; setBusy(false); setStatus(null); router.refresh(); } }
    })();
    // a cleaned-up follow gives the guard back, so the effect's next run follows again (QA 2026-12-03: the remount never resumed)
    return () => { ac.abort(); following.current = false; };
  }, [p.running, p.threadId, router]);
  // another conversation still answering (left mid-reply): the page is read again every few seconds until it is done, so its sidebar
  // label clears and its reply is waiting when opened (Xeeno 2026-11-28: "in Claude the reply comes")
  const elsewhere = p.threads.some((t) => t.running && t.id !== threadId);
  useEffect(() => {
    if (!elsewhere) return;
    const t = setInterval(() => { if (!sending.current && !document.hidden) router.refresh(); }, 5000); // never while the tab is hidden (design/38 #21)
    return () => clearInterval(t);
  }, [elsewhere, router]);
  const [flowCard, setFlowCard] = useState<TplCard | null>(null); // a template idea picked: its questions, as from the Templates window (design/32)
  const [templateErr, setTemplateErr] = useState<string | null>(null); // a template that did not open, said under the window
  const liveTid = useRef<string | null>(null); // the conversation of the turn being answered, for Stop
  const editing = useRef<string | null>(null); // the member message Edit opened in the box: sending replaces it, the old one kept as a version (design/31 G9)
  const [replyTo, setReplyTo] = useState<ReplyTo | null>(null);
  useEffect(() => {
    const on = (e: Event) => { if (!(e.target instanceof Node) || !box.current?.closest("section")?.contains(e.target)) return; setReplyTo((e as CustomEvent<ReplyTo>).detail); requestAnimationFrame(() => box.current?.focus()); };
    window.addEventListener(REPLY_EVENT, on);
    return () => window.removeEventListener(REPLY_EVENT, on);
  }, []);
  const send = useCallback(async (raw: string, template?: string, again?: boolean) => {
    const attached = template ? [] : files; // a trade picked from the list is cut as written, without files
    const typed = raw.trim() || (attached.length ? `Read the attached ${attached.length === 1 ? "file" : "files"} and tell me what matters for what I am building.` : "");
    if (typed.length < 2 || busy || sending.current || !p.gate.ok) return;
    const latest = turns.at(-1);
    const waiting = template ? undefined : waitingCard(latest, typed);
    if (waiting) { setText(""); window.dispatchEvent(new CustomEvent(SAID_YES, { detail: waiting.id.slice(5) })); return; }
    const message = !threadId && !inProject ? withContext(typed, other) : withReply(typed, template || again || splitReply(typed).reply ? null : replyTo);
    if (!template) setReplyTo(null);
    // Retry (the last message), or a send after Edit (any message of the member's): it and what follows go from here, and on the server they
    // are set aside as a version to switch back to (say's `redo`, branching as in Claude)
    const edited = !template && again !== false && editing.current && turns.some((t) => t.id === editing.current && t.role === "member") ? editing.current : null;
    const redo: string | true | null = !threadId || template ? null : edited ?? (again === true && latestPair(turns) ? true : null);
    editing.current = null;
    if (redo) setTurns((t) => { const i = typeof redo === "string" ? t.findIndex((x) => x.id === redo) : t.length - 2; return i >= 0 ? t.slice(0, i) : t; });
    if (threadId) keepDraft(threadId, ""); // sent: nothing of it waits to come back
    const sent = sentCount(turns, redo); setSentTo(sent);
    if (threadId) SENT.set(threadId, sent);
    const unsent = (id: string | null) => { setSentTo(0); if (id) SENT.delete(id); }; // a send the server never kept waits for nothing
    sending.current = true; setText(""); asked.current++; setItems([]); setBusy(true);
    if (attached.length) { setFiles([]); setFileErr(null); }
    const mine: ChatTurn = { id: uid(), role: "member", body: attached.length ? `${message}\n\n(Attached to this message: ${attached.map((f) => f.name).join(", ")})` : message, parts: [] };
    const live: ChatTurn = { id: uid(), role: "assistant", body: "", parts: [], live: true };
    setTurns((t) => [...t, mine, live]);
    const edit = (f: (t: ChatTurn) => ChatTurn) => setTurns((all) => all.map((t) => (t.id === live.id ? f(t) : t)));
    const ac = new AbortController(); stop.current = ac;
    let tid = threadId;
    liveTid.current = tid;
    let heard = false; // the server took the message: a drop after this is "lost", before it "unsent"
    try {
      if (!tid && inProject) { // the first words on a project's home start a new conversation inside it; in its column, its own conversation
        const o = await openProjectAction(inProject, !col);
        if (!o.ok) { unsent(tid); edit((t) => ({ ...t, live: false, parts: [{ type: "text", text: o.says }] })); return; }
        tid = (o.shows as { threadId: string }).threadId; setThreadId(tid);
      }
      const res = await fetch("/api/studio/turn", { method: "POST", signal: ac.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: tid, message, as, op: uid(), ...(template ? { template } : {}), ...(!tid && goal ? { goal } : {}), ...(p.column?.screen ? { screen: p.column.screen.path, screenName: p.column.screen.name } : {}), ...(redo ? { redo } : {}), ...(attached.length ? { files: attached.map((f) => ({ name: f.name, data: f.data })) } : {}) }) });
      if (!(res.headers.get("content-type") ?? "").includes("text/event-stream")) {
        const o = (await res.json().catch(() => null)) as { says?: string } | null;
        unsent(tid);
        // the server's own refusal is said as it wrote it; a reply that is not one reads as the line under the turn (Failed.tsx)
        edit((t) => (o?.says ? { ...t, live: false, parts: [{ type: "text", text: o.says }] } : { ...t, live: false, end: "unsent" }));
        return;
      }
      heard = true;
      await readTurn(res, (event, data) => {
        if (event === "thread") { tid = String(data.threadId); liveTid.current = tid; SENT.set(tid, sent); if (!threadId && !inProject) { setThreadId(tid); if (!col) window.history.replaceState(null, "", `/studio?c=${tid}`); } }
        else { if (event === "done" && data.context) setServed(data.context as ContextMeter); if (event === "done" && typeof data.balance === "number") setCreditsLeft(data.balance); foldTurn(event, data, edit, setStatus); }
      });
    } catch (e) {
      // one line under the turn, never a second bubble: a card already drawn in it says its own state (Kirill 2026-12-08: "one sentence is enough")
      if (!heard) unsent(tid);
      edit((t) => ({ ...t, end: (e as Error).name === "AbortError" ? "stopped" : heard ? "lost" : "unsent" }));
    } finally {
      sending.current = false; edit((t) => (ac.signal.aborted ? stoppedTurn({ ...t, live: false }) : { ...t, live: false })); setBusy(false); setStatus(null); stop.current = null;
      // an answer queued while it ran goes next, once this turn's state is down; the page is read again when that one ends
      const next = queue.current; queue.current = null; setQueued(null);
      if (next && !ac.signal.aborted) flush.current = next;
      else if (!ac.signal.aborted) {
        // the canvas, the cards' states and the balance, from the server; with no conversation made (refused before it began), or a stopped turn (its line is kept a moment later), the reply stays
        // on its own conversation a replace can come from the router's cache, old canvas and all (QA 2026-10-29); off the Studio, stay put
        const here = new URL(location.href);
        if (tid && here.pathname === "/studio") {
          if (here.searchParams.get("c") === tid) router.refresh();
          else { keepDraft(tid, box.current?.value ?? ""); router.replace(`/studio?c=${tid}`, { scroll: false }); } // drawn again under its id: what is being typed comes along
        } else if (tid && col) router.refresh(); // the project beside it: its map, results and credits as the turn left them
      }
    }
  }, [busy, threadId, inProject, col, as, p.gate.ok, router, goal, other, files, turns, replyTo]);
  // the Studio offered a template in the conversation: the same questions as the Templates window; one without any is taken in words (design/32)
  const openOffer = (label: string) => {
    setTemplateErr(null);
    void templateCardAction(label).then((c) => { if (c?.questions.length) setFlowCard(c); else if (c) void send(`Start from the ${c.title} template`, undefined, false); else setTemplateErr("That template is gone"); }, () => setTemplateErr("Connection lost"));
  };
  useEffect(() => {
    if (busy || !flush.current) return;
    const n = flush.current; flush.current = null;
    if (n.key) setAnswered(n.key); void send(n.m);
    if (!sending.current) router.refresh(); // it did not go (a card pressed instead, or nothing to send): read the page as the turn's end would have
  }, [busy, send, router]);
  // Stop drops a queued answer with the turn: nothing more goes
  // the turn runs on when the tab closes (design/31 G8): Stop says so to the server, then stops reading
  const halt = () => { const typed = queue.current && !queue.current.key ? queue.current.m : null; queue.current = null; setQueued(null); if (typed) fillBox(typed); const t = liveTid.current; if (t) void fetch("/api/studio/turn/stop", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: t }) }).catch(() => {}); stop.current?.abort(); };

  // words typed on the project's page are sent here once, as the member's own message, then dropped (AskStudio)
  useEffect(() => {
    if (!inProject) return;
    try {
      const a = JSON.parse(sessionStorage.getItem(ASK_KEY) ?? "null") as { projectId?: string; text?: string } | null;
      if (a?.projectId !== inProject || !a.text) return;
      sessionStorage.removeItem(ASK_KEY);
      void send(a.text);
    } catch { /* nothing kept */ }
  }, [inProject]); // eslint-disable-line react-hooks/exhaustive-deps

  const accept = (s: Suggestion) => { setText(s.fill); setPicked(s.template ? { fill: s.fill, template: s.template } : null); setItems([]); setPick(-1); box.current?.focus(); };
  const dict = useDictation(setText, !!p.serverDictation);
  const submit = () => {
    dict.cut();
    // a message typed mid-reply waits and joins anything queued (client chat 2026-12-02, Kirill)
    if (busy || sending.current) {
      const m = text.trim();
      if (m.length < 2 || !p.gate.ok) return;
      const q = { m: queue.current ? `${queue.current.m}\n\n${m}` : m, key: queue.current?.key ?? "" };
      queue.current = q; setQueued(q); setText(""); editing.current = null;
      if (liveTid.current ?? threadId) keepDraft((liveTid.current ?? threadId)!, "");
      return;
    }
    const t = tradeToSend(picked, text); setPicked(null); void send(text, t); };
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (items.length && e.key === "ArrowDown") { e.preventDefault(); setPick((i) => (i + 1) % items.length); return; }
    if (items.length && e.key === "ArrowUp") { e.preventDefault(); setPick((i) => (i <= 0 ? items.length - 1 : i - 1)); return; }
    if (items.length && pick >= 0 && (e.key === "Enter" || e.key === "Tab")) { e.preventDefault(); accept(items[pick]!); return; }
    if (e.key === "Escape") { if (items.length) setItems([]); else if (stop.current) halt(); return; }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };
  const empty = turns.length === 0;
  // an empty conversation about one held job or one project says so, and offers questions about it rather than things to build
  const scoped = !!(p.jobScope || p.scope);
  const intro = p.jobScope ? { kicker: "A job you are working on", title: p.jobScope.title, asks: ["Where does this job stand?", "What is due next, and when?", "What did the poster ask for?"] }
    : p.scope ? { kicker: "Project", title: p.scope.title, asks: ["How is this project moving?", "Which jobs are close to due or late?", "What is still to be paid?"] }
    : { kicker: null, title: "What are we building?", asks: [] };
  const shelf = !scoped && !p.projectHome && (p.templates?.length ?? 0) > 0;
  const times = p.models?.choices.find((c) => c.id === model)?.times ?? 1; // a turn is charged at the picked model's weight (review 2026-11-17)
  const turnCost = weighed(p.cost.turn, times);
  const retryCost = turnCost ? `${turnCost} credit${turnCost === 1 ? "" : "s"}` : "free";
  // the choice panel: the newest answer's, drawn as soon as it streams in; while a reply is coming the one before it stays usable, unless what
  // is on its way is its own answer (client call 2026-11-26, 21:20: "I don't know why I can't click on anything here"). Keyed by its questions,
  // so the stored turn replacing the streamed one never starts it over (26:39 to 27:06)
  const scope = threadId ?? homeId ?? "";
  const lastAsk = useMemo(() => {
    if (behind) return null;
    const a = turns.at(-1);
    const own = a?.role === "assistant" ? asAsk(a) : undefined;
    const ask = own ?? (a?.live && turns.at(-2)?.role === "member" && turns.at(-3)?.role === "assistant" ? asAsk(turns.at(-3)) : undefined);
    const key = ask ? walkKey(ask.questions, scope) : "";
    return ask && (own || key !== answered) ? { ask, key } : null;
  }, [turns, answered, scope, behind]);
  const sayAsk = (m: string, key: string) => {
    if (busy || sending.current) { const q = { m, key }; queue.current = q; setQueued(q); return; }
    setAnswered(key); void send(m);
  };
  const unqueue = () => { queue.current = null; setQueued(null); };
  const takeBack = () => { const q = queue.current; unqueue(); if (q) fillBox(q.m); }; // the waiting message back in the box to change
  const fillBox = (m: string) => { filled.current = true; setText(m); requestAnimationFrame(() => { const b = box.current; if (b) { b.focus(); b.setSelectionRange(m.length, m.length); } }); };
  // the newest question and its answer: the pair that can be asked again or reworded
  const pair = useMemo(() => latestPair(turns), [turns]);
  const lastChips = useMemo(() => { const a = [...turns].reverse().find((t) => t.role === "assistant"); return a && !a.live ? (a.parts.find((x) => x.type === "chips") as Extract<Part, { type: "chips" }> | undefined)?.items ?? [] : []; }, [turns]);

  // the project this chat is in; the full Studio can move it, a project's own column cannot
  const home = p.scope ?? p.projectHome?.project ?? null;
  // a column's header already names its project, so the pill shows only in the full Studio (user 2026-12-09)
  const pill = home && !col ? <ProjectPill id={home.id} title={home.title} others={p.projects.filter((r) => r.id !== home.id).map(({ id, title }) => ({ id, title }))} /> : null;

  const composer = (
    <form className="relative grid gap-1.5" onSubmit={(e) => { e.preventDefault(); submit(); }}
      onDragOver={(e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); e.dataTransfer.dropEffect = p.gate.ok && !busy ? "copy" : "none"; if (p.gate.ok && !busy) setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={async (e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); setOver(false); if (!p.gate.ok || busy || !e.dataTransfer.files.length) return; const r = await pickFiles(e.dataTransfer.files, files, setFileStatus); setFiles(r.files); setFileErr(r.error); }}>
      {queued && !queued.key && (
        <div role="status" className="rounded-[16px] border border-line bg-surface px-3.5 py-2 flex items-center gap-3 min-w-0">
          <span className="min-w-0 flex-1 grid"><b className="text-[12.5px] font-semibold text-ink">Queued, it goes when this reply ends</b><span className="text-[12.5px] text-ink-3 truncate" title={queued.m}>{queued.m}</span></span>
          <button type="button" onClick={takeBack} className="tap-44 shrink-0 rounded-full border border-line px-3 py-1 text-[12.5px] font-semibold hover:bg-sunk">Change</button>
          <button type="button" onClick={unqueue} aria-label="Remove the queued message" className="tap-44 shrink-0 grid place-items-center size-9 rounded-full text-ink-2 hover:bg-sunk"><Icon name="x" size={14} /></button>
        </div>
      )}
      {items.length > 0 && <SuggestList items={items} pick={pick} slash={text.startsWith("/")} query={text.startsWith("/") ? text.slice(1) : text} onPick={accept} onHover={setPick} />}
      <div className="composer"><div className="@container relative rounded-[22px] bg-surface px-4 pt-3 pb-2.5 grid gap-2">
        {over && <div aria-hidden className="drop-veil absolute inset-0 z-10 rounded-[22px] grid place-items-center text-[13.5px] font-semibold text-brand-ink bg-brand-soft/90 border-2 border-dashed border-brand pointer-events-none">Drop a PDF, image or text file to attach it</div>}
        <AttachedFiles files={files} error={fileErr} status={fileStatus} onRemove={(i) => setFiles((f) => f.filter((_, j) => j !== i))} />
        {pill && <div className="flex min-w-0">{pill}</div>}
        {replyTo && (
          <div className="flex items-start gap-2 min-w-0 rounded-[12px] bg-sunk pl-3 pr-1 py-1.5 border-l-[3px] border-brand">
            <span className="min-w-0 flex-1 grid"><b className="text-[12px] font-semibold text-ink-2">Replying to {replyTo.who === "you" ? "your message" : "the Studio"}</b><span className="text-[12.5px] text-ink-3 line-clamp-2 break-words">{replyTo.text}</span></span>
            <button type="button" onClick={() => { setReplyTo(null); box.current?.focus(); }} aria-label="Cancel the reply" className="tap-44 shrink-0 grid place-items-center size-8 rounded-full text-ink-2 hover:bg-surface"><Icon name="x" size={14} /></button>
          </div>
        )}
        <label htmlFor="studio-box" className="sr-only">Message the Studio</label>
        <textarea id="studio-box" ref={box} value={text} onChange={(e) => { dict.cut(); setText(e.target.value); if (!e.target.value.trim()) editing.current = null; if (liveTid.current ?? threadId) keepDraft((liveTid.current ?? threadId)!, e.target.value); }} onKeyDown={onKey} onBlur={() => { asked.current++; setItems([]); setPick(-1); }} /* clicking the thread closes the list, so it never covers the answer */ rows={1} maxLength={4000} disabled={!p.gate.ok}
          role="combobox" aria-expanded={items.length > 0} aria-autocomplete="list" aria-controls="studio-suggest"
          placeholder={col && !p.column?.projectId ? "Ask anything, or type / for what I can do" : empty && p.projectHome ? `Start a conversation about ${p.projectHome.project.title}` : empty && scoped ? "Ask about it in your own words" : empty ? "Describe what you want to build, or ask anything" : "Reply, change the plan, or type / for what I can do"}
          className="w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink outline-none focus-visible:outline-none placeholder:text-ink-3 min-h-[26px]" style={{ outline: "none" }} /* the box around it shows focus */ />
        {/* one row in the Studio's order; narrow, Best quality moves into the model's menu (user 2026-12-09) */}
        <div className="flex items-center gap-1 @sm:gap-3">
          {/* the model picker sits where the reason would (Kirill 2026-11-22); with one model or the company's own key there is nothing to pick */}
          <div className="min-w-0 flex-1 flex items-center gap-1.5">{p.gate.ok ? (p.models && <span className="min-w-0 flex items-center gap-1.5"><ModelPick choices={p.models.choices} initial={p.models.picked} disabled={busy} onPick={(m) => { track("studio.model", { model: m }); setModel(m); }} more fallback={p.models.fallback} best={p.models.best} /></span>) : <span className="text-[12px] text-ink-2 truncate">{p.gate.why}</span>}{p.connector}</div>
          <div className="flex items-center gap-0.5 @sm:gap-2 shrink-0 ml-auto">
          {/* a project's chat holds its plan from the first word, so its meter shows from the start (Kirill, Telegram 2026-12-07) */}
          {/* one meter in every chat from the first word, the credits in it (Checklist 33): what a message costs is said there, not beside each message */}
          <ContextRing words meter={meter} modelLabel={p.models?.choices.find((c) => c.id === meter.model)?.label} credits={creditsLeft === null ? null : { left: creditsLeft, turn: turnCost }} />
          <AttachButton disabled={!p.gate.ok || busy} cost={weighed(p.cost.doc ?? 0, times)} onPick={async (list) => { const r = await pickFiles(list, files, setFileStatus); setFiles(r.files); setFileErr(r.error); }} />
          {dict.supported && <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={!p.gate.ok} onToggle={() => dict.toggle(text)} />}
          {busy && text.trim().length >= 2 && <button type="submit" aria-label="Send, it goes when this reply ends" title="Queue it: it goes when this reply ends" className="hit-44 group shrink-0 w-9 h-9 rounded-[12px] grid place-items-center bg-brand text-[#1b1420] hover:bg-brand-lo active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"><Icon name="arrow" size={17} /></button>}
          {busy
            ? <button type="button" onClick={() => { track("studio.stop"); halt(); }} aria-label="Stop" className="btn-depth btn-dark shrink-0 h-9 px-4 rounded-full bg-ink text-paper text-[12.5px] font-semibold inline-flex items-center gap-2"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px] bg-paper" />Stop · {secs}s</button>
            : /* no ring and no halo (Kirill 2026-11-22): a plain square, the arrow slides on hover and focus; ink on persimmon is #1b1420.
                 Files alone can be sent: the message is then "read the attached" (client call 2026-11-13) */
              <button type="submit" disabled={(text.trim().length < 2 && !files.length) || !p.gate.ok} aria-label="Send" className="hit-44 group shrink-0 w-9 h-9 rounded-[12px] grid place-items-center bg-brand text-[#1b1420] transition-colors duration-200 hover:bg-brand-lo active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none disabled:bg-transparent disabled:text-ink-3 disabled:active:scale-100"><Icon name="arrow" size={17} className="transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-enabled:group-hover:translate-x-[3px] motion-safe:group-focus-visible:translate-x-[3px] motion-reduce:transition-none" /></button>}
          </div>
        </div>
      </div></div>
    </form>
  );

  // the screen's own width, the page's centred column broken out of: rail to window edge, measured so no scrollbar makes it overflow
  const frame = useRef<HTMLDivElement>(null);
  const [bleed, setBleed] = useState<{ width: number; left: number } | null>(null);
  const [span, setSpan] = useState<{ top: number; tail: number } | null>(null);
  useLayoutEffect(() => {
    if (col) return; // a column sits in the project's own layout
    const fit = () => {
      const el = frame.current?.parentElement; if (!el) return;
      const rail = window.matchMedia("(min-width: 768px)").matches ? 72 : 0;
      const vw = document.documentElement.clientWidth;
      setBleed({ width: vw - rail, left: rail - (el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft || "0")) }); // from the content edge, inside the page's padding
      // header and foot as drawn, so the page itself never scrolls (design/29 §Fit)
      const box = frame.current!.getBoundingClientRect(), foot = frame.current!.closest("main")?.querySelector(":scope > footer")?.getBoundingClientRect();
      const top = Math.round(box.top + window.scrollY), tail = foot ? Math.round(foot.bottom - box.bottom) : 0;
      setSpan((s) => (s?.top === top && s.tail === tail ? s : { top, tail }));
    };
    // re-measured whenever the page's width moves: a vertical scrollbar appearing after the first measure made it a few pixels too wide
    fit(); window.addEventListener("resize", fit);
    const ro = new ResizeObserver(fit); ro.observe(document.documentElement);
    return () => { window.removeEventListener("resize", fit); ro.disconnect(); };
  }, [col]);
  // the sides fold away and the canvas widens by dragging its edge; kept per browser, a convenience only
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  // the plan folds like a drawer (user 2026-11-25: "the animation is not proper"): the column eases shut while the plan, kept at its own
  // width and held to the right edge, slides out and fades; opening eases the column back and the plan deals in. A drag of an edge
  // follows the pointer with no easing; reduced motion folds at once
  const [folding, setFolding] = useState(false);
  const [resizing, setResizing] = useState(false);
  const foldPlan = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setRight(false); return; }
    setFolding(true);
    window.setTimeout(() => { setRight(false); setFolding(false); }, 460);
  };
  // what a turn saved, edited or drafted in the member's Google opens beside the chat by itself, as a made piece does (owner 2026-12-05)
  const g = useMemo(() => googleItems(turns, p.drive ?? []), [turns, p.drive]);
  const gItems = g.items.filter((x) => x.kind !== "mail" || !x.mail?.sent || x.key === gOpen); // a sent mail's tab goes with the next load
  const gShown = gItems.find((x) => x.key === gOpen) ?? null;
  const touched = useRef<string | null>(null);
  const lastTurn = turns.at(-1)?.id;
  useEffect(() => {
    const l = g.last;
    if (!l?.touch || touched.current === l.touch) return;
    const fresh = touched.current !== null || l.touch.startsWith(`${lastTurn}:`); // on load, only what the newest answer did
    touched.current = l.touch;
    if (fresh && !l.mail?.sent && !unsaved.current) { setGOpen(l.key); setPiece(null); setRight(true); }
  }, [g.last, lastTurn]);
  const openG = (key: string) => { leave(`g:${key}`, () => { setGOpen(key); setPiece(null); }); setSheet(true); };
  const tabs: PanelTab[] = [];
  const merged = new Set<string>();
  for (const t of p.tabs ?? []) {
    // a piece saved to Drive is the same tab, opening its Drive copy
    const d = t.plans ? undefined : gItems.find((x) => x.plan === t.id && x.kind !== "mail");
    if (d) { merged.add(d.key); tabs.push({ key: d.key, label: `${t.label} (${G_WORD[d.kind]})`, icon: G_ICON[d.kind], current: gOpen === d.key, onPick: () => openG(d.key) }); continue; }
    tabs.push({ key: t.id, label: t.label, icon: t.plans ? "folder" : "bolt", badge: t.plans ? `Project · ${t.plans.length}` : undefined, href: threadId ? `/studio?c=${threadId}&plan=${t.id}` : `/studio?project=${homeId}&plan=${t.id}`,
      current: !gOpen && !piece && !!p.canvasPlanId && (t.id === p.canvasPlanId || !!t.plans?.includes(p.canvasPlanId)), onPick: () => leave(null, () => { setGOpen(null); setPiece(null); }) });
  }
  for (const x of gItems) if (!merged.has(x.key)) tabs.push({ key: x.key, label: x.kind === "mail" ? x.name : `${x.name} (${G_WORD[x.kind]})`, icon: G_ICON[x.kind], current: gOpen === x.key, onPick: () => openG(x.key) });
  // every piece made here, one press away, and a piece the member asked the Studio to show opens beside the chat (owner 2026-12-05)
  const pieceIds = useMemo(() => piecesOf(turns), [turns]);
  const { made, all: versions } = usePieces(pieceIds);
  if (piece) tabs.push({ key: `w:${piece}`, label: versions.find((w) => w.id === piece)?.title ?? "Made piece", icon: "bolt", current: !gOpen });
  const madeExtra: MadeExtra[] = gItems.map((x) => ({ key: x.key, name: x.name, kind: x.kind === "mail" ? "Draft mail" : `Google ${G_WORD[x.kind]}`, icon: G_ICON[x.kind], onPick: () => openG(x.key) }));
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const t = turns.at(-1);
    const x = t?.role === "assistant" ? t.parts.find((q) => q.type === "work" && q.open) : undefined;
    // counted, not the turn's id: a live turn is given a new id once it is stored (review 2026-12-05)
    const at = x?.type === "work" ? `${turns.filter((u) => u.role === "assistant" && u.parts.some((q) => q.type === "work" && q.open)).length}:${x.workId}` : "";
    // only an answer given since the page opened: a reload does not open it again (review 2026-12-05)
    if (shown.current === null) { shown.current = at; return; }
    if (x?.type !== "work" || shown.current === at) return;
    shown.current = at; openWork(x.workId);
  }, [turns]);
  const strip = <PanelTabs tabs={tabs} />;
  const opened = gShown ? <DrivePanel key={gShown.key} item={gShown} onClose={() => setGOpen(null)} onDirty={onEditing} swap={swap} onStay={() => setSwap(null)} />
    : piece ? <WorkPanel key={piece} workId={piece} newest={newest} onClose={() => setPiece(null)} onDirty={onEditing} swap={swap} onStay={() => setSwap(null)} /> : null;
  const [cw, setCw] = useState(440);
  const [lw, setLw] = useState(300);
  useEffect(() => { try { const k = JSON.parse(localStorage.getItem("studio.layout") ?? "{}"); if (typeof k.left === "boolean") setLeft(k.left); if (typeof k.right === "boolean") setRight(k.right); if (typeof k.lw === "number") setLw(Math.min(420, Math.max(240, k.lw))); if (typeof k.cw === "number") setCw(Math.min(900, Math.max(320, k.cw))); } catch { /* a private window */ } }, []);
  useEffect(() => { try { localStorage.setItem("studio.layout", JSON.stringify({ left, right, cw, lw })); } catch { /* not kept */ } }, [left, right, cw, lw]);
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const edge = frame.current!.getBoundingClientRect().right;
    const move = (m: PointerEvent) => setCw(Math.min(900, Math.max(320, edge - m.clientX)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; setResizing(false); };
    document.body.style.userSelect = "none"; setResizing(true);
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const dragLeft = (e: React.PointerEvent) => {
    e.preventDefault();
    const edge = frame.current!.getBoundingClientRect().left;
    const move = (m: PointerEvent) => setLw(Math.min(420, Math.max(240, m.clientX - edge)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; setResizing(false); };
    document.body.style.userSelect = "none"; setResizing(true);
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const marks = p.bookmarks ?? [];
  const hasSide = !col && (!!p.canvas || marks.length > 0 || !!piece || gItems.length > 0);
  const cols = `${left ? `${lw}px` : "52px"} minmax(0,1fr)${hasSide ? ` ${right && !folding ? `${cw}px` : "52px"}` : ""}`;

  return (
    <div ref={frame} className={col ? "studio-chat studio-col flex flex-col flex-1 min-h-[520px]" : `studio-chat relative grid md:[grid-template-columns:var(--md-cols)] lg:[grid-template-columns:var(--lg-cols)] ${resizing ? "" : "transition-[grid-template-columns] duration-[460ms] ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none"} h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-3.5rem)] md:h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-0.75rem)] border-t border-line bg-paper`}
      style={col ? undefined : { ...(bleed ? { width: bleed.width, marginLeft: bleed.left } : {}), ...(span ? { ["--top" as string]: `${span.top}px`, ["--tail" as string]: `${span.tail}px` } : {}), ["--md-cols" as string]: `${left ? `${lw}px` : "52px"} minmax(0,1fr)`, ["--lg-cols" as string]: cols }}>
      {/* conversations: a column on a wide screen that folds to a strip, a sheet on a phone */}
      {!col && <aside aria-label="Conversations" className={`${side ? "fixed inset-0 z-40 bg-paper p-4 flex" : "hidden"} flex-col min-h-0 @container md:static md:flex md:border-r md:border-line md:bg-sunk/40 ${left ? "md:p-3" : "md:p-1.5"}`}>
        {left || side ? (
          <Sidebar threads={p.threads} threadId={threadId} projects={p.projects} work={p.work} plans={p.plans} canvasPlanId={p.canvasPlanId} projectId={p.scope?.id ?? homeId} jobId={p.jobScope?.id ?? null} readProject={p.scope?.id ?? homeId ?? p.planProject ?? null}
            open={sec.open} onSection={sec.toggle} pins={pins} onNavigate={() => setSide(false)} onClose={() => setSide(false)} onFold={() => setLeft(false)} />
        ) : (
          <div className="grid gap-1.5 justify-items-center pt-1">
            <Link href="/studio?new=1" aria-label="New conversation" title="New conversation" className="btn-depth btn-dark w-10 h-10 grid place-items-center rounded-full bg-ink text-paper text-[18px] leading-none transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">+</Link>
            <button type="button" onClick={() => setLeft(true)} aria-label="Show the conversations" title="Show the conversations" className="w-10 h-10 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">»</button>
            <Link href="/projects" aria-label="Projects" title="Projects" className="w-10 h-10 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="folder" size={16} /></Link>
          </div>
        )}
      </aside>}

      {left && !col && <ResizeGrip label="Drag to widen the conversations" value={lw} min={240} max={420} edge="right" onChange={setLw} onDrag={dragLeft} className="hidden md:block" style={{ left: lw }} />}

      <section aria-label="The conversation" className="relative flex flex-col flex-1 min-h-0 min-w-0">{/* fills a column, so its box sits at the foot even before the first message (user 2026-12-09) */}
        {!col && <div className="md:hidden flex items-center justify-between px-4 py-2 border-b border-line">
          <button type="button" onClick={() => setSide(true)} className="h-9 px-3 rounded-full bg-sunk text-[12.5px] font-semibold">Conversations</button>
          {hasSide && <button key={p.canvasPlanId ?? "plan"} /* a new plan replays the nudge (client call 2026-11-07) */ type="button" onClick={() => setSheet(true)} className="btn-depth btn-dark plan-nudge lg:hidden h-9 px-3 rounded-full bg-ink text-paper text-[12.5px] font-semibold truncate max-w-[70%]">{gShown ? gShown.name : piece ? "The piece" : p.canvas ? "The plan" : marks.length ? `Bookmarks · ${marks.length}` : "Your Google"}{p.canvas && p.planSays && <span className="font-normal opacity-80"> · {p.planSays}</span>}</button>}
        </div>}
        {!col && !empty && (made.length > 0 || madeExtra.length > 0) && <div className={`px-4 pt-2 ${hasSide && right ? "lg:hidden" : ""}`}><MadeHere ws={made} extra={madeExtra} /></div>}
        {p.missing && <p role="status" className="px-4 pt-3 text-[13px] text-ink-2">{p.missing}</p>}
        {p.scope && !empty && !col && <ScopeBanner scope={p.scope} />}{/* an empty one says what it is about in its own heading */}
        {p.jobScope && !empty && !col && <JobBanner job={p.jobScope} />}
        {hasSide && <button key={p.canvasPlanId ?? "plan"} type="button" onClick={() => setSheet(true)} className="btn-depth btn-dark plan-nudge hidden md:inline-flex lg:hidden absolute right-4 top-3 z-10 h-9 px-3 items-center rounded-full bg-ink text-paper text-[12.5px] font-semibold">{gShown ? gShown.name : piece ? "The piece" : p.canvas ? "The plan" : marks.length ? `Bookmarks · ${marks.length}` : "Your Google"}{p.canvas && p.planSays && <span className="font-normal opacity-80">&nbsp;· {p.planSays}</span>}</button>}
        {/* a template's own questions, from the ideas or from the Studio's offer in a conversation (design/32): one panel wherever it opens */}
        {flowCard && <TemplateFlow key={flowCard.label} known={known} card={flowCard} price={p.cost.cut + turnCost} ai={!!p.aiCuts} why={p.gate.ok ? null : p.gate.why} onClose={() => setFlowCard(null)} onBuild={(req) => {
                const c = flowCard; setFlowCard(null); setOpening(c.title);
                void startTemplateAction({ title: c.title, label: c.label, as, threadId, ...req }).then((o) => { if (o.ok && o.href) router.push(o.href); else { setOpening(null); setTemplateErr(o.ok ? "That did not go through" : o.says); } }, () => { setOpening(null); setTemplateErr("Connection lost"); });
              }} />}
        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0">
          {empty && p.column ? (
            <ColumnIntro lead={p.column.lead} addJob={!!p.column.projectId} asks={p.column.suggestions} disabled={!p.gate.ok || busy} onAsk={(a) => { if (a === ADD_JOB) fillBox("Add a job: "); else if (!(isPostAsk(a) && askReviewRun() === "opened")) void send(a); }} />
          ) : empty && p.projectHome ? (
            <ProjectHome project={p.projectHome.project} threads={p.projectHome.threads} composer={composer} pinned={pins.ids.project.includes(p.projectHome.project.id)} onPin={() => pins.toggle("project", p.projectHome!.project.id)} />
          ) : empty && opening ? (
            /* a template opening as a project: the wait in the middle of the screen, never a blank one (client call 2026-11-26, 26:17) */
            <div className="min-h-full grid place-items-center px-4 py-10"><WaitStage line="Opening it as a project" size="lg" /></div>
          ) : empty ? (
            /* one screen, nothing to scroll (user 2026-11-24), all of it in the middle: the templates' reel, a breath, then the question, the four
               choices, the box and the ideas (user 2026-11-25); the reel alone runs the conversation's full width (user 2026-11-27: "can this
               go full width, just this"), the rest keeps its column */
            <div className="@container/studio min-h-full grid grid-cols-[minmax(0,1fr)] w-full content-center py-6">
              {/* Rohit's Templates button (client call 2026-11-13), a window holding every template (2026-11-24), opened from a strip (2026-11-25) */}
              {!scoped && <div className="mb-11 min-w-0"><TemplateCards known={known} cards={p.starterCards ?? []} disabled={!p.gate.ok} onPick={(c) => {
                const ask = () => { setOpening(null); void send(c.title, c.label); }; // no project made: the template's questions in the chat, as before
                setOpening(c.title);
                void startTemplateAction({ title: c.title, label: c.label, as, threadId }).then((o) => (o.ok && o.href ? router.push(o.href) : ask()), ask);
              }}
                templates={p.templates ?? []} price={p.cost.cut + turnCost} ai={!!p.aiCuts} why={p.gate.ok ? null : p.gate.why} onBuild={(req, c) => { // answered: the template fitted to the answers, opened as a project (design/32)
                  setOpening(c.title);
                  void startTemplateAction({ title: c.title, label: c.label, as, threadId, ...req }).then((o) => { if (o.ok && o.href) router.push(o.href); else { setOpening(null); setTemplateErr(o.ok ? "That did not go through" : o.says); } }, () => { setOpening(null); setTemplateErr("Connection lost"); });
                }} /></div>}
            <div className="grid gap-5 w-full max-w-[780px] px-4 mx-auto">
              {templateErr && <p role="alert" className="text-[13.5px] text-disputed-deep text-center">{templateErr}</p>}
              <div className="arrive grid gap-2 text-center">
                {intro.kicker && <span className="text-[12.5px] font-semibold text-ink-3 inline-flex items-center justify-center gap-2"><svg width={scoped ? 12 : 24} height={scoped ? 12 : 24} viewBox="0 0 16 16" fill="var(--color-brand)" aria-hidden className="studio-spark"><path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8z" /></svg>{intro.kicker}</span>}
                <h1 className={`font-display font-[800] tracking-[-0.035em] leading-[1.05] break-words ${scoped ? "text-[28px] md:text-[36px]" : "text-[34px] md:text-[46px]"}`}>{intro.title}</h1>
              </div>
              {/* every template, the house's orange button hanging off the right of the four choices, level with them (user 2026-11-27:
                  "leave it hanging to the right side of the something else, just that button hanging", "the typical orange button"; it hung
                  beside the question before); where the conversation is too narrow to hang it, it sits under the row's right end */}
              {/* the house's orange button, to the Templates page, hung so the four choices keep the box's whole width (user 2026-12-01:
                  "templates used to hang on the right side ... revert it back", "it used to be smaller"; the 58 by 160 pill in a fifth
                  column of 2026-11-30 is undone) */}
              {!scoped && <GoalPick goal={goal} onPick={setGoal} other={other} onOther={setOther} disabled={!p.gate.ok}
                aside={!p.projectHome && (
                  <ButtonLink href="/studio/templates" tone="brand" className={TEMPLATES_HANG}>
                    Templates<Icon name="arrow" size={14} className="transition-transform duration-200 group-hover/tpl:translate-x-0.5 motion-reduce:transition-none" />
                  </ButtonLink>
                )} />}
              {composer}
              {scoped ? <div className="flex gap-2 flex-wrap justify-center">{intro.asks.map((a) => <button key={a} type="button" onClick={() => void send(a)} disabled={!p.gate.ok} className={`${CHIP} max-w-full truncate disabled:opacity-50`}>{a}</button>)}</div>
                : <Openings pool={p.starters} held={!!text.trim()} disabled={!p.gate.ok} onSay={(o) => { const asks = ringCard(o, p.flowCards ?? p.templates); if (asks) setFlowCard(asks); else void send(o.say ?? o.label, o.template); }} />}
            </div>
            </div>
          ) : (
            <ol className={col ? "grid gap-4 px-1 py-3 w-full" : "grid gap-6 px-4 py-6 w-full max-w-[760px] mx-auto"} aria-live="polite">
              {goal && !scoped && <li className="grid"><GoalTag goal={goal} /></li>}
              {turns.filter((t) => t.role === "member" || t.live || !!t.end || t.parts.some((x) => !(x.type === "did" && x.proposalId) && x.type !== "chips" && !modelOnly(x))).map((t, i, shown) => t.role === "member"
                ? <li key={t.id} className="justify-self-end max-w-[85%] grid justify-items-end gap-1">{(() => { const q = splitReply(t.body); return <>{q.reply && <div className="max-w-full flex items-start gap-1.5 text-[12.5px] text-ink-3"><svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg><span className="min-w-0 line-clamp-2 break-words border-l-2 border-line pl-2">{q.reply.text}</span></div>}<div className="rounded-[20px] rounded-br-[6px] bg-ink text-paper px-4 py-2.5 text-[14.5px] whitespace-pre-wrap break-words">{q.rest}</div></>; })()}
                  <span className="flex items-center gap-3">
                    {t.versions && threadId && <Versions v={t.versions} disabled={busy || !p.gate.ok} onGo={(id) => void switchBranchAction(threadId, id).then((o) => { if (o.ok) router.refresh(); else setTemplateErr(o.says); })} />}
                    {threadId && !busy && !t.live && p.turns.some((x) => x.id === t.id) /* kept on the server, not one drawn here before the reply ended */ && <button type="button" onClick={() => { const q = splitReply(t.body); editing.current = t.id; setReplyTo(q.reply); fillBox(q.rest); }} disabled={!p.gate.ok} title={pair?.mine.id === t.id ? undefined : "Edit this message: what follows is kept as a version you can switch back to"} className="hit-44 text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>✎ </span>Edit</button>}
                    {!t.live && <ReplyButton who="you" text={splitReply(t.body).rest} className="copy-btn -mr-1" />}
                  </span></li>
                : <li key={t.id} className={`grid gap-3 min-w-0 ${shown[i - 1]?.role === "assistant" ? "-mt-3" : ""}`}>{shown[i - 1]?.role !== "assistant" && (!t.live || t.parts.some((x) => x.type === "text" && x.text.trim())) && <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink-2"><Mark size={20} />Studio</span>}<Turn cutCost={weighed(p.cost.cut, times)} t={t} canvasPlanId={p.canvasPlanId} threadId={threadId} latest={t.id === turns.at(-1)?.id && !busy && !behind} proposals={p.proposals} onChip={(c) => void send(c, undefined, false)} onTemplate={openOffer} busy={busy} />
                  <TurnEnd t={t} last={t.id === turns.at(-1)?.id} disabled={busy || !p.gate.ok} onRetry={() => { const mine = turns[turns.indexOf(t) - 1]; if (mine?.role !== "member") return; track("studio.retry");
                    if (t.end === "unsent") { setTurns((all) => all.filter((x) => x.id !== t.id && x.id !== mine.id)); void send(resendable(mine.body), undefined, false); } else void send(resendable(mine.body), undefined, true); }} />
                  {pair?.reply.id === t.id && !busy && !t.end?.match(/lost|unsent/) && !t.parts.some((x) => (x.type === "did" && !modelOnly(x)) || x.type === "proposal") && <button type="button" onClick={() => { track("studio.retry"); void send(pair.mine.body, undefined, true); }} disabled={!p.gate.ok} title={retryCost} className="justify-self-start text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>↻ </span>Retry</button>}{t.live && (status || t.parts[t.parts.length - 1]?.type !== "text") && <Waiting status={status} secs={secs} />}</li>)}
              {p.running && !busy && !turns.some((t) => t.live) && <li className="grid"><Waiting status="Still answering" secs={0} /></li>}
              <div ref={end} />
              {templateErr && <li role="alert" className="text-[13.5px] text-disputed-deep">{templateErr}</li>}
              {opening && <li><WaitStage line="Opening it as a project" /></li>}
            </ol>
          )}
        </div>
        {(!empty || col) && ( /* a column's box is always at its foot, empty or not (design/34 cycle 6: the empty Dock had none) */
          <div className={col ? "px-1 pb-1 pt-2 w-full grid gap-2" : "px-4 pb-4 pt-2 w-full max-w-[760px] mx-auto grid gap-2"}>
            {lastAsk && <AskChips key={lastAsk.key} compact={col} ask={lastAsk.ask} scope={scope} held={busy} queued={queued?.key === lastAsk.key} onUnqueue={unqueue} send={(m) => sayAsk(m, lastAsk.key)} />}
            {lastChips.length > 0 && !busy && <div className="flex gap-2 flex-wrap" aria-label="Next steps">{lastChips.map((c) => <button key={c} type="button" onClick={() => void send(c)} className={CHIP}>{c}</button>)}</div>}
            {composer}
          </div>
        )}
      </section>

      {hasSide && (
        <aside aria-label="The canvas" className={`${sheet ? "fixed inset-x-0 bottom-0 top-16 z-40 rounded-t-[24px] shadow-[0_-12px_40px_-12px_rgba(29,19,32,0.35)]" : "hidden"} lg:relative lg:inset-auto lg:z-auto lg:flex lg:justify-end lg:overflow-hidden lg:rounded-none lg:shadow-none bg-paper lg:bg-sunk/40 lg:border-l lg:border-line min-h-0`} style={{ ["--canvas-w" as string]: `${cw - 1}px` }}>
          {/* open, the plan keeps its own width held to the right edge, so the column slides over it as it eases, and it fades as it folds */}
          <div className={`h-full w-full overflow-y-auto overscroll-contain p-5 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none ${right ? "lg:w-[var(--canvas-w)] lg:shrink-0" : "lg:p-1.5"} ${folding ? "opacity-0 translate-x-6" : ""}`}>
          <div className="lg:hidden flex justify-end -mt-1 mb-2"><button type="button" onClick={() => setSheet(false)} aria-label="Close the plan" className="w-9 h-9 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button></div>
          {right ? (
            <>
              <div className="hidden lg:flex justify-end -mt-2 -mr-2 mb-1"><button type="button" onClick={foldPlan} aria-label={p.canvas ? "Fold the plan away" : "Fold the bookmarks away"} title="Fold away" className="hit-44 w-9 h-9 grid place-items-center rounded-full hover:bg-sunk text-ink-3">»</button></div>
              <MadeHere ws={made} extra={madeExtra} className="hidden lg:block mb-2.5" />
              {strip}
              {opened ?? <div className="grid gap-5"><Bookmarks marks={marks} threadId={threadId} onGo={() => setSheet(false)} />{p.canvas}</div>}
            </>
          ) : (
            <>
              <div className="arrive hidden lg:grid justify-items-center"><button type="button" onClick={() => setRight(true)} aria-label={p.canvas ? "Show the plan" : "Show the bookmarks"} title={p.canvas ? "Show the plan" : "Show the bookmarks"} className="w-10 h-10 grid place-items-center rounded-full hover:bg-sunk text-ink-2">«</button></div>
              <div className="lg:hidden grid gap-5">{strip}{opened ?? <><Bookmarks marks={marks} threadId={threadId} onGo={() => setSheet(false)} />{p.canvas}</>}</div>
            </>
          )}
          </div>
        </aside>
      )}
      {/* the edge to drag, on the panel's line as the conversations' is; outside the panel, which clips (user 2026-11-29) */}
      {hasSide && right && !folding && <ResizeGrip label="Drag to widen the plan" value={cw} min={320} max={900} edge="left" onChange={setCw} onDrag={drag} className="hidden lg:block" style={{ right: cw - 6 }} />}
    </div>
  );
}

/** The Templates button beside the four choices: under the row's right end in a narrow conversation; hung 12px off the row's right edge,
 *  level with it, once the conversation holds it there with 16px to spare (the row is 748px; the button is about 131px). */
const TEMPLATES_HANG = ["group/tpl justify-self-end",
  "@min-[1064px]/studio:absolute @min-[1064px]/studio:left-[calc(100%+12px)] @min-[1064px]/studio:top-1/2 @min-[1064px]/studio:-translate-y-1/2"].join(" ");

const TINTS = ["d-fe", "d-pr", "d-gr", "d-ds", "d-in", "d-tk", "d-rs", "d-cm"]; // the field hues, so the tiles read as the work they start
// tiles on the ellipse, and how long the front one stays: Rohit's turning carousel (client call 2026-11-13), with nine ideas instead of
// seven and a quicker turn, as Kirill asked in the 2026-11-22 review ("more options and slightly faster movement")
const ORBIT = 9, TURN_MS = 2800;

/** The empty Studio's suggestions on an ellipse that turns (client call 2026-11-13: "this should be like a rotating animation"): the front tile
 *  is large and readable, the rest ride behind it smaller and fainter; it turns on its own, and stops under the pointer, on focus or while
 *  typing. A side tile turns to the front; the front one starts the conversation. Arrows and dots step it; reduced motion shows the front
 *  tile still. Carry on is pinned above it. No outline round the ellipse, and the front tile's arrow moves on hover (Kirill 2026-11-22). */
/** The template a ring tile opens with its questions, the starters' too; none sends the tile as a message (QA 16 Dec 6, design/32). */
export const ringCard = (o: Pick<Opening, "template">, cards: TemplateCard[] = []): TemplateCard | undefined => (o.template ? cards.find((t) => t.label === o.template && t.questions.length) : undefined);

export function Openings({ pool, held, disabled, onSay }: { pool: Opening[]; held: boolean; disabled: boolean; onSay: (o: Opening) => void }) {
  const pinned = pool.filter((o) => o.href), ring = pool.filter((o) => !o.href).slice(0, ORBIT);
  const [front, setFront] = useState(0);
  const [hover, setHover] = useState(false);
  const n = ring.length, still = held || hover;
  useEffect(() => {
    if (still || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setFront((f) => (f + 1) % n), TURN_MS);
    return () => clearInterval(t);
  }, [still, n]);
  const step = (by: number) => setFront((f) => (f + by + n) % n);
  const place = (i: number) => {
    const k = (i - front + n) % n, a = (k / n) * Math.PI * 2, depth = Math.cos(a); // 1 in front, -1 at the back
    const near = (depth + 1) / 2;
    return { k, style: { "--sx": Math.sin(a).toFixed(3), "--y": `${Math.round((1 - near) * -40)}px`, "--s": (0.6 + 0.4 * near).toFixed(3), "--o": (0.04 + 0.96 * near ** 2).toFixed(3), zIndex: Math.round(near * 100), pointerEvents: near < 0.3 ? "none" : undefined,
      visibility: near < 0.3 ? "hidden" : undefined } as React.CSSProperties }; // the back half is near invisible (4 to 10%): not drawn, so no faint words sit there
  };
  return (
    <div className="grid gap-3 w-full max-w-[760px] mx-auto">
      {pinned.map((o) => <Link key={o.label} href={o.href!} title={o.label} className="arrive group justify-self-center max-w-full inline-flex items-center gap-2 h-11 rounded-full border border-[color-mix(in_srgb,var(--color-brand)_55%,var(--color-line))] bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-surface))] px-4 text-[13px] font-semibold text-ink hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><span className="truncate">{o.label}</span><Icon name="arrow" size={14} className="shrink-0 transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-hover:translate-x-[3px] motion-reduce:transition-none" /></Link>)}
      {n > 0 && (
        <div role="group" aria-roledescription="carousel" aria-label="Ideas to start from" className="orbit arrive" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
          onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } }}>
          <div className="orbit-stage">
            {ring.map((o, i) => {
              const { k, style } = place(i), t = TINTS[i % TINTS.length]!, isFront = k === 0;
              return (
                <button key={o.label} type="button" data-k={k} title={o.label} disabled={disabled} tabIndex={isFront ? 0 : -1} aria-hidden={!isFront || undefined}
                  onClick={() => (isFront ? onSay(o) : setFront(i))}
                  style={{ ...style, "--tint": `var(--color-${t})`, "--tint-room": `color-mix(in srgb, var(--color-${t}) 16%, var(--color-surface))` } as React.CSSProperties}
                  className={`orbit-tile ${isFront ? "is-front" : ""} flex items-center gap-3 rounded-[20px] border bg-surface px-3.5 text-left text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50`}>
                  <span aria-hidden className="orbit-icon shrink-0 grid place-items-center rounded-full bg-[var(--tint-room)] text-[var(--tint)]"><Icon name="arrow" size={14} /></span>
                  <span className={`min-w-0 font-medium ${isFront ? "line-clamp-2 text-[14px]" : "truncate text-[13px]"}`}>{o.label}</span>
                </button>
              );
            })}
          </div>
          {n > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button type="button" onClick={() => step(-1)} aria-label="Previous idea" className="size-8 tap-44 pointer-coarse:w-11 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="chevron" size={14} className="rotate-180" /></button>
              <div className="flex items-center gap-1.5" aria-hidden>{/* Previous and Next carry it: the bars are under any touch target (QA 15 Dec W-8) */}
                {ring.map((o, i) => <button key={o.label} type="button" tabIndex={-1} onClick={() => setFront(i)} className={`h-1.5 rounded-[2px] transition-all duration-300 motion-reduce:transition-none ${i === front ? "w-5 bg-brand" : "w-2.5 bg-line hover:bg-ink-4"}`} />)}{/* short bars, never dots (user 2026-11-27) */}
              </div>
              <button type="button" onClick={() => step(1)} aria-label="Next idea" className="size-8 tap-44 pointer-coarse:w-11 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="chevron" size={14} /></button>
            </div>
          )}
          <p className="sr-only" aria-live="polite">{ring[front]?.label}</p>
        </div>
      )}
    </div>
  );
}

