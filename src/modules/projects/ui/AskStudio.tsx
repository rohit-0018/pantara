"use client";
// The project's chat, in place (client call 2026-11-24, 39:39 and 01:26:54: a real chat box on the right, answers without leaving the page):
// the project's own conversation, read and written here through the Studio's turn route; a suggested next step pressed is sent as the member's message.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { useFormCompany } from "@/ui/FormCompany";
import { Prose } from "@/modules/assistant/ui/Prose";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { ProposalCard, type CardState } from "@/modules/agent/ui/ProposalCard";
import { WorkPart } from "@/modules/agent/ui/WorkPart";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import type { Picked } from "@/modules/agent/ui/Attach";
import type { Part } from "@/core/agent/turns";
import { openProjectAction } from "@/app/_actions/agent";

/** Read once by the Studio's project home (StudioChat), then dropped, so a reload never sends it twice. */
export const ASK_KEY = "pantara.studio.ask";

export type ChatTurn = { id: string; role: "member" | "assistant"; body: string; parts: Part[]; live?: boolean };
type Props = { projectId: string; title: string; /** next steps said from the project's state */ suggestions?: string[]; thread: { id: string | null; turns: ChatTurn[]; proposals: Record<string, CardState> } };

const uid = () => crypto.randomUUID();
const chip = "text-left rounded-[12px] border border-line bg-surface px-3 py-2 text-[12.5px] font-semibold text-ink cursor-pointer transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--color-brand)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Said({ t, proposals, send, last }: { t: ChatTurn; proposals: Record<string, CardState>; send: (m: string) => void; last: boolean }) {
  return (
    <>
      {t.parts.map((x, i) => {
        if (x.type === "text") return x.text.trim() ? <div key={i} className="justify-self-start max-w-full rounded-[16px] rounded-tl-[6px] bg-sunk px-3.5 py-2.5 text-[13.5px] leading-[1.55] text-ink break-words"><Prose text={x.text} /></div> : null;
        if (x.type === "work") return <WorkPart key={x.workId} workId={x.workId} />;
        if (x.type === "proposal") return <ProposalCard key={x.id} id={x.id} act={x.act} tier={x.tier} title={x.title} lines={x.lines} changes={x.changes} job={x.job} bricks={x.bricks} yes={x.yes} no={x.no} initial={proposals[x.id] ?? null} />;
        if (x.type === "did" && !x.proposalId) return <p key={i} role="status" className={`text-[12.5px] font-semibold ${x.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{x.says}{x.href && <> <Link href={x.href} className="underline underline-offset-2">Open it</Link></>}</p>;
        if (x.type === "board") return <Link key={i} href={`/studio/${x.board.planId}`} className="justify-self-start text-[12.5px] font-semibold text-brand-ink underline underline-offset-2">Open the plan</Link>;
        if (x.type === "chips" && last && !t.live) return <div key={i} className="flex flex-wrap gap-1.5">{x.items.map((c) => <button key={c} type="button" onClick={() => send(c)} className={chip}>{c}</button>)}</div>;
        return null;
      })}
    </>
  );
}

export function AskStudio({ projectId, title, suggestions = [], thread }: Props) {
  const router = useRouter();
  const as = useFormCompany();
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>(thread.turns);
  const [tid, setTid] = useState(thread.id);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const sending = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [turns]);
  useEffect(() => { // "Change it" on a result opens the words here, as the Studio's own chat takes them
    const say = (e: Event) => { setText((e as CustomEvent<string>).detail); requestAnimationFrame(() => box.current?.focus()); };
    window.addEventListener(STUDIO_SAY, say);
    return () => window.removeEventListener(STUDIO_SAY, say);
  }, []);

  const send = useCallback(async (raw: string, files: Picked[] = []) => {
    const typed = raw.trim();
    const message = files.length ? `${typed}\n\n(Attached to this message, read once and not kept: ${files.map((f) => f.name).join(", ")})` : typed;
    if (typed.length < 2 || sending.current) return;
    sending.current = true; setBusy(true); setText("");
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
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      const on = (event: string, data: Record<string, unknown>) => {
        if (event === "status") setStatus(String(data.line));
        else if (event === "text") { setStatus(null); edit((t) => { const ps = [...t.parts]; const l = ps[ps.length - 1]; if (l?.type === "text") ps[ps.length - 1] = { type: "text", text: l.text + String(data.delta) }; else ps.push({ type: "text", text: String(data.delta) }); return { ...t, parts: ps }; }); }
        else if (event === "part") { setStatus(null); edit((t) => ({ ...t, parts: [...t.parts, data as unknown as Part] })); }
        else if (event === "done" && Array.isArray(data.parts)) edit((t) => ({ ...t, parts: data.parts as Part[] }));
        else if (event === "refused") edit((t) => ({ ...t, parts: [...t.parts.filter((x) => x.type !== "text" || x.text.trim()), { type: "text", text: String(data.says) }] }));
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
    } catch {
      edit((t) => ({ ...t, parts: [...t.parts, { type: "text", text: "The connection dropped. Anything already shown was kept; try again." }] }));
    } finally {
      sending.current = false; setBusy(false); setStatus(null); edit((t) => ({ ...t, live: false }));
      router.refresh(); // the map, the results and the credits, as the turn left them
    }
  }, [tid, projectId, as, router]);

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
  return (
    <div className="grid gap-2.5">
      {shown.length > 0 && (
        <div ref={list} aria-live="polite" className="grid gap-3 max-h-[min(420px,50dvh)] overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">
          {shown.map((t, i) => t.role === "member"
            ? <div key={t.id} className="justify-self-end max-w-[88%] rounded-[16px] rounded-br-[6px] bg-ink text-paper px-3.5 py-2 text-[13.5px] whitespace-pre-wrap break-words">{t.body}</div>
            : <div key={t.id} className="grid gap-2 min-w-0">
                {t.live && !t.parts.length && <span role="status" className="text-[12.5px] text-ink-3">{status ?? "Working…"}</span>}
                <Said t={t} proposals={thread.proposals} send={(m) => void send(m)} last={i === shown.length - 1} />
              </div>)}
        </div>
      )}
      {suggestions.length > 0 && !busy && (
        <ul aria-label="Suggested next steps" className="grid gap-1.5">
          {suggestions.map((s) => (
            <li key={s}>
              <button type="button" onClick={() => void send(s)} className={`${chip} group w-full flex items-center gap-2`}>
                <span className="min-w-0 flex-1">{s}</span>
                <span aria-hidden className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-ink motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* the Studio's own box, mic and all (user 2026-11-24: one chat box everywhere) */}
      <ChatBox value={text} onChange={setText} onSend={(files) => void send(text, files)} attach={{ cost: 0 }} busy={busy} rows={3} boxRef={box} label={`Ask the Studio about ${title}`} placeholder="Ask about this project, or tell it what to change" sendLabel="Ask" />
    </div>
  );
}
