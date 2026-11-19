"use client";
// One job as a row that opens in place (Things 3 / Linear): number, field mark, title and the chips that say where it sits, the price always at hand,
// the rest under the chevron. Everything stays in the plan form while closed; the closed body is inert, not removed, so the save still carries it.
import { useEffect, useId, useState } from "react";
import { Icon } from "@/ui/icons";
import { OPEN_JOB } from "./PlanClient";

export const OPEN_ALL = "plan-jobs-open";

export function JobShell({ seq, at, title, lead, meta, price, spine, children }: { /** the field hue drawn down the row's edge */ spine?: string; seq: number; at: string; title: string; lead: React.ReactNode; meta: React.ReactNode; /** the price field, or the price said */ price: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const [seen, setSeen] = useState(at);
  const body = useId();
  if (seen !== at) { setSeen(at); setTyped(null); setEdited(false); } // a fresh save is the row now
  useEffect(() => {
    const all = (e: Event) => setOpen(!!(e as CustomEvent<boolean>).detail);
    const one = (e: Event) => { if ((e as CustomEvent<number>).detail === seq) setOpen(true); };
    window.addEventListener(OPEN_ALL, all); window.addEventListener(OPEN_JOB, one);
    return () => { window.removeEventListener(OPEN_ALL, all); window.removeEventListener(OPEN_JOB, one); };
  }, [seq]);
  const onInput = (e: React.FormEvent) => {
    const t = e.target as HTMLInputElement;
    if (!t.name?.startsWith(`row.${seq}.`)) return;
    setEdited(true);
    if (t.name === `row.${seq}.title`) setTyped(t.value);
  };
  const shown = typed === null ? title : typed.trim() || "Taken out when you save";
  return (
    <li id={`job-${seq}`} data-open={open} data-edited={edited ? "" : undefined} onInput={onInput} style={{ "--spine": spine, "--i": Math.min(seq, 8) } as React.CSSProperties} className="pj-row pp-in scroll-mt-28 rounded-[16px] bg-surface">
      <div className="grid grid-cols-[minmax(0,1fr)_28px] md:grid-cols-[minmax(0,1fr)_auto_28px] items-center gap-x-2.5 pr-2.5">
        <button type="button" aria-expanded={open} aria-controls={body} onClick={() => setOpen(!open)}
          className="pj-toggle col-start-1 row-start-1 grid grid-cols-[22px_28px_minmax(0,1fr)] items-center gap-x-2.5 text-left rounded-[16px] pl-3 py-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink motion-safe:transition-transform">
          <span className="font-mono text-[11.5px] text-ink-3 tabular-nums text-right">{seq}</span>
          {lead}
          <span className="grid gap-1 min-w-0">
            <span className={`text-[14.5px] font-semibold leading-[1.25] line-clamp-2 break-words ${typed !== null && !typed.trim() ? "text-ink-3 line-through" : ""}`}>{shown}</span>
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">{meta}{edited && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink"><span aria-hidden className="size-1.5 rounded-full bg-brand" />edited</span>}</span>
          </span>
        </button>
        <div className="min-w-0 col-span-2 row-start-2 pl-[68px] pb-3 md:col-span-1 md:col-start-2 md:row-start-1 md:p-0">{price}</div>
        <button type="button" tabIndex={-1} aria-hidden onClick={() => setOpen(!open)} className="col-start-2 row-start-1 md:col-start-3 size-7 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink motion-safe:transition-colors"><Icon name="chevron" size={14} className="pj-chev" /></button>
      </div>
      <div id={body} className="pj-body" inert={!open}>
        <div><div className="grid gap-3 md:grid-cols-2 px-4 pb-4 pt-3 mx-3 mb-1 border-t border-line-2 md:pl-[72px] md:mx-0 md:pr-5">{children}</div></div>
      </div>
    </li>
  );
}

const pill = "inline-flex items-center h-8 px-3.5 rounded-full text-[12.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:transition-[background-color,box-shadow,transform] active:scale-[.98]";

/** Above the list: how many, open all, and the two things you do to the whole list, each a small button that opens its panel (kept in the form, so what is typed in it is saved). */
export function JobTools({ count, merge, add }: { count: number; merge: React.ReactNode | null; add: React.ReactNode }) {
  const [panel, setPanel] = useState<"merge" | "add" | null>(null);
  const [all, setAll] = useState(false);
  const toggle = (p: "merge" | "add") => setPanel(panel === p ? null : p);
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="mr-auto text-[11.5px] uppercase tracking-[0.1em] font-bold text-ink-2">The jobs <span className="tabular-nums text-ink-3">{count}</span></h2>
        <button type="button" onClick={() => { window.dispatchEvent(new CustomEvent(OPEN_ALL, { detail: !all })); setAll(!all); }} className={`${pill} text-ink-2 hover:bg-sunk`}>{all ? "Close all" : "Open all"}</button>
        {merge && <button type="button" aria-expanded={panel === "merge"} onClick={() => toggle("merge")} className={`${pill} ${panel === "merge" ? "bg-ink text-paper" : "bg-sunk text-ink hover:bg-line"}`}>Merge</button>}
        <button type="button" aria-expanded={panel === "add"} onClick={() => toggle("add")} className={`${pill} ${panel === "add" ? "bg-ink text-paper" : "bg-sunk text-ink hover:bg-line"}`}>+ Add a job</button>
      </div>
      {merge && <div hidden={panel !== "merge"} className="rounded-[16px] bg-surface p-4 shadow-[var(--lift-1)]">{merge}</div>}
      <div hidden={panel !== "add"} className="rounded-[16px] bg-surface p-4 shadow-[var(--lift-1)]">{add}</div>
    </div>
  );
}
