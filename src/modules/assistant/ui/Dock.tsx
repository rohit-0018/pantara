"use client";
// The assistant on every page (design/09): a panel that stays open across pages and asks about the page it is on. It goes through
// the same two acts as /assistant, so every rule holds here too: questions about a screen are free (assistant.help); questions about
// a record need a company you may act for and cost credits (assistant.ask), a refusal is never charged, the model only reads, and it
// reads through the same visibility rules as the pages.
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
import { ASK_CAN } from "@/ui/studioCan";

type Turn = { id: string; role: "member" | "assistant"; text: string; charts?: ChartData[]; sources?: Source[]; href?: string; hrefLabel?: string; refused?: boolean };
type Quote = Awaited<ReturnType<typeof quoteAction>>;
type Gate = { ok: true } | { ok: false; why: string };
const credits = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
const newId = () => crypto.randomUUID();

export function AssistantDock({ inCompany, canAct, place }: { inCompany: boolean; canAct: Gate; place: Record<string, string> }) {
  const path = usePathname() ?? "/";
  const as = useFormCompany();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thread, setThread] = useState<{ id: string; screen: string } | null>(null);
  const [q, setQ] = useState<Quote>(null);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [secs, setSecs] = useState(0);
  // the closed button rotates what it can do, every 3.5 s; still under reduced motion (client call 2026-11-07, 20:25)
  const [can, setCan] = useState(0);
  useEffect(() => {
    if (open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setCan((n) => (n + 1) % ASK_CAN.length), 3500);
    return () => clearInterval(t);
  }, [open]); // seconds since the question was sent, counted by the timer below
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const studio = path === "/studio" || path.startsWith("/studio/");
  const record = inCompany && canAct.ok; // a record question needs a company the person may act for; otherwise help only
  // in the Studio it is the Studio Assistant, and its box asks anything (client call 2026-11-07, 20:25); elsewhere it is plain Ask
  const title = studio ? "Studio Assistant" : "Assistant";
  const name = place[path] ?? place[`/${path.split("/")[1] ?? ""}`] ?? "this page";

  useEffect(() => {
    const show = () => setOpen(true);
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
  if (path.startsWith("/assistant")) return null;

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
  const suggestions = record ? ["What can I do on this page?", "What is waiting on me?", "What am I owed?"] : ["What can I do on this page?", "What do the words on this page mean?", "How do I post a job?"];
  const cost = record
    ? `Questions about this page are free. About your record: ${credits(q?.credits ?? 1)}${q ? `, ${q.balance} left this month` : ""}. Nothing is charged when it cannot answer.`
    : inCompany ? `${canAct.ok ? "" : `${canAct.why} `}Questions about this page or a task are free.` : "Questions about this page or a task are free. Questions about a record need a company to act as.";

  return (
    <>
      {!open && (
        // a round button at rest so it never sits on content; the label and the rotating ask open on hover or focus (client call 2026-11-07)
        <button type="button" onClick={() => setOpen(true)} aria-label={studio ? "Studio Assistant" : "Ask the assistant about this page"}
          className={`btn-depth btn-dark group fixed z-40 right-4 md:right-6 ${studio ? "bottom-36" : "bottom-[4.5rem]"} md:bottom-6 inline-flex items-center justify-center gap-2 h-12 min-w-12 px-3.5 rounded-full bg-ink text-paper text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}>
          <Icon name="ask" size={18} />
          <span className="hidden group-hover:inline group-focus-visible:inline">{studio ? "Studio Assistant" : "Ask"}</span>
          <span aria-hidden key={can} className="ask-can hidden md:group-hover:inline md:group-focus-visible:inline max-w-[210px] truncate font-normal text-oink-2 text-[13px] border-l border-white/20 pl-2">{ASK_CAN[can]}</span>
        </button>
      )}
      {open && (
        <section ref={panel} role="dialog" aria-label={title}
          className={`assistant-dock fixed z-50 inset-x-2 bottom-16 top-16 md:inset-x-auto md:right-6 md:w-[420px] md:top-auto md:bottom-6 md:h-[min(640px,calc(100vh-6rem))] rounded-[24px] bg-paper border border-line flex flex-col overflow-hidden`}>
          <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-3 bg-ink text-paper">
            <div className="grid gap-0.5 min-w-0"><b className="font-display text-[17px] tracking-[-0.02em]">{title}</b><span className="text-[12px] text-oink-2 truncate">About {name}</span></div>
            <div className="flex items-center gap-1 shrink-0">
              {turns.length > 0 && <button type="button" onClick={fresh} className="h-8 px-3 rounded-full text-[12px] font-semibold hover:bg-white/10">New</button>}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close the assistant" className="w-8 h-8 grid place-items-center rounded-full hover:bg-white/10"><Icon name="x" size={16} /></button>
            </div>
          </header>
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
          <form className="border-t border-line px-3 pt-2.5 pb-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <label htmlFor="assistant-dock-q" className="sr-only">Your question</label>
            <div className="flex gap-2 items-end">
              <textarea id="assistant-dock-q" ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={record ? 2000 : 500} placeholder="Ask anything"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
                className="flex-1 resize-none rounded-[14px] border border-line bg-surface px-3 py-2 text-[14px] text-ink focus:outline-2 focus:outline-ink" />
              <button type="submit" disabled={pending || text.trim().length < 3} className="btn-depth h-10 px-4 rounded-full bg-brand text-ink text-[13.5px] font-semibold disabled:opacity-50">Ask</button>
            </div>
            <p className="text-[11.5px] text-ink-3 leading-[1.4]">{cost}{thread && <> · <Link href={`/assistant/${thread.id}`} className="underline">Open the whole conversation</Link></>}</p>
          </form>
        </section>
      )}
    </>
  );
}
