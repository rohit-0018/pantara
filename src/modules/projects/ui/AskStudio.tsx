"use client";
// The project's chat, in place (client call 2026-11-24, 39:39 and 01:26:54: a real chat box on the right, answers without leaving the page):
// the project's own conversation, read and written here through the Studio's turn route; a suggested next step pressed is sent as the member's message.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { ResizeGrip } from "@/modules/agent/ui/projectParts";
import { useFormCompany } from "@/ui/FormCompany";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { SAID_YES, type CardState } from "@/modules/agent/ui/ProposalCard";
import { Turn, Waiting, AskChips, CHIP, asAsk, type ChatTurn } from "@/modules/agent/ui/TurnParts";
import { readTurn, foldTurn, waitingCard } from "@/modules/agent/ui/turnStream";
import { ModelPick } from "@/modules/agent/ui/ModelPick";
import type { Part } from "@/core/agent/turns";
import type { ModelChoice } from "@/core/engine/models";
import { weighed } from "@/core/engine/model-pick";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import type { Picked } from "@/modules/agent/ui/Attach";
import { openProjectAction } from "@/app/_actions/agent";

/** Read once by the Studio's project home (StudioChat), then dropped, so a reload never sends it twice. */
export const ASK_KEY = "pantara.studio.ask";

export type { ChatTurn };
type Props = { projectId: string; title: string; /** next steps said from the project's state */ suggestions?: string[]; thread: { id: string | null; turns: ChatTurn[]; proposals: Record<string, CardState> }; /** fills the project's Studio column */ tall?: boolean;
  /** the Studio's own model choice and prices (user 2026-11-26) */ models?: { choices: ModelChoice[]; picked: string }; cost?: { turn: number; doc: number; cut?: number }; gate?: { ok: true } | { ok: false; why: string } };

const uid = () => crypto.randomUUID();
const ADD_JOB = "Add a job";
const chip = "text-left rounded-[12px] border border-line bg-surface px-3 py-2 text-[12.5px] font-semibold text-ink cursor-pointer transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--color-brand)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function AskStudio({ projectId, title, suggestions = [], thread, tall = false, models, cost, gate = { ok: true } }: Props) {
  const router = useRouter();
  const as = useFormCompany();
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>(thread.turns);
  const [tid, setTid] = useState(thread.id);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [model, setModel] = useState(models?.picked ?? "");
  const [secs, setSecs] = useState(0);
  const sending = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!busy) return; const t = setInterval(() => setSecs((n) => n + 1), 1000); return () => clearInterval(t); }, [busy]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [turns]);
  useEffect(() => { // "Change it" on a result opens the words here, as the Studio's own chat takes them
    const say = (e: Event) => { setText((e as CustomEvent<string>).detail); requestAnimationFrame(() => box.current?.focus()); };
    window.addEventListener(STUDIO_SAY, say);
    return () => window.removeEventListener(STUDIO_SAY, say);
  }, []);

  const send = useCallback(async (raw: string, files: Picked[] = []) => {
    const typed = raw.trim();
    const message = files.length ? `${typed}\n\n(Attached to this message, read once and not kept: ${files.map((f) => f.name).join(", ")})` : typed;
    if (typed.length < 2 || sending.current || !gate.ok) return;
    const waiting = waitingCard(turns.at(-1), typed);
    if (waiting) { setText(""); window.dispatchEvent(new CustomEvent(SAID_YES, { detail: waiting.id.slice(5) })); return; }
    sending.current = true; setBusy(true); setSecs(0); setText("");
    const live: ChatTurn = { id: uid(), role: "assistant", body: "", parts: [], live: true };
    setTurns((t) => [...t, { id: uid(), role: "member", body: message, parts: [] }, live]);
    const edit = (f: (t: ChatTurn) => ChatTurn) => setTurns((all) => all.map((t) => (t.id === live.id ? f(t) : t)));
    const say = (s: string) => edit((t) => ({ ...t, live: false, parts: [{ type: "text", text: s }] }));
    try {
      let id = tid;
      if (!id) {
        const o = await openProjectAction(projectId);
        if (!o.ok) { say(o.says); return; }
        id = (o.shows as { threadId: string }).threadId; setTid(id);
      }
      const res = await fetch("/api/studio/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: id, message: typed, as, op: uid(), ...(files.length ? { files: files.map((f) => ({ name: f.name, data: f.data })) } : {}) }) });
      if (!(res.headers.get("content-type") ?? "").includes("text/event-stream")) { say(((await res.json().catch(() => null)) as { says?: string } | null)?.says ?? "That did not go through. Try again."); return; }
      await readTurn(res, (event, data) => foldTurn(event, data, edit, setStatus));
    } catch {
      edit((t) => ({ ...t, parts: [...t.parts, { type: "text", text: "The connection dropped. Anything already shown was kept; try again." }] }));
    } finally {
      sending.current = false; setBusy(false); setStatus(null); edit((t) => ({ ...t, live: false }));
      router.refresh(); // the map, the results and the credits, as the turn left them
    }
  }, [tid, projectId, as, router, turns, gate.ok]);

  // words a move on the project's Insights left for this chat are sent once, as the member's own message, then dropped
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const a = JSON.parse(sessionStorage.getItem(ASK_KEY) ?? "null") as { projectId?: string; text?: string } | null;
        if (a?.projectId !== projectId || !a.text) return;
        sessionStorage.removeItem(ASK_KEY);
        void send(a.text);
      } catch { /* nothing kept */ }
    }, 0);
    return () => clearTimeout(t);
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = turns.filter((t) => t.role === "member" || t.live || t.parts.some((x) => !(x.type === "did" && x.proposalId)));
  // one set of next moves for this project, read from where it stands, then adding a job (user 2026-11-27: lines and pills were two lists)
  const actions = [...suggestions.slice(0, 3), ADD_JOB];
  const addJob = () => { setText("Add a job: "); requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>(`[aria-label="Ask the Studio about ${CSS.escape(title)}"]`)?.focus()); };
  const latest = turns.at(-1);
  const done = latest && latest.role === "assistant" && !latest.live && !busy ? latest : null;
  const lastAsk = useMemo(() => asAsk(done), [done]);
  const lastChips = useMemo(() => (done?.parts.find((x) => x.type === "chips") as Extract<Part, { type: "chips" }> | undefined)?.items ?? [], [done]);
  const times = models?.choices.find((c) => c.id === model)?.times ?? 1; // a turn is charged at the picked model's weight
  const messages = shown.map((t) => t.role === "member"
    ? <div key={t.id} className="justify-self-end max-w-[88%] rounded-[16px] rounded-br-[6px] bg-ink text-paper px-3.5 py-2 text-[13.5px] whitespace-pre-wrap break-words">{t.body}</div>
    : <div key={t.id} className="grid gap-2 min-w-0">
        <Turn cutCost={weighed(cost?.cut ?? 0, times)} t={t} threadId={tid} latest={t.id === latest?.id && !busy} proposals={thread.proposals} onChip={(c) => void send(c)} busy={busy} />
        {t.live && (status || t.parts[t.parts.length - 1]?.type !== "text") && <Waiting status={status} secs={secs} />}
      </div>);
  return (
    <div className={tall ? "flex flex-col gap-3 flex-1 min-h-0" : "grid gap-2.5"}>
      {tall ? (
        <div ref={list} aria-live="polite" className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,transparent,#000_16px,#000_calc(100%-12px),transparent)]">
          <div className="min-h-full flex flex-col justify-end gap-3 py-3">{/* newest sits just above the box (user 2026-11-26) */}
            {shown.length === 0 ? (
              <div className="arrive grid gap-2.5 rounded-[18px] border border-line bg-surface p-4">{/* an intro, not a line of plain text (user 2026-11-27) */}
                <span className="flex items-center gap-2.5"><span aria-hidden className="grid place-items-center size-9 rounded-[12px] bg-brand-soft"><Mark size={18} /></span><b className="text-[14.5px] font-semibold text-ink leading-snug">This project&apos;s Studio</b></span>
                <p className="text-[12.5px] leading-[1.5] text-ink-2">It knows every job, price and document here. Ask it to change, price or post them, or start with one of these.</p>
                {!busy && (
                  <ul aria-label="Next for this project" className="grid gap-1.5 mt-0.5">
                    {actions.map((a) => (
                      <li key={a}>
                        <button type="button" onClick={() => { if (a === ADD_JOB) addJob(); else void send(a); }} className="group w-full flex items-center gap-2.5 text-left rounded-[12px] bg-sunk px-3 py-2.5 text-[13px] font-medium text-ink cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-sunk))] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand">
                          <span className="min-w-0 flex-1">{a}</span>
                          <span aria-hidden className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-ink motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : <div className="grid gap-3">{messages}</div>}
          </div>
        </div>
      ) : shown.length > 0 && (
        <div ref={list} aria-live="polite" className="grid content-start gap-3 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] max-h-[min(420px,50dvh)]">{messages}</div>
      )}
      {lastAsk && <div className="min-h-0 shrink overflow-y-auto overscroll-contain"><AskChips key={done!.id} ask={lastAsk} send={(m) => void send(m)} /></div>}
      {!busy && !lastAsk && (shown.length > 0 || !tall) && (
        <div className="flex gap-1.5 flex-wrap" aria-label="Next for this project">
          {(lastChips.length ? lastChips : actions).map((a) => (
            <button key={a} type="button" onClick={() => { if (a === ADD_JOB) addJob(); else void send(a); }} className={CHIP}>{a}</button>
          ))}
        </div>
      )}
      {/* the Studio's own box, mic and all (user 2026-11-24: one chat box everywhere) */}
      <ChatBox value={text} onChange={setText} onSend={(files) => void send(text, files)} attach={{ cost: weighed(cost?.doc ?? 0, times) }} busy={busy} disabled={!gate.ok} left={gate.ok ? (models && <ModelPick choices={models.choices} initial={models.picked} disabled={busy} onPick={setModel} />) : gate.why} rows={3} boxRef={box} label={`Ask the Studio about ${title}`} placeholder="Ask about this project, or tell it what to change" sendLabel="Ask" />
    </div>
  );
}

type Mode = "open" | "rail" | "wide";
const MIN_W = 320, RAIL_W = 56, KEY = "project.studio";
const iconBtn = "shrink-0 size-8 grid place-items-center rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-brand";

/** The Studio column: drag its left edge, fold it to a rail, or widen it; kept per browser, and it sets --studio-w on its grid (user 2026-11-26).
 *  It stays put while the page scrolls, to the very end (Kirill, call 2026-11-26, 14:37: "studio that stays fixed, just like Twitter on the
 *  right hand side of the feed, it does not scroll down"): it spans the grid's second row, which the project page lays over the page's own
 *  bottom padding (lg:grid-rows-[auto_4.75rem] and lg:-mb-24 there, 4.75rem plus the 1.25rem gap being main's 6rem), so the column it
 *  sticks within reaches the foot of the page and never pushes it up. */
export function StudioFrame({ title, children }: { title: string; children: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const [w, setW] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("open");
  const [page, setPage] = useState(1200);
  const loaded = useRef(false);
  const max = Math.max(MIN_W, Math.round(page * 0.6));
  const width = mode === "rail" ? RAIL_W : mode === "wide" ? Math.round(page * 0.55) : Math.min(max, Math.max(MIN_W, w ?? Math.min(400, Math.round(page * 0.3)))); // unset, it follows the window (user 2026-11-26)
  useEffect(() => {
    const t = setTimeout(() => {
      try { const k = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (typeof k.w === "number") setW(k.w); if (k.mode === "rail" || k.mode === "wide") setMode(k.mode); } catch { /* a private window */ }
      loaded.current = true;
    }, 0);
    const grid = box.current?.parentElement; if (!grid) return () => clearTimeout(t);
    const ro = new ResizeObserver(() => setPage(grid.clientWidth)); ro.observe(grid);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, []);
  useEffect(() => { if (loaded.current) try { localStorage.setItem(KEY, JSON.stringify({ w, mode })); } catch { /* not kept */ } }, [w, mode]);
  useEffect(() => { box.current?.parentElement?.style.setProperty("--studio-w", `${width}px`); }, [width]);
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const grid = box.current!.parentElement!; const edge = grid.getBoundingClientRect().right;
    const move = (m: PointerEvent) => { setMode("open"); setW(Math.min(max, Math.max(MIN_W, edge - m.clientX))); };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; grid.style.transition = ""; };
    document.body.style.userSelect = "none"; grid.style.transition = "none";
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const rail = mode === "rail";
  return (
    <aside ref={box} aria-label="Studio" className={`arrive relative rounded-[20px] border border-line bg-surface gap-3 min-w-0 max-lg:order-1 lg:col-start-2 lg:row-[1/3] flex flex-col min-h-0 lg:sticky lg:top-16 ${rail ? "p-3 lg:p-2 lg:items-center lg:self-start" : "p-4 max-h-[78dvh] lg:max-h-none lg:h-[calc(100dvh-80px)]"}`} style={{ "--delay": "100ms" } as React.CSSProperties}>
      {!rail && <ResizeGrip label="Drag to widen the Studio" value={width} min={MIN_W} max={max} edge="left" onChange={(v) => { setMode("open"); setW(v); }} onDrag={drag} className="hidden lg:block left-0" inside />}
      <div className={`flex items-center gap-2 min-w-0 ${rail ? "lg:flex-col" : "pb-3 border-b border-line"}`}>
        {rail && <button type="button" onClick={() => setMode("open")} aria-label="Open the Studio" className={`${iconBtn} order-last lg:order-first`}><span className="rotate-90 lg:rotate-180"><Icon name="chevron" size={15} /></span></button>}
        <Mark size={24} />
        <h2 className={`text-[14px] font-semibold text-ink whitespace-nowrap shrink-0 ${rail ? "lg:[writing-mode:vertical-rl] lg:mt-2" : ""}`}>Studio</h2>
        {!rail && <span className="text-[12px] text-ink-3 truncate min-w-0 flex-1">{title}</span>}
        {!rail && (
          <>
            <button type="button" onClick={() => setMode(mode === "wide" ? "open" : "wide")} aria-label={mode === "wide" ? "Make the Studio narrower" : "Make the Studio wider"} aria-pressed={mode === "wide"} className={`${iconBtn} hidden lg:grid`}>
              <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{mode === "wide" ? <path d="M10 2.5v3.5h3.5M6 13.5V10H2.5M10 6l4-4M6 10l-4 4" /> : <path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.5 6.5M2.5 13.5l4-4" />}</svg>
            </button>
            <button type="button" onClick={() => setMode("rail")} aria-label="Fold the Studio away" className={iconBtn}><span className="rotate-90 lg:rotate-0"><Icon name="chevron" size={15} /></span></button>
          </>
        )}
      </div>
      <div className={rail ? "hidden" : "contents"}>{children}</div>
    </aside>
  );
}
