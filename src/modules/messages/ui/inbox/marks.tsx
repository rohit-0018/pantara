// The inbox's little marks, shared by the thread header, its menu and the conversation list.
const svg = "shrink-0" as const;

/** A bell, slashed when the room is muted. */
export function BellIcon({ muted, size = 17 }: { muted?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={svg}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />{muted && <path d="M3 3 21 21" />}</svg>;
}
/** An archive box. */
export function ArchiveIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={svg}><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" /><path d="M10 12h4" /></svg>;
}
/** A flag, for reporting. */
export function FlagIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={svg}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22V4" /></svg>;
}

/** The muted mark beside a name: the slashed bell with its meaning for a screen reader and the pointer. */
export function MutedMark({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <span title="Muted · no notifications from this room" className={className ?? "inline-flex text-ink-3"}>
      <BellIcon muted size={size} />
      <span className="sr-only">muted</span>
    </span>
  );
}
