// New features stay built, wired and tested but out of sight until they are switched on here (Rohit 2026-12-09: "fix what we already have,
// hide what's new"). A hidden page is not found, a hidden tool is not offered, and no place, link or button points at it. To show one, add
// it to ON in a reviewed PR. A hidden place (Contacts) has its one switch in ui/nav-places HIDDEN_PLACES, which the browser can read too.
export const FEATURES = ["google", "telegram", "x", "whatsapp", "first_party"] as const;
export type Feature = (typeof FEATURES)[number];
const ON: ReadonlySet<Feature> = new Set<Feature>([]);

export const shown = (f: Feature): boolean => ON.has(f);
