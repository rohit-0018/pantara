// Waiting on Pantara AI, drawn in the middle of the empty space it would leave (client call 2026-11-26, 17:24 to 17:32: "Can we have an
// animation? This is quite empty. Then we have something in the middle here with bold text loading"; 26:17: "I don't want to be stuck in a
// loading screen where everything is whited out"): the mark thinking inside a slowly turning ring and one bold line saying what it does.
// One line only, never a second one repeating it. Reduced motion: the ring and the mark stand still, the line stays.
import { MarkThinking } from "@/ui/Mark";

const SIZES = { md: { ring: 88, mark: 44, r: 41, stroke: 3, arc: 52 }, lg: { ring: 120, mark: 64, r: 56, stroke: 3, arc: 70 } } as const;

export function WaitStage({ line, sr, task, size = "md", children, className = "" }: {
  /** the bold line: what is being done */ line: React.ReactNode; /** said to a screen reader instead, when the line itself keeps changing */ sr?: string;
  /** a task (an edit, a piece): the mark's cells fill in turn rather than think */ task?: boolean; size?: keyof typeof SIZES;
  /** under the line, e.g. how far a piece is */ children?: React.ReactNode; className?: string;
}) {
  const s = SIZES[size], c = 2 * Math.PI * s.r;
  return (
    <div role="status" className={`wait-stage grid place-items-center content-center gap-4 text-center ${className}`}>
      {sr && <span className="sr-only">{sr}</span>}
      <span aria-hidden className="relative grid place-items-center" style={{ width: s.ring, height: s.ring }}>
        <svg viewBox={`0 0 ${s.ring} ${s.ring}`} className="absolute inset-0 size-full motion-safe:animate-[spin_2.4s_linear_infinite]">
          <circle cx={s.ring / 2} cy={s.ring / 2} r={s.r} fill="none" stroke="var(--color-line)" strokeWidth={s.stroke} />
          <circle cx={s.ring / 2} cy={s.ring / 2} r={s.r} fill="none" stroke="var(--color-brand)" strokeWidth={s.stroke} strokeLinecap="round" strokeDasharray={`${s.arc} ${Math.round(c - s.arc)}`} />
        </svg>
        <MarkThinking size={s.mark} task={task} />
      </span>
      <b aria-hidden={sr ? true : undefined} className="max-w-[320px] text-[15px] font-bold leading-snug text-ink [text-wrap:balance]">{line}</b>
      {children}
    </div>
  );
}
