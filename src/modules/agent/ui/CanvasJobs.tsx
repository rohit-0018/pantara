"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Outcome } from "@/core/act";
import { ActForm } from "@/ui/ActForm";
import { priceRowAction } from "@/app/_actions/studio";

const LIST = "plan-jobs";

function openJob(seq: number) {
  const li = document.getElementById(`job-${seq}`);
  const d = li?.querySelector("details");
  if (!li || !d) return;
  d.open = true;
  history.replaceState(null, "", `#job-${seq}`);
  li.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  requestAnimationFrame(() => li.querySelector<HTMLInputElement>("input[name=price]")?.focus({ preventScroll: true }));
}

export function OpenJob({ seq, children }: { seq: number; children: React.ReactNode }) {
  return <button type="button" onClick={() => openJob(seq)} className="font-semibold text-ink underline underline-offset-2 hover:no-underline">{children}</button>;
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
      className="rounded-[12px] bg-paper border border-line-2 px-3 py-2.5 grid gap-2">
      {children}
    </ActForm>
    </div>
  );
}

export const PLAN_JOBS = LIST;
