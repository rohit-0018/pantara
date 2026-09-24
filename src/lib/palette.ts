import type { AssetKind, BrickState, DomainId } from "./types";

/* Colour with full coverage. Every domain owns a hue, so a brick, a venture wall,
   a market filter, a chart series and a leaderboard row all carry the same colour
   and a reader learns the system once. */

export interface Hue { solid: string; room: string; deep: string; name: string }

export const DOMAIN_HUE: Record<DomainId, Hue> = {
  PR: { solid: "#2f6fed", room: "#e4ecfd", deep: "#1a3f8f", name: "Azure" },
  SC: { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34", name: "Crimson" },
  FE: { solid: "#8b47e0", room: "#eee5fc", deep: "#542a8a", name: "Violet" },
  TK: { solid: "#f0a020", room: "#fdf0db", deep: "#8f5f13", name: "Amber" },
  IN: { solid: "#0fa8a0", room: "#dcf4f3", deep: "#09625e", name: "Teal" },
  LE: { solid: "#27408b", room: "#e2e7f3", deep: "#1a2b5c", name: "Navy" },
  RS: { solid: "#cc2ba8", room: "#fae1f4", deep: "#7d1a67", name: "Magenta" },
  DS: { solid: "#ff9159", room: "#ffece2", deep: "#a3522b", name: "Peach" },
  GR: { solid: "#7bc618", room: "#edf8dd", deep: "#4a760f", name: "Lime" },
  CM: { solid: "#5f7392", room: "#eaeef5", deep: "#3a475a", name: "Steel" },
  CP: { solid: "#c79a18", room: "#f8f0d9", deep: "#775c0e", name: "Gold" },
  IT: { solid: "#31b4ee", room: "#e0f3fd", deep: "#1c6b8f", name: "Sky" },
};

export const STATE_HUE: Record<BrickState, Hue & { label: string }> = {
  open:      { solid: "#5f7392", room: "#eaeef5", deep: "#3a475a", name: "Steel",     label: "Open" },
  held:      { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17", name: "Persimmon", label: "Held" },
  delivered: { solid: "#f0a020", room: "#fdf0db", deep: "#8f5f13", name: "Amber",     label: "Delivered" },
  verified:  { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40", name: "Confirm",   label: "Both ticked" },
  settled:   { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40", name: "Confirm",   label: "Settled" },
  disputed:  { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34", name: "Crimson",   label: "Disputed" },
  expired:   { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", name: "Mute",      label: "Expired" },
  returned:  { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472", name: "Mute",      label: "Returned" },
};

/* What each state means, in words a stranger has not been taught. */
export const STATE_MEANS: Record<BrickState, string> = {
  open: "Nobody has taken this yet",
  held: "Somebody is doing it now",
  delivered: "Done, waiting on the other party's tick",
  verified: "Both parties ticked it",
  settled: "Both ticked, and paid",
  disputed: "The two sides disagree. Money is frozen",
  expired: "The deadline passed and nobody took it",
  returned: "Handed back to the market",
};

export const BRAND = {
  solid: "#ff4d2e", soft: "#ffe9e3", deep: "#160c27", deep2: "#241640",
};

/** Surface identity: each of the seventeen places gets a hue and a mark. */
/* §AE1's Umber, named so `projects` can READ it rather than repeat it. */
const SURFACE_HUE_MAKE: Hue = { solid: "#8a5a2b", room: "#f4e8dc", deep: "#4f3117", name: "Umber" };

export const SURFACE_HUE: Record<string, Hue> = {
  market:     DOMAIN_HUE.PR,
  work:       { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17", name: "Persimmon" },
  record:     DOMAIN_HUE.IN,
  money:      DOMAIN_HUE.CP,
  inbox:      DOMAIN_HUE.FE,
  workroom:   DOMAIN_HUE.RS,
  consensus:  DOMAIN_HUE.LE,
  network:    DOMAIN_HUE.IT,
  race:       DOMAIN_HUE.TK,
  wire:       DOMAIN_HUE.SC,
  societies:  DOMAIN_HUE.GR,
  life:       DOMAIN_HUE.DS,
  analyst:    { solid: "#6d4bff", room: "#ebe6ff", deep: "#3d2a99", name: "Iris" },
  clerk:      DOMAIN_HUE.CM,
  trust:      { solid: "#e0402b", room: "#fde6e2", deep: "#8a2519", name: "Flare" },
  premium:    { solid: "#c79a18", room: "#f8f0d9", deep: "#775c0e", name: "Gold" },
  /* ⛔ ROUND THREE §S8 · ONBOARDING OWNED THE CONFIRM HUE, NAME AND ALL.
     `#12b76a` is `STATE_HUE.verified` exactly, and on this platform that colour
     means ONE thing: both parties ticked the work. A surface cannot own it —
     least of all the door you meet BEFORE you have delivered anything, where
     the green is a promise about a thing that has not happened. Two agents
     raised it independently and both were told it belonged to a shared pass,
     because the palette is shared.

     Heather: a muted mauve nothing else on the platform uses — clear of Violet
     (brighter, bluer), Magenta (hot), Iris (the Analyst's blue-violet) and
     Steel. It reads calm and unclaimed, which is what a door before membership
     is. The solid is chosen so `inkOn` clears the floor rather than landing in
     the mid-tone trap: white on it is 5.7:1, and the deep on the room is 8.7. */
  onboarding: { solid: "#8a5589", room: "#f2e8f2", deep: "#54325a", name: "Heather" },
  /* §AE1 · the workshop. Nothing else on the platform is brown, and the place
     where work is MADE should not be mistaken at a glance for the place where
     it is found (azure) or the place where it is done (persimmon). */
  make:       SURFACE_HUE_MAKE,
  /* §W · the two House places. Both take hues nothing else on the platform
     uses, because a House place should not be mistaken for a free one at a
     glance in the rail. */
  seo:        { solid: "#0e8f7a", room: "#d9f2ec", deep: "#075347", name: "Jade" },
  flows:      { solid: "#7a4bd0", room: "#ece3fb", deep: "#432878", name: "Amethyst" },
  /* ⛔ ROUND NINE §⑬ · A HOLD IS NOT A SURFACE, AND IT SHOULD NOT BORROW ONE.
     `hold-for-approval` claimed `trust`, whose Flare (#e0402b) is a hair from
     Crimson — so the step that stops a run before it acts in public was drawn in
     the dispute colour, thirty pixels under a pill already painted in Amber.
     Amber is the right hue and the product already agrees on what it means:
     `STATE_MEANS.delivered` is "done, waiting on the other party's tick", which
     is exactly what a hold is. It is read from the state table rather than typed
     again, so the two can never drift. */
  hold:       STATE_HUE.delivered,
  /* ⛔ ROUND 30 · M4 · `projects` HAD NO KEY HERE AND IT CRASHED THE PHONE.
     *It was appended to `SURFACES` as the twenty-first surface and nobody added
     a hue. Eleven of the twelve call sites indexing this map carry their own
     `?? SURFACE_HUE.something` — eleven people knew a lookup could miss — and
     the twelfth, `MobileNav.tsx:70`, did not. Below 900px the rail is hidden,
     so the sheet is the ONLY way to reach any tab: opening it threw on every
     route, signed in or out.*
     ⚑ **AND IT TAKES `make`'s UMBER RATHER THAN A HUE OF ITS OWN, READ FROM IT
     AND NOT TYPED AGAIN.** *`/projects` is not a place beside Pantara Studio,
     it is the Studio's own list — `make`'s blurb says so in its own words:
     "open something already running: the bench, your projects…".* **Two tiles
     in one hue because they are one room is the same ruling as
     `welcome = home` and `hold = STATE_HUE.delivered`.** */
  projects:   SURFACE_HUE_MAKE,
};

export const hueOf = (d: DomainId) => DOMAIN_HUE[d];

/* ─── ROUND 30 · M4 · THE LOOKUP THAT CANNOT MISS ───────────────────────────
   ⛔ **THE GUARD BELONGED IN THE LOOKUP, NOT IN TWELVE CALL SITES.** *Round
   twenty-six found the same shape in a default parameter: something optional
   that everybody remembered to handle until one person did not.* **A surface
   hue is never `undefined` from here, and a slug with no key of its own is a
   finding for `npm run phone` rather than a thrown page.**
   ⚑ *The default is the index's own Persimmon — the brand — because a surface
   with no colour of its own belongs to no field, which is exactly what `home`
   means and why it was given the brand in round three.* */
export const surfaceHue = (slug: string | null | undefined): Hue =>
  (slug ? SURFACE_HUE[slug] : undefined) ?? SURFACE_HUE.home;

/* ⛔ WHICH INK A GROUND CAN CARRY, ANSWERED BY MEASUREMENT AND STATED ONCE.
   The twelve field hues and the surface hues run from Growth's #7bc618 to
   Legal's #27408b — a ladder of lightnesses that no single ink crosses. White
   clears 4.5:1 on the dark half and measures 2.11:1 on the pale half; the
   product's ink does the reverse. Persimmon is the sharpest case: the rail's
   ACTIVE tile and the front door's headline both sat on it at 3.31:1 and 2.11:1,
   in different files, each fixed by hand and each about to drift.

   So it is one function, and it uses the WCAG relative-luminance formula — the
   same arithmetic `scripts/contrast.mjs` uses to check the page afterwards, so
   the code and the lens cannot disagree about what is legible.

   Ink first, because the product's ink is the default everywhere else and a
   ground that can carry it should. */
export function inkOn(bg: string): string {
  const m = bg.match(/#?([0-9a-fA-F]{6})/);
  if (!m) return "#fff";
  const n = parseInt(m[1], 16);
  const ch = (x: number) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
  const INK = 0.00773;                                   /* #1b1420 */
  return (Math.max(L, INK) + 0.05) / (Math.min(L, INK) + 0.05) >= 4.5 ? "var(--color-ink)" : "#fff";
}

/* ⛔ ROUND THREE · `/` AND `/welcome` HAD NO KEY HERE, so both fell through to
   the brand and the rail's active tile put white on Persimmon at 3.31:1. The
   index belongs to no field — that is the point of it — so the brand IS its
   colour, and `inkOn` decides what can be written on it rather than a reflex. */
SURFACE_HUE.home = { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17", name: "Persimmon" };
SURFACE_HUE.welcome = SURFACE_HUE.home;

/* ⛔ ASSET KINDS ARE NOT A HUE QUESTION, AND ROUND NINE FOUND THEM TREATED AS
   ONE. `/money` painted cash with Confirm green — the colour SYSTEM-9 §② says
   means one thing, both parties ticked — and gave the other seven kinds six
   DOMAIN hues, so the FE violet marked the job "Cut bundle by 140kB" and the
   equity bar in the same screenful. A hue is never spent on decoration.

   What actually separates these eight is how close each one is to being money,
   so that is what the scale encodes: one ink ramp, cash at full ink and a
   guarantee at the palest end. It orders, it borrows nothing, and the order is
   the point — a bar of it reads as "how liquid is what I was paid in". */
export const ASSET_TONE: Record<AssetKind, string> = {
  cash:            "#1b1420",
  equity:          "#3d3446",
  token:           "#55495e",
  convertible:     "#6d6277",
  "revenue-share": "#877f8f",
  introduction:    "#a09aa7",
  "shelf-space":   "#b9b4bf",
  guarantee:       "#d2ced7",
};
