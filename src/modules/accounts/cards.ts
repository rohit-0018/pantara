// The two cards a person shows (client call 2026-10-19, items 12–17): the work card (name, role, headline, about: persons columns) and the
// social card (social_cards, 0046). Each social item says who may read it; the read is filtered on the server, so an item the viewer may not
// see never leaves it. Plain words throughout: the card is meant to be easy for someone who rarely uses software.

export const AUDIENCES = ["anyone", "members", "me"] as const;
export type Audience = (typeof AUDIENCES)[number];
export const AUDIENCE_LABEL: Record<Audience, string> = { anyone: "Anyone", members: "Pantara members", me: "Only me" };
/** New items are shown to signed-in members: wide enough to be useful, never public until the owner says so. */
export const DEFAULT_AUDIENCE: Audience = "members";

export const SOCIAL_ITEMS = [
  { key: "line", label: "In a line", hint: "One sentence about you away from work.", list: false, max: 160 },
  { key: "hobbies", label: "Outside work", hint: "Hobbies and what you enjoy. One per line.", list: true, max: 60 },
  { key: "causes", label: "Causes I care about", hint: "One per line.", list: true, max: 60 },
  { key: "charities", label: "Charities I support", hint: "One per line.", list: true, max: 80 },
  { key: "goals", label: "Sustainability goals", hint: "What you are working towards. One per line.", list: true, max: 120 },
  { key: "place", label: "Where I am", hint: "A city or a region is enough.", list: false, max: 120 },
] as const;
export type SocialKey = (typeof SOCIAL_ITEMS)[number]["key"];
export const SOCIAL_KEYS = SOCIAL_ITEMS.map((i) => i.key) as SocialKey[];
export const MAX_LIST = 12;

export type SocialCard = { line: string | null; hobbies: string[]; causes: string[]; charities: string[]; goals: string[]; place: string | null };

/** Who may read each item, with the default for any the owner never set. */
export function audiences(shown: unknown): Record<SocialKey, Audience> {
  const raw = (shown && typeof shown === "object" ? shown : {}) as Record<string, unknown>;
  return Object.fromEntries(SOCIAL_KEYS.map((k) => [k, (AUDIENCES as readonly string[]).includes(raw[k] as string) ? raw[k] : DEFAULT_AUDIENCE])) as Record<SocialKey, Audience>;
}

/** The items a viewer may read: the owner reads all; a member reads anyone + members; a signed-out visitor reads anyone. Empty items drop. */
export function readableItems(card: SocialCard, shown: unknown, viewer: "owner" | "member" | "guest"): Partial<SocialCard> {
  const a = audiences(shown);
  const out: Partial<SocialCard> = {};
  for (const k of SOCIAL_KEYS) {
    const v = card[k];
    if (v === null || (Array.isArray(v) && v.length === 0) || v === "") continue;
    if (viewer === "owner" || a[k] === "anyone" || (a[k] === "members" && viewer === "member")) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export const isEmptyCard = (c: SocialCard) => SOCIAL_KEYS.every((k) => { const v = c[k]; return v === null || v === "" || (Array.isArray(v) && v.length === 0); });

/** A list typed as lines or commas: trimmed, empty pieces dropped, a repeat (in any case) kept once. The act refuses more than MAX_LIST. */
export function listFrom(text: string | undefined | null): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const piece of (text ?? "").split(/[\n,]/)) {
    const t = piece.trim().replace(/\s+/g, " ");
    if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); }
  }
  return out;
}
