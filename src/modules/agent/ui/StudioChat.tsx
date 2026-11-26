"use client";
// The Studio as a conversation (design/29 §The screen): conversations on the left, the thread in the middle, the plan on the canvas at
// the right once there is one. The composer is the one control: `/` for what the agent can do, `@` a company, `J-` a job, `#` a field or
// a trade; Enter sends, Shift+Enter breaks the line, Esc stops a turn. Words stream as they are written; a write is a card to confirm.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { useFormCompany } from "@/ui/FormCompany";
import { Icon } from "@/ui/icons";
import { Mark, MarkThinking } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { sourceWord } from "@/modules/assistant/ui/Thread";
import { ProposalCard, SAID_YES, type CardState } from "./ProposalCard";
import { YES } from "../ask";
import { JobCards, PlanCards } from "./JobCards";
import { BoardPart } from "./board/BoardPart";
import { NextCard } from "./board/NextCard";
import { Sidebar, type Thread } from "./Sidebar";
import { ProjectHome, type ProjectThread } from "./ProjectHome";
import { openProjectAction } from "@/app/_actions/agent";
import { ASK_KEY } from "@/modules/projects/ui/AskStudio";
import { askFiles } from "./ChatBox";
import { UndoButton } from "./board/UndoButton";
import { BoardSummary } from "./board/BoardSummary";
import { OpenProject } from "./board/DecompMap";
import { DictateButton } from "./DictateButton";
import { ContextRing } from "./ContextRing";
import { meterOf, SYSTEM_CHARS, type ContextMeter } from "../context";
import { rankOpenings } from "../openings-rank";
import { WorkPart } from "./WorkPart";
import type { StarterCard } from "../starters";
import "./openings.css";
import { ModelPick } from "./ModelPick";
import { useDictation } from "./useDictation";
import { STUDIO_SAY } from "./AskAbout";
import { Bookmarks } from "./Bookmarks";
import { WorkPanel } from "./WorkPanel";
import { OPEN_WORK, type OpenWork } from "./useWorkLive";
import type { Bookmark } from "../bookmarks";
import { OPEN_BOARD } from "./CanvasJobs";
import { ResizeGrip } from "./projectParts";
import { useSections, usePins } from "./SideSection";
import { LAST_COOKIE } from "./sideList";
import { latestPair } from "./retry";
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
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";

export type ChatTurn = { id: string; role: "member" | "assistant"; body: string; parts: Part[]; sources?: Source[]; live?: boolean };
type Gate = { ok: true } | { ok: false; why: string };

const KIND: Record<Suggestion["kind"], string> = { do: "Do", start: "Start from", company: "Company", job: "Job", field: "Field", recent: "You asked" };
const uid = () => crypto.randomUUID();
const FOLD = 6; // blocks of a reply in view before "Show more"
const CHIP = "rounded-full border border-ink/20 bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_1px_0_rgba(29,19,32,0.08)] transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-ink/45 hover:shadow-[0_6px_14px_-8px_rgba(29,19,32,0.4)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function StudioChat(p: {
  threads: Thread[]; threadId: string | null; turns: ChatTurn[]; proposals: Record<string, CardState>;
  starters: Opening[]; serverDictation?: boolean; cost: { turn: number; cut: number; /** a turn with files attached */ doc?: number; balance: number }; gate: Gate;
  canvas: React.ReactNode | null; /** the plan the canvas shows */ canvasPlanId?: string; bookmarks?: Bookmark[]; plans: { id: string; label: string; state: string }[]; planSays?: string;
  sections: Record<string, boolean>; pins: Pins; projects: ProjectRow[]; work: WorkRow[]; scope: ProjectRow | null; jobScope: JobScope | null;
  /** a project's home: no conversation open, its conversations listed and its board beside */ projectHome?: { project: ProjectRow & { code: string }; threads: ProjectThread[] } | null;
  /** what this conversation is for, when the member said */ goal?: Goal | null;
  /** the platform templates the empty start screen offers (the starter ones of the client call 2026-11-13 among them), and whether a model
   *  cuts them (so the answers shape the jobs) */ templates?: TemplateCard[]; aiCuts?: boolean;
  /** the starter templates behind the Templates button (Rohit, client call 2026-11-13) */ starterCards?: StarterCard[];
  /** the models a member may pick, and the one picked */ models?: { choices: ModelChoice[]; picked: string };
}) {
  const router = useRouter();
  const as = useFormCompany();
  const [threadId, setThreadId] = useState(p.threadId);
  const [turns, setTurns] = useState<ChatTurn[]>(p.turns);
  const [busy, setBusy] = useState(false);
  const [goal, setGoal] = useState<Goal | null>(p.goal ?? null);
  const [model, setModel] = useState(p.models?.picked ?? "");
  const [other, setOther] = useState<string | null>(null); // "Something else": its words ride on the first message (client call 2026-11-07)
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Picked[]>([]); // attached to the next message only (Attach.tsx)
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [ctx, setCtx] = useState<{ tid: string; meter: ContextMeter } | null>(null); // the server's reading of the last turn (client call 2026-11-24, E5)
  const [over, setOver] = useState(false); // files dragged over the box (client call 2026-11-13)
  const [items, setItems] = useState<Suggestion[]>([]);
  const [pick, setPick] = useState(-1);
  const [picked, setPicked] = useState<{ fill: string; template: string } | null>(null); // a trade chosen from the list, cut from as written while the words are its own
  const [side, setSide] = useState(false);
  const [piece, setPiece] = useState<string | null>(null); // the piece open beside the chat
  const sec = useSections(p.sections);
  const pins = usePins(p.pins);
  const [sheet, setSheet] = useState(false);
  const [secs, setSecs] = useState(0);
  const [status, setStatus] = useState<string | null>(null); // what the agent is doing right now, while it lasts
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  const asked = useRef(0);
  const filled = useRef(false); // a question a brick put in the box is already worded: no typeahead over it

  // the server's conversation is the truth once a turn is over: a refresh after a Confirm or a turn brings its parts and cards back
  const sending = useRef(false); // set in send itself: a render's `busy` can be stale, and a props change mid-turn wiped the turn just sent
  useEffect(() => { if (!sending.current) { setTurns(p.turns); setThreadId(p.threadId); } }, [p.turns, p.threadId]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns]);
  useEffect(() => { if (!busy) return; setSecs(0); const t = setInterval(() => setSecs((n) => n + 1), 1000); return () => clearInterval(t); }, [busy]);
  useEffect(() => { box.current?.focus(); }, [threadId]);
  // the open conversation, so /studio opened again (the rail, Back, another page's link) comes back to it; a new one forgets it
  const homeId = p.projectHome?.project.id ?? null;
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
    const show = (e: Event) => { const d = (e as CustomEvent<OpenWork>).detail; setPiece(d.workId); setRight(true); if (!d.auto) setSheet(true); };
    window.addEventListener(STUDIO_SAY, say); window.addEventListener(OPEN_BOARD, reveal); window.addEventListener(OPEN_WORK, show);
    return () => { window.removeEventListener(STUDIO_SAY, say); window.removeEventListener(OPEN_BOARD, reveal); window.removeEventListener(OPEN_WORK, show); };
  }, []);
  useEffect(() => { const b = box.current; if (!b) return; b.style.height = "auto"; b.style.height = `${Math.min(b.scrollHeight, 220)}px`; }, [text]);

  // the typeahead: a lookup a pause, the latest answer wins
  useEffect(() => {
    const q = text;
    const slash = q.startsWith("/");
    if (filled.current || (!q.trim() && !slash)) { filled.current = false; asked.current++; setItems([]); setPick(-1); return; } // a lookup still out is dropped, never reopens the list
    const n = ++asked.current;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/studio/suggest?q=${encodeURIComponent(slash ? q.slice(1) : q)}`, { cache: "no-store" });
        const j = (await r.json()) as { items: Suggestion[] };
        if (n === asked.current && document.activeElement === box.current) { setItems(j.items); setPick(-1); } // only while the box is being typed in
      } catch { /* a missed lookup is no suggestion, never an error */ }
    }, slash ? 0 : 140);
    return () => clearTimeout(t);
  }, [text]);

  const send = useCallback(async (raw: string, template?: string, handed?: Picked[]) => {
    const attached = template ? [] : handed ?? files; // a trade picked from the list is cut as written, without files
    const typed = raw.trim() || (attached.length ? `Read the attached ${attached.length === 1 ? "file" : "files"} and tell me what matters for what I am building.` : "");
    if (typed.length < 2 || busy || sending.current || !p.gate.ok) return;
    const latest = turns.at(-1);
    const drawn = !template && YES.test(typed) && latest?.role === "assistant" ? latest.parts.flatMap((x) => (x.type === "proposal" ? [x.id] : [])) : [];
    const tappable = drawn.map((id) => document.getElementById(`card-${id}`)).filter((c): c is HTMLElement => c?.dataset.card === "pending" && !c.dataset.tier);
    const waiting = tappable.length === 1 ? tappable[0] : undefined; // two waiting cards (a piece and a plan to post): "yes" names neither, so it is sent as words (review of #38)
    if (waiting) { setText(""); window.dispatchEvent(new CustomEvent(SAID_YES, { detail: waiting.id.slice(5) })); return; }
    const message = !threadId && !homeId ? withContext(typed, other) : typed;
    sending.current = true; setText(""); asked.current++; setItems([]); setBusy(true);
    if (attached.length) { setFiles([]); setFileErr(null); }
    const mine: ChatTurn = { id: uid(), role: "member", body: attached.length ? `${message}\n\n(Attached to this message, read once and not kept: ${attached.map((f) => f.name).join(", ")})` : message, parts: [] };
    const live: ChatTurn = { id: uid(), role: "assistant", body: "", parts: [], live: true };
    setTurns((t) => [...t, mine, live]);
    const edit = (f: (t: ChatTurn) => ChatTurn) => setTurns((all) => all.map((t) => (t.id === live.id ? f(t) : t)));
    const ac = new AbortController(); stop.current = ac;
    let tid = threadId;
    try {
      if (!tid && homeId) { // the first words on a project's home start a new conversation inside that project
        const o = await openProjectAction(homeId, true);
        if (!o.ok) { edit((t) => ({ ...t, live: false, parts: [{ type: "text", text: o.says }] })); return; }
        tid = (o.shows as { threadId: string }).threadId; setThreadId(tid);
      }
      const res = await fetch("/api/studio/turn", { method: "POST", signal: ac.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: tid, message, as, op: uid(), ...(template ? { template } : {}), ...(!tid && goal ? { goal } : {}), ...(attached.length ? { files: attached.map((f) => ({ name: f.name, data: f.data })) } : {}) }) });
      if (!(res.headers.get("content-type") ?? "").includes("text/event-stream")) {
        const o = (await res.json().catch(() => ({ says: "That did not go through. Try again." }))) as { says?: string };
        edit((t) => ({ ...t, live: false, parts: [{ type: "text", text: o.says ?? "That did not go through." }] }));
        return;
      }
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      const on = (event: string, data: Record<string, unknown>) => {
        if (event === "thread") { tid = String(data.threadId); if (!threadId && !homeId) { setThreadId(tid); window.history.replaceState(null, "", `/studio?c=${tid}`); } }
        else if (event === "status") setStatus(String(data.line));
        else if (event === "done" && data.context) setCtx({ tid: String(data.threadId), meter: data.context as ContextMeter });
        else if (event === "text") { setStatus(null); edit((t) => { const ps = [...t.parts]; const last = ps[ps.length - 1]; if (last?.type === "text") ps[ps.length - 1] = { type: "text", text: last.text + String(data.delta) }; else ps.push({ type: "text", text: String(data.delta) }); return { ...t, parts: ps }; }); }
        else if (event === "part") { setStatus(null); edit((t) => ({ ...t, parts: [...t.parts, data as unknown as Part] })); }
        else if (event === "refused") edit((t) => ({ ...t, parts: [...t.parts.filter((x) => x.type !== "text" || x.text.trim()), typeof data.href === "string" ? { type: "did", act: "refused", says: String(data.says), ok: false, href: data.href } : { type: "text", text: String(data.says) }] }));
      };
      for (;;) {
        const { value, done } = await reader.read();
        if (value) buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          const frame = buf.slice(0, i); buf = buf.slice(i + 2);
          const ev = /^event: (.+)$/m.exec(frame)?.[1]; const data = /^data: (.+)$/m.exec(frame)?.[1];
          if (ev && data) { try { on(ev, JSON.parse(data)); } catch { /* a frame cut short */ } }
        }
        if (done) break;
      }
    } catch (e) {
      edit((t) => ({ ...t, parts: [...t.parts, { type: "text", text: (e as Error).name === "AbortError" ? "Stopped. Nothing more was done, and a stopped turn is not charged." : "The connection dropped. Anything already shown above was kept; try again." }] }));
    } finally {
      sending.current = false; edit((t) => ({ ...t, live: false })); setBusy(false); setStatus(null); stop.current = null;
      // the canvas, the cards' states and the balance, from the server; with no conversation made (refused before it began) the reply stays
      // on its own conversation a replace can come from the router's cache, old canvas and all (QA 2026-10-29); off the Studio, stay put
      const here = new URL(location.href);
      if (tid && here.pathname === "/studio") { if (here.searchParams.get("c") === tid) router.refresh(); else router.replace(`/studio?c=${tid}`, { scroll: false }); }
    }
  }, [busy, threadId, homeId, as, p.gate.ok, router, goal, other, files, turns]);

  // words typed on the project's page are sent here once, as the member's own message, then dropped (AskStudio)
  useEffect(() => {
    if (!homeId) return;
    try {
      const a = JSON.parse(sessionStorage.getItem(ASK_KEY) ?? "null") as { projectId?: string; text?: string } | null;
      if (a?.projectId !== homeId || !a.text) return;
      sessionStorage.removeItem(ASK_KEY);
      const handed = askFiles.splice(0);
      void send(a.text, undefined, handed);
    } catch { /* nothing kept */ }
  }, [homeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const accept = (s: Suggestion) => { setText(s.fill); setPicked(s.template ? { fill: s.fill, template: s.template } : null); setItems([]); setPick(-1); box.current?.focus(); };
  const dict = useDictation(setText, !!p.serverDictation);
  const submit = () => { dict.cut(); const t = picked && picked.fill === text ? picked.template : undefined; setPicked(null); void send(text, t); };
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (items.length && e.key === "ArrowDown") { e.preventDefault(); setPick((i) => (i + 1) % items.length); return; }
    if (items.length && e.key === "ArrowUp") { e.preventDefault(); setPick((i) => (i <= 0 ? items.length - 1 : i - 1)); return; }
    if (items.length && pick >= 0 && (e.key === "Enter" || e.key === "Tab")) { e.preventDefault(); accept(items[pick]!); return; }
    if (e.key === "Escape") { if (items.length) setItems([]); else stop.current?.abort(); return; }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };
  const empty = turns.length === 0;
  // an empty conversation about one held job or one project says so, and offers questions about it rather than things to build
  const scoped = !!(p.jobScope || p.scope);
  const intro = p.jobScope ? { kicker: "A job you are working on", title: p.jobScope.title, lead: "Ask about this job: where it stands, what is due and what the poster asked for. Only the poster can change it.", asks: ["Where does this job stand?", "What is due next, and when?", "What did the poster ask for?"] }
    : p.scope ? { kicker: "Project", title: p.scope.title, lead: "Ask about this project and its jobs, or change their prices together; anything that changes is a card you confirm first.", asks: ["How is this project moving?", "Which jobs are close to due or late?", "What is still to be paid?"] }
    : { kicker: null, title: "What are we building?", lead: null, asks: [] };
  const times = p.models?.choices.find((c) => c.id === model)?.times ?? 1; // a turn is charged at the picked model's weight (review 2026-11-17)
  const turnCost = weighed(p.cost.turn, times);
  const retryCost = turnCost ? `${turnCost} credit${turnCost === 1 ? "" : "s"}` : "free";
  const lastAsk = useMemo(() => { const a = turns.at(-1); const ask = a && a.role === "assistant" && !a.live ? a.parts.find((x) => x.type === "ask") as Extract<Part, { type: "ask" }> | undefined : undefined; return ask ? { id: a!.id, ask } : null; }, [turns]);
  const lastReplies = useMemo(() => { const a = turns.at(-1); return a && a.role === "assistant" && !a.live ? (a.parts.find((x) => x.type === "replies") as Extract<Part, { type: "replies" }> | undefined)?.items ?? [] : []; }, [turns]);
  const fillBox = (m: string) => { filled.current = true; setText(m); requestAnimationFrame(() => { const b = box.current; if (b) { b.focus(); b.setSelectionRange(m.length, m.length); } }); };
  // the newest question and its answer: the pair that can be asked again or reworded
  const pair = useMemo(() => latestPair(turns), [turns]);
  const lastChips = useMemo(() => { const a = [...turns].reverse().find((t) => t.role === "assistant"); return a && !a.live ? (a.parts.find((x) => x.type === "chips") as Extract<Part, { type: "chips" }> | undefined)?.items ?? [] : []; }, [turns]);

  const memory = useMemo(() => {
    if (ctx && ctx.tid === threadId) return ctx.meter;
    const chars = turns.reduce((n, t) => n + t.body.length + t.parts.reduce((m, x) => m + (x.type === "text" ? x.text.length : 0), 0), 0);
    return turns.length ? meterOf(chars + SYSTEM_CHARS, model, 0) : null;
  }, [ctx, threadId, turns, model]);
  const showTpl = empty && !scoped && !p.projectHome; // the box's Templates opens the templates page (client call 2026-11-24, 17:12 and 01:06:15)

  const composer = (
    <form className="relative grid gap-1.5" onSubmit={(e) => { e.preventDefault(); submit(); }}
      onDragOver={(e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); e.dataTransfer.dropEffect = p.gate.ok && !busy ? "copy" : "none"; if (p.gate.ok && !busy) setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={async (e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); setOver(false); if (!p.gate.ok || busy || !e.dataTransfer.files.length) return; const r = await pickFiles(e.dataTransfer.files, files); setFiles(r.files); setFileErr(r.error); }}>
      {items.length > 0 && (
        <ul role="listbox" aria-label="Suggestions" className="absolute bottom-full mb-2 inset-x-0 z-20 rounded-[18px] border border-line bg-paper shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)] p-1.5 grid gap-0.5 max-h-[min(320px,40dvh)] overflow-y-auto overscroll-contain">
          {items.map((s, i) => (
            <li key={`${s.kind}-${s.label}-${i}`} role="option" aria-selected={i === pick}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => accept(s)} onMouseEnter={() => setPick(i)}
                className={`w-full text-left rounded-[12px] px-3 py-2 grid grid-cols-[84px_minmax(0,1fr)_auto] gap-3 items-baseline ${i === pick ? "bg-sunk" : ""}`}>
                <span className="text-[12px] font-semibold text-ink-3">{KIND[s.kind]}</span>
                <span className="text-[13.5px] truncate">{s.label}</span>
                {s.hint && <span className="text-[11.5px] font-mono text-ink-3 truncate max-w-[140px]">{s.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="composer"><div className="relative rounded-[22px] bg-surface px-4 pt-3 pb-2.5 grid gap-2">
        {over && <div aria-hidden className="drop-veil absolute inset-0 z-10 rounded-[22px] grid place-items-center text-[13.5px] font-semibold text-brand-ink bg-brand-soft/90 border-2 border-dashed border-brand pointer-events-none">Drop a PDF, image or text file to attach it</div>}
        <AttachedFiles files={files} error={fileErr} onRemove={(i) => setFiles((f) => f.filter((_, j) => j !== i))} />
        <label htmlFor="studio-box" className="sr-only">Message the Studio</label>
        <textarea id="studio-box" ref={box} value={text} onChange={(e) => { dict.cut(); setText(e.target.value); }} onKeyDown={onKey} onBlur={() => { asked.current++; setItems([]); setPick(-1); }} /* clicking the thread closes the list, so it never covers the answer */ rows={1} maxLength={4000} disabled={!p.gate.ok}
          role="combobox" aria-expanded={items.length > 0} aria-autocomplete="list" aria-controls="studio-suggest"
          placeholder={empty && p.projectHome ? `Start a conversation about ${p.projectHome.project.title}` : empty && scoped ? "Ask about it in your own words" : empty ? "Describe what you want to build, or ask anything" : "Reply, change the plan, or type / for what I can do"}
          className="w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink outline-none focus-visible:outline-none placeholder:text-ink-3 min-h-[26px]" style={{ outline: "none" }} /* the box around it shows focus */ />
        <div className="flex items-center justify-between gap-3">
          {/* the model picker sits where the reason would (Kirill 2026-11-22); with one model or the company's own key there is nothing to pick */}
          <div className="min-w-0 flex items-center">{p.gate.ok ? (p.models && <ModelPick choices={p.models.choices} initial={p.models.picked} disabled={busy} onPick={setModel} />) : <span className="text-[12px] text-ink-2 truncate">{p.gate.why}</span>}</div>
          <div className="flex items-center gap-2 shrink-0">
          {memory && <ContextRing meter={memory} />}
          {showTpl && <Link href="/studio/templates" className="inline-flex items-center shrink-0 h-9 px-3.5 rounded-full border border-line text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk hover:border-ink/30 transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Templates</Link>}
          <AttachButton disabled={!p.gate.ok || busy} cost={weighed(p.cost.doc ?? 0, times)} onPick={async (list) => { const r = await pickFiles(list, files); setFiles(r.files); setFileErr(r.error); }} />
          {dict.supported && <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={!p.gate.ok} onToggle={() => dict.toggle(text)} />}
          {busy
            ? <button type="button" onClick={() => stop.current?.abort()} aria-label="Stop" className="btn-depth btn-dark shrink-0 h-9 px-4 rounded-full bg-ink text-paper text-[12.5px] font-semibold inline-flex items-center gap-2"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px] bg-paper" />Stop · {secs}s</button>
            : /* no ring and no halo (Kirill 2026-11-22): a plain square, the arrow slides on hover and focus; ink on persimmon is #1b1420.
                 Files alone can be sent: the message is then "read the attached" (client call 2026-11-13) */
              <button type="submit" disabled={(text.trim().length < 2 && !files.length) || !p.gate.ok} aria-label="Send" className="group shrink-0 w-9 h-9 rounded-[12px] grid place-items-center bg-brand text-[#1b1420] transition-colors duration-200 hover:bg-brand-lo active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none disabled:bg-transparent disabled:text-ink-3 disabled:active:scale-100"><Icon name="arrow" size={17} className="transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-enabled:group-hover:translate-x-[3px] motion-safe:group-focus-visible:translate-x-[3px] motion-reduce:transition-none" /></button>}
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
  }, []);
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
  const hasSide = !!p.canvas || marks.length > 0 || !!piece;
  const cols = `${left ? `${lw}px` : "52px"} minmax(0,1fr)${hasSide ? ` ${right && !folding ? `${cw}px` : "52px"}` : ""}`;

  return (
    <div ref={frame} className={`studio-chat relative grid md:[grid-template-columns:var(--md-cols)] lg:[grid-template-columns:var(--lg-cols)] ${resizing ? "" : "transition-[grid-template-columns] duration-[460ms] ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none"} h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-3.5rem)] md:h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-0.75rem)] border-t border-line bg-paper`}
      style={{ ...(bleed ? { width: bleed.width, marginLeft: bleed.left } : {}), ...(span ? { ["--top" as string]: `${span.top}px`, ["--tail" as string]: `${span.tail}px` } : {}), ["--md-cols" as string]: `${left ? `${lw}px` : "52px"} minmax(0,1fr)`, ["--lg-cols" as string]: cols }}>
      {/* conversations: a column on a wide screen that folds to a strip, a sheet on a phone */}
      <aside aria-label="Conversations" className={`${side ? "fixed inset-0 z-40 bg-paper p-4 flex" : "hidden"} flex-col min-h-0 @container md:static md:flex md:border-r md:border-line md:bg-sunk/40 ${left ? "md:p-3" : "md:p-1.5"}`}>
        {left || side ? (
          <Sidebar threads={p.threads} threadId={threadId} projects={p.projects} work={p.work} plans={p.plans} canvasPlanId={p.canvasPlanId} projectId={p.scope?.id ?? homeId} jobId={p.jobScope?.id ?? null}
            open={sec.open} onSection={sec.toggle} pins={pins} onNavigate={() => setSide(false)} onClose={() => setSide(false)} onFold={() => setLeft(false)} />
        ) : (
          <div className="grid gap-1.5 justify-items-center pt-1">
            <Link href="/studio?new=1" aria-label="New conversation" title="New conversation" className="btn-depth btn-dark w-10 h-10 grid place-items-center rounded-full bg-ink text-paper text-[18px] leading-none transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">+</Link>
            <button type="button" onClick={() => setLeft(true)} aria-label="Show the conversations" title="Show the conversations" className="w-10 h-10 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">»</button>
            <Link href="/projects" aria-label="Projects" title="Projects" className="w-10 h-10 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="folder" size={16} /></Link>
          </div>
        )}
      </aside>

      {left && <ResizeGrip label="Drag to widen the conversations" value={lw} min={240} max={420} edge="right" onChange={setLw} onDrag={dragLeft} className="hidden md:block" style={{ left: lw }} />}

      <section aria-label="The conversation" className="relative flex flex-col min-h-0 min-w-0">
        <div className="md:hidden flex items-center justify-between px-4 py-2 border-b border-line">
          <button type="button" onClick={() => setSide(true)} className="h-9 px-3 rounded-full bg-sunk text-[12.5px] font-semibold">Conversations</button>
          {hasSide && <button key={p.canvasPlanId ?? "plan"} /* a new plan replays the nudge (client call 2026-11-07) */ type="button" onClick={() => setSheet(true)} className="btn-depth btn-dark plan-nudge lg:hidden h-9 px-3 rounded-full bg-ink text-paper text-[12.5px] font-semibold truncate max-w-[70%]">{piece ? "The piece" : p.canvas ? "The plan" : `Bookmarks · ${marks.length}`}{p.canvas && p.planSays && <span className="font-normal opacity-80"> · {p.planSays}</span>}</button>}
        </div>
        {p.scope && !empty && <ScopeBanner scope={p.scope} />}{/* an empty one says what it is about in its own heading */}
        {p.jobScope && !empty && <JobBanner job={p.jobScope} />}
        {hasSide && <button key={p.canvasPlanId ?? "plan"} type="button" onClick={() => setSheet(true)} className="btn-depth btn-dark plan-nudge hidden md:inline-flex lg:hidden absolute right-4 top-3 z-10 h-9 px-3 items-center rounded-full bg-ink text-paper text-[12.5px] font-semibold">{piece ? "The piece" : p.canvas ? "The plan" : `Bookmarks · ${marks.length}`}{p.canvas && p.planSays && <span className="font-normal opacity-80">&nbsp;· {p.planSays}</span>}</button>}
        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0">
          {empty && p.projectHome ? (
            <ProjectHome project={p.projectHome.project} threads={p.projectHome.threads} composer={composer} pinned={pins.ids.project.includes(p.projectHome.project.id)} onPin={() => pins.toggle("project", p.projectHome!.project.id)} />
          ) : empty ? (
            /* one screen, nothing to scroll (user 2026-11-24), all of it in the middle: the templates' strip, a breath, then the question, the four
               choices, the box and the ideas (user 2026-11-25) */
            <div className="min-h-full grid px-4 w-full mx-auto content-center py-6 max-w-[780px]">
            <div className="grid gap-5 w-full max-w-[760px] mx-auto">
              {!scoped && <h1 className="sr-only">{intro.title}</h1>}
              {scoped && <div className="arrive grid gap-2 text-center">
                {intro.kicker && <span className="text-[12.5px] font-semibold text-ink-3 inline-flex items-center justify-center gap-2"><svg width={scoped ? 12 : 24} height={scoped ? 12 : 24} viewBox="0 0 16 16" fill="var(--color-brand)" aria-hidden className="studio-spark"><path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8z" /></svg>{intro.kicker}</span>}
                <h1 className={`font-display font-[800] tracking-[-0.035em] leading-[1.05] break-words ${scoped ? "text-[28px] md:text-[36px]" : "text-[34px] md:text-[46px]"}`}>{intro.title}</h1>
                {intro.lead && <p className="text-[14.5px] text-ink-2">{intro.lead}</p>}
              </div>}
              {!scoped && <GoalPick goal={goal} onPick={setGoal} other={other} onOther={setOther} disabled={!p.gate.ok} />}
              {composer}
              {scoped ? <div className="flex gap-2 flex-wrap justify-center">{intro.asks.map((a) => <button key={a} type="button" onClick={() => void send(a)} disabled={!p.gate.ok} className={`${CHIP} max-w-full truncate disabled:opacity-50`}>{a}</button>)}</div>
                : <Openings pool={p.starters} typed={text} disabled={!p.gate.ok} onSay={(o) => void send(o.say ?? o.label, o.template)} />}
            </div>
            </div>
          ) : (
            <ol className="grid gap-6 px-4 py-6 w-full max-w-[760px] mx-auto" aria-live="polite">
              {goal && !scoped && <li className="grid"><GoalTag goal={goal} /></li>}
              {turns.filter((t) => t.role === "member" || t.live || t.parts.some((x) => !(x.type === "did" && x.proposalId) && x.type !== "chips")).map((t) => t.role === "member"
                ? <li key={t.id} className="justify-self-end max-w-[85%] grid justify-items-end gap-1"><div className="rounded-[20px] rounded-br-[6px] bg-ink text-paper px-4 py-2.5 text-[14.5px] whitespace-pre-wrap break-words">{t.body}</div>
                  {pair?.mine.id === t.id && !busy && <button type="button" onClick={() => fillBox(t.body)} disabled={!p.gate.ok} className="text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>✎ </span>Edit</button>}</li>
                : <li key={t.id} className="grid gap-3 min-w-0">{(!t.live || t.parts.some((x) => x.type === "text" && x.text.trim())) && <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink-2"><Mark size={20} />Studio</span>}<Turn t={t} canvasPlanId={p.canvasPlanId} threadId={threadId} latest={t.id === turns.at(-1)?.id && !busy} proposals={p.proposals} onChip={(c) => void send(c)} busy={busy} />
                  {pair?.reply.id === t.id && !busy && !t.parts.some((x) => x.type === "did" || x.type === "proposal") && <button type="button" onClick={() => void send(pair.mine.body)} disabled={!p.gate.ok} title={retryCost} className="justify-self-start text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>↻ </span>Retry · {retryCost}</button>}{t.live && (status || t.parts[t.parts.length - 1]?.type !== "text") && <Waiting status={status} secs={secs} />}</li>)}
              <div ref={end} />
            </ol>
          )}
        </div>
        {!empty && (
          <div className="px-4 pb-4 pt-2 w-full max-w-[760px] mx-auto grid gap-2">
            {lastAsk && !busy && <AskChips key={lastAsk.id} ask={lastAsk.ask} send={(m) => void send(m)} />}
            {lastReplies.length > 0 && !busy && <div className="flex gap-2 flex-wrap items-center" role="group" aria-label="Pick and edit"><span className="text-[12px] text-ink-3">Pick and edit</span>{lastReplies.map((c) => <button key={c} type="button" aria-label={`Fill the reply box: ${c}`} onClick={() => fillBox(c)} className="btn-depth rounded-full border border-dashed border-brand bg-paper px-3 py-1.5 text-[12.5px] text-ink hover:bg-sunk"><span aria-hidden>✎ </span>{c}</button>)}</div>}
            {lastChips.length > 0 && !busy && <div className="flex gap-2 flex-wrap" aria-label="Next steps">{lastChips.map((c) => <button key={c} type="button" onClick={() => void send(c)} className={CHIP}>{c}</button>)}</div>}
            {composer}
          </div>
        )}
      </section>

      {hasSide && (
        <aside aria-label="The canvas" className={`${sheet ? "fixed inset-x-0 bottom-0 top-16 z-40 rounded-t-[24px] shadow-[0_-12px_40px_-12px_rgba(29,19,32,0.35)]" : "hidden"} lg:relative lg:inset-auto lg:z-auto lg:flex lg:justify-end lg:overflow-hidden lg:rounded-none lg:shadow-none bg-paper lg:bg-sunk/40 lg:border-l lg:border-line min-h-0`} style={{ ["--canvas-w" as string]: `${cw - 1}px` }}>
          {/* the edge to drag: the panel holds it still while the plan scrolls inside */}
          {right && !folding && (
            <ResizeGrip label="Drag to widen the plan" value={cw} min={320} max={900} edge="left" onChange={setCw} onDrag={drag} className="hidden lg:block left-0" />
          )}
          {/* open, the plan keeps its own width held to the right edge, so the column slides over it as it eases, and it fades as it folds */}
          <div className={`h-full w-full overflow-y-auto overscroll-contain p-5 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none ${right ? "lg:w-[var(--canvas-w)] lg:shrink-0" : "lg:p-1.5"} ${folding ? "opacity-0 translate-x-6" : ""}`}>
          <div className="lg:hidden flex justify-end -mt-1 mb-2"><button type="button" onClick={() => setSheet(false)} aria-label="Close the plan" className="w-9 h-9 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button></div>
          {right ? (
            <>
              <div className="hidden lg:flex justify-end -mt-2 -mr-2 mb-1"><button type="button" onClick={foldPlan} aria-label={p.canvas ? "Fold the plan away" : "Fold the bookmarks away"} title="Fold away" className="w-9 h-9 grid place-items-center rounded-full hover:bg-sunk text-ink-3">»</button></div>
              {piece ? <WorkPanel key={piece} workId={piece} onClose={() => setPiece(null)} /> : <div className="grid gap-5"><Bookmarks marks={marks} threadId={threadId} onGo={() => setSheet(false)} />{p.canvas}</div>}
            </>
          ) : (
            <>
              <div className="arrive hidden lg:grid justify-items-center"><button type="button" onClick={() => setRight(true)} aria-label={p.canvas ? "Show the plan" : "Show the bookmarks"} title={p.canvas ? "Show the plan" : "Show the bookmarks"} className="w-10 h-10 grid place-items-center rounded-full hover:bg-sunk text-ink-2">«</button></div>
              <div className="lg:hidden grid gap-5">{piece ? <WorkPanel key={piece} workId={piece} onClose={() => setPiece(null)} /> : <><Bookmarks marks={marks} threadId={threadId} onGo={() => setSheet(false)} />{p.canvas}</>}</div>
            </>
          )}
          </div>
        </aside>
      )}
    </div>
  );
}

const TINTS = ["d-fe", "d-pr", "d-gr", "d-ds", "d-in", "d-tk", "d-rs", "d-cm"]; // the field hues, so the tiles read as the work they start
// tiles on the ellipse, and how long the front one stays: Rohit's turning carousel (client call 2026-11-13), with nine ideas instead of
// seven and a quicker turn, as Kirill asked in the 2026-11-22 review ("more options and slightly faster movement")
const ORBIT = 9, TURN_MS = 2800;

/** The empty Studio's suggestions on an ellipse that turns (client call 2026-11-13: "this should be like a rotating animation"): the front tile
 *  is large and readable, the rest ride behind it smaller and fainter; it turns on its own, and stops under the pointer, on focus or while
 *  typing. A side tile turns to the front; the front one starts the conversation. Arrows and dots step it; reduced motion shows the front
 *  tile still. Carry on is pinned above it. No outline round the ellipse, and the front tile's arrow moves on hover (Kirill 2026-11-22). */
function Openings({ pool, typed, disabled, onSay }: { pool: Opening[]; typed: string; disabled: boolean; onSay: (o: Opening) => void }) {
  const held = !!typed.trim();
  const pinned = pool.filter((o) => o.href), ring = useMemo(() => rankOpenings(pool.filter((o) => !o.href), typed).slice(0, ORBIT), [pool, typed]);
  const [turned, setFront] = useState(0);
  const [hover, setHover] = useState(false);
  const n = ring.length, still = held || hover, front = held ? 0 : turned; // typing brings the best match to the front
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
              <button type="button" onClick={() => step(-1)} aria-label="Previous idea" className="size-8 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="chevron" size={14} className="rotate-180" /></button>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Ideas">
                {ring.map((o, i) => <button key={o.label} type="button" role="tab" aria-selected={i === front} aria-label={o.label} onClick={() => setFront(i)} className={`h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${i === front ? "w-5 bg-brand" : "w-1.5 bg-line hover:bg-ink-4"}`} />)}
              </div>
              <button type="button" onClick={() => step(1)} aria-label="Next idea" className="size-8 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"><Icon name="chevron" size={14} /></button>
            </div>
          )}
          <p className="sr-only" aria-live="polite">{ring[front]?.label}</p>
        </div>
      )}
    </div>
  );
}

function Waiting({ status, secs }: { status: string | null; secs: number }) {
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

function Turn({ t, canvasPlanId, threadId, latest, proposals, onChip, busy }: { t: ChatTurn; canvasPlanId?: string; threadId: string | null; /** the newest answer, nothing running */ latest: boolean; proposals: Record<string, CardState>; onChip: (c: string) => void; busy: boolean }) {
  return (
    <>
      {t.parts.map((x, i) => {
        // a reply's words in a bubble of their own, the member's mirrored (user 2026-11-25): the surface with a hairline, its corner by the Studio's mark
        if (x.type === "text") return x.text.trim() ? <div key={i} className="justify-self-start max-w-[92%] rounded-[20px] rounded-tl-[6px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-4 py-3 text-[14.5px] leading-[1.6] text-ink break-words"><Steps text={x.text} lead={i === t.parts.findIndex((y) => y.type === "text")} /></div> : null;
        if (x.type === "tool") return <div key={i} className="grid gap-2"><Working line={x.line} sources={x.sources} />{x.jobs && x.jobs.length > 0 && <JobCards jobs={x.jobs} />}{x.plan && x.plan.length > 0 && <PlanCards rows={x.plan} />}</div>;
        if (x.type === "proposal") return <ProposalCard key={x.id} id={x.id} act={x.act} tier={x.tier} title={x.title} lines={x.lines} changes={x.changes} job={x.job} bricks={x.bricks} yes={x.yes} no={x.no} initial={proposals[x.id] ?? null} />;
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
function AskChips({ ask, send }: { ask: Extract<Part, { type: "ask" }>; send: (m: string) => void }) {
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
