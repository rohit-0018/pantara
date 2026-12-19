"use client";
// One job as a row that opens in place (Things 3 / Linear): number, field mark, title and the chips that say where it sits, the price always at hand,
// the rest under the chevron. Everything stays in the plan form while closed; the closed body is inert, not removed, so the save still carries it.
import { useEffect, useId, useState } from "react";
import { Icon } from "@/ui/icons";
import { Button } from "@/ui/prim";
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
    <li id={`job-${seq}`} data-open={open} data-edited={edited ? "" : undefined} onInput={onInput} style={{ "--spine": spine, "--i": Math.min(seq, 8) } as React.CSSProperties} className="pj-row pp-in scroll-mt-28 rounded-[18px] bg-surface">
      <div className="grid grid-cols-[minmax(0,1fr)_28px] md:grid-cols-[minmax(0,1fr)_auto_28px] items-center gap-x-2.5 pr-2.5">
        <button type="button" aria-expanded={open} aria-controls={body} onClick={() => setOpen(!open)}
          className="pj-toggle col-start-1 row-start-1 grid grid-cols-[22px_28px_minmax(0,1fr)] items-center gap-x-2.5 text-left rounded-[18px] pl-3 py-3 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink motion-safe:transition-transform">
          <span className="font-mono text-[11.5px] text-ink-3 tabular-nums text-right">{seq}</span>
          {lead}
          <span className="grid gap-1 min-w-0">
            <span className={`text-[14.5px] font-semibold leading-[1.25] sm:line-clamp-2 break-words ${typed !== null && !typed.trim() ? "text-ink-3 line-through" : ""}`}>{shown}</span>
            {/* a long field name ("Servers and infrastructure, including nodes") wraps inside its chip on a phone, never past the row */}
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0 [&>span]:max-w-full [&>span]:!whitespace-normal [&>span]:!h-auto [&>span]:min-h-6 [&>span]:py-0.5 [&>span]:leading-snug">{meta}{edited && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink">edited</span>}</span>
          </span>
        </button>
        <div className="min-w-0 col-span-2 row-start-2 pl-[82px] pb-3 md:col-span-1 md:col-start-2 md:row-start-1 md:p-0">{price}</div>
        <button type="button" tabIndex={-1} aria-hidden onClick={() => setOpen(!open)} className="col-start-2 row-start-1 md:col-start-3 size-7 grid place-items-center rounded-full text-ink-3 hover:bg-sunk hover:text-ink motion-safe:transition-colors"><Icon name="chevron" size={14} className="pj-chev" /></button>
      </div>
      <div id={body} className="pj-body" inert={!open}>
        <div><div className="grid gap-3 md:grid-cols-2 px-4 pb-4 pt-3 mx-3 mb-1 border-t border-line md:pl-[72px] md:mx-0 md:pr-5">{children}</div></div>
      </div>
    </li>
  );
}

const PANEL = "pp-card arrive rounded-[18px] bg-surface p-4 md:p-5";

/** Above the list: the heading with its count and any chip about the list, then open all and the two things you do to the whole list, each
 *  a button that opens its panel (kept in the form, so what is typed in it is saved). An open panel's button turns dark. */
export function JobTools({ count, merge, add, chips }: { count: number; merge: React.ReactNode | null; add: React.ReactNode; /** short chips beside the heading */ chips?: React.ReactNode }) {
  const [panel, setPanel] = useState<"merge" | "add" | null>(null);
  const [all, setAll] = useState(false);
  const toggle = (p: "merge" | "add") => setPanel(panel === p ? null : p);
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none">Jobs <span className="text-ink-3 tabular-nums">{count}</span></h2>
        {chips}
        <span className="ml-auto flex items-center gap-2 flex-wrap">
          <Button type="button" tone="quiet" size="sm" aria-pressed={all} onClick={() => { window.dispatchEvent(new CustomEvent(OPEN_ALL, { detail: !all })); setAll(!all); }}>{all ? "Close all" : "Open all"}</Button>
          {merge && <Button type="button" tone={panel === "merge" ? "dark" : "line"} size="sm" aria-expanded={panel === "merge"} onClick={() => toggle("merge")}>Merge</Button>}
          <Button type="button" tone={panel === "add" ? "dark" : "line"} size="sm" aria-expanded={panel === "add"} onClick={() => toggle("add")}><Icon name="plus" size={13} />Add a job</Button>
        </span>
      </div>
      {merge && <div hidden={panel !== "merge"} className={PANEL} style={{ "--rise": "6px" } as React.CSSProperties}>{merge}</div>}
      <div hidden={panel !== "add"} className={PANEL} style={{ "--rise": "6px" } as React.CSSProperties}>{add}</div>
    </div>
  );
}
