"use client";
// What done means, one line per check (the user, 2026-12-01: a better form, then "use consistent input bars"): each line the house input
// with a cross beside it to take it out, Enter starting the next line, and a few kinds of check to start from. The first line is required,
// as the act requires one (gap P1-12); empty lines are dropped on post; up to the act's twenty. Each line keeps its real <label> (26 C-23)
// and the placeholder the journeys type into ("Criterion 1").
import { useId, useRef, useState } from "react";
import { Input } from "@/ui/prim";

const CROSS = <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-[11px]"><path d="M3 3l6 6M9 3l-6 6" /></svg>;
/** kinds of check a person can make at handover, offered as a start */
const STARTS = ["The tests pass on a clean run", "It is live at the agreed address", "A written report is handed over", "It matches the agreed design"];
const MAX = 20;

export function Checks({ initial, onChange }: { initial: string[]; onChange: () => void }) {
  const base = useId();
  const [rows, setRows] = useState(() => [...initial, ...Array(Math.max(0, 2 - initial.length)).fill("")].slice(0, MAX).map((t: string, id) => ({ id, text: t })));
  const box = useRef<HTMLDivElement>(null);
  const focusAt = (i: number) => requestAnimationFrame(() => box.current?.querySelectorAll<HTMLInputElement>('input[name="criteria"]')[i]?.focus());
  const set = (id: number, text: string) => setRows((r) => r.map((x) => (x.id === id ? { ...x, text } : x)));
  // a new line's id is one past the largest, so a line keeps its box (and what is typed in it) when one before it is taken out
  const add = (at: number, text = "") => { setRows((r) => (r.length >= MAX ? r : [...r.slice(0, at), { id: Math.max(-1, ...r.map((x) => x.id)) + 1, text }, ...r.slice(at)])); requestAnimationFrame(onChange); };
  const drop = (id: number) => { setRows((r) => (r.length > 1 ? r.filter((x) => x.id !== id) : r)); requestAnimationFrame(onChange); };
  const start = (text: string) => {
    const empty = rows.findIndex((x) => !x.text.trim());
    if (empty >= 0) { set(rows[empty]!.id, text); requestAnimationFrame(onChange); } else add(rows.length, text);
  };
  const unused = STARTS.filter((s) => !rows.some((x) => x.text.trim() === s));
  return (
    <div className="grid gap-3">
      <div ref={box} className="grid gap-2">
        {rows.map((c, i) => (
          <div key={c.id} className="post-check flex items-center gap-2">
            <label htmlFor={`${base}-${c.id}`} className="sr-only">{`What done means, check ${i + 1}${i === 0 ? " (required)" : ""}`}</label>
            <Input id={`${base}-${c.id}`} name="criteria" value={c.text} maxLength={300} required={i === 0} placeholder={`Criterion ${i + 1}`} autoComplete="off"
              onChange={(e) => set(c.id, e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (rows.length < MAX) { add(i + 1); focusAt(i + 1); } } }} />
            {rows.length > 1 && <button type="button" onClick={() => drop(c.id)} aria-label={`Take out check ${i + 1}`} className="post-check-x">{CROSS}</button>}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {rows.length < MAX && <button type="button" onClick={() => { add(rows.length); focusAt(rows.length); }} className="post-add">+ Add a check</button>}
        {unused.length > 0 && rows.length < MAX && <span className="text-[12.5px] text-ink-3 ml-1">or start from</span>}
        {rows.length < MAX && unused.slice(0, 3).map((s) => <button key={s} type="button" onClick={() => start(s)} className="post-idea">{s}</button>)}
      </div>
    </div>
  );
}
