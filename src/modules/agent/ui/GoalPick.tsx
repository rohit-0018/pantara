"use client";
// The choice before a new conversation's first words: Start a business, Run and grow, or Something else (Checklist 24; client call
// 2026-11-03 had a fourth, "Both", which older conversations still carry and show). It is sent with the first message and kept on the
// conversation, so the brief and the cut start from the right place; it can be left unpicked.
import type { Goal } from "../schema";

export const GOAL_WORDS: Record<Goal, { label: string; line: string }> = {
  found: { label: "Start a business", line: "From nothing to launch" },
  scale: { label: "Run and grow", line: "Grow what already runs" },
  both: { label: "Start and grow", line: "Start it, then grow it" },
};
/** The two goals offered; "Something else" is the third (Checklist 24). */
export const PICKED: Goal[] = ["found", "scale"];

/** "Something else" (client call 2026-11-07): no stored goal, its words go with the first message (`withContext`). */
export const OTHER = { label: "Something else", line: "Say it in a line" };

/** The first message with the member's own context after it, so the model reads both and the conversation's title stays their words. */
export const withContext = (message: string, context: string | null) => (context?.trim() ? `${message.slice(0, 3680)}\n\nWhat I am doing: ${context.trim().slice(0, 280)}` : message);

export function GoalPick({ goal, onPick, disabled, other = null, onOther, aside }: { goal: Goal | null; onPick: (g: Goal | null) => void; disabled?: boolean; /** null: not picked */ other?: string | null; onOther?: (v: string | null) => void;
  /** something hung beside the row, its classes placing it, the four choices keeping the row's whole width (the Studio's Templates button,
   *  user 2026-11-27; put back 2026-12-01 after it had become a fifth column: "templates used to hang on the right side") */ aside?: React.ReactNode }) {
  const tile = (on: boolean) => `arrive text-left rounded-[15px] border px-3 py-2.5 grid gap-0.5 content-start transition-[color,background-color,border-color,transform,box-shadow] duration-200 motion-reduce:transition-none disabled:opacity-50 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? "border-ink bg-ink text-paper shadow-[inset_0_2px_7px_rgba(0,0,0,0.5),inset_0_-2px_0_var(--color-brand)]" : "border-transparent bg-surface/60 hover:bg-surface hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_22px_-14px_rgba(29,19,32,0.45)]"}`;
  const sub = (on: boolean) => `text-[12px] leading-snug ${on ? "text-paper/80" : "text-ink-3"}`;
  const elseOn = other !== null;
  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="sr-only">First, what are you doing?</legend>{/* said to a screen reader; on screen the three choices speak for themselves (user 2026-11-24: shorter Studio) */}
      <div className="relative grid gap-2">
      <div className={`grid grid-cols-1 gap-1.5 rounded-[22px] bg-sunk p-1.5 shadow-[inset_0_1px_3px_rgba(29,19,32,0.14)] min-w-0 ${onOther ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {PICKED.map((g, i) => {
          const on = goal === g;
          return (
            <button key={g} type="button" aria-pressed={on} onClick={() => { onOther?.(null); onPick(on ? null : g); }} style={{ "--delay": `${80 + i * 70}ms` } as React.CSSProperties} className={tile(on)}>
              <span className="text-[13.5px] font-semibold">{GOAL_WORDS[g].label}</span>
              <span className={sub(on)}>{GOAL_WORDS[g].line}</span>
            </button>
          );
        })}
        {onOther && (
          <button type="button" aria-pressed={elseOn} aria-controls={elseOn ? "goal-else" : undefined} onClick={() => { onPick(null); onOther(elseOn ? null : ""); }} style={{ "--delay": "220ms" } as React.CSSProperties} className={tile(elseOn)}>
            <span className="text-[13.5px] font-semibold">{OTHER.label}</span>
            <span className={sub(elseOn)}>{OTHER.line}</span>
          </button>
        )}
      </div>
      {aside}
      </div>
      {onOther && elseOn && (
        <label className="arrive grid gap-1" style={{ "--delay": "0ms" } as React.CSSProperties}>
          <span className="sr-only">What are you doing?</span>
          <input id="goal-else" autoFocus value={other} onChange={(e) => onOther(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); document.getElementById("studio-box")?.focus(); } }} maxLength={280} placeholder="e.g. a charity event, a side project, a research study"
            className="w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-3 focus:border-ink outline-none" />
        </label>
      )}
    </fieldset>
  );
}

/** Said above the thread once the conversation is under way. */
export function GoalTag({ goal }: { goal: Goal }) {
  return <p className="justify-self-center rounded-full bg-sunk px-3 py-1 text-[12px] font-semibold text-ink-2">{GOAL_WORDS[goal].label}</p>;
}
