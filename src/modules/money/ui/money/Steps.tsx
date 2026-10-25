// One hold's road as a row of steps: ticked behind it, the one it is on lit, the rest grey. Under it, who the step waits on.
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
    <div className="grid gap-1.5 mt-1">
      {/* a phone has no room for six labels in a row: the step it is on, by name, over one bar per step */}
      <div aria-hidden className="sm:hidden grid gap-1">
        <span className={`text-[12px] leading-[1.25] ${on.mark === "stop" ? "text-disputed" : "text-ink"}`}><span className="text-ink-3">Step {n} of {steps.length} · </span><b>{on.label}</b>{steps[n] && <span className="text-ink-3"> · then {steps[n]!.label.toLowerCase()}</span>}</span>
        <span className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s) => <span key={s.key} className="h-[5px] rounded-full" style={{ background: s.mark === "done" ? DOT.done.bg : s.mark === "stop" ? DOT.stop.bg : s.mark === "now" ? "var(--color-ink)" : "var(--color-line)" }} />)}
        </span>
      </div>
      <ol aria-label="Where this payment stands" className="hidden sm:flex flex-wrap items-center gap-x-1 gap-y-1.5">
        {steps.map((s, i) => {
          const d = DOT[s.mark];
          return (
            <li key={s.key} className="flex items-center gap-1" aria-current={s.mark === "now" || s.mark === "stop" ? "step" : undefined}>
              {i > 0 && <span aria-hidden className="w-3 h-px" style={{ background: s.mark === "next" ? "var(--color-line)" : "var(--color-verified-deep)" }} />}
              <span aria-hidden className="w-4 h-4 rounded-full grid place-items-center text-[9.5px] font-bold shrink-0"
                style={{ background: d.bg, color: d.fg, boxShadow: d.ring ? `inset 0 0 0 2px ${d.ring}` : undefined }}>
                {s.mark === "done" ? "✓" : s.mark === "stop" ? "!" : i + 1}
              </span>
              <span className={`text-[12px] leading-[1.2] whitespace-nowrap ${s.mark === "next" ? "text-ink-3" : s.mark === "done" ? "text-ink-2" : "font-semibold text-ink"}`}>
                {s.label}<span className="sr-only">{s.mark === "done" ? " (done)" : s.mark === "next" ? " (to come)" : s.mark === "stop" ? " (held up)" : " (now)"}</span>
              </span>
            </li>
          );
        })}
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
