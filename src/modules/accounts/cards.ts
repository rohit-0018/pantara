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

// ── Pantara Life (Checklist 82-83, design/58): the social card's questions and lines ──

/** What someone may be looking for: pick any. */
export const LOOKING = [
  { key: "cofounder", label: "A co-founder" }, { key: "mentor", label: "A mentor" }, { key: "mentee", label: "Someone to mentor" }, { key: "investors", label: "Investors" },
  { key: "invest", label: "To invest" }, { key: "collaborators", label: "Collaborators" }, { key: "near", label: "People in my field or city" }, { key: "intro", label: "An introduction to someone specific" },
] as const;
export type LookingKey = (typeof LOOKING)[number]["key"];
export const PACE = { steady: "Steady", fast: "Fast" } as const;
export const RISK = { low: "Careful with risk", some: "Some risk is fine", high: "Happy with big bets" } as const;
export const SETTING = { in_person: "In person", remote: "Remote", either: "Either" } as const;
export const WORK_ROLES = { building: "Building", selling: "Selling", running: "Running", funding: "Funding" } as const;

/** The six questions asked the first time someone opens Pantara Life, never at sign-up; each can be skipped. */
export const LIFE_QUESTIONS = [
  { key: "looking", ask: "What are you looking for?", hint: "Pick any." },
  { key: "building", ask: "What are you building, or want to build?", hint: "One line is enough." },
  { key: "offer", ask: "What can you offer?", hint: "Skills, experience, time, money or introductions. For example: \"Opened two cafés; happy to mentor first-time owners.\"" },
  { key: "commit", ask: "How much can you commit?", hint: "Hours a week, full-time from a date, money you could put in, and whether you would move." },
  { key: "style", ask: "How do you like to work?", hint: "Quick picks." },
  { key: "outside", ask: "What are you into outside work?", hint: "Interests, causes, sports and places: things to talk about." },
] as const;
export type LifeQuestion = (typeof LIFE_QUESTIONS)[number]["key"];
export const LIFE_KEYS = LIFE_QUESTIONS.map((q) => q.key) as LifeQuestion[];

/** The card's lines, each with its own who-sees-it setting. Past investments start at "Only me": they show only if the person chooses. */
export const LIFE_LINES = [
  { key: "line", label: "In a line" }, { key: "cofounding", label: "Open to co-founding" }, { key: "looking", label: "Looking for" }, { key: "building", label: "Building" },
  { key: "offer", label: "Can offer" }, { key: "commit", label: "Can commit" }, { key: "style", label: "How they like to work" }, { key: "hobbies", label: "Interests" },
  { key: "causes", label: "Causes" }, { key: "sports", label: "Sports" }, { key: "places", label: "Places" }, { key: "investments", label: "Past investments" },
] as const;
export type LifeLine = (typeof LIFE_LINES)[number]["key"];
export const LIFE_LINE_KEYS = LIFE_LINES.map((l) => l.key) as LifeLine[];
const LIFE_DEFAULT: Partial<Record<LifeLine, Audience>> = { investments: "me" };

export type Investment = { name: string; year: number | null; note: string | null };
export type LifeCard = {
  line: string | null; lookingFor: LookingKey[]; introTo: string | null; building: string | null; joinSomething: boolean; offer: string | null;
  commit: { hours: number | null; from: string | null; money: { minor: string; currency: string } | null; wouldMove: boolean | null };
  style: { pace: keyof typeof PACE | null; risk: keyof typeof RISK | null; setting: keyof typeof SETTING | null; roles: (keyof typeof WORK_ROLES)[] };
  hobbies: string[]; causes: string[]; sports: string[]; places: string[]; cofounding: boolean; investments: Investment[];
};

/** Who may read each line of the Life card, with the default for any never set. */
export function lifeAudiences(shown: unknown): Record<LifeLine, Audience> {
  const raw = (shown && typeof shown === "object" ? shown : {}) as Record<string, unknown>;
  return Object.fromEntries(LIFE_LINE_KEYS.map((k) => [k, (AUDIENCES as readonly string[]).includes(raw[k] as string) ? raw[k] : LIFE_DEFAULT[k] ?? DEFAULT_AUDIENCE])) as Record<LifeLine, Audience>;
}

const filledLine = (c: LifeCard, k: LifeLine): boolean => {
  switch (k) {
    case "line": return !!c.line; case "cofounding": return c.cofounding; case "looking": return c.lookingFor.length > 0 || !!c.introTo;
    case "building": return !!c.building || c.joinSomething; case "offer": return !!c.offer;
    case "commit": return c.commit.hours !== null || !!c.commit.from || !!c.commit.money || c.commit.wouldMove !== null;
    case "style": return !!(c.style.pace || c.style.risk || c.style.setting || c.style.roles.length);
    case "investments": return c.investments.length > 0;
    default: return c[k].length > 0;
  }
};

/** The lines a viewer may read, filled ones only: the owner reads all; a member reads "anyone" and "members"; a visitor "anyone". */
export function readableLife(card: LifeCard, shown: unknown, viewer: "owner" | "member" | "guest"): LifeLine[] {
  const a = lifeAudiences(shown);
  return LIFE_LINE_KEYS.filter((k) => filledLine(card, k) && (viewer === "owner" || a[k] === "anyone" || (a[k] === "members" && viewer === "member")));
}
export const isEmptyLife = (c: LifeCard) => LIFE_LINE_KEYS.every((k) => !filledLine(c, k));

/** Pantara AI's first draft of the card's line, written from the answers and the links the person added (X, Instagram, a site). Rules,
 *  not a guess: every word comes from what they said. At most 160 characters, the line's own limit. */
export function draftLine(c: LifeCard, links: { kind: string }[] = []): string | null {
  const looking = c.lookingFor.map((k) => LOOKING.find((l) => l.key === k)!.label.replace(/^(A|An) /, (m) => m.toLowerCase()));
  const parts: string[] = [];
  if (c.building) parts.push(`Building ${c.building.replace(/^(i am |i'm )?building /i, "").replace(/\.$/, "")}`);
  else if (c.joinSomething) parts.push("Looking to join something");
  if (looking.length) parts.push(`looking for ${looking.slice(0, 3).join(", ").toLowerCase()}`);
  if (c.cofounding && !c.lookingFor.includes("cofounder")) parts.push("open to co-founding");
  if (c.style.roles.length) parts.push(`likes ${c.style.roles.map((r) => WORK_ROLES[r].toLowerCase()).join(" and ")}`);
  const where = links.map((l) => ({ x: "X", twitter: "X", instagram: "Instagram", website: "my site", site: "my site" } as Record<string, string>)[l.kind.toLowerCase()]).filter(Boolean);
  if (where.length) parts.push(`more on ${[...new Set(where)].join(" and ")}`);
  if (!parts.length) return null;
  let s = parts.join("; ");
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return (s.length > 159 ? `${s.slice(0, 156).replace(/[ ,;]+\S*$/, "")}...` : `${s}.`).slice(0, 160);
}
