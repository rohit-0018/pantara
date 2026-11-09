// The mark (legacy/src/components/Mark.tsx MarkGrid): four rounded squares on ink-violet, one persimmon (asked), one green (both
// ticked), two empty: work placed on a grid, some of it done. Drawn still; hovering the rail's mark plays the loop in CSS (.mark-loop).
export function Mark({ size = 32, className }: { size?: number; className?: string }) {
  const pad = size * 0.22, gap = size * 0.055, cell = (size - pad * 2 - gap) / 2, r = cell * 0.3;
  const at = (i: number) => ({ x: pad + (i % 2) * (cell + gap), y: pad + Math.floor(i / 2) * (cell + gap), width: cell, height: cell, rx: r });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className={className} style={{ display: "block", flex: "0 0 auto" }}>
      <rect width={size} height={size} rx={size * 0.31} fill="var(--color-brand-deep)" />
      <rect {...at(0)} fill="var(--color-brand)" className="mark-a" />
      <rect {...at(1)} fill="#fff" opacity={0.24} className="mark-b" />
      <rect {...at(2)} fill="#fff" opacity={0.24} className="mark-c" />
      <rect {...at(3)} fill="var(--color-verified)" className="mark-d" />
    </svg>
  );
}

/** The Studio's thinking state (client call 2026-11-07): the rail's hover loop on repeat, colour and opacity only so it stays crisp, centred on one label line. */
export function MarkThinking({ size = 28, children, className = "" }: { size?: number; children?: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark size={size} className="mark-think" />
      {children && <span className="text-[14px] font-semibold text-ink" style={{ lineHeight: `${size}px` }}>{children}</span>}
    </span>
  );
}
