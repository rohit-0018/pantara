"use client";
// The plan's bricks put in the member's order (client call 2026-11-03): drag a brick by its grip, or press its arrows. Each move saves at
// once through editBrick (studio.editRows `order`, no model, no credits); a refusal (a brick moved above one it waits on) puts it back and says why.
import { Fragment, createContext, useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editBrickAction } from "@/app/_actions/agent";
import type { EditCtx } from "./InlineEdit";

type Mover = { move: (seq: number, to: number) => void; at: (seq: number) => number; n: number; busy: boolean; drag: number | null; over: number | null; setDrag: (s: number | null) => void };
const Move = createContext<Mover | null>(null);

/** `items` are the shown bricks in order; `all` is every row's seq in the plan's order (the thread may show only the first few). */
export function MoveBricks({ ctx, items, all, listId, label }: { ctx: EditCtx; items: { seq: number; node: React.ReactNode }[]; all: number[]; listId?: string; label: string }) {
  const router = useRouter();
  const drawn = items.map((i) => i.seq).join(",");
  const [order, setOrder] = useState(items.map((i) => i.seq));
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const [seen, setSeen] = useState(drawn);
  if (seen !== drawn) { setSeen(drawn); setOrder(drawn.split(",").map(Number)); } // a fresh board from the server is the order now
  const node = new Map(items.map((i) => [i.seq, i.node]));
  const move = (seq: number, to: number) => {
    const from = order.indexOf(seq);
    if (busy || from < 0 || to < 0 || to >= order.length || from === to) return;
    const next = order.filter((s) => s !== seq); next.splice(to, 0, seq);
    const before = order;
    setOrder(next); setSays(null);
    const full = [...next, ...all.filter((s) => !next.includes(s))];
    start(async () => {
      const o = await editBrickAction({ planId: ctx.planId, at: ctx.at, seq, field: "order", value: full.join(","), threadId: ctx.threadId });
      if (!o.ok) { setOrder(before); setSays({ ok: false, text: o.says }); if (o.code === "stale") router.refresh(); return; }
      setSays({ ok: true, text: `Job ${seq} moved to place ${to + 1}.` });
      if (o.board) ctx.onSaved?.(o.board);
      router.refresh();
    });
  };
  const target = (e: React.DragEvent) => Number((e.target as HTMLElement).closest<HTMLElement>("li[data-seq]")?.dataset.seq ?? NaN);
  return (
    <Move.Provider value={{ move, at: (s) => order.indexOf(s), n: order.length, busy, drag, over, setDrag }}>
      <ol id={listId} className="grid gap-2.5" aria-label={label} aria-busy={busy}
        onDragOver={(e) => { if (drag === null) return; e.preventDefault(); const t = target(e); if (!Number.isNaN(t)) setOver(t); }}
        onDrop={(e) => { e.preventDefault(); const t = target(e); if (drag !== null && !Number.isNaN(t)) move(drag, order.indexOf(t)); setDrag(null); setOver(null); }}
        onDragEnd={() => { setDrag(null); setOver(null); }}>
        {order.map((s) => <Fragment key={s}>{node.get(s)}</Fragment>)}
      </ol>
      {says && <p role={says.ok ? "status" : "alert"} className={says.ok ? "sr-only" : "text-[12px] text-disputed-deep"}>{says.text}</p>}
    </Move.Provider>
  );
}

/** The grip on a brick: drag it, or use the arrows from the keyboard. Drawn only inside MoveBricks. */
export function MoveGrip({ seq }: { seq: number }) {
  const m = useContext(Move);
  if (!m) return null;
  const i = m.at(seq);
  // the arrows stand back until the brick is hovered or a control in it has focus (always shown on a touch screen); the grip's dots stay, faint
  const btn = "w-5 h-5 grid place-items-center rounded-md text-ink-3 transition-opacity hover:text-ink hover:bg-sunk disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-ink [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/brick:opacity-100 [@media(hover:hover)]:group-focus-within/brick:opacity-100";
  const lit = m.over === seq && m.drag !== null && m.drag !== seq;
  return (
    <>
    {(lit || m.drag === seq) && <span aria-hidden className={`pointer-events-none absolute inset-0 z-[2] rounded-[18px] ${lit ? "ring-2 ring-brand" : "bg-paper/50"}`} />}
    <span className="absolute left-1.5 top-1/2 -translate-y-1/2 z-[1] grid justify-items-center gap-0.5 transition-[top,transform] duration-300 group-has-[details[open]]/brick:top-[52px] motion-reduce:transition-none">{/* centred on the closed brick (user 2026-11-25); opened, it stays by the head */}
      <button type="button" className={btn} disabled={m.busy || i <= 0} onClick={() => m.move(seq, i - 1)} aria-label={`Move job ${seq} earlier`} title="Move earlier"><Arrow up /></button>
      <span draggable={!m.busy} onDragStart={(e) => { m.setDrag(seq); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(seq)); }}
        aria-hidden title="Drag to move" className="cursor-grab active:cursor-grabbing text-ink-3 px-1 py-0.5 opacity-45 transition-opacity group-hover/brick:opacity-100">
        <svg width="10" height="14" viewBox="0 0 10 14"><g fill="currentColor">{[2, 7, 12].map((y) => <g key={y}><circle cx="2.5" cy={y} r="1.3" /><circle cx="7.5" cy={y} r="1.3" /></g>)}</g></svg>
      </span>
      <button type="button" className={btn} disabled={m.busy || i < 0 || i >= m.n - 1} onClick={() => m.move(seq, i + 1)} aria-label={`Move job ${seq} later`} title="Move later"><Arrow /></button>
    </span>
    </>
  );
}

function Arrow({ up }: { up?: boolean }) {
  return <svg aria-hidden width="11" height="11" viewBox="0 0 14 14" style={{ transform: up ? "rotate(180deg)" : undefined }}><path d="M7 2.5v9M3 7.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
