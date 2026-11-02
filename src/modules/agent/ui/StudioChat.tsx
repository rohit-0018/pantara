"use client";
// The Studio as a conversation (design/29 §The screen): conversations on the left, the thread in the middle, the plan on the canvas at
// the right once there is one. The composer is the one control: `/` for what the agent can do, `@` a company, `J-` a job, `#` a field or
// a trade; Enter sends, Shift+Enter breaks the line, Esc stops a turn. Words stream as they are written; a write is a card to confirm.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { useFormCompany } from "@/ui/FormCompany";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { sourceWord } from "@/modules/assistant/ui/Thread";
import { ProposalCard, type CardState } from "./ProposalCard";
import { JobCards, PlanCards } from "./JobCards";
import { BoardPart } from "./board/BoardPart";
import { NextCard } from "./board/NextCard";
import { searchThreadsAction } from "@/app/_actions/agent";
import { UndoButton } from "./board/UndoButton";
import { DictateButton } from "./DictateButton";
import { useDictation } from "./useDictation";
import { STUDIO_SAY } from "./AskAbout";
import { OPEN_BOARD } from "./CanvasJobs";
import { Head, ResizeGrip } from "./projectParts";
import { Section, PinButton, useSections, usePins, SectionToggle, Collapse, ScrollList, CARD } from "./SideSection";
import { pinnedFirst } from "./sideList";
import { latestPair } from "./retry";
import { ProjectRows, ScopeBanner, JobBanner, type ProjectRow, type WorkRow, type JobScope } from "./ProjectRows";
import type { Suggestion } from "../suggest";
import type { Opening } from "../next";
import { answerMessage } from "../ask";
import type { Pins } from "../queries";

export type ChatTurn = { id: string; role: "member" | "assistant"; body: string; parts: Part[]; sources?: Source[]; live?: boolean };
type Thread = { id: string; title: string | null; when: string; state: string | null };
type Gate = { ok: true } | { ok: false; why: string };

const KIND: Record<Suggestion["kind"], string> = { do: "Do", start: "Start from", company: "Company", job: "Job", field: "Field", recent: "You asked" };
const uid = () => crypto.randomUUID();
const LOW_CREDITS = 10;
const FOLD = 6; // blocks of a reply in view before "Show more"
const CHIP = "rounded-full border border-ink/20 bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_1px_0_rgba(29,19,32,0.08)] transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-ink/45 hover:shadow-[0_6px_14px_-8px_rgba(29,19,32,0.4)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function StudioChat(p: {
  threads: Thread[]; threadId: string | null; turns: ChatTurn[]; proposals: Record<string, CardState>;
  starters: Opening[]; serverDictation?: boolean; cost: { turn: number; cut: number; balance: number }; gate: Gate;
  canvas: React.ReactNode | null; /** the plan the canvas shows */ canvasPlanId?: string; plans: { id: string; label: string; state: string }[]; planSays?: string;
  sections: Record<string, boolean>; pins: Pins; projects: ProjectRow[]; work: WorkRow[]; scope: ProjectRow | null; jobScope: JobScope | null;
}) {
  const router = useRouter();
  const as = useFormCompany();
  const [threadId, setThreadId] = useState(p.threadId);
  const [turns, setTurns] = useState<ChatTurn[]>(p.turns);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [pick, setPick] = useState(-1);
  const [picked, setPicked] = useState<{ fill: string; template: string } | null>(null); // a trade chosen from the list, cut from as written while the words are its own
  const [side, setSide] = useState(false);
  const sec = useSections(p.sections);
  const pins = usePins(p.pins);
  const [sheet, setSheet] = useState(false);
  const [secs, setSecs] = useState(0);
  const [cq, setCq] = useState("");
  const [found, setFound] = useState<Thread[] | null>(null); // the search's own conversations, in place of the list while a word is typed
  const [status, setStatus] = useState<string | null>(null); // what the agent is doing right now, while it lasts
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  const asked = useRef(0);
  const filled = useRef(false); // a question a brick put in the box is already worded: no typeahead over it

  // the server's conversation is the truth once a turn is over: a refresh after a Confirm or a turn brings its parts and cards back
  useEffect(() => { if (!busy) { setTurns(p.turns); setThreadId(p.threadId); } }, [p.turns, p.threadId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns]);
  useEffect(() => { if (!busy) return; setSecs(0); const t = setInterval(() => setSecs((n) => n + 1), 1000); return () => clearInterval(t); }, [busy]);
  useEffect(() => { box.current?.focus(); }, [threadId]);
  useEffect(() => {
    if (!cq.trim()) { setFound(null); return; }
    let stale = false;
    const t = setTimeout(() => { searchThreadsAction(cq).then((r) => { if (!stale) setFound(r); }, () => { if (!stale) setFound([]); }); }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [cq]);
  useEffect(() => {
    const say = (e: Event) => { filled.current = true; setText((e as CustomEvent<string>).detail); setSheet(false); requestAnimationFrame(() => box.current?.focus()); };
    const reveal = () => { setSheet(true); setRight(true); };
    window.addEventListener(STUDIO_SAY, say); window.addEventListener(OPEN_BOARD, reveal);
    return () => { window.removeEventListener(STUDIO_SAY, say); window.removeEventListener(OPEN_BOARD, reveal); };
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

  const send = useCallback(async (raw: string, template?: string) => {
    const message = raw.trim();
    if (message.length < 2 || busy || !p.gate.ok) return;
    setText(""); asked.current++; setItems([]); setBusy(true);
    const mine: ChatTurn = { id: uid(), role: "member", body: message, parts: [] };
    const live: ChatTurn = { id: uid(), role: "assistant", body: "", parts: [], live: true };
    setTurns((t) => [...t, mine, live]);
    const edit = (f: (t: ChatTurn) => ChatTurn) => setTurns((all) => all.map((t) => (t.id === live.id ? f(t) : t)));
    const ac = new AbortController(); stop.current = ac;
    let tid = threadId;
    try {
      const res = await fetch("/api/studio/turn", { method: "POST", signal: ac.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId, message, as, op: uid(), ...(template ? { template } : {}) }) });
      if (!(res.headers.get("content-type") ?? "").includes("text/event-stream")) {
        const o = (await res.json().catch(() => ({ says: "That did not go through. Try again." }))) as { says?: string };
        edit((t) => ({ ...t, live: false, parts: [{ type: "text", text: o.says ?? "That did not go through." }] }));
        return;
      }
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      const on = (event: string, data: Record<string, unknown>) => {
        if (event === "thread") { tid = String(data.threadId); if (!threadId) { setThreadId(tid); window.history.replaceState(null, "", `/studio?c=${tid}`); } }
        else if (event === "status") setStatus(String(data.line));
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
      edit((t) => ({ ...t, live: false })); setBusy(false); setStatus(null); stop.current = null;
      // the canvas, the cards' states and the balance, from the server; with no conversation made (refused before it began) the reply stays
      // on its own conversation a replace can come from the router's cache, old canvas and all (QA 2026-10-29); off the Studio, stay put
      const here = new URL(location.href);
      if (tid && here.pathname === "/studio") { if (here.searchParams.get("c") === tid) router.refresh(); else router.replace(`/studio?c=${tid}`, { scroll: false }); }
    }
  }, [busy, threadId, as, p.gate.ok, router]);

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
  const retryCost = p.cost.turn ? `${p.cost.turn} credit${p.cost.turn === 1 ? "" : "s"}` : "free";
  const lastAsk = useMemo(() => { const a = turns.at(-1); const ask = a && a.role === "assistant" && !a.live ? a.parts.find((x) => x.type === "ask") as Extract<Part, { type: "ask" }> | undefined : undefined; return ask ? { id: a!.id, ask } : null; }, [turns]);
  const lastReplies = useMemo(() => { const a = turns.at(-1); return a && a.role === "assistant" && !a.live ? (a.parts.find((x) => x.type === "replies") as Extract<Part, { type: "replies" }> | undefined)?.items ?? [] : []; }, [turns]);
  const fillBox = (m: string) => { filled.current = true; setText(m); requestAnimationFrame(() => { const b = box.current; if (b) { b.focus(); b.setSelectionRange(m.length, m.length); } }); };
  // the newest question and its answer: the pair that can be asked again or reworded
  const pair = useMemo(() => latestPair(turns), [turns]);
  const lastChips = useMemo(() => { const a = [...turns].reverse().find((t) => t.role === "assistant"); return a && !a.live ? (a.parts.find((x) => x.type === "chips") as Extract<Part, { type: "chips" }> | undefined)?.items ?? [] : []; }, [turns]);

  const composer = (
    <form className="relative grid gap-1.5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {items.length > 0 && (
        <ul role="listbox" aria-label="Suggestions" className="absolute bottom-full mb-2 inset-x-0 z-20 rounded-[18px] border border-line bg-paper shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)] p-1.5 grid gap-0.5 max-h-[min(320px,40dvh)] overflow-y-auto overscroll-contain">
          {items.map((s, i) => (
            <li key={`${s.kind}-${s.label}-${i}`} role="option" aria-selected={i === pick}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => accept(s)} onMouseEnter={() => setPick(i)}
                className={`w-full text-left rounded-[12px] px-3 py-2 grid grid-cols-[84px_minmax(0,1fr)_auto] gap-3 items-baseline ${i === pick ? "bg-sunk" : ""}`}>
                <span className="text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3">{KIND[s.kind]}</span>
                <span className="text-[13.5px] truncate">{s.label}</span>
                {s.hint && <span className="text-[11.5px] font-mono text-ink-3 truncate max-w-[140px]">{s.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="composer"><div className="relative rounded-[21px] bg-surface px-4 pt-3 pb-2.5 grid gap-2">
        <label htmlFor="studio-box" className="sr-only">Message the Studio</label>
        <textarea id="studio-box" ref={box} value={text} onChange={(e) => { dict.cut(); setText(e.target.value); }} onKeyDown={onKey} onBlur={() => { asked.current++; setItems([]); setPick(-1); }} /* clicking the thread closes the list, so it never covers the answer */ rows={1} maxLength={4000} disabled={!p.gate.ok}
          role="combobox" aria-expanded={items.length > 0} aria-autocomplete="list" aria-controls="studio-suggest"
          placeholder={empty ? "Describe what you want to build, or ask anything" : "Reply, change the plan, or type / for what I can do"}
          className="w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink outline-none focus-visible:outline-none placeholder:text-ink-3 min-h-[26px]" style={{ outline: "none" }} /* the box around it shows focus */ />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] text-ink-2 truncate">{p.gate.ok ? <>{p.cost.turn ? <><b className="font-semibold text-ink tabular-nums">{p.cost.turn}</b> credit a turn</> : <b className="font-semibold text-ink">Free</b>} · <b className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${p.cost.balance <= LOW_CREDITS ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink"}`}>{p.cost.balance} left</b></> : p.gate.why}{p.gate.ok && <span className="hidden sm:inline"> · a cut costs <b className="font-semibold text-ink tabular-nums">{p.cost.cut}</b>, shown before it is spent</span>}</span>
          <div className="flex items-center gap-2 shrink-0">
          {dict.supported && <DictateButton listening={dict.listening} busy={dict.transcribing} error={dict.error} disabled={!p.gate.ok} onToggle={() => dict.toggle(text)} />}
          {busy
            ? <button type="button" onClick={() => stop.current?.abort()} aria-label="Stop" className="shrink-0 h-9 px-4 rounded-full bg-ink text-paper text-[12.5px] font-semibold inline-flex items-center gap-2"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px] bg-paper" />Stop · {secs}s</button>
            : <button type="submit" disabled={text.trim().length < 2 || !p.gate.ok} aria-label="Send" className="shrink-0 w-9 h-9 rounded-full grid place-items-center bg-brand text-paper shadow-[0_6px_16px_-6px_var(--color-brand)] transition-[transform,background-color] hover:bg-brand-hi hover:-translate-y-px active:translate-y-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none disabled:bg-sunk disabled:text-ink-3 disabled:shadow-none disabled:translate-y-0 disabled:active:scale-100"><Icon name="arrow" size={16} /></button>}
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
  const [cw, setCw] = useState(440);
  const [lw, setLw] = useState(300);
  useEffect(() => { try { const k = JSON.parse(localStorage.getItem("studio.layout") ?? "{}"); if (typeof k.left === "boolean") setLeft(k.left); if (typeof k.right === "boolean") setRight(k.right); if (typeof k.lw === "number") setLw(Math.min(420, Math.max(240, k.lw))); if (typeof k.cw === "number") setCw(Math.min(900, Math.max(320, k.cw))); } catch { /* a private window */ } }, []);
  useEffect(() => { try { localStorage.setItem("studio.layout", JSON.stringify({ left, right, cw, lw })); } catch { /* not kept */ } }, [left, right, cw, lw]);
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const edge = frame.current!.getBoundingClientRect().right;
    const move = (m: PointerEvent) => setCw(Math.min(900, Math.max(320, edge - m.clientX)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const dragLeft = (e: React.PointerEvent) => {
    e.preventDefault();
    const edge = frame.current!.getBoundingClientRect().left;
    const move = (m: PointerEvent) => setLw(Math.min(420, Math.max(240, m.clientX - edge)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const cols = `${left ? `${lw}px` : "52px"} minmax(0,1fr)${p.canvas ? ` ${right ? `${cw}px` : "52px"}` : ""}`;

  return (
    <div ref={frame} className="studio-chat relative grid md:[grid-template-columns:var(--md-cols)] lg:[grid-template-columns:var(--lg-cols)] h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-3.5rem)] md:h-[calc(100dvh-var(--top,3.25rem)-var(--tail,3rem)-0.75rem)] border-t border-line bg-paper"
      style={{ ...(bleed ? { width: bleed.width, marginLeft: bleed.left } : {}), ...(span ? { ["--top" as string]: `${span.top}px`, ["--tail" as string]: `${span.tail}px` } : {}), ["--md-cols" as string]: `${left ? `${lw}px` : "52px"} minmax(0,1fr)`, ["--lg-cols" as string]: cols }}>
      {/* conversations: a column on a wide screen that folds to a strip, a sheet on a phone */}
      <aside aria-label="Conversations" className={`${side ? "fixed inset-0 z-40 bg-paper p-4 flex" : "hidden"} flex-col min-h-0 @container md:static md:flex md:border-r md:border-line ${left ? "md:p-3" : "md:p-1.5"}`}>
        {left || side ? (
          <>
            <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
              <Link href="/studio" onClick={() => setSide(false)} className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-full bg-ink text-paper text-[13px] font-semibold">+ New conversation</Link>
              <button type="button" onClick={() => setSide(false)} aria-label="Close" className="md:hidden w-10 h-10 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button>
              <button type="button" onClick={() => setLeft(false)} aria-label="Fold the conversations away" title="Fold away" className="hidden md:grid w-9 h-9 place-items-center rounded-full hover:bg-sunk text-ink-3">«</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]">
            <section className={`${CARD} mt-2 first:mt-0`}>
            <Head title="Conversations" lead={<SectionToggle id="conversations" title="Conversations" count={(found ?? p.threads).length} open={!!sec.open.conversations} onToggle={() => sec.toggle("conversations")} />} q={cq} setQ={setCq} />
            <Collapse id="conversations" open={!!sec.open.conversations}>
            <ScrollList label="Conversations" open={!!sec.open.conversations}>
            <nav aria-label="Your conversations" className="grid gap-0.5">
              {!cq.trim() && p.threads.length === 0 && <p className="text-[12.5px] text-ink-3 px-2">Your conversations show here.</p>}
              {cq.trim() && found && found.length === 0 && <p role="status" className="text-[12.5px] text-ink-3 px-2">No conversation matches.</p>}
              {(cq.trim() ? found ?? [] : pinnedFirst(p.threads, pins.ids.thread)).map((t) => (
                <div key={t.id} className={`group/row flex items-center rounded-[12px] pr-1 ${t.id === threadId ? "bg-sunk" : "hover:bg-sunk"}`}>
                <Link href={`/studio?c=${t.id}`} onClick={() => setSide(false)} aria-current={t.id === threadId ? "page" : undefined}
                  title={t.title ?? undefined} className="min-w-0 flex-1 rounded-[12px] px-3 py-2 grid gap-0.5">
                  <span className={`text-[13px] truncate ${t.id === threadId ? "font-semibold text-ink" : "text-ink-2"}`}>{t.title?.replace(/^["“]+|["”]+$/g, "") || "A conversation"}</span>
                  <span className="text-[11px] text-ink-3 truncate">{t.when}{t.state && <> · <span className={t.state === "posted" ? "text-verified-deep font-semibold" : ""}>{t.state === "posted" ? "Posted" : "Draft"}</span></>}</span>
                </Link>
                <PinButton title={t.title?.replace(/^["“]+|["”]+$/g, "") || "A conversation"} pinned={pins.ids.thread.includes(t.id)} onToggle={() => pins.toggle("thread", t.id)} />
                </div>
              ))}
            </nav>
            </ScrollList>
            </Collapse>
            </section>
            {p.plans.length > 0 && (
              <Section id="plans" title="Earlier plans" count={p.plans.length} open={!!sec.open.plans} onToggle={() => sec.toggle("plans")}>
              <div className="grid gap-0.5">
                {p.plans.map((pl) => <Link key={pl.id} href={`/studio/${pl.id}`} className="rounded-[12px] px-3 py-1.5 text-[12.5px] text-ink-2 hover:bg-sunk truncate">{pl.label}<span className="text-ink-3"> · {pl.state}</span></Link>)}
              </div>
              </Section>
            )}
            <ProjectRows projects={p.projects} work={p.work} activeId={p.scope?.id ?? null} activeJobId={p.jobScope?.id ?? null} onOpen={() => setSide(false)} open={sec.open} onSection={sec.toggle} pins={pins} />
            </div>
          </>
        ) : (
          <div className="grid gap-2 justify-items-center">
            <button type="button" onClick={() => setLeft(true)} aria-label="Show the conversations" title="Show the conversations" className="w-10 h-10 grid place-items-center rounded-full hover:bg-sunk text-ink-2">»</button>
            <Link href="/studio" aria-label="New conversation" title="New conversation" className="w-10 h-10 grid place-items-center rounded-full bg-ink text-paper text-[18px] leading-none">+</Link>
          </div>
        )}
      </aside>

      {left && <ResizeGrip label="Drag to widen the conversations" value={lw} min={240} max={420} edge="right" onChange={setLw} onDrag={dragLeft} className="hidden md:block" style={{ left: lw }} />}

      <section aria-label="The conversation" className="relative flex flex-col min-h-0 min-w-0">
        <div className="md:hidden flex items-center justify-between px-4 py-2 border-b border-line">
          <button type="button" onClick={() => setSide(true)} className="h-9 px-3 rounded-full bg-sunk text-[12.5px] font-semibold">Conversations</button>
          {p.canvas && <button type="button" onClick={() => setSheet(true)} className="lg:hidden h-9 px-3 rounded-full bg-ink text-paper text-[12.5px] font-semibold truncate max-w-[70%]">The plan{p.planSays && <span className="font-normal opacity-80"> · {p.planSays}</span>}</button>}
        </div>
        {p.scope && <ScopeBanner scope={p.scope} />}
        {p.jobScope && <JobBanner job={p.jobScope} />}
        {p.canvas && <button type="button" onClick={() => setSheet(true)} className="hidden md:inline-flex lg:hidden absolute right-4 top-3 z-10 h-9 px-3 items-center rounded-full bg-ink text-paper text-[12.5px] font-semibold">The plan{p.planSays && <span className="font-normal opacity-80">&nbsp;· {p.planSays}</span>}</button>}
        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0">
          {empty ? (
            <div className="min-h-full grid content-center gap-6 px-4 py-10 w-full max-w-[760px] mx-auto">
              <div className="grid gap-2 text-center">
                <span className="text-[11.5px] uppercase tracking-[0.16em] font-semibold text-ink-3">The Studio</span>
                <h1 className="font-display font-[800] tracking-[-0.035em] leading-[1] text-[34px] md:text-[46px]">What are we building?</h1>
                <p className="text-[14.5px] text-ink-2">Say it in your own words. Think it through here, and it becomes priced jobs in the order they happen. Nothing goes out until you confirm.</p>
              </div>
              {composer}
              <div className="flex gap-2 flex-wrap justify-center">
                {p.starters.map((s) => s.href ? (
                  <Link key={s.label} href={s.href} className="rounded-full bg-ink text-paper px-3.5 py-2 text-[13px] font-semibold max-w-full truncate hover:opacity-90">{s.label}</Link>
                ) : (
                  <button key={s.label} type="button" onClick={() => void send(s.say ?? s.label, s.template)} disabled={!p.gate.ok}
                    className={`${CHIP} max-w-full truncate disabled:opacity-50`}>{s.label}</button>
                ))}
              </div>
            </div>
          ) : (
            <ol className="grid gap-6 px-4 py-6 w-full max-w-[760px] mx-auto" aria-live="polite">
              {turns.filter((t) => t.role === "member" || t.live || t.parts.some((x) => !(x.type === "did" && x.proposalId) && x.type !== "chips")).map((t) => t.role === "member"
                ? <li key={t.id} className="justify-self-end max-w-[85%] grid justify-items-end gap-1"><div className="rounded-[20px] rounded-br-[6px] bg-ink text-paper px-4 py-2.5 text-[14.5px] whitespace-pre-wrap break-words">{t.body}</div>
                  {pair?.mine.id === t.id && !busy && <button type="button" onClick={() => fillBox(t.body)} disabled={!p.gate.ok} className="text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>✎ </span>Edit</button>}</li>
                : <li key={t.id} className="grid gap-3 min-w-0"><Turn t={t} canvasPlanId={p.canvasPlanId} threadId={threadId} latest={t.id === turns.at(-1)?.id && !busy} proposals={p.proposals} onChip={(c) => void send(c)} busy={busy} />
                  {pair?.reply.id === t.id && !busy && !t.parts.some((x) => x.type === "did" || x.type === "proposal") && <button type="button" onClick={() => void send(pair.mine.body)} disabled={!p.gate.ok} title={retryCost} className="justify-self-start text-[12px] text-ink-3 hover:text-ink underline underline-offset-2 disabled:opacity-50"><span aria-hidden>↻ </span>Retry · {retryCost}</button>}{t.live && (status || t.parts[t.parts.length - 1]?.type !== "text") && <Waiting status={status} secs={secs} />}</li>)}
              <div ref={end} />
            </ol>
          )}
        </div>
        {!empty && (
          <div className="px-4 pb-4 pt-2 w-full max-w-[760px] mx-auto grid gap-2">
            {lastAsk && !busy && <AskChips key={lastAsk.id} ask={lastAsk.ask} send={(m) => void send(m)} fill={fillBox} />}
            {lastReplies.length > 0 && !busy && <div className="flex gap-2 flex-wrap items-center" role="group" aria-label="Pick and edit"><span className="text-[12px] text-ink-3">Pick and edit</span>{lastReplies.map((c) => <button key={c} type="button" aria-label={`Fill the reply box: ${c}`} onClick={() => fillBox(c)} className="rounded-full border border-dashed border-brand bg-paper px-3 py-1.5 text-[12.5px] text-ink hover:bg-sunk"><span aria-hidden>✎ </span>{c}</button>)}</div>}
            {lastChips.length > 0 && !busy && <div className="flex gap-2 flex-wrap" aria-label="Next steps">{lastChips.map((c) => <button key={c} type="button" onClick={() => void send(c)} className={CHIP}>{c}</button>)}</div>}
            {composer}
          </div>
        )}
      </section>

      {p.canvas && (
        <aside aria-label="The canvas" className={`${sheet ? "fixed inset-x-0 bottom-0 top-16 z-40 rounded-t-[24px] shadow-[0_-12px_40px_-12px_rgba(29,19,32,0.35)]" : "hidden"} lg:relative lg:inset-auto lg:z-auto lg:block lg:rounded-none lg:shadow-none bg-paper lg:bg-sunk/40 lg:border-l lg:border-line min-h-0`}>
          {/* the edge to drag: the panel holds it still while the plan scrolls inside */}
          {right && (
            <ResizeGrip label="Drag to widen the plan" value={cw} min={320} max={900} edge="left" onChange={setCw} onDrag={drag} className="hidden lg:block left-0" />
          )}
          <div className={`h-full overflow-y-auto overscroll-contain p-5 ${right ? "" : "lg:p-1.5"}`}>
          <div className="lg:hidden flex justify-end -mt-1 mb-2"><button type="button" onClick={() => setSheet(false)} aria-label="Close the plan" className="w-9 h-9 grid place-items-center rounded-full hover:bg-sunk"><Icon name="x" size={16} /></button></div>
          {right ? (
            <>
              <div className="hidden lg:flex justify-end -mt-2 -mr-2 mb-1"><button type="button" onClick={() => setRight(false)} aria-label="Fold the plan away" title="Fold away" className="w-9 h-9 grid place-items-center rounded-full hover:bg-sunk text-ink-3">»</button></div>
              {p.canvas}
            </>
          ) : (
            <>
              <div className="hidden lg:grid justify-items-center"><button type="button" onClick={() => setRight(true)} aria-label="Show the plan" title="Show the plan" className="w-10 h-10 grid place-items-center rounded-full hover:bg-sunk text-ink-2">«</button></div>
              <div className="lg:hidden">{p.canvas}</div>
            </>
          )}
          </div>
        </aside>
      )}
    </div>
  );
}

const WORDS = ["Scoping", "Pricing", "Weighing", "Sketching", "Mapping the jobs", "Checking settled work", "Brewing", "Lining up the steps"];

function Waiting({ status, secs }: { status: string | null; secs: number }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2400); return () => clearInterval(t); }, []);
  const word = status ?? WORDS[i];
  return (
    <span role="status" className="text-[12.5px] text-ink-3 inline-flex items-center gap-2">
      <span className="sr-only">Working…</span>
      <Mark size={16} className="mark-live" />
      <span aria-hidden key={word} className="work-word">{word}…{secs > 2 && ` ${secs}s`}</span>
    </span>
  );
}

function Turn({ t, canvasPlanId, threadId, latest, proposals, onChip, busy }: { t: ChatTurn; canvasPlanId?: string; threadId: string | null; /** the newest answer, nothing running */ latest: boolean; proposals: Record<string, CardState>; onChip: (c: string) => void; busy: boolean }) {
  return (
    <>
      {t.parts.map((x, i) => {
        if (x.type === "text") return x.text.trim() ? <div key={i} className="text-[14.5px] leading-[1.6] text-ink break-words"><Prose text={x.text} lead={i === t.parts.findIndex((y) => y.type === "text")} fold={FOLD} /></div> : null;
        if (x.type === "tool") return <div key={i} className="grid gap-2"><Working line={x.line} sources={x.sources} />{x.jobs && x.jobs.length > 0 && <JobCards jobs={x.jobs} />}{x.plan && x.plan.length > 0 && <PlanCards rows={x.plan} />}</div>;
        if (x.type === "proposal") return <ProposalCard key={x.id} id={x.id} tier={x.tier} title={x.title} lines={x.lines} changes={x.changes} job={x.job} bricks={x.bricks} yes={x.yes} no={x.no} initial={proposals[x.id] ?? null} />;
        if (x.type === "did" && x.proposalId) return null; // the card above says it
        if (x.type === "board") return <BoardPart key={i} part={x} canvasPlanId={canvasPlanId} threadId={threadId} />;
        if (x.type === "next") return <NextCard key={i} part={x} canvasPlanId={canvasPlanId} onSay={onChip} live={latest} />;
        if (x.type === "did") return <p key={i} className={`text-[13px] inline-flex items-center gap-2 ${x.ok ? "text-ink-2" : "text-disputed-deep"}`}><span aria-hidden>{x.ok ? "✓" : "×"}</span>{x.says}{x.href && <Link href={x.href} className="underline font-semibold">Open it</Link>}{x.undo && <UndoButton id={x.undo} initial={proposals[x.undo] ?? null} />}</p>;
        if (x.type === "chips" && !t.live && busy) return null;
        return null;
      })}
    </>
  );
}

/** Single questions take one click, several-answer ones toggle; "Send answers" sends them as one message once each has an answer; skipping sends at once. */
function AskChips({ ask, send, fill }: { ask: Extract<Part, { type: "ask" }>; send: (m: string) => void; fill: (m: string) => void }) {
  const [picked, setPicked] = useState<Record<number, string[]>>({});
  const pick = (i: number, o: string, multi?: boolean) => setPicked((p) => ({ ...p, [i]: multi ? (p[i]?.includes(o) ? p[i]!.filter((x) => x !== o) : [...(p[i] ?? []), o]) : [o] }));
  const ready = ask.questions.every((_, k) => picked[k]?.length);
  return (
    <div className="grid gap-3" aria-label="Questions before the cut">
      {ask.questions.map((x, i) => (
        <div key={i} role={x.multi ? "group" : "radiogroup"} aria-label={x.q} className="grid gap-1.5">
          <p className="text-[13px] text-ink">{x.q}{x.multi && <span className="text-ink-3"> (pick any)</span>}</p>
          <div className="flex gap-2 flex-wrap">{x.options.map((o) => <button key={o} type="button" {...(x.multi ? { "aria-pressed": !!picked[i]?.includes(o) } : { role: "radio", "aria-checked": !!picked[i]?.includes(o) })} onClick={() => pick(i, o, x.multi)} className={`rounded-full border px-3 py-1.5 text-[12.5px] ${picked[i]?.includes(o) ? "border-brand bg-sunk text-ink" : "border-line bg-surface text-ink-2 hover:bg-sunk"}`}>{o}</button>)}</div>
        </div>
      ))}
      <div className="flex gap-3 flex-wrap items-center">
        <button type="button" disabled={!ready} onClick={() => send(answerMessage(ask.questions, picked))} className="rounded-full bg-ink text-paper px-3.5 py-1.5 text-[12.5px] disabled:opacity-40">Send answers</button>
        <button type="button" aria-label="Fill the reply box with your own answer" onClick={() => fill(`${ask.questions.find((_, k) => !picked[k]?.length)?.q ?? ask.questions[0]!.q} `)} className="rounded-full border border-dashed border-brand bg-paper px-3 py-1.5 text-[12.5px] text-ink hover:bg-sunk"><span aria-hidden>✎ </span>Other…</button>
        <button type="button" onClick={() => send(ask.skip)} className="text-[12.5px] text-ink-3 underline hover:text-ink">{ask.skip}</button>
      </div>
    </div>
  );
}

function Working({ line, sources }: { line: string; sources: Source[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-1.5">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={!sources.length}
        className="justify-self-start inline-flex items-center gap-2 text-[12.5px] text-ink-3 hover:text-ink disabled:hover:text-ink-3">
        <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-brand" />{line}{sources.length > 0 && <span aria-hidden>{open ? "▾" : "▸"}</span>}
      </button>
      {open && <div className="flex gap-1.5 flex-wrap pl-3.5">{sources.slice(0, 12).map((s, i) => <Link key={`${s.id}-${i}`} href={s.href} className="rounded-full bg-surface border border-line px-2.5 py-0.5 text-[11.5px] hover:bg-sunk">{sourceWord(s.table)} · {s.label}</Link>)}{sources.length > 12 && <span className="text-[11.5px] text-ink-3 self-center">+{sources.length - 12} more</span>}</div>}
    </div>
  );
}
