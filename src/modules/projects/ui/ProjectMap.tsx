"use client";
// Two maps answer to one name. The project page's main view (Kirill, 2026-11-22): the map of its jobs and bricks across its plans, a
// brick's details beside it, or, on List, the steps as they were; the details' controls and the list are drawn by the server and passed in.
// Pantara AI's run is the real one now (RunProject, placed above this view by the page), so the previewed run bar is gone. And a plan's
// drag-and-drop board (client call 2026-11-13, Kirill): every brick a card in its step's column joined to what it waits on; drag a card by
// any part (or press its arrows, or Space then the arrows) to reorder, add a brick, switch each Pantara AI brick on or off, and run the lot
// from here. Writes are the Studio's own acts. The plan's Map tab draws the board (studio/ui/PlanMap).
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, MeasuringStrategy, type Announcements, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent, type KeyboardCoordinateGetter } from "@dnd-kit/core";
import { fmt } from "@/core/money";
import { Mark } from "@/ui/Mark";
import { Select } from "@/ui/prim";
import { AiSwitch } from "@/modules/agent/ui/board/AiSwitch";
import { layout, chainOf, shapeNotes } from "@/modules/agent/ui/board/graph";
import { moveBrickAction, addBrickAction, lookBrickAction } from "@/app/_actions/project-map";
import type { Brick, Workspace } from "../workspace-queries";
import { chainOf as nodeChain, layoutFor, type MapNode } from "../map";
import { RunProject } from "./RunProject";
import type { Now } from "../plan-figures";
import { moveCheck, dropLinks, workIdOf, type MoveCheck, type DropLink, OPEN_BRICK, brickState } from "./map-model";
import { MapCanvas } from "./map/MapCanvas";
import { NodeDetails, bringIn } from "./map/NodeDetails";
import { useRunProgress } from "./map/useRunProgress";
import { StateKey, type AiShown } from "./map/marks";
import { RUN_STARTING, STARTING_SHARE } from "./run-context";
/** Pantara AI's part of a brick as the map draws it: just pressed, it is being made at once; else as the server read it, with its bar. */
export function aiShownOf(n: Pick<MapNode, "id" | "ai">, pressed: ReadonlySet<string> | null, share: Record<string, number>): AiShown | null {
  if (!n.ai) return null;
  if (pressed?.has(n.id) && n.ai.state !== "running") return { state: "running", progress: STARTING_SHARE };
  return { state: n.ai.state, ...(n.ai.state === "running" ? { progress: share[workIdOf(n.ai.href) ?? ""] ?? 0 } : {}) };
}
import { MoveMenu, runSteps } from "./map/MoveMenu";
import { shortName, type Arrange, type Step } from "./map/arrange";
import type { BrickExtra } from "./brick/extras";
import "./map.css";

type BoardProps = { w: Workspace; canEdit: boolean };

/** The project page's view (nodes, from MapSection) or a plan's board (a workspace, from the plan's Map tab), by what it is given. */
export function ProjectMap(props: ViewProps | BoardProps) {
  return "w" in props ? <PlanBoard {...props} /> : <ProjectMapView {...props} />;
}

const NW = 236, NH = 112, CG = 64, RG = 18, PAD = 12;
const DONE = new Set(["confirmed", "paid"]);
const JOB_WORD: Record<string, string> = { open: "Open on the market", accepted: "In hand", delivered: "Delivered", confirmed: "Closed", paid: "Closed", disputed: "Disputed" };
const WORK_WORD = { running: "Making it…", done: "Ready", failed: "Did not finish" } as const;
const SAY_MS = 4500;
const focusCard = (seq: number) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`li[data-seq="${seq}"]`)?.focus({ preventScroll: true })); // focus stays on the moved card

/** The bricks' state in a word, and its colour. */
function stateOf(b: Brick, ready: boolean): { word: string; cls: string } {
  if (b.postedJobId) return { word: JOB_WORD[b.jobState ?? ""] ?? b.jobState ?? "Posted", cls: DONE.has(b.jobState ?? "") ? "bg-verified-room text-verified-deep" : "bg-open-room text-open-deep" };
  if (b.ai?.work) return { word: WORK_WORD[b.ai.work.state], cls: b.ai.work.state === "failed" ? "bg-disputed-room text-disputed-deep" : b.ai.work.state === "done" ? "bg-verified-room text-verified-deep" : "bg-brand-soft text-brand-ink" };
  if (b.ai?.by === "ai") return { word: "Pantara AI", cls: "bg-brand-soft text-brand-ink" };
  if (b.capital?.locked) return { word: "Locked", cls: "bg-sunk text-ink-2" };
  if (b.price === null) return { word: "Needs a price", cls: "bg-sunk text-ink-2" };
  return { word: ready ? "Ready to post" : "Draft", cls: ready ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2" };
}

type Mover = { move: (seq: number, to: number) => void; n: number; busy: boolean };
type Mark = "ok" | "bad" | "blocker" | null;

/** The card's face, drawn in place and again in the drag overlay (which has no controls). */
function Face({ b, pos, mark, overlay, canMove, canEdit, planId, at, mv }: { b: Brick; pos: number; mark: Mark; overlay?: boolean; canMove: boolean; canEdit: boolean; planId: string; at: number; mv?: Mover }) {
  const st = stateOf(b, b.after.length === 0);
  const aiOn = b.ai?.can && b.ai.mode !== "preview" && b.ai.by === "ai" && !b.postedJobId;
  const making = b.ai?.work?.state === "running";
  const can = !!b.ai?.can && b.ai.mode !== "preview" && !b.postedJobId;
  const btn = "w-6 h-6 grid place-items-center rounded-md text-ink-3 hover:text-ink hover:bg-sunk disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-ink";
  return (
    <div data-brick={brickState(b).kind} className={`pm-node relative size-full rounded-[18px] border bg-surface p-3 pl-4 grid content-between gap-1.5 ${can ? "pm-ai" : ""} ${aiOn ? "is-on" : ""} ${making ? "is-making" : ""} ${mark === "bad" || mark === "blocker" ? "border-disputed-deep" : "border-line"} ${overlay ? "pm-lifted" : ""}`}
      style={mark === "bad" || mark === "blocker" ? { boxShadow: "0 0 0 2px var(--color-disputed-deep)" } : undefined}>
      <span aria-hidden className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full" style={{ background: mark === "bad" ? "var(--color-disputed-deep)" : b.hue.solid }} />
      <div className="flex items-start gap-2 min-w-0">
        <span className="font-mono text-[11px] font-bold text-ink-3 pt-[3px]">{pos}</span>
        {b.jobCode && !overlay ? <Link href={`/jobs/${b.jobCode}`} className="text-[13.5px] font-semibold leading-[1.25] line-clamp-2 min-w-0 flex-1 hover:underline" title={b.title}>{b.title}</Link> : <span className="text-[13.5px] font-semibold leading-[1.25] line-clamp-2 min-w-0 flex-1" title={b.title}>{b.title}</span>}
        {canMove && (
          <span className="flex shrink-0 -mr-1 items-center">
            {!overlay && mv && <button type="button" className={btn} disabled={mv.busy || at <= 0} onClick={() => mv.move(b.seq, at - 1)} aria-label={`Move brick ${pos} earlier`} title="Move earlier"><svg aria-hidden width="11" height="11" viewBox="0 0 14 14"><path d="M9 2.5 4.5 7 9 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
            <svg aria-hidden width="10" height="14" viewBox="0 0 10 14" className="mx-0.5 text-ink-3"><g fill="currentColor">{[2, 7, 12].map((yy) => <g key={yy}><circle cx="2.5" cy={yy} r="1.3" /><circle cx="7.5" cy={yy} r="1.3" /></g>)}</g></svg>
            {!overlay && mv && <button type="button" className={btn} disabled={mv.busy || at >= mv.n - 1} onClick={() => mv.move(b.seq, at + 1)} aria-label={`Move brick ${pos} later`} title="Move later"><svg aria-hidden width="11" height="11" viewBox="0 0 14 14"><path d="M5 2.5 9.5 7 5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 h-5 text-[11px] font-semibold ${st.cls}`}>{making && <Mark size={11} className="mark-think" />}{st.word}</span>
        {b.price !== null && <span className="text-[12px] font-semibold text-ink-2 tabular-nums">{fmt(BigInt(b.price), b.currency)}</span>}
        {!!b.asks && b.jobCode && !overlay && <Link href={`/jobs/${b.jobCode}#offers`} className="rounded-full bg-gold-lit text-ink px-2 h-5 inline-flex items-center text-[11px] font-bold hover:underline">{b.asks} asked</Link>}
      </div>
      {can && b.ai && !overlay ? <AiSwitch key={b.ai.by} compact ai={b.ai} seq={b.seq} planId={canEdit ? planId : undefined} /> : b.ai?.work && !overlay ? <Link href={b.ai.work.href} className="text-[11.5px] font-semibold text-brand-ink underline underline-offset-2 w-fit">{b.ai.work.state === "failed" ? "See what happened" : b.ai.work.state === "done" ? "Open the result" : "Watch it"}</Link> : <span className="text-[11.5px] text-ink-3 truncate">{b.ai?.by === "ai" && overlay ? "Pantara AI" : `${b.fieldName}${b.weeks ? ` · ≈ ${Math.round(b.weeks * 10) / 10} wk` : ""}`}</span>}
    </div>
  );
}

/** One card: the whole of it is the handle; a press that does not travel (6px) stays a click on its switch, arrows and links. */
// the card is placed with the `translate` property: dnd-kit subtracts a `transform` from a node's measured rect
const Node = memo(function Node({ b, pos, at, x, y, dim, mark, shaking, isDrag, canMove, canEdit, planId, mv }: { b: Brick; pos: number; at: number; x: number; y: number; dim: boolean; mark: Mark; shaking: boolean; isDrag: boolean; canMove: boolean; canEdit: boolean; planId: string; mv: Mover }) {
  const drag = useDraggable({ id: b.seq, disabled: !canMove, attributes: { role: "group", roleDescription: "draggable brick" } });
  const drop = useDroppable({ id: b.seq });
  const ref = useCallback((el: HTMLElement | null) => { drag.setNodeRef(el); drop.setNodeRef(el); drag.setActivatorNodeRef(el); }, [drag.setNodeRef, drop.setNodeRef, drag.setActivatorNodeRef]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} data-seq={b.seq} {...drag.attributes} {...drag.listeners} aria-label={`Brick ${pos}, ${b.title}`}
      className={`pm-slot absolute left-0 top-0 rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 ${canMove ? "cursor-grab" : ""} ${dim ? "opacity-45" : ""} ${isDrag ? "pm-ghost" : ""} ${shaking ? "pm-shake" : ""}`}
      style={{ width: NW, height: NH, translate: `${x}px ${y}px`, touchAction: "manipulation" }}>
      <Face b={b} pos={pos} mark={mark} canMove={canMove} canEdit={canEdit} planId={planId} at={at} mv={mv} />
    </div>
  );
});

function AddBrick({ w, bricks, onDone }: { w: Workspace; bricks: Brick[]; onDone: () => void }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [says, setSays] = useState<string | null>(null);
  const [after, setAfter] = useState<number[]>([]);
  return (
    <form className="grid gap-3 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--lift-1)] md:grid-cols-2" aria-label="Add a brick"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const o = await addBrickAction({ planId: w.planId, at: w.at, title: String(f.get("title") ?? ""), fieldId: String(f.get("fieldId") ?? ""), price: String(f.get("price") ?? ""), dependsOn: after });
          if (!o.ok) { setSays(o.says); return; }
          setSays(null); setAfter([]); onDone(); router.refresh();
        });
      }}>
      <label className="grid gap-1 text-[12.5px] font-semibold md:col-span-2">Brick<input name="title" required minLength={3} maxLength={160} placeholder="What needs doing" className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal" /></label>
      <label className="grid gap-1 text-[12.5px] font-semibold">Field<Select name="fieldId" className="py-1.5" defaultValue={w.fields?.[0]?.id}>{(w.fields ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></label>
      <label className="grid gap-1 text-[12.5px] font-semibold">Price (optional)<input name="price" inputMode="decimal" placeholder="settled work suggests one" className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal" /></label>
      {bricks.length > 0 && (
        <fieldset className="md:col-span-2 grid gap-1.5"><legend className="text-[12.5px] font-semibold">Waits on</legend>
          <div className="flex flex-wrap gap-1.5">{bricks.map((b, i) => <label key={b.seq} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 h-7 text-[12px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ink has-[:checked]:bg-ink has-[:checked]:text-paper cursor-pointer"><input type="checkbox" className="sr-only" checked={after.includes(b.seq)} onChange={(e) => setAfter(e.target.checked ? [...after, b.seq] : after.filter((s) => s !== b.seq))} />{i + 1}. {b.title.slice(0, 24)}</label>)}</div>
        </fieldset>
      )}
      <div className="md:col-span-2 flex items-center gap-3"><button type="submit" disabled={busy} className="btn-depth btn-dark h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold disabled:opacity-60">{busy ? "Adding" : "Add the brick"}</button>{says && <p role="alert" className="text-[12.5px] text-disputed-deep">{says}</p>}</div>
    </form>
  );
}


const hit: CollisionDetection = (args) => { const p = pointerWithin(args); return p.length ? p : closestCenter(args); };

/** Whether the map has more to scroll to on each side, so the edge can say so. */
function useReachable(box: React.RefObject<HTMLDivElement | null>, width: number) {
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => { el.removeEventListener("scroll", read); ro.disconnect(); };
  }, [box, width]);
  return more;
}

function MoreFade({ more, scroller, buttons }: { more: { left: boolean; right: boolean }; scroller: React.RefObject<HTMLDivElement | null>; buttons?: boolean }) {
  const go = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * Math.max(240, scroller.current.clientWidth * 0.6), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const btn = "h-8 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink shadow-[var(--lift-2)] inline-flex items-center gap-1 transition-opacity duration-200 hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-ink";
  if (buttons) return (
    <span className={`flex gap-1.5 shrink-0 transition-opacity duration-200 ${more.left || more.right ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <button type="button" aria-label="Scroll the map to the left" disabled={!more.left} onClick={() => go(-1)} className={`${btn} px-2.5 disabled:opacity-40`}><svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M11 7H3M6.5 3.5 3 7l3.5 3.5" /></svg></button>
      <button type="button" aria-label="Scroll the map to the right" disabled={!more.right} onClick={() => go(1)} className={`${btn} pl-3.5 pr-2.5 disabled:opacity-40`}>Scroll<svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" /></svg></button>
    </span>
  );
  return (
    <>
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 w-20 rounded-r-[16px] bg-gradient-to-l from-sunk to-transparent transition-opacity duration-200 ${more.right ? "opacity-100" : "opacity-0"}`} />
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 w-12 rounded-l-[16px] bg-gradient-to-r from-sunk to-transparent transition-opacity duration-200 ${more.left ? "opacity-100" : "opacity-0"}`} />
    </>
  );
}

const NO_LINKS: DropLink[] = [];

/** A plan's drag-and-drop board, with its run and the add-a-brick form. */
export function PlanBoard({ w, canEdit }: BoardProps) {
  const router = useRouter();
  const bricks = useMemo(() => w.bricks ?? [...w.done, ...w.market].sort((a, z) => a.seq - z.seq), [w]);
  const by = useMemo(() => new Map(bricks.map((b) => [b.seq, b])), [bricks]);
  const drawn = bricks.map((b) => b.seq).join(",");
  const [kept, setOrder] = useState(bricks.map((b) => b.seq));
  const [seen, setSeen] = useState(drawn);
  const [keptHeld, setHeld] = useState<DropLink[]>([]);
  const fresh = seen !== drawn;
  if (fresh) { setSeen(drawn); setOrder(drawn.split(",").map(Number)); setHeld([]); } // a fresh plan from the server is the order now
  // and this render already reads it: the old order may name a brick the fresh plan dropped (Fit the plan, journey 2026-11-17)
  const order = fresh ? drawn.split(",").map(Number) : kept, held = fresh ? NO_LINKS : keptHeld;
  const [on, setOn] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [probe, setProbe] = useState<{ over: number; check: MoveCheck } | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [busy, start] = useTransition();
  const dndId = useId(); // dnd-kit numbers its describedby id per render otherwise, so server and client differ
  const editable = canEdit && w.planState !== "posted";

  // where every card sits for an order; the same drawing serves the base order and the preview of a valid drop
  const place = useCallback((o: number[], links: DropLink[] = []) => {
    const pos = new Map(o.map((s, i) => [s, i + 1])), set = new Map(links.map((l) => [l.seq, l.dependsOn]));
    const rows = o.map((s, i) => ({ seq: i + 1, after: (set.get(s) ?? by.get(s)!.after.map((a) => a.seq)).map((d) => pos.get(d)!).filter((n) => n && n < i + 1) }));
    const map = layout(rows);
    const col = new Map<number, number>(); for (const n of map.nodes) col.set(n.col, (col.get(n.col) ?? 0) + 1);
    const at = new Map(map.nodes.map((n) => [o[n.seq - 1]!, { x: PAD + n.col * (NW + CG), y: PAD + ((map.rows - col.get(n.col)!) * (NH + RG)) / 2 + n.row * (NH + RG) }]));
    return { rows, map, at, pos, width: PAD * 2 + map.cols * NW + Math.max(0, map.cols - 1) * CG, height: PAD * 2 + map.rows * NH + Math.max(0, map.rows - 1) * RG };
  }, [by]);
  const base = useMemo(() => place(order, held), [place, order, held]);
  const scroller = useRef<HTMLDivElement>(null);
  const more = useReachable(scroller, base.width);
  const target = probe && drag !== null ? order.indexOf(probe.over) : -1;
  const preview = useMemo(() => (drag !== null && probe?.check.ok && target >= 0 ? (() => { const o = order.filter((s) => s !== drag); o.splice(target, 0, drag); return o; })() : null), [drag, probe, target, order]);
  const view = useMemo(() => (preview && drag !== null ? place(preview, probe ? dropLinks(bricks, drag, probe.over) : []) : base), [preview, drag, probe, bricks, place, base]);
  const shown = preview ?? order;
  const clash = probe && !probe.check.ok ? probe.check.clashes : [];
  const blockers = new Set(clash.map((c) => (c.job === drag ? c.dep : c.job)));
  const lit = on === null || drag !== null ? null : chainOf(base.rows, base.pos.get(on)!);

  const move = useCallback((seq: number, to: number) => {
    const from = order.indexOf(seq);
    if (busy || from < 0 || to < 0 || to >= order.length || from === to) return;
    const check = moveCheck(bricks, order, seq, to);
    if (!check.ok) { setSays({ ok: false, text: check.says }); setShake(seq); return; }
    const next = order.filter((s) => s !== seq); next.splice(to, 0, seq);
    const before = order, links = dropLinks(bricks, seq, order[to]!);
    setOrder(next); setHeld(links); setSays(null); focusCard(seq);
    start(async () => {
      const o = await moveBrickAction({ planId: w.planId, at: w.at, order: next, links });
      if (!o.ok) { setOrder(before); setHeld([]); setSays({ ok: false, text: o.says }); router.refresh(); return; } // a stale page reads the plan again, so the next try lands
      setSays({ ok: true, text: `Brick ${from + 1} moved to place ${to + 1}${links.length ? `, beside ${by.get(before[to]!)?.title ?? "it"}` : ""}.` });
      router.refresh();
    });
  }, [order, busy, bricks, by, w.planId, w.at, router]);
  const mv = useMemo<Mover>(() => ({ move, n: order.length, busy }), [move, order.length, busy]);

  useEffect(() => { if (!says || says.ok) return; const t = setTimeout(() => setSays(null), SAY_MS); return () => clearTimeout(t); }, [says]);
  useEffect(() => { if (shake === null) return; const t = setTimeout(() => setShake(null), 500); return () => clearTimeout(t); }, [shake]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: useCallback<KeyboardCoordinateGetter>((e, { context: { active, droppableRects, over }, currentCoordinates }) => {
      const step = e.code === "ArrowRight" || e.code === "ArrowDown" ? 1 : e.code === "ArrowLeft" || e.code === "ArrowUp" ? -1 : 0;
      if (!step || active === null) return undefined;
      e.preventDefault();
      const i = order.indexOf(Number(over?.id ?? active.id)), n = order[Math.min(order.length - 1, Math.max(0, i + step))]!;
      const r = droppableRects.get(n);
      return r ? { x: r.left, y: r.top } : currentCoordinates;
    }, [order]) }),
  );
  const numOf = (id: unknown) => order.indexOf(Number(id)) + 1;
  const name = (id: unknown) => `Job ${numOf(id)}, ${by.get(Number(id))?.title ?? ""}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)}, picked up. Over position ${numOf(active.id)}.`,
    onDragOver: ({ active, over }) => { if (!over) return `${name(active.id)} is not over a position.`; const c = moveCheck(bricks, order, Number(active.id), order.indexOf(Number(over.id))); return c.ok ? `${name(active.id)}, over position ${numOf(over.id)}.` : `Position ${numOf(over.id)} is not allowed. ${c.says}`; },
    onDragEnd: ({ active, over }) => { if (!over) return `${name(active.id)} was put back.`; const c = moveCheck(bricks, order, Number(active.id), order.indexOf(Number(over.id))); return c.ok ? `${name(active.id)}, dropped at position ${numOf(over.id)}.` : `${name(active.id)} was put back. ${c.says}`; },
    onDragCancel: ({ active }) => `Moving cancelled. ${name(active.id)} is back at position ${numOf(active.id)}.`,
  };
  const check = (e: DragOverEvent | DragEndEvent) => (e.over ? { over: Number(e.over.id), check: moveCheck(bricks, order, Number(e.active.id), order.indexOf(Number(e.over.id))) } : null);
  const onEnd = (e: DragEndEvent) => {
    const c = check(e), seq = Number(e.active.id);
    setDrag(null); setProbe(null);
    if (!c || c.over === seq) return;
    if (c.check.ok) move(seq, order.indexOf(c.over));
    else { setSays({ ok: false, text: c.check.says }); setShake(seq); focusCard(seq); }
  };
  const notes = shapeNotes(base.rows);
  const ghost = drag !== null ? by.get(drag) : null;
  const banner = drag !== null ? (probe && !probe.check.ok ? { ok: false, text: probe.check.says } : null) : says;
  return (
    <section aria-labelledby={`map-${w.planId}`} className="grid gap-4">
      <div className="flex items-end gap-3 flex-wrap">
        <div className="grid gap-1 flex-1 min-w-0"><h2 id={`map-${w.planId}`} className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">The map</h2>
          <p className="text-[13px] text-ink-2">{notes[0] ?? `${bricks.length} brick${bricks.length === 1 ? "" : "s"}, in the order they happen.`}{editable && <span className="sr-only"> Drag a brick anywhere on it, or focus it and press Space, then the arrows.</span>}</p></div>
        {editable && <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{adding ? "Close" : "+ Add a brick"}</button>}
      </div>
      {editable && adding && <AddBrick w={w} bricks={order.map((s) => by.get(s)!)} onDone={() => setAdding(false)} />}
      <RunProject planId={w.planId} at={w.at} dues={w.dues} locks={w.locks} bricks={bricks} canEdit={canEdit} />
      <div className="relative rounded-[24px] bg-sunk p-3 md:p-5 min-w-0 shadow-[inset_0_1px_0_var(--color-line)]">
        {/* the clash note takes the legend's row, never the bricks' (client call 2026-11-07) */}
        <div className="relative px-1 pb-2 flex items-center gap-3">
          <p className={`flex-1 min-w-0 text-[12px] text-ink-2 min-h-8 flex items-center gap-x-4 gap-y-1 flex-wrap ${banner && !banner.ok ? "invisible" : ""}`}>
            <span className="inline-flex items-center gap-1.5"><svg width="22" height="6" aria-hidden><path d="M1 3 H21" stroke="var(--color-verified)" strokeWidth="2" /></svg>what it waited on has closed</span>
            <span className="inline-flex items-center gap-1.5"><svg width="22" height="6" aria-hidden><path d="M1 3 H21" stroke="var(--color-ink-4)" strokeWidth="1.75" strokeDasharray="4 5" /></svg>still waiting</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-4 h-3 rounded-[5px] pm-ai" />Pantara AI can make it</span>
          </p>
          {banner && !banner.ok && <p role="alert" className="pm-say absolute z-10 left-1 top-0 w-fit max-w-full rounded-full bg-disputed-room text-disputed-deep border border-disputed-deep px-3.5 py-1.5 text-[12.5px] font-semibold shadow-[var(--lift-2)]">{banner.text}</p>}
          <MoreFade more={more} scroller={scroller} buttons />
        </div>
        <DndContext id={dndId} sensors={sensors} collisionDetection={hit} accessibility={{ announcements, screenReaderInstructions: { draggable: "Press Space to pick this brick up, the arrow keys to choose a position, Space to drop it, Escape to cancel." } }}
          measuring={{ droppable: { strategy: MeasuringStrategy.BeforeDragging } }} autoScroll={{ threshold: { x: 0.06, y: 0.1 }, acceleration: 6 }}
          onDragStart={(e: DragStartEvent) => { setDrag(Number(e.active.id)); setSays(null); setOn(null); }}
          onDragOver={(e) => setProbe(check(e))} onDragEnd={onEnd} onDragCancel={() => { setDrag(null); setProbe(null); }}>
          <div className="relative">
          <div ref={scroller} className="pm-dots overflow-x-auto overscroll-x-contain rounded-[16px] pb-3" tabIndex={0} role="group" aria-label={`Map of ${bricks.length} bricks in ${base.map.cols} steps; scroll sideways to see all of it`}>
            <div className="relative mx-auto" style={{ width: base.width, height: base.height, minWidth: base.width }}>
              <svg width={base.width} height={base.height} viewBox={`0 0 ${base.width} ${base.height}`} aria-hidden className="absolute inset-0 overflow-visible pointer-events-none">
                {shown.flatMap((s) => by.get(s)!.after.filter((a) => view.at.has(a.seq)).map((a) => {
                  const p = view.at.get(a.seq)!, z = view.at.get(s)!, x1 = p.x + NW, y1 = p.y + NH / 2, x2 = z.x, y2 = z.y + NH / 2, mid = (x1 + x2) / 2;
                  const from = by.get(a.seq)!, bad = clash.some((c) => c.dep === a.seq && c.job === s), hot = lit ? lit.has(base.pos.get(a.seq)!) && lit.has(base.pos.get(s)!) : false, closed = DONE.has(from.jobState ?? "");
                  return <path key={`${a.seq}-${s}`} d={`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`} fill="none" strokeLinecap="round" strokeWidth={bad ? 4 : hot ? 2.5 : 1.75} stroke={bad ? "var(--color-disputed-deep)" : hot ? from.hue.solid : closed ? "var(--color-verified)" : "var(--color-ink-4)"} className={`pm-edge${closed && !bad ? " is-closed" : ""}${bad ? " is-bad" : ""}`} />;
                }))}
              </svg>
              <div role="group" aria-label="Bricks" aria-busy={busy} className="contents"> {/* each brick is a draggable button, not a list item (axe: list) */}
                {order.map((s, i) => {
                  const n = view.at.get(s)!, b = by.get(s)!, isTarget = probe?.over === s && drag !== null && drag !== s;
                  const mark: Mark = drag === s ? (probe?.check.ok ? "ok" : null) : isTarget && !probe!.check.ok ? "bad" : blockers.has(s) ? "blocker" : null;
                  return <Node key={s} b={b} pos={(preview ? preview.indexOf(s) : i) + 1} at={i} x={n.x} y={n.y} dim={!!lit && !lit.has(base.pos.get(s)!)} mark={mark} shaking={shake === s} isDrag={drag === s} canMove={editable} canEdit={canEdit} planId={w.planId} mv={mv} />;
                })}
              </div>
              {drag !== null && preview && <span aria-hidden className="pm-marker-ok absolute left-0 top-0 rounded-[20px] pointer-events-none" style={{ width: NW + 8, height: NH + 8, transform: `translate3d(${view.at.get(drag)!.x - 4}px, ${view.at.get(drag)!.y - 4}px, 0)` }} />}
              {drag !== null && probe && !probe.check.ok && view.at.has(probe.over) && <span aria-hidden className="pm-marker-bad absolute left-0 top-0 rounded-[20px] pointer-events-none" style={{ width: 6, height: NH, transform: `translate3d(${view.at.get(probe.over)!.x - 14}px, ${view.at.get(probe.over)!.y}px, 0)` }} />}
            </div>
          </div>
          <MoreFade more={more} scroller={scroller} />
          </div>
          <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(.16,1,.3,1)" }}>{ghost ? <div style={{ width: NW, height: NH }}><Face b={ghost} pos={order.indexOf(ghost.seq) + 1} mark={probe && !probe.check.ok ? "bad" : null} overlay canMove={editable} canEdit={false} planId={w.planId} at={0} /></div> : null}</DragOverlay>
        </DndContext>
        {says?.ok && <p role="status" className="sr-only">{says.text}</p>}
      </div>
    </section>
  );
}

// ---- the project page's view ----

type ViewName = "map" | "list";
const TABS: { id: ViewName; word: string }[] = [{ id: "map", word: "Map" }, { id: "list", word: "List" }];
const PHONE = "(max-width: 639px)";
const NO_EXTRAS: Record<string, BrickExtra> = {};
const onPhone = (cb: () => void) => { const m = window.matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
type ViewProps = {
  nodes: MapNode[]; slots: Record<string, React.ReactNode>; addSlot?: React.ReactNode; list: React.ReactNode;
  /** the owner's: the run itself sits above the view (RunProject) */ canRun: boolean; canAdd: boolean; initialView: ViewName; /** steps this viewer may not see: counted, never drawn */ unseen: number;
  /** each brick's look, checks, tags and finished piece (brick/extras) */ extras?: Record<string, BrickExtra>;
  /** the owner's, when it may change the project: the bricks are moved by hand (client call 2026-11-26, 14:08) */ arrange?: Arrange | null;
  /** another company reading the project: a brick it opens is counted (0117; client call 2026-11-07, 16:18) */ lookCode?: string | null; /** the project's counts from the one source (nowOf): the Bricks line says them */ counts?: Now;
};

/** The project page's main view: its map, a brick's details beside it, or the list. */
export function ProjectMapView({ nodes, slots, addSlot, list, canAdd, initialView, unseen, extras = NO_EXTRAS, arrange = null, lookCode = null, counts }: ViewProps) {
  const router = useRouter();
  const [chosen, setView] = useState<ViewName | null>(null);
  const phone = useSyncExternalStore(onPhone, () => window.matchMedia(PHONE).matches, () => false);
  const view = chosen ?? (phone && initialView === "map" ? "list" : initialView); // a phone opens on the list, the map one tap away (user 2026-11-26)
  const [selected, setSelected] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null); // Move it, from a brick's details: the next brick pressed is where it goes
  const [drop, setDrop] = useState<{ moved: string; onto: string } | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; says: string } | null>(null);
  const [busy, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const read = () => setRoom({ w: el.clientWidth, h: Math.min(760, Math.round(window.innerHeight * 0.84)) - 56 });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);
  useEffect(() => { if (!said?.ok) return; const t = setTimeout(() => setSaid(null), SAY_MS); return () => clearTimeout(t); }, [said]);
  // a long step wraps into the sub-columns that let the whole map open large enough to read (user 2026-11-26)
  const placed = useMemo(() => layoutFor(nodes, canAdd, { width: room.w, height: room.h }), [nodes, canAdd, room.w, room.h]);
  const chain = useMemo(() => (selected && selected !== "add" ? nodeChain(nodes, selected) : null), [nodes, selected]);
  const open = selected === "add" ? null : nodes.find((n) => n.id === selected) ?? null;
  // a brick opened by a company other than the owner is counted, once per brick per visit (the act counts it once a day)
  const looked = useRef(new Set<string>());
  useEffect(() => {
    if (!lookCode || !open || open.sample || looked.current.has(open.id)) return;
    looked.current.add(open.id);
    void lookBrickAction({ code: lookCode, brick: open.id, jobId: open.kind === "job" ? open.id : null }).catch(() => {});
  }, [lookCode, open]);
  const perCol = useMemo(() => { const m = new Map<number, number>(); for (const n of nodes) { const c = placed.at[n.id]?.col; if (c !== undefined) m.set(c, (m.get(c) ?? 0) + 1); } return m; }, [nodes, placed]);
  const titles = useMemo(() => new Map(nodes.flatMap((n) => (n.kind === "job" && n.code ? [[n.code, n.title] as const] : []))), [nodes]);
  const titleOf = useCallback((code: string) => titles.get(code) ?? code, [titles]);

  // Pantara AI's part as the server last read it (RunProject refreshes while work runs), its bar from the typical time of past runs
  const running = nodes.flatMap((n) => (n.ai?.state === "running" && !n.sample ? [workIdOf(n.ai.href)] : [])).filter((id): id is string => !!id);
  const share = useRunProgress(running);
  // the bricks just started, held only for the nodes read before the press: the server's next read (new nodes) says how they stand
  const [starting, setStarting] = useState<{ ids: ReadonlySet<string>; of: MapNode[] } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setStarting({ ids: new Set((e as CustomEvent<{ ids: string[] }>).detail?.ids ?? []), of: nodes });
    window.addEventListener(RUN_STARTING, on);
    return () => window.removeEventListener(RUN_STARTING, on);
  }, [nodes]);
  const pressed = starting?.of === nodes ? starting.ids : null;
  const aiOf = (n: MapNode): AiShown | null => aiShownOf(n, pressed, share);
  const canMove = useCallback((n: MapNode) => !!arrange && !n.sample && !!arrange.kind[n.id], [arrange]);
  const close = () => {
    const was = selected;
    setSelected(null);
    if (was) requestAnimationFrame(() => document.querySelector<HTMLElement>(was === "add" ? "[data-add]" : `[data-node="${CSS.escape(was)}"]`)?.focus());
  };
  const show = (v: ViewName) => {
    setView(v);
    const u = new URL(window.location.href);
    if (v === "list") u.searchParams.set("view", "list"); else u.searchParams.delete("view");
    window.history.replaceState(null, "", u);
  };
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (!nodes.some((n) => n.id === id)) return;
      show("map"); setMoving(null); setDrop(null); setSelected(id);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => wrap.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }), 60); // after the map draws, if the list was showing
    };
    window.addEventListener(OPEN_BRICK, on);
    return () => window.removeEventListener(OPEN_BRICK, on);
  }, [nodes]);
  const tabKeys = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = view === "map" ? "list" : "map";
    show(next); document.getElementById(`pm-tab-${next}`)?.focus();
  };
  const back = (id: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  const dropped = useCallback((moved: string, onto: string) => { setMoving(null); setSaid(null); setDrop({ moved, onto }); }, []);
  const shut = () => { const d = drop; setDrop(null); if (d) back(d.moved); };
  const pick = (steps: Step[]) => {
    if (!arrange || !drop) return;
    const d = drop;
    start(async () => {
      const r = await runSteps(arrange.projectId, steps).catch(() => ({ ok: false, says: "The move did not reach Pantara. Try it again." }));
      setSaid(r); setDrop(null); back(d.moved);
      router.refresh(); // a refused part may have left the others made: the page reads the project again either way
    });
  };
  const jobs = nodes.filter((n) => n.kind === "job").length, ai = nodes.filter((n) => n.ai && !n.sample).length;

  return (
    <section aria-labelledby="map-h" className="arrive grid gap-3 min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
      <div className="flex items-center gap-x-3 min-h-9">
        <span className="flex items-baseline gap-x-3 flex-1 min-w-0">
          <h2 id="map-h" className="shrink-0 font-display font-[800] text-[17.5px] tracking-[-0.02em] leading-none text-ink">Bricks</h2>
          {/* the count in full from a tablet up; a phone keeps the bricks alone, never a clipped line (client call 2026-11-26, 13:16) */}
          <span className="text-[12px] text-ink-3 min-w-0 tabular-nums">{counts ? <>{counts.all} brick{counts.all === 1 ? "" : "s"}<span className="max-sm:hidden">{counts.ai > 0 && ` · ${counts.ai} by Pantara AI`}{counts.market > 0 && ` · ${counts.market} on the Market`}{unseen > 0 && ` · ${unseen} not visible to you`}</span></> : <>{nodes.length} brick{nodes.length === 1 ? "" : "s"}<span className="max-sm:hidden">{jobs > 0 && ` · ${jobs} job${jobs === 1 ? "" : "s"}`}{ai > 0 && ` · ${ai} by Pantara AI`}{unseen > 0 && ` · ${unseen} not visible to you`}</span></>}</span>
          {running.length > 0 && <AiWorking n={running.length} progress={running.reduce((t, id) => t + (share[id] ?? 0), 0) / running.length} />}
        </span>
        {canAdd && (
          <button type="button" aria-expanded={view === "map" && selected === "add"} onClick={() => { if (view === "list") show("map"); setSelected("add"); }} aria-label="Add a brick"
            className="btn-depth shrink-0 h-9 max-md:h-11 px-3.5 max-[420px]:px-0 max-[420px]:w-9 max-[420px]:justify-center rounded-full bg-brand text-[#1b1420] text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-brand-lo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <span aria-hidden className="text-[16px] leading-none">+</span><span aria-hidden className="max-[420px]:hidden">Add a brick</span>
          </button>
        )}
        <div role="tablist" aria-label="Show the project as" className="shrink-0 inline-flex p-1 rounded-full bg-sunk">
          {TABS.map((t) => (
            <button key={t.id} id={`pm-tab-${t.id}`} type="button" role="tab" aria-selected={view === t.id} aria-controls={`pm-${t.id}`} tabIndex={view === t.id ? 0 : -1}
              onClick={() => show(t.id)} onKeyDown={tabKeys}
              className={`h-8 max-md:h-11 px-4 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${view === t.id ? "bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-ink-2 hover:text-ink"}`}>{t.word}</button>
          ))}
        </div>
      </div>
      {view === "map" && moving && (
        <div role="status" className="flex items-center gap-3 flex-wrap rounded-[14px] bg-brand-soft px-3.5 py-2 text-[13px] text-ink">
          <span className="flex-1 min-w-0 break-words">Press the brick <b className="font-semibold">{shortName(nodes.find((n) => n.id === moving)?.title ?? "it")}</b> goes by.</span>
          <button type="button" onClick={() => { const m = moving; setMoving(null); back(m); }} className="h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold cursor-pointer hover:border-ink/30">Cancel</button>
        </div>
      )}
      {said && <p role={said.ok ? "status" : "alert"} className={`text-[12.5px] font-semibold break-words ${said.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{said.says}</p>}
      {view === "list" ? <div id="pm-list" role="tabpanel" aria-labelledby="pm-tab-list" className="grid gap-8 min-w-0">{list}</div> : (
        <div ref={wrap} id="pm-map" role="tabpanel" aria-labelledby="pm-tab-map" className="rounded-[20px] border border-line bg-surface overflow-hidden">
          <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_auto]">
            <MapCanvas nodes={nodes} layout={placed} aiOf={aiOf} extraOf={(n) => extras[n.id]} selected={selected} chain={chain}
              picking={!!moving} pickable={(n) => !!moving && n.id !== moving && !n.sample} pickWord="Put it by"
              onPress={(n) => { if (moving) { if (n.id !== moving && !n.sample) dropped(moving, n.id); return; } setSelected((s) => (s === n.id ? null : n.id)); }}
              drag={arrange ? { can: canMove, onDrop: dropped } : undefined}
              menu={drop && arrange ? { at: drop.onto, content: <MoveMenu model={arrange} moved={drop.moved} onto={drop.onto} busy={busy} onPick={pick} onClose={shut} /> } : null}
              minH={open || selected === "add" ? 460 : 280} canAdd={canAdd} addOpen={selected === "add"} onAdd={() => setSelected((s) => (s === "add" ? null : "add"))}
              label={`The project's map: ${nodes.length} brick${nodes.length === 1 ? "" : "s"}. Drag to move it, use the arrow keys, plus and minus to zoom, 0 to fit.${arrange ? " Drag a brick onto another to move it." : ""}`}
              overlay={!nodes.length && !canAdd ? <p className="absolute inset-0 grid place-items-center text-[13.5px] text-ink-2">{unseen ? "No step you can see." : "No jobs yet."}</p> : undefined}
              legend={<Legend ai={nodes.some((n) => n.ai || extras[n.id]?.ai)} />} />
            {(open || selected === "add") && (
              <div className="border-t border-line bg-surface lg:border-t-0 lg:border-l lg:w-[340px] lg:h-0 lg:min-h-full lg:overflow-y-auto lg:overscroll-contain [scrollbar-width:thin]
                transition-[opacity,translate] duration-300 ease-[cubic-bezier(.16,1,.3,1)] starting:opacity-0 starting:translate-x-2 motion-reduce:transition-none">
                {open ? <NodeDetails n={open} ai={aiOf(open)} x={extras[open.id]} slot={slots[open.id]} onClose={close} titleOf={titleOf}
                  parallel={(perCol.get(placed.at[open.id]?.col ?? -1) ?? 0) > 1}
                  onMove={canMove(open) ? () => { setMoving(open.id); setSelected(null); setDrop(null); } : undefined} /> : <AddDetails onClose={close}>{addSlot}</AddDetails>}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** The map's key says the Now strip's words (design/35): Making, Made, Waiting on you, On the Market. */
function Legend({ ai }: { ai: boolean }) {
  const items = [["making", "Making", "pm-key-making"], ["made", "Made", "pm-key-made"], ["waiting", "Waiting on you", "pm-key-waiting"], ["market", "On the Market", "pm-key-market"]] as const;
  return (
    <div className="hidden sm:flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-[12px] border border-line bg-surface px-3 py-2 text-[11.5px] text-ink-2">
      {items.map(([k, w, c]) => <span key={k} className="inline-flex items-center gap-1.5"><span aria-hidden className={`pm-key ${c}`} />{w}</span>)}
      {ai && <span className="inline-flex items-center gap-1 text-brand-ink font-semibold"><Mark size={12} />Pantara AI</span>}
    </div>
  );
}

function AddDetails({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { bringIn(head.current); }, []);
  return (
    <section aria-labelledby="add-title" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }} className="grid gap-3.5 p-4 content-start scroll-mb-24 lg:scroll-mb-0">
      <div className="flex items-center gap-2">
        <h3 id="add-title" ref={head} tabIndex={-1} className="text-[17px] font-semibold text-ink outline-none">Add a brick</h3>
        <button type="button" onClick={onClose} aria-label="Close" className="ml-auto grid place-items-center size-8 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-line cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
      {children}
    </section>
  );
}

/** Beside the Bricks heading while Pantara AI makes pieces of this project (user 2026-11-29): a small ring filling with their typical time,
 *  and how many are being made. The bar is an estimate from past runs (useRunProgress), never a promise; it rests short of full until done. */
export function AiWorking({ n, progress }: { n: number; progress: number }) {
  const p = Math.max(0.04, Math.min(0.95, progress));
  const r = 7, c = 2 * Math.PI * r;
  return (
    <span role="status" aria-live="polite" className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-brand-soft text-brand-ink px-2 h-6 text-[11.5px] font-semibold tabular-nums">
      <svg aria-hidden width="16" height="16" viewBox="0 0 18 18" className="-rotate-90">
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset 600ms ease" }} />
      </svg>
      <span>Pantara AI making {n}<span className="max-sm:hidden"> · {Math.round(p * 100)}%</span></span>
    </span>
  );
}

