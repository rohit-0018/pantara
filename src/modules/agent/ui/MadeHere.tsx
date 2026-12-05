"use client";
// Every piece made in a conversation reachable beside the chat, with no scrolling up to its card (owner 2026-12-05).
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { Part } from "@/core/agent/turns";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { workLiveAction } from "@/app/_actions/studio-ai";
import { svgUrl } from "@/modules/studio/svg-edit";
import { Icon, type IconName } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { useWorkLive, Progress } from "./useWorkLive";
import { openWork } from "./WorkPart";
import { KIND } from "./PieceBar";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const STATE = { running: "Being made", done: "Made", failed: "Did not finish" } as const;
const FORM_ICON: Record<WorkLive["form"], IconName> = { site: "laptop", visual: "sprout", text: "doc", picture: "eye" };

/** The pieces a conversation's turns made, each once, newest last. */
export function piecesOf(turns: { parts: Part[] }[]): string[] {
  const ids = turns.flatMap((t) => t.parts.flatMap((x) => (x.type === "work" ? [x.workId] : [])));
  return ids.filter((id, i) => ids.lastIndexOf(id) === i);
}

/** One row per piece: a change makes a new version under a new id, and only its newest shows. */
export function newestOfEach(ws: WorkLive[]): WorkLive[] {
  const seen = new Set<string>();
  return [...ws].reverse().filter((w) => !seen.has(w.root) && !!seen.add(w.root)).reverse();
}

/** A small still of what was made: the logo itself, the site's first screen, a picture, a document's first lines. */
export function Thumb({ w, size }: { w: WorkLive; size: number }) {
  const box = "shrink-0 overflow-hidden rounded-[10px] border border-line-2 grid place-items-center";
  const style = { width: size, height: size };
  /* eslint-disable @next/next/no-img-element -- a data URL of the sanitised drawing, or the company's own stored picture, as WorkPart shows them */
  if (w.form === "visual" && w.svg) return <img src={svgUrl(w.svg)} alt="" style={style} className={`${box} bg-white object-contain p-1`} />;
  if (w.form === "picture" && w.preview) return <img src={w.preview} alt="" style={style} className={`${box} bg-sunk object-cover`} />;
  /* eslint-enable @next/next/no-img-element */
  if (w.form === "site" && w.preview && w.state === "done" && size >= 48) return (
    <span aria-hidden style={style} className={`${box} relative bg-white`}>
      <iframe sandbox="" src={`${w.preview}?still=1`} title="" tabIndex={-1} loading="lazy" referrerPolicy="no-referrer" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0" style={{ width: 1280, height: 1280, transform: `scale(${size / 1280})` }} />
    </span>
  );
  if (w.form === "text" && w.excerpt && size >= 48) return (
    <span aria-hidden style={style} className={`${box} bg-surface content-start justify-items-start p-1.5 text-left`}>
      <span className="text-[6.5px] leading-[1.35] text-ink-2 line-clamp-6 break-words">{w.excerpt.replace(/[#*_>`]/g, "").slice(0, 220)}</span>
    </span>
  );
  return <span aria-hidden style={style} className={`${box} bg-sunk text-ink-2`}>{w.state === "running" ? <Mark size={Math.round(size * 0.55)} className="mark-think" /> : <Icon name={FORM_ICON[w.form]} size={Math.max(12, Math.round(size * 0.45))} />}</span>;
}

const viewBtn = `btn-depth btn-dark tap-44 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-ink text-paper text-[12px] font-semibold hover:opacity-90 ${ring}`;
const pageBtn = `tap-44 inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink ${ring}`;

/** A made brick's piece under the brick: its still, View here (beside the chat) and Full page; a running one says so with its progress. */
export function PieceCard({ work, title }: { work: { id: string; state: "running" | "done" | "failed"; href: string }; title: string }) {
  const { w, now } = useWorkLive(work.id);
  const state = w?.state ?? work.state;
  return (
    <div role="group" aria-label={`${title}: ${STATE[state].toLowerCase()} by Pantara AI`} className="mx-3 mb-3 -mt-1 flex items-center gap-3 rounded-[14px] border border-line bg-sunk/40 p-2">
      {w ? <Thumb w={w} size={56} /> : <span aria-hidden className="shrink-0 size-14 rounded-[10px] bg-sunk animate-pulse motion-reduce:animate-none" />}
      <div className="grid gap-1.5 min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0">
          {state === "running" ? <Mark size={12} className="mark-think shrink-0" /> : <span aria-hidden className={state === "done" ? "text-verified-deep" : "text-disputed-deep"}>{state === "done" ? "✓" : "!"}</span>}
          <span className="truncate">{STATE[state]}{w ? ` · ${KIND[w.form]}` : ""}</span>
        </span>
        {state === "running" && w ? <Progress w={w} now={now} /> : (
          <span className="flex flex-wrap items-center gap-1">
            {state === "done" && <button type="button" onClick={() => openWork(work.id, false, true)} className={viewBtn} aria-label={`View ${title} here, beside the chat`}><Icon name="expand" size={13} />View here</button>}
            <Link href={work.href} className={pageBtn} aria-label={state === "failed" ? `See why ${title} did not finish` : `Open ${title} on its own page`}>{state === "failed" ? "See why" : "Full page"}<Icon name="arrow" size={12} /></Link>
          </span>
        )}
      </div>
    </div>
  );
}

/** Each piece read once, and again every 4 s while it is still being made; `made` holds one row a piece, `all` every version read. */
export function usePieces(ids: string[]) {
  const [got, setGot] = useState<Record<string, WorkLive | null>>({});
  const key = ids.join(",");
  const running = ids.some((id) => got[id] === undefined || got[id]?.state === "running");
  const settled = useRef(new Map<string, number>());
  useEffect(() => {
    if (!key || !running) return;
    let live = true;
    const look = async () => {
      if (document.hidden) return;
      const want = key.split(",").filter((id) => (settled.current.get(id) ?? 0) < 3);
      const rows = await Promise.all(want.map((id) => workLiveAction(id).catch(() => undefined)));
      if (!live) return;
      want.forEach((id, i) => { const r = rows[i]; settled.current.set(id, r === undefined ? (settled.current.get(id) ?? 0) + 1 : r?.state === "running" ? 0 : 3); });
      setGot((g) => ({ ...g, ...Object.fromEntries(want.flatMap((id, i) => (rows[i] === undefined ? ((settled.current.get(id) ?? 0) < 3 ? [] : [[id, null]]) : [[id, rows[i]]]))) }));
    };
    void look();
    const t = window.setInterval(look, 4000);
    return () => { live = false; window.clearInterval(t); };
  }, [key, running]);
  const all = ids.flatMap((id) => (got[id] ? [got[id]!] : []));
  return { made: newestOfEach(all), all };
}

export type MadeExtra = { key: string; name: string; kind: string; icon: IconName; onPick: () => void };

/** "Made here · N": a menu button listing every piece this conversation made or is making; a choice opens it beside the chat. */
export function MadeHere({ ws, extra = [], className = "" }: { /** from usePieces */ ws: WorkLive[]; /** what it saved in the member's Google, opened its own way */ extra?: MadeExtra[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const total = ws.length + extra.length;
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
  const focusAt = (i: number) => { const all = items(); all[(i + all.length) % all.length]?.focus(); };
  const close = (back = true) => { setOpen(false); if (back) btn.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  if (!total) return null;
  const show = (last = false) => { setOpen(true); requestAnimationFrame(() => focusAt(last ? -1 : 0)); };
  const keys = (e: React.KeyboardEvent) => {
    const all = items(), at = all.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
    else if (e.key === "ArrowDown") { e.preventDefault(); focusAt(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusAt(at - 1); }
    else if (e.key === "Home") { e.preventDefault(); focusAt(0); }
    else if (e.key === "End") { e.preventDefault(); focusAt(-1); }
  };
  const pick = (go: () => void) => { setOpen(false); go(); };
  const row = `w-full flex items-center gap-3 rounded-[12px] px-2 py-1.5 min-h-11 text-left hover:bg-sunk focus-visible:bg-sunk ${ring}`;
  return (
    <div className={`relative w-fit ${className}`}>
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} aria-label={`Made here: ${total} piece${total === 1 ? "" : "s"}`} onClick={() => (open ? close() : show())}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); show(e.key === "ArrowUp"); } }}
        className={`tap-44 inline-flex items-center gap-2 h-8 pl-1.5 pr-3 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 hover:text-ink hover:border-ink-3 transition-colors motion-reduce:transition-none ${ring}`}>
        <span aria-hidden className="flex -space-x-2">
          {ws.slice(-3).reverse().map((w) => <span key={w.id} className="rounded-[8px] ring-2 ring-surface"><Thumb w={w} size={22} /></span>)}
          {!ws.length && <span className="grid place-items-center size-[22px] rounded-[8px] bg-sunk"><Icon name={extra[0]!.icon} size={12} /></span>}
        </span>
        Made here · {total}
        <Icon name="chevron" size={11} className={`rotate-90 transition-transform motion-reduce:transition-none ${open ? "-rotate-90" : ""}`} />
      </button>
      {open && (
        <div ref={menu} id={menuId} role="menu" aria-label="Made in this conversation" onKeyDown={keys}
          className="arrive absolute left-0 top-[calc(100%+6px)] z-30 w-[min(340px,calc(100vw-32px))] max-h-[min(420px,60dvh)] overflow-y-auto rounded-[16px] border border-line bg-surface p-1.5 shadow-[0_18px_40px_-16px_rgb(0_0_0/.45)] motion-reduce:animate-none">
          {ws.map((w) => (
            <button key={w.id} type="button" role="menuitem" tabIndex={-1} onClick={() => pick(() => openWork(w.id, false, true))} className={row}>
              <Thumb w={w} size={40} />
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[13px] font-semibold text-ink">{w.title}</span>
                <span className="truncate text-[11.5px] text-ink-3">{KIND[w.form]} · {STATE[w.state]}</span>
              </span>
              {w.state === "running" && <Mark size={14} className="mark-think shrink-0" />}
            </button>
          ))}
          {extra.map((x) => (
            <button key={x.key} type="button" role="menuitem" tabIndex={-1} onClick={() => pick(x.onPick)} className={row}>
              <span aria-hidden className="shrink-0 grid place-items-center size-10 rounded-[10px] border border-line-2 bg-sunk text-ink-2"><Icon name={x.icon} size={16} /></span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[13px] font-semibold text-ink">{x.name}</span>
                <span className="truncate text-[11.5px] text-ink-3">{x.kind}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
