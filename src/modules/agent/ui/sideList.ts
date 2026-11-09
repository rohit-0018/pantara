export const SECTION_COOKIE = "studio.groups"; // a new name with the flat sidebar (2026-11-02): folds kept from the old card sections do not carry over
/** Where the Studio was last: `c:<conversation>` or `p:<project>`; /studio with nothing named opens it again (design/29 §Coming back). */
export const LAST_COOKIE = "studio.last";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseLast(raw?: string): { kind: "c" | "p"; id: string } | null {
  const m = /^(c|p):(.+)$/.exec(raw ?? "");
  return m && UUID.test(m[2]!) ? { kind: m[1] as "c" | "p", id: m[2]! } : null;
}
const SECTION_DEFAULTS: Record<string, boolean> = { pinned: true, projects: true, work: true, conversations: true, plans: false };

/** The saved open/closed state of the sidebar sections; anything unreadable or unknown falls back to the defaults. */
export function parseSections(raw?: string): Record<string, boolean> {
  const out = { ...SECTION_DEFAULTS };
  try { const k: Record<string, unknown> = JSON.parse(raw ?? "{}"); for (const id in out) { const v = k[id]; if (typeof v === "boolean") out[id] = v; } } catch { /* a bad cookie */ }
  return out;
}

export const AGES = ["Today", "Yesterday", "Previous 7 days", "Older"] as const;
/** Which recency heading a conversation sits under, by calendar day in the member's timezone. */
export function ageOf(at: Date, now: Date, timeZone: string): (typeof AGES)[number] {
  const day = (d: Date) => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d));
  const n = Math.round((day(now) - day(at)) / 86_400_000);
  return n <= 0 ? "Today" : n === 1 ? "Yesterday" : n <= 7 ? "Previous 7 days" : "Older";
}
