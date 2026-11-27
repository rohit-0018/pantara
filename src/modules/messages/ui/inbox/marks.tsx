// The inbox's little marks, shared by the list's head, the thread's head, its menu, the composer and the conversation list.
const svg = "shrink-0" as const;
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The round icon button of the inbox's heads (the messenger's header buttons): quiet until hovered, then the brand's tint. */
export const iconBtn = "grid place-items-center size-10 shrink-0 rounded-full text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink transition-colors duration-150 cursor-pointer";

/** A bell, slashed when the room is muted. */
export function BellIcon({ muted, size = 17 }: { muted?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />{muted && <path d="M3 3 21 21" />}</svg>;
}
/** An archive box. */
export function ArchiveIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" /><path d="M10 12h4" /></svg>;
}
/** A flag, for reporting. */
export function FlagIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22V4" /></svg>;
}
/** Back to the list, on a phone that shows the thread alone. */
export function BackIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><path d="M19 12H5M11 18l-6-6 6-6" /></svg>;
}
/** A new message: a pen over a page. */
export function ComposeIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /><path d="M17.6 3.4a2 2 0 0 1 2.9 2.9L12 14.8l-3.9 1 1-3.9z" /></svg>;
}
/** Who may reach you, the inbox's setting. */
export function GearIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
}
/** A call: the handset. */
export function CallIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>;
}
/** Cutting a job from what was said: the scissors. */
export function CutIcon({ size = 17 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" {...stroke} aria-hidden className={svg}><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></svg>;
}
/** The view menu's opener. */
export function ChevronDown() {
  return <svg width="14" height="14" viewBox="0 0 24 24" {...stroke} strokeWidth={2.2} aria-hidden className={svg}><path d="m6 9 6 6 6-6" /></svg>;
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
