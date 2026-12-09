// Small marks Contacts draws everywhere (design/42): a channel's glyph and a person's face. Channel glyphs are plain shapes of our own, not
// the platforms' logos.
import type { EventChannel } from "../schema";
import { CHANNEL_NAME } from "../schema";

const G: Record<EventChannel, React.ReactNode> = {
  x: <path d="M5 5l14 14M19 5L5 19" />,
  telegram: <path d="M21 4 3 11l6 2 2 6 3-4 5 4z M9 13l8-6" />,
  whatsapp: <><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z" /></>,
  linkedin: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10v6M8 7.5v.01M12 16v-6m0 3a2.5 2.5 0 0 1 5 0v3" /></>,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.8" /><path d="M17 7v.01" /></>,
  substack: <path d="M5 4h14M5 8h14M5 12h14v8l-7-4-7 4z" />,
  email: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  phone: <path d="M6 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5.5a2 2 0 0 1 2-2z" />,
  granola: <><path d="M6 3h9l3 3v15H6z" /><path d="M9 10h6M9 14h6M9 18h3" /></>,
  web: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" /></>,
  meeting: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  pantara: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /></>,
};

export function ChannelMark({ channel, size = 26, title }: { channel: EventChannel | "plaid"; size?: number; title?: boolean }) {
  const g = channel === "plaid" ? <><rect x="4" y="6" width="16" height="12" rx="2.5" /><path d="M4 10h16M8 15h3" /></> : G[channel];
  return (
    <span className="crm-chan" style={{ width: size, height: size }} title={title ? CHANNEL_NAME[channel] : undefined}>
      <svg aria-hidden width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{g}</svg>
      {title && <span className="sr-only">{CHANNEL_NAME[channel]}</span>}
    </span>
  );
}

// six soft grounds that hold ink at 4.5:1 in both themes; a person keeps theirs, picked from their name
const FACES = ["#ffc9b8", "#ffe1a1", "#c9e7b6", "#bfe3f2", "#d9cdf6", "#f5c4dc"];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";

export function Face({ name, size = 40 }: { name: string; size?: number }) {
  return <span aria-hidden className="crm-face" style={{ width: size, height: size, fontSize: size * 0.36, "--face": FACES[hash(name) % FACES.length] } as React.CSSProperties}>{initials(name)}</span>;
}

/** "3 days ago", "today", "just now": a short distance for a list row. */
export function ago(at: Date | string | null | undefined, now = Date.now()): string {
  if (!at) return "never";
  const s = Math.max(0, (now - new Date(at).getTime()) / 1000);
  if (s < 90) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86_400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86_400);
  return d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : d < 365 ? `${Math.round(d / 30)} mo ago` : `${Math.round(d / 365)} y ago`;
}
