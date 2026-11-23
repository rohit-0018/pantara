"use client";
// The project's main view (Kirill, 2026-11-22): the map of its bricks with the run over it and a brick's details beside it, or, on
// List, the steps as they were. The details' controls and the list are drawn by the server and passed in.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { chainOf, layoutMap, type MapNode } from "../map";
import { aiAble, runList } from "../run-preview";
import { useRun } from "./run-context";
import { MapCanvas } from "./map/MapCanvas";
import { NodeDetails, bringIn } from "./map/NodeDetails";
import { RunBar } from "./map/RunBar";
import { Dot, Bolt, Tag, type AiShown } from "./map/marks";

type ViewName = "map" | "list";
const TABS: { id: ViewName; word: string }[] = [{ id: "map", word: "Map" }, { id: "list", word: "List" }];

export function ProjectMap({ nodes, slots, addSlot, list, canRun, canAdd, initialView, unseen }: {
  nodes: MapNode[]; slots: Record<string, React.ReactNode>; addSlot?: React.ReactNode; list: React.ReactNode;
  canRun: boolean; canAdd: boolean; initialView: ViewName; /** steps this viewer may not see: counted, never drawn */ unseen: number;
}) {
  const [view, setView] = useState<ViewName>(initialView);
  const [selected, setSelected] = useState<string | null>(null);
  const { run, mode, picked, togglePick, notices, dismiss } = useRun();
  const layout = useMemo(() => layoutMap(nodes, canAdd), [nodes, canAdd]);
  const chain = useMemo(() => (selected && selected !== "add" ? chainOf(nodes, selected) : null), [nodes, selected]);
  const toRun = useMemo(() => runList(nodes, mode, picked), [nodes, mode, picked]);
  const picking = canRun && mode === "pick" && run.phase !== "running";
  const open = selected === "add" ? null : nodes.find((n) => n.id === selected) ?? null;

  const aiOf = (n: MapNode): AiShown | null => {
    if (!n.ai) return null;
    const p = run.progress[n.id];
    if (p === undefined) return { state: n.ai.state };
    if (run.finished.includes(n.id)) return { state: "done", preview: true };
    if (run.active.includes(n.id)) return { state: "running", progress: p };
    return { state: run.phase === "running" ? "queued" : n.ai.state };
  };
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
  const tabKeys = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = view === "map" ? "list" : "map";
    show(next); document.getElementById(`pm-tab-${next}`)?.focus();
  };
  const jobs = nodes.filter((n) => n.kind === "job").length, ai = nodes.filter((n) => n.ai && !n.sample).length;

  return (
    <section aria-labelledby="map-h" className="arrive grid gap-3 min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
      <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
        <h2 id="map-h" className="text-[15px] font-semibold text-ink">Bricks</h2>
        <span className="text-[12.5px] text-ink-3">{jobs} job{jobs === 1 ? "" : "s"}{ai > 0 && ` · ${ai} by Pantara AI`}{unseen > 0 && ` · ${unseen} not visible to you`}</span>
        <div role="tablist" aria-label="Show the project as" className="ml-auto inline-flex p-1 rounded-full bg-sunk">
          {TABS.map((t) => (
            <button key={t.id} id={`pm-tab-${t.id}`} type="button" role="tab" aria-selected={view === t.id} aria-controls={`pm-${t.id}`} tabIndex={view === t.id ? 0 : -1}
              onClick={() => show(t.id)} onKeyDown={tabKeys}
              className={`h-8 px-4 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${view === t.id ? "bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-ink-2 hover:text-ink"}`}>{t.word}</button>
          ))}
        </div>
      </div>
      {view === "list" ? <div id="pm-list" role="tabpanel" aria-labelledby="pm-tab-list" className="grid gap-8 min-w-0">{list}</div> : (
        <div id="pm-map" role="tabpanel" aria-labelledby="pm-tab-map" className="rounded-[20px] border border-line bg-surface overflow-hidden">
          {canRun && <RunBar list={toRun} />}
          <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_auto]">
            <MapCanvas nodes={nodes} layout={layout} aiOf={aiOf} selected={selected} chain={chain} picking={picking} pickable={(n) => picking && aiAble(n)} picked={picked}
              onPress={(n) => (picking && aiAble(n) ? togglePick(n.id) : setSelected((s) => (s === n.id ? null : n.id)))}
              canAdd={canAdd} addOpen={selected === "add"} onAdd={() => setSelected((s) => (s === "add" ? null : "add"))}
              label={`The project's map: ${nodes.length} brick${nodes.length === 1 ? "" : "s"}. Drag to move it, use the arrow keys, plus and minus to zoom, 0 to fit.`}
              overlay={<>
                {!nodes.length && !canAdd && <p className="absolute inset-0 grid place-items-center text-[13.5px] text-ink-2">{unseen ? "No step you can see." : "No jobs yet."}</p>}
                <Notices notices={notices} dismiss={dismiss} />
              </>}
              legend={<Legend ai={nodes.some((n) => n.ai)} />} />
            {(open || selected === "add") && (
              <div className="border-t border-line bg-surface lg:border-t-0 lg:border-l lg:w-[340px] lg:h-0 lg:min-h-full lg:overflow-y-auto lg:overscroll-contain [scrollbar-width:thin]
                transition-[opacity,translate] duration-300 ease-[cubic-bezier(.16,1,.3,1)] starting:opacity-0 starting:translate-x-2 motion-reduce:transition-none">
                {open ? <NodeDetails n={open} ai={aiOf(open)} slot={slots[open.id]} onClose={close} /> : <AddDetails onClose={close}>{addSlot}</AddDetails>}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Notices({ notices, dismiss }: { notices: { id: string; title: string; href: string | null }[]; dismiss: (id: string) => void }) {
  return (
    <div aria-live="polite" className="absolute left-3 top-3 z-10 grid gap-2 w-[min(400px,calc(100%-24px))]">
      {notices.map((n) => (
        <div key={n.id} onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-2.5 rounded-[12px] border border-line bg-surface pl-2.5 pr-1.5 py-2 text-[12.5px] cursor-default transition-[opacity,translate] duration-300 ease-[cubic-bezier(.16,1,.3,1)] starting:opacity-0 starting:-translate-y-1.5 motion-reduce:transition-none">
          <Dot state="done" />
          <span className="min-w-0 flex-1 leading-[1.35]"><span className="text-ink-2">Pantara AI finished</span> <b className="font-semibold text-ink">{n.title}</b></span>
          <Tag>Preview</Tag>
          {n.href && <Link href={n.href} className="h-7 px-2.5 rounded-full inline-flex items-center text-[12px] font-semibold text-brand-ink hover:bg-sunk">Open</Link>}
          <button type="button" onClick={() => dismiss(n.id)} aria-label={`Dismiss: ${n.title} finished`} className="grid place-items-center size-7 rounded-full text-ink-3 hover:text-ink hover:bg-sunk cursor-pointer">
            <svg aria-hidden width="10" height="10" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      ))}
    </div>
  );
}

function Legend({ ai }: { ai: boolean }) {
  const items = [["done", "Done"], ["held", "In hand"], ["open", "Open"], ["waiting", "Waiting"]] as const;
  return (
    <div className="hidden sm:flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-[12px] border border-line bg-surface px-3 py-2 text-[11.5px] text-ink-2">
      {items.map(([s, w]) => <span key={s} className="inline-flex items-center gap-1.5"><Dot state={s} />{w}</span>)}
      {ai && <span className="inline-flex items-center gap-1 text-brand-ink font-semibold"><Bolt />Pantara AI</span>}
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
