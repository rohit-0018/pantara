// The done mark on My Work (client call 2026-11-26, 31:40: "the one that got done, nice little done animation here"): a green disc with a
// ring and a tick that draw themselves once (work-motion.css). It sits beside what it marks, a card's corner or a lane's count, and takes
// no row of its own (32:18: "can we have it maybe next to it to not occupy space"). Said once to a screen reader by what it sits beside.
import "./work-motion.css";

export function DoneTick({ size = 16, delay = 0, className }: { size?: number; /** ms before it draws, to follow a card's entrance */ delay?: number; className?: string }) {
  return (
    <svg aria-hidden data-done width={size} height={size} viewBox="0 0 24 24" className={`work-done ${className ?? ""}`} style={{ "--done-delay": `${delay}ms` } as React.CSSProperties}>
      <circle className="work-done-disc" cx="12" cy="12" r="9" />
      <circle className="work-done-ring" cx="12" cy="12" r="11" pathLength={1} transform="rotate(-90 12 12)" />
      <path className="work-done-tick" d="m8.2 12.3 2.6 2.6 5-5.4" pathLength={1} />
    </svg>
  );
}
