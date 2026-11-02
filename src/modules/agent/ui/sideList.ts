export const SECTION_COOKIE = "studio.sections";
const SECTION_DEFAULTS: Record<string, boolean> = { conversations: true, plans: false, projects: true, work: true };

/** The saved open/closed state of the sidebar sections; anything unreadable or unknown falls back to the defaults. */
export function parseSections(raw?: string): Record<string, boolean> {
  const out = { ...SECTION_DEFAULTS };
  try { const k: Record<string, unknown> = JSON.parse(raw ?? "{}"); for (const id in out) { const v = k[id]; if (typeof v === "boolean") out[id] = v; } } catch { /* a bad cookie */ }
  return out;
}

/** Pinned rows first, the latest pin on top; the rest keep their order. */
export function pinnedFirst<T extends { id: string }>(items: T[], pinned: string[]): T[] {
  const at = (id: string) => pinned.indexOf(id);
  return [...items.filter((i) => at(i.id) >= 0).sort((a, b) => at(a.id) - at(b.id)), ...items.filter((i) => at(i.id) < 0)];
}
