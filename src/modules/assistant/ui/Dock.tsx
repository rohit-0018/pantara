"use client";
// The assistant on every page (design/09): a panel that stays open across pages and asks about the page it is on. It goes through
// the same two acts as /assistant, so every rule holds here too: questions about a screen are free (assistant.help); questions about
// a record need a company you may act for and cost credits (assistant.ask), a refusal is never charged, the model only reads, and it
// reads through the same visibility rules as the pages.
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Outcome } from "@/core/act";
import type { Source } from "@/core/ports/engine";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "@/ui/FormCompany";
import { Icon } from "@/ui/icons";
import { OPEN_ASSISTANT } from "@/ui/assistant-event";
import { askAction, helpAction, quoteAction } from "@/app/_actions/assistant";
import { Prose } from "./Prose";
import { ChartPart } from "@/modules/agent/ui/board/ChartPart";
import type { ChartData } from "@/core/agent/turns";
import { sourceWord } from "./Thread";
import { MarkThinking } from "@/ui/Mark";
import { StudioDock } from "@/modules/agent/ui/StudioDock";
import { ResizeGrip } from "@/modules/agent/ui/projectParts";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import { dockStudioAction } from "@/app/_actions/agent";
import { guideFor } from "@/modules/assistant/guide";

const DOCK_KEY = "pantara.dock.w", DOCK_MIN = 340, DOCK_DEFAULT = 420;
const dockMax = () => (typeof window === "undefined" ? 900 : Math.max(DOCK_MIN, Math.round(window.innerWidth * 0.6)));

type Turn = { id: string; role: "member" | "assistant"; text: string; charts?: ChartData[]; sources?: Source[]; href?: string; hrefLabel?: string; refused?: boolean };
type Quote = Awaited<ReturnType<typeof quoteAction>>;
type Gate = { ok: true } | { ok: false; why: string };
const credits = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
const newId = () => crypto.randomUUID();

export function AssistantDock({ inCompany, canAct, place }: { inCompany: boolean; canAct: Gate; place: Record<string, string> }) {
  const path = usePathname() ?? "/";
  const as = useFormCompany();
  const [open, setOpen] = useState(false);
  // the docked width, dragged or keyed (ResizeGrip), kept per browser; the page makes room for it while it is open
  const [dockW, setDockW] = useState(DOCK_DEFAULT);
  useEffect(() => { const t = setTimeout(() => { try { const n = Number(localStorage.getItem(DOCK_KEY)); if (n >= DOCK_MIN) setDockW(Math.min(n, dockMax())); } catch { /* a private window */ } }, 0); return () => clearTimeout(t); }, []);
  const keepW = (v: number) => { const n = Math.min(dockMax(), Math.max(DOCK_MIN, Math.round(v))); setDockW(n); try { localStorage.setItem(DOCK_KEY, String(n)); } catch { /* not kept */ } };
  const dragDock = (e: React.PointerEvent) => {
    e.preventDefault();
    const move = (m: PointerEvent) => keepW(window.innerWidth - m.clientX);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.userSelect = ""; };
    document.body.style.userSelect = "none"; window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("dock-open", open); html.style.setProperty("--dock-w", `${dockW}px`);
    return () => html.classList.remove("dock-open");
  }, [open, dockW]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thread, setThread] = useState<{ id: string; screen: string } | null>(null);
  const [q, setQ] = useState<Quote>(null);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [secs, setSecs] = useState(0); // seconds since the question was sent, counted by the timer below
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const studio = path === "/studio" || path.startsWith("/studio/");
  const record = inCompany && canAct.ok; // a record question needs a company the person may act for; otherwise help only
  // in the Studio it is the Studio Assistant, and its box asks anything (client call 2026-11-07, 20:25); elsewhere it is plain Ask
  const title = record ? "Studio" : studio ? "Studio Assistant" : "Assistant"; // the Studio itself for one who may act (design/34 cycle 3)
  // a page with its own conversation names it (a plan: DockThread, Checklist 33): the Dock opens on it, so the plan's chat goes on there
  const [bound, setBound] = useState<{ id: string | null; name: string } | null | undefined>(undefined); // undefined: the page not read yet
  const name = bound?.name ?? guideFor(path)?.name ?? place[path] ?? place[`/${path.split("/")[1] ?? ""}`] ?? "this page"; // the guide's own matcher first, as RailNav: a job page is not "Edit a job" (QA 17 Dec)
  // one who may act for a company asks the Studio itself here (design/34 cycle 3); anyone else keeps the free help about the page
  const [studioOf, setStudioOf] = useState<Awaited<ReturnType<typeof dockStudioAction>>>(null);
  const [session, setSession] = useState(0);
  useEffect(() => { // the page's own conversation, read each time the Dock opens on a page
    if (!open) return;
    // a plan cut with no conversation (made from a template by name) is still named; the Dock starts a new chat about it (live check of #145)
    const t = setTimeout(() => { const el = document.querySelector<HTMLElement>("[data-dock-name]"); setBound(el ? { id: el.dataset.dockThread || null, name: el.dataset.dockName || "this page" } : null); }, 0);
    return () => clearTimeout(t);
  }, [open, path]);
  const [studioFor, setStudioFor] = useState<string | null | undefined>(undefined); // which conversation studioOf was read for
  const asked = useRef<string | null | undefined>(undefined);
  useEffect(() => { // QA 17 Dec P145-15: one read per conversation, once the page is read, never a second while the first is out
    const want = bound?.id ?? null;
    if (!open || !record || bound === undefined || asked.current === want) return;
    asked.current = want;
    void dockStudioAction(want).then((s) => { setStudioOf(s); setStudioFor(want); if (!s) asked.current = undefined; }, () => { asked.current = undefined; }); // a failed read is asked again
  }, [open, record, bound]);

  // the event may carry a question (the inbox's @pantara, Kirill 2026-11-27): the panel opens and asks it about this page, through the
  // newest send (kept in a ref, so the listener added once always reaches it)
  const sendRef = useRef<(q: string) => void>(() => {});
  const recordRef = useRef(false);
  useEffect(() => {
    const show = (e: Event) => {
      const ask = (e as CustomEvent<{ ask?: string } | null>).detail?.ask?.trim();
      // a page that has the Studio already (the Studio, a project's column): its own box, never a second Studio over it
      const own = document.getElementById("studio-box");
      if (own && !own.closest(".assistant-dock")) { if (ask) window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: ask })); own.focus(); return; }
      setOpen(true);
      if (ask) setTimeout(() => (recordRef.current ? window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: ask })) : sendRef.current(ask)), 400);
    };
    window.addEventListener(OPEN_ASSISTANT, show);
    return () => window.removeEventListener(OPEN_ASSISTANT, show);
  }, []);
  useEffect(() => {
    if (!open) return;
    // a link keeps it open across the page change (design/09 §The panel on every page)
    const away = (e: PointerEvent) => { const t = e.target as Element; if (panel.current && !panel.current.contains(t) && !t.closest?.("a[href]")) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("details[data-menu][open]")) setOpen(false); }; // an open menu takes Escape first
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  useEffect(() => { if (open) { box.current?.focus(); if (inCompany) void quoteAction().then(setQ); } }, [open, inCompany, as]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns, pending]);
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [pending]);

  const send = (question: string) => {
    const qn = question.trim();
    if (qn.length < 3 || pending) return;
    // a conversation stays about the page it started on; asking from another page starts a new one, about that page
    const follow = thread && thread.screen === path ? thread.id : null;
    setTurns((t) => [...t, { id: newId(), role: "member", text: qn }]);
    setText("");
    setSecs(0);
    start(async () => {
      const d = new FormData();
      d.set("question", qn); d.set("screen", path.slice(0, 200)); d.set(OP_FIELD, newId()); d.set(AS_FIELD, as);
      if (follow) d.set("threadId", follow);
      const o = (record ? await askAction(null, d) : await helpAction(null, d)) as Outcome<{ threadId?: string; sources?: Source[]; charts?: ChartData[]; text?: string; href?: string; name?: string }>;
      if (o.ok) {
        const s = o.shows ?? {};
        if (s.threadId) setThread({ id: s.threadId, screen: follow ? thread!.screen : path });
        setTurns((t) => [...t, { id: newId(), role: "assistant", text: s.text ?? o.says, charts: s.charts, sources: s.sources, href: s.threadId ? undefined : s.href, hrefLabel: s.name ? `Open ${s.name}` : undefined }]);
      } else setTurns((t) => [...t, { id: newId(), role: "assistant", text: o.says, refused: true, href: o.href, hrefLabel: o.href ? (o.href.startsWith("/assistant/") ? "See it in the conversation" : "Go there") : undefined }]); // a refusal may link elsewhere, as no credits does to Plans (QA STU-10)
      if (inCompany) void quoteAction().then(setQ);
    });
  };
  const fresh = () => { setThread(null); setTurns([]); box.current?.focus(); };
  useEffect(() => { sendRef.current = send; recordRef.current = record; });
  const suggestions = record ? ["What can I do on this page?", "What is waiting on me?", "What am I owed?"] : ["What can I do on this page?", "What do the words on this page mean?", "How do I post a job?"];
  const cost = record
    ? `Questions about this page are free. About your record: ${credits(q?.credits ?? 1)}${q ? `, ${q.balance} left this month` : ""}. Nothing is charged when it cannot answer.`
    : inCompany ? `${canAct.ok ? "" : `${canAct.why} `}Questions about this page or a task are free.` : "Questions about this page or a task are free. Questions about a record need a company to act as.";

  if (path.startsWith("/assistant")) return null; // after every hook, so they run in the same order on every page
  return (
    <>
      {/* no floating Ask button (2026-11-23, Kirill: no duplicated controls): the top bar's "Ask about this page" opens this panel on every page */}
      {open && (
        /* docked on the right the full height, as the project's Studio (user 2026-11-29: "properly aligned like in the project screen on the
           right side ... resizeable ... a common pattern"): the page moves over by its width (html.dock-open, globals.css), never under it;
           its left edge drags; a full-screen sheet on a phone */
        <section ref={panel} role="dialog" aria-label={title} style={{ "--dock-w": `${dockW}px` } as React.CSSProperties}
          className={`assistant-dock fixed z-50 inset-x-2 bottom-16 top-16 md:inset-x-auto md:right-0 md:top-0 md:bottom-0 md:w-[var(--dock-w)] rounded-[24px] md:rounded-none md:border-y-0 md:border-r-0 bg-paper border border-line flex flex-col overflow-hidden`}>
          <ResizeGrip label="Drag to widen the Studio" value={dockW} min={DOCK_MIN} max={dockMax()} edge="left" onChange={keepW} onDrag={dragDock} className="hidden md:block left-0 z-10" />
          <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-3 bg-brand-deep text-oink">
            <div className="grid gap-0.5 min-w-0"><b className="font-display text-[17px] tracking-[-0.02em]">{title}</b><span className="text-[12px] text-oink-2 truncate">About {name}</span></div>
            <div className="flex items-center gap-1 shrink-0">
              {(record || turns.length > 0) && <button type="button" onClick={() => (record ? setSession((n) => n + 1) : fresh())} className="h-8 px-3 rounded-full text-[12px] font-semibold hover:bg-white/10">New</button>}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close the assistant" className="w-8 h-8 grid place-items-center rounded-full hover:bg-white/10"><Icon name="x" size={16} /></button>
            </div>
          </header>
          {record ? (
            <div className="flex-1 min-h-0 flex flex-col px-3 pb-3">
              {studioOf ? <StudioDock key={`${session}-${studioFor ?? ""}`} page={{ path, name }} models={studioOf.models} cost={studioOf.cost} gate={canAct} thread={(studioOf.thread as Parameters<typeof StudioDock>[0]["thread"]) ?? null} meter={studioOf.meter ?? null} />
                : <div className="flex-1 grid place-items-center"><MarkThinking size={24}><span className="text-[13px] font-normal text-ink-3">Opening the Studio…</span></MarkThinking></div>}
            </div>
          ) : (<>
          <div className="flex-1 overflow-y-auto px-4 py-4 grid content-start gap-4" aria-live="polite">
            {turns.length === 0 && (
              <div className="grid gap-3">
                <p className="text-[14px] text-ink-2">Ask about {name}, your work or how something is done. It answers from work actually finished here and names the rows it read.</p>
                <div className="flex gap-2 flex-wrap">{suggestions.map((s) => <button key={s} type="button" onClick={() => send(s)} className="btn-depth rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] hover:bg-sunk">{s}</button>)}</div>
              </div>
            )}
            {turns.map((t) => t.role === "member"
              ? <p key={t.id} className="justify-self-end max-w-[85%] rounded-[18px] rounded-br-[6px] bg-ink text-paper px-3.5 py-2 text-[14px] whitespace-pre-wrap">{t.text}</p>
              : (
                <div key={t.id} data-turn={t.refused ? "refused" : "answer"} className="grid gap-2 min-w-0">
                  <div className={`rounded-[18px] rounded-tl-[6px] px-3.5 py-2.5 text-[14px] leading-[1.5] break-words ${t.refused ? "bg-sunk text-ink" : "bg-[#efeaff] text-[#2a1b66]"}`}><Prose text={t.text} /></div>
                  {t.charts?.map((c, i) => <ChartPart key={i} chart={c} />)}
                  {t.sources && t.sources.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap text-[11.5px]" aria-label="Where that came from">{t.sources.slice(0, 6).map((s, i) => <Link key={`${s.id}-${i}`} href={s.href} className="btn-depth rounded-full bg-surface border border-line px-2 py-0.5 hover:bg-sunk">{sourceWord(s.table)} · {s.label}</Link>)}{t.sources.length > 6 && <span className="text-ink-3 self-center">+{t.sources.length - 6} more</span>}</div>
                  )}
                  {t.href && <Link href={t.href} className="justify-self-start text-[12.5px] underline font-semibold">{t.hrefLabel ?? "Open it"}</Link>}
                </div>
              ))}
            {pending && <MarkThinking size={24}><span className="text-[13px] font-normal text-ink-3">{record ? "Reading the record" : "Looking it up"}… {secs > 0 && `${secs}s`}</span></MarkThinking>}
            <div ref={end} />
          </div>
          {/* the Studio's own box, mic and all (user 2026-11-24: one chat box everywhere) */}
          <div className="border-t border-line px-3 pt-2.5 pb-3 grid gap-2">
            <ChatBox boxRef={box} value={text} onChange={setText} onSend={() => send(text)} busy={pending} min={3} maxLength={record ? 2000 : 500} label="Your question" placeholder="Ask anything" sendLabel="Ask" />
            <p className="text-[11.5px] text-ink-3 leading-[1.4]">{cost}{thread && <> · <Link href={`/assistant/${thread.id}`} className="underline">Open the whole conversation</Link></>}</p>
          </div>
          </>)}
        </section>
      )}
    </>
  );
}
