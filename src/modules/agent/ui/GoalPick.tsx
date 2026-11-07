"use client";
// The choice before a new conversation's first words (client call 2026-11-03): found a business, scale one, or both. It is sent with the
// first message and kept on the conversation, so the brief and the cut start from the right place; it can be left unpicked.
import type { Goal } from "../schema";

export const GOAL_WORDS: Record<Goal, { label: string; line: string }> = {
  found: { label: "Found a business", line: "Start from nothing: set-up, first version, launch" },
  scale: { label: "Scale one", line: "It runs already: growth, hires, size" },
  both: { label: "Both", line: "Found it, and build it to grow" },
};

export function GoalPick({ goal, onPick, disabled }: { goal: Goal | null; onPick: (g: Goal | null) => void; disabled?: boolean }) {
  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="text-center text-[11.5px] uppercase tracking-[0.16em] font-semibold text-ink-3 mb-2">First, what are you doing?</legend>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(Object.keys(GOAL_WORDS) as Goal[]).map((g, i) => {
          const on = goal === g;
          return (
            <button key={g} type="button" aria-pressed={on} onClick={() => onPick(on ? null : g)} style={{ "--delay": `${80 + i * 70}ms` } as React.CSSProperties}
              className={`arrive text-left rounded-[16px] border px-3.5 py-3 grid gap-0.5 transition-[color,background-color,border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(29,19,32,0.4)] motion-reduce:transition-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? "border-ink bg-ink text-paper" : "border-line bg-surface hover:border-ink-3"}`}>
              <span className="text-[14px] font-semibold">{GOAL_WORDS[g].label}</span>
              <span className={`text-[12px] leading-snug ${on ? "text-paper/80" : "text-ink-3"}`}>{GOAL_WORDS[g].line}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Said above the thread once the conversation is under way. */
export function GoalTag({ goal }: { goal: Goal }) {
  return <p className="justify-self-center rounded-full bg-sunk px-3 py-1 text-[12px] font-semibold text-ink-2">{GOAL_WORDS[goal].label}</p>;
}
