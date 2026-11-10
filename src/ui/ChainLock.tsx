// A capital brick that is locked until the investor check (client call 2026-11-07, 25:26: "lock button like chains"): a padlock on a short
// chain, the shackle tugging and the links swaying; still under reduced motion. Gold, the Capital hue.
export function ChainLock({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 24" width={size * (40 / 24)} height={size} className={`chain-lock ${className}`} style={{ display: "inline-block", flex: "0 0 auto" }}>
      <g className="chain-links" fill="none" stroke="var(--color-gold-deep)" strokeWidth="2.2">
        <rect x="1" y="9" width="9" height="6" rx="3" />
        <rect x="7.5" y="9" width="9" height="6" rx="3" />
      </g>
      <g className="chain-pad">
        <path className="chain-shackle" d="M22 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="var(--color-gold-deep)" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="19" y="10.5" width="16" height="12" rx="3.5" fill="var(--color-gold)" />
        <circle cx="27" cy="15.6" r="1.7" fill="var(--color-gold-deep)" />
        <rect x="26.3" y="16.2" width="1.4" height="3.4" rx="0.7" fill="var(--color-gold-deep)" />
      </g>
    </svg>
  );
}
