// One hold's road, compact at every width (2026-11-28, Money redrawn: six numbered dots on every row read as noise): the step it is on by
// name with the one after it, one bar per step under it (done green, the one it is on ink, held up red, to come grey), and who it waits on.
import type { HoldRow } from "../../queries";
import { stagesOf, type StepMark } from "./stage";
import { waitingOn } from "./waiting";

const DOT: Record<StepMark, { bg: string; fg: string; ring?: string }> = {
  done: { bg: "var(--color-verified-deep)", fg: "var(--color-surface)" },
  now: { bg: "var(--color-surface)", fg: "var(--color-ink)", ring: "var(--color-ink)" },
  stop: { bg: "var(--color-disputed)", fg: "var(--color-surface)" },
  next: { bg: "var(--color-sunk)", fg: "var(--color-ink-3)" },
};

/** `quiet`: the row says what it waits on itself (a release being confirmed), so the steps do not say it twice. */
export function Steps({ h, quiet = false }: { h: HoldRow; quiet?: boolean }) {
  const steps = stagesOf(h);
  const w = quiet ? null : waitingOn(h);
  const on = steps.find((s) => s.mark === "now" || s.mark === "stop");
  // a road walked to its end is one line, not six ticks on every settled row
  if (!on) return (
    <span className="justify-self-start inline-flex items-center gap-1.5 text-[12px] text-ink-2 mt-0.5">
      <span aria-hidden className="w-4 h-4 rounded-full grid place-items-center text-[9.5px] font-bold" style={{ background: DOT.done.bg, color: DOT.done.fg }}>✓</span>
      Every step done · {steps.at(-1)!.label.toLowerCase()}
    </span>
  );
  const n = steps.indexOf(on) + 1;
  return (
    <div className="grid gap-1.5 mt-1.5 max-w-[420px]">
      <span className={`text-[12px] leading-[1.25] ${on.mark === "stop" ? "text-disputed" : "text-ink"}`}><span className="text-ink-3">Step {n} of {steps.length} · </span><b>{on.label}</b>{steps[n] && <span className="text-ink-3"> · then {steps[n]!.label.toLowerCase()}</span>}</span>
      <ol aria-label="Where this payment stands" className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s) => (
          <li key={s.key} aria-current={s.mark === "now" || s.mark === "stop" ? "step" : undefined} title={s.label} className="h-[5px] rounded-full" style={{ background: s.mark === "done" ? DOT.done.bg : s.mark === "stop" ? DOT.stop.bg : s.mark === "now" ? "var(--color-ink)" : "var(--color-line)" }}>
            <span className="sr-only">{s.label}{s.mark === "done" ? " (done)" : s.mark === "next" ? " (to come)" : s.mark === "stop" ? " (held up)" : " (now)"}</span>
          </li>
        ))}
      </ol>
      {w && (
        <span className="justify-self-start inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
          style={w.mine ? { background: "var(--color-brand-soft)", color: "var(--color-brand-ink)" } : on?.mark === "stop" ? { background: "var(--color-disputed-room, var(--color-sunk))", color: "var(--color-disputed)" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
          {w.mine ? "Waiting on you:" : "Waiting on"} {w.text}
        </span>
      )}
    </div>
  );
}
