"use client";
// The jobs behind one view of Money (2026-12-08, the owner: "a more intuitive design"), drawn as the overview's Coming to you card: a row
// of presses that keeps only the rows of one kind (yours to move first), then the rows, each led by the other side's square, its amount
// at the end with a chip saying where the money is. Plain words in from the server (MoneyView.tsx); nothing is worked out here.
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/ui/icons";
import { Faced } from "@/ui/FaceName";
import { CHIP, REASON_CHIP, initials, type Reason } from "./tones";
import "./money-depth.css";

export type BookRow = {
  key: string; href: string; title: string;
  /** the other side, and which way the money goes with them */ who: { name: string; face: string | null; way: "From" | "To" | "With" } | null;
  /** the job's field, and anything else short its line says */ meta: string[];
  amount: string; chip: Reason; /** the press that keeps this row */ group: string;
};

const PRESS = "inline-flex items-center gap-2 h-8 px-3 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,box-shadow,color] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
const ON = "bg-surface text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)]";
const OFF = "bg-sunk text-ink-2 hover:text-ink";

export function ViewBook({ label, rows, groups, foot }: {
  /** the list, said aloud */ label: string; rows: BookRow[];
  /** the presses, in order, each with its row count */ groups: { key: string; n: number }[];
  /** under the rows: how many of how many are shown */ foot?: string;
}) {
  const [at, setAt] = useState<string | null>(null);
  const shown = at ? rows.filter((r) => r.group === at) : rows;
  return (
    <section aria-label={label} className="rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden min-w-0">
      {groups.length > 1 && (
        <div role="group" aria-label="Show" className="flex gap-1.5 flex-wrap px-4 md:px-5 py-4 border-b border-line">
          <button type="button" aria-pressed={at === null} onClick={() => setAt(null)} className={`${PRESS} ${at === null ? ON : OFF}`}>All<b className="font-[800] tabular-nums">{rows.length}</b></button>
          {groups.map((g) => (
            <button key={g.key} type="button" aria-pressed={at === g.key} onClick={() => setAt(at === g.key ? null : g.key)} className={`${PRESS} ${at === g.key ? ON : OFF}`}>
              {g.key}<b className="font-[800] text-ink tabular-nums">{g.n}</b>
            </button>
          ))}
        </div>
      )}
      {/* keyed by the press, so a new pick lays its rows in again, a few ms apart */}
      <ul key={at ?? "all"} className="grid">
        {shown.map((r, i) => (
          <li key={r.key} className="arrive min-w-0 border-b border-line last:border-0" style={{ "--delay": `${Math.min(i, 8) * 30}ms` } as React.CSSProperties}>
            <Link href={r.href} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
              <span aria-hidden className="grid place-items-center size-10 shrink-0 max-sm:self-start rounded-[12px] bg-sunk text-ink text-[12.5px] font-bold">{r.who ? initials(r.who.name) : <Icon name="work" size={17} className="text-ink-2" />}</span>
              <span className="grid gap-0.5 min-w-0">
                <span className="text-[14.5px] font-semibold text-ink sm:truncate">{r.title}</span>
                <span className="text-[12.5px] text-ink-2 sm:truncate">
                  {r.who && <>{r.who.way} <Faced face={r.who.face}>{r.who.name}</Faced></>}
                  {r.meta.map((m, k) => <span key={m}>{r.who || k > 0 ? " · " : ""}{m}</span>)}
                </span>
                {/* on a phone the chip sits under the line, so the title keeps its width */}
                <span className={`${CHIP} ${REASON_CHIP[r.chip.tone]} justify-self-start mt-1 sm:hidden`}>{r.chip.say}</span>
              </span>
              <span className="grid justify-items-end gap-1 shrink-0 self-start sm:self-center">
                <b className="font-display font-[800] text-[17px] tracking-[-0.03em] tabular-nums whitespace-nowrap text-ink">{r.amount}</b>
                <span className={`${CHIP} ${REASON_CHIP[r.chip.tone]} max-sm:hidden`}>{r.chip.say}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {foot && <div className="px-4 md:px-5 py-3 border-t border-line text-[12.5px] text-ink-3 tabular-nums">{foot}</div>}
    </section>
  );
}
