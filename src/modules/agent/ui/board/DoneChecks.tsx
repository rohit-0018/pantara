"use client";
// A brick's "What done means": the checks, and on an unposted row a pencil that edits them in place (CriteriaEdit).
import { useState } from "react";
import { Icon } from "@/ui/icons";
import { CriteriaEdit } from "./CriteriaEdit";
import type { EditCtx } from "./InlineEdit";

const eyebrow = "text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3";

export function DoneChecks({ seq, checks, room, deep, edit }: { seq: number; checks: string[]; room: string; deep: string; edit?: EditCtx | null }) {
  const [on, setOn] = useState(false);
  if (!checks.length && !edit) return null;
  return (
    <section className="grid gap-2" aria-label="What done means">
      <h3 className={`${eyebrow} flex items-center gap-2`}>
        What done means <span className="rounded-full bg-sunk px-1.5 text-ink-2 tracking-normal">{checks.length}</span>
        {edit && !on && <button type="button" onClick={(e) => { e.preventDefault(); setOn(true); }} aria-label={`Edit what done means for job ${seq}`} title="Edit the checks"
          className="ml-auto normal-case tracking-normal inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink">✎ Edit</button>}
      </h3>
      {on && edit ? <CriteriaEdit ctx={edit} seq={seq} checks={checks} onDone={() => setOn(false)} /> : checks.length ? (
        <ul className="grid gap-1.5">
          {checks.map((c, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 items-start">
              <span aria-hidden className="mt-px size-[18px] grid place-items-center rounded-full" style={{ background: room, color: deep }}><Icon name="check" size={11} /></span>
              <span className="break-words leading-[1.45]">{c}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-ink-3">No checks yet. Add how the job is judged done.</p>}
    </section>
  );
}
