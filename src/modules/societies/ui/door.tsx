// A room's door in words and as a mark: how far the leaf stands open says how hard the door is (open wide, a bar, a vote, an
// invitation barely ajar). Static: the prototype swung it on scroll, which needs motion this app does not ship.
export const DOOR_WORD: Record<string, string> = { open: "open to all", score_min: "score bar", field: "a field on the record", invite: "invitation", vote: "members vote" };
const OPEN: Record<string, number> = { open: 0.14, score_min: 0.4, field: 0.4, vote: 0.6, invite: 0.86 };

export const doorWord = (kind: string) => DOOR_WORD[kind] ?? kind;
export function doorSpec(kind: string, params: unknown): string {
  const p = (params ?? {}) as { min?: number; threshold?: number };
  if (kind === "score_min") return ` ≥ ${p.min}`;
  if (kind === "vote") return ` (${p.threshold} votes)`;
  return "";
}

export function DoorMark({ kind, ink }: { kind: string; ink: string }) {
  const open = OPEN[kind] ?? 0.5;
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden style={{ overflow: "visible", flex: "none" }}>
      <path d="M1.6 13.4V2.2A0.9 0.9 0 0 1 2.7 1.3l7.6 1.1v10.9Z" fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M10.3 2.4 13.4 1v13l-3.1-1.2Z" fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" style={{ transform: `scaleX(${open})`, transformBox: "fill-box", transformOrigin: "left center" }} />
    </svg>
  );
}

/** A company's mark: its initials on white, ringed in the room's colour. Pantara has no pictures, so a name stands in for a face. */
export function Seat({ name, ring, ink, size = 34, className }: { name: string; ring: string; ink: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  return <span title={name} className={`grid place-items-center rounded-[9px] font-bold shrink-0 ${className ?? ""}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: "#fff", color: ink, outline: `2px solid ${ring}` }}>{initials}</span>;
}
