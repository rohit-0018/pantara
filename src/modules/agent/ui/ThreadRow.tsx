"use client";
// One conversation in the Studio sidebar (design/29 §Sidebar): its link, and a ⋯ menu to rename, pin or delete it.
import { MarkThinking } from "@/ui/Mark";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { renameThreadAction } from "@/app/_actions/agent";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { PinButton } from "./SideSection";

export type Thread = { id: string; title: string | null; when: string; age?: string; state: string | null; /** a reply still being written, from a tab since left (Xeeno 2026-11-28) */ running?: boolean };
export const clean = (t: string | null) => t?.replace(/^["“]+|["”]+$/g, "") || "A conversation";
const MENU_H = 120;
const ITEM = "w-full text-left rounded-[8px] px-2.5 h-8 text-[13px] hover:bg-sunk focus-visible:bg-sunk focus-visible:outline-none";
/** A sidebar row's fill: the open one is a white card on the tinted column, the rest fill on hover. */
export const rowTone = (on: boolean) => on ? "relative bg-sunk before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-brand" : "hover:bg-sunk/70";

export function ThreadRow(p: { t: Thread; current: boolean; pinned: boolean; onGo: () => void; onPin: () => void; onDelete: () => void; deleting: boolean; onCancelDelete: () => void; onConfirmDelete: () => void }) {
  const router = useRouter();
  const [menu, setMenu] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const [naming, setNaming] = useState(false);
  const [title, setTitle] = useState(clean(p.t.title)); // the name being typed
  const [kept, setKept] = useState<{ from: string; to: string } | null>(null); // a saved name, shown until the server's list catches up
  const [says, setSays] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const name = kept && clean(p.t.title) === kept.from ? kept.to : clean(p.t.title);
  const saving = useRef(false);
  const refocus = () => requestAnimationFrame(() => document.getElementById(`more-${p.t.id}`)?.focus());
  useEffect(() => {
    if (!menu) return;
    list.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const away = (e: Event) => { if (!list.current?.contains(e.target as Node) && e.target !== btn.current) setMenu(null); };
    document.addEventListener("pointerdown", away); window.addEventListener("scroll", away, true); window.addEventListener("resize", away);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("scroll", away, true); window.removeEventListener("resize", away); };
  }, [menu]);
  const openMenu = () => {
    const r = btn.current!.getBoundingClientRect(), right = window.innerWidth - r.right;
    setMenu(menu ? null : r.bottom + MENU_H > window.innerHeight ? { bottom: window.innerHeight - r.top + 4, right } : { top: r.bottom + 4, right }); // opens upward when there is no room below
  };
  const close = (focus = true) => { setMenu(null); if (focus) btn.current?.focus(); };
  const keys = (e: React.KeyboardEvent) => {
    const items = [...(list.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  };
  const save = async () => {
    const next = title.trim();
    saving.current = true; setNaming(false); refocus();
    if (!next || next === name) { saving.current = false; return; }
    const was = clean(p.t.title);
    setKept({ from: was, to: next });
    const o = await renameThreadAction(p.t.id, next).catch(() => null);
    saving.current = false;
    if (o?.ok) { setSays(null); router.refresh(); } else { setKept(null); setSays(o?.says ?? "That name was not kept. Try again."); }
  };
  const drop = () => { if (!saving.current) setNaming(false); };

  if (p.deleting) return (
    <div role="group" aria-label="Delete this conversation?" onKeyDown={(e) => { if (e.key === "Escape") { p.onCancelDelete(); refocus(); } }} className="grid gap-1.5 rounded-[10px] bg-sunk px-2 py-2">
      <span className="text-[12.5px] text-ink">Delete this conversation? This can&rsquo;t be undone. Posted work stays.</span>
      <span className="flex gap-1.5">
        <button type="button" autoFocus onClick={() => { p.onConfirmDelete(); refocus(); }} className="h-7 px-3 rounded-full bg-disputed-deep text-paper text-[12px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">Delete</button>
        <button type="button" onClick={() => { p.onCancelDelete(); refocus(); }} className="btn-depth h-7 px-3 rounded-full border border-line bg-surface text-ink-2 text-[12px] font-semibold hover:text-ink">Cancel</button>
      </span>
    </div>
  );
  return (
    <div>
      <div className={`group/row relative isolate flex items-center gap-1 rounded-[10px] pr-1 min-h-8 transition-colors duration-150 motion-reduce:transition-none ${p.current ? "" : rowTone(false)}`}>
        {p.current && <ActiveSlide id="studio-side-active" radius={10} className="bg-surface shadow-[0_1px_3px_-1px_rgba(29,19,32,0.22)]" />}
        {naming ? (
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onFocus={(e) => e.currentTarget.select()} maxLength={120} aria-label={`New name for ${name}`}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } else if (e.key === "Escape") { drop(); refocus(); } }} onBlur={drop}
            style={{ outline: "none" }} className="min-w-0 flex-1 mx-1 my-0.5 h-7 rounded-[8px] bg-surface px-2 text-[13px] text-ink ring-2 ring-inset ring-brand/60" />
        ) : (
          <Link href={`/studio?c=${p.t.id}`} onClick={p.onGo} aria-current={p.current ? "page" : undefined} title={`${name} · ${p.t.when}`} className="min-w-0 flex-1 flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-left text-[13px]">
            <span className={`truncate ${p.current ? "font-semibold text-ink" : "text-ink-2"}`}>{name}</span>
            {p.t.running && <span className="ml-auto shrink-0 inline-flex items-center gap-1 rounded-full bg-brand-soft px-1.5 py-px text-[10.5px] font-semibold text-brand-ink" title="Still answering; open it to follow the reply"><MarkThinking size={10} />Answering…</span>}
            {!p.t.running && p.t.state && <span className={`ml-auto shrink-0 text-[10.5px] ${p.t.state === "posted" ? "rounded-full bg-verified-room text-verified-deep font-semibold px-1.5 py-px" : "rounded-full border border-line px-1.5 text-ink-3"}`}>{p.t.state === "posted" ? "Posted" : "Draft"}</span>}
          </Link>
        )}
        {!naming && <PinButton title={name} pinned={p.pinned} onToggle={p.onPin} />}
        {!naming && (
          <button ref={btn} id={`more-${p.t.id}`} type="button" onClick={openMenu} aria-haspopup="menu" aria-expanded={!!menu} aria-label={`More for ${name}`} title="More"
            className={`shrink-0 w-6 h-6 grid place-items-center rounded-md text-ink-3 hover:text-ink hover:bg-paper focus-visible:outline-2 focus-visible:outline-brand transition-opacity motion-reduce:transition-none ${menu ? "opacity-100 bg-paper" : "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"}`}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden><circle cx="3.5" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="12.5" cy="8" r="1.3" /></svg>
          </button>
        )}
      </div>
      {says && <p role="alert" className="px-2 text-[12px] text-disputed-deep">{says}</p>}
      {menu && createPortal(
        <div ref={list} role="menu" aria-label={`Actions for ${name}`} onKeyDown={keys} style={menu}
          className="fixed z-50 w-40 rounded-[12px] border border-line bg-paper p-1 shadow-[0_12px_32px_-12px_rgba(29,19,32,0.35)] motion-safe:animate-[pop-in_120ms_ease-out]">
          <button type="button" role="menuitem" className={`${ITEM} text-ink`} onClick={() => { close(false); setTitle(name); setNaming(true); }}>Rename</button>
          <button type="button" role="menuitem" className={`${ITEM} text-ink`} onClick={() => { close(); p.onPin(); }}>{p.pinned ? "Unpin" : "Pin"}</button>
          <button type="button" role="menuitem" className={`${ITEM} text-disputed-deep`} onClick={() => { close(false); p.onDelete(); }}>Delete</button>
        </div>,
        document.body,
      )}
    </div>
  );
}
