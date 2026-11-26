import { ringWords, type ContextMeter } from "../context";

/** How full the model's context is (client call 2026-11-24, E5): a small ring beside the composer; its one line is the title and the label. */
export function ContextRing({ meter }: { meter: ContextMeter }) {
  const { percent, line } = ringWords(meter);
  const R = 8, C = 2 * Math.PI * R;
  return (
    <span role="img" aria-label={line} title={line} tabIndex={0} className="shrink-0 size-9 grid place-items-center rounded-full text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
      <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" className="-rotate-90">
        <circle cx="12" cy="12" r={R} fill="none" stroke="var(--color-line)" strokeWidth="3" />
        <circle cx="12" cy="12" r={R} fill="none" stroke={percent >= 80 ? "var(--color-disputed-deep)" : "var(--color-brand)"} strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - percent / 100)} className="transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none" />
      </svg>
    </span>
  );
}
