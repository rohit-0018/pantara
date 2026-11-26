"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Outcome } from "@/core/act";
import { ActForm } from "@/ui/ActForm";
import { priceRowAction } from "@/app/_actions/studio";

const LIST = "plan-jobs";

export const OPEN_BOARD = "studio:open-board";

/** Opens the canvas (the sheet on a small screen, the folded panel on a large one), then runs `go` once it is drawn. */
function reveal(go: () => void) {
  window.dispatchEvent(new Event(OPEN_BOARD));
  requestAnimationFrame(() => requestAnimationFrame(go));
}

function openJob(seq: number) {
  reveal(() => {
    const li = document.getElementById(`job-${seq}`);
    const d = li?.querySelector("details");
    if (!li || !d) return;
    d.open = true;
    history.replaceState(null, "", `#job-${seq}`);
    li.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    requestAnimationFrame(() => li.querySelector<HTMLInputElement>("input[name=price]")?.focus({ preventScroll: true }));
  });
}

export function OpenJob({ seq, children, className }: { seq: number; children: React.ReactNode; className?: string }) {
  return <button type="button" onClick={() => openJob(seq)} className={className ?? "font-semibold text-ink underline underline-offset-2 hover:no-underline"}>{children}</button>;
}

/** From a board in the thread to the same job (or the list) on the canvas, flashed so the eye finds it. */
export function OnBoard({ seq, children, className }: { seq?: number; children: React.ReactNode; /** replaces the link look, for a whole row that opens the job */ className?: string }) {
  const go = () => {
    if (seq) openJob(seq);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    reveal(() => {
      const el = document.getElementById(seq ? `job-${seq}` : LIST);
      if (!seq) el?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      if (el && !calm) el.animate([{ boxShadow: "0 0 0 4px var(--color-brand)" }, { boxShadow: "0 0 0 0 transparent" }], 1400);
    });
  };
  return <button type="button" onClick={go} className={className ?? "text-[12px] font-semibold text-ink-2 underline underline-offset-2 hover:text-ink"}>{children}</button>;
}

export function ToggleAll() {
  const [all, setAll] = useState(false);
  useEffect(() => {
    const ol = document.getElementById(LIST); if (!ol) return;
    const sync = () => setAll([...ol.querySelectorAll("details")].every((d) => d.open));
    const mo = new MutationObserver(sync); mo.observe(ol, { childList: true }); // a job a turn adds arrives closed
    sync(); ol.addEventListener("toggle", sync, true); return () => { mo.disconnect(); ol.removeEventListener("toggle", sync, true); }; // toggle does not bubble
  }, []);
  return (
    <button type="button" aria-controls={LIST} onClick={() => document.getElementById(LIST)?.querySelectorAll("details").forEach((d) => { d.open = !all; })}
      className="h-7 px-2.5 rounded-full text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink">{all ? "Close all" : "Open all"}</button>
  );
}

/** A job's price; once saved, the next job without one opens with its box ready. */
export function PriceForm({ next, gate, children }: { next: number | null; gate: { ok: true } | { ok: false; why: string }; children: React.ReactNode }) {
  const seen = useRef<Outcome | null>(null);
  const typed = useRef(false);
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; }, [next]);
  // ActForm calls onDone on every re-render: move on once per save
  const done = useCallback((o: Outcome) => { if (seen.current === o) return; seen.current = o; if (o.ok && typed.current && nextRef.current) openJob(nextRef.current); }, []);
  return (
    <div className="contents" onSubmitCapture={(e) => { typed.current = !!(e.target as HTMLFormElement).querySelector<HTMLInputElement>("input[name=price]")?.value.trim(); }}>
    <ActForm action={priceRowAction} gate={gate} submit="Set the price" tone="dark" follow={false} fleeting onDone={done}
      className="rounded-[14px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-3.5 py-3 grid gap-2">
      {children}
    </ActForm>
    </div>
  );
}

export const PLAN_JOBS = LIST;
