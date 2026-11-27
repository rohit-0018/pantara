// The pictures a job's card can wear on the Market (hamilton/uiexperiment, 2026-11-16; reworked 2026-11-27, user: Particles, Terrain,
// Sparks, Code, Avenue, Studio and Tools out, six moving and three photos in): twelve moving pictures drawn live in a colour of their own
// (six React Bits backgrounds, six of our own in ui/fx/CardShaders), six looping videos and six photos (files in public/card-bg, sources
// in CREDITS.md beside this file). The number is what jobs.card_bg stores (1 to 40 since 0096); no number is the default: the field's
// own colours as a still gradient, in one of six designs (DEFAULT_DESIGNS, picked by the job's code). Eight flat designs (25 to 32)
// are the Standard set; the rest are Premium (CARD_BG_TIERS). Each template's solid and
// deep are its ground: for a shader its own colour, for a video or photo the colour at the foot of the picture, so the card's lower
// half fades from the picture into a matching plain colour under the title; for a flat design solid is the card's one colour and deep
// the darker tone in its drawing.

type Common = { id: number; name: string; solid: string; deep: string; /** 960×768 still: what a card shows first, the picker's swatch, the thumbnails; a flat design's drawing (SVG, 1000×800) */ sm: string };
export type ShaderLook = "Silk" | "Threads" | "Lightfall" | "GhostFibers" | "FloatingLines" | "LiquidChrome" | "Aurora" | "Pearl" | "Opal" | "Tide" | "Drape" | "Glass";
export type CardBg =
  | (Common & { kind: "flat" })
  | (Common & { kind: "shader"; look: ShaderLook })
  | (Common & { kind: "video"; src: string; poster: string })
  | (Common & { kind: "photo"; src: string });

const at = (file: string) => `/card-bg/${file}`;
// the stills are fetched as they are (a CSS background, no optimiser), cached a day: bump this when they are redrawn, so a browser holding
// the last ones fetches the new (2: 960×768, were 480×384)
const STILLS = 2;
const still = (f: string) => `${at(`${f}-sm.jpg`)}?v=${STILLS}`;
const shader = (id: number, name: string, look: ShaderLook, solid: string, deep: string): CardBg => ({ id, name, kind: "shader", look, solid, deep, sm: still(name.toLowerCase()) });
const video = (id: number, name: string, solid: string, deep: string): CardBg => { const f = name.toLowerCase(); return { id, name, kind: "video", src: at(`${f}.mp4`), poster: at(`${f}.jpg`), solid, deep, sm: still(f) }; };
const photo = (id: number, name: string, solid: string, deep: string): CardBg => { const f = name.toLowerCase(); return { id, name, kind: "photo", src: at(`${f}.jpg`), solid, deep, sm: still(f) }; };
/** A Standard design (Kirill 2026-11-27: "the bland ones look bad, make them a flat colour with image on them, look at the landing page"):
 *  one of the landing page's field colours, flat, with a bold flat drawing at the upper right (public/card-bg/flat, drawn so nothing white
 *  runs into the lower half, where the title sits). CSS only: the colour paints at once, the drawing is one small SVG, nothing moves.
 *  FLATS is their cache key, as STILLS is the stills'. */
const FLATS = 1;
const flat = (id: number, name: string, solid: string, deep: string): CardBg => ({ id, name, kind: "flat", solid, deep, sm: `${at(`flat/${name.toLowerCase()}.svg`)}?v=${FLATS}` });
/** A soft shade at a flat card's foot, so the white title reads on the brightest of the colours (amber, green) in either theme. */
const FOOT_SHADE = "linear-gradient(180deg, transparent 50%, rgba(13, 8, 23, 0.7) 100%)";
/** A flat design's whole ground: its colour, its drawing fitted to the card's height at the right (a wider card shows more plain colour
 *  at the left, a narrower one loses some at the left, never the drawing's right side), and the foot shade over both when `foot`. */
const flatGround = (bg: CardBg, foot: boolean): React.CSSProperties => ({
  backgroundColor: bg.solid,
  backgroundImage: foot ? `${FOOT_SHADE}, url(${bg.sm})` : `url(${bg.sm})`,
  backgroundSize: foot ? "100% 100%, auto 100%" : "auto 100%",
  backgroundPosition: foot ? "0 0, right top" : "right top",
  backgroundRepeat: "no-repeat",
});

// A number names one picture at a time. 3 and 5 (Aurora and Rays until 0078) name Ocean and Dune; since 2026-11-27 (user: "remove
// particles, terrain … add 6 more", "remove sparks, code", "remove tools and studio and avenue and add 3 more") 1, 6, 14, 15, 18 and 19
// name the six new moving pictures and 20 Fjord, so a card that wore a removed one wears its successor; 21 and 22 are new (0096).
// Later on 2026-11-27 (Kirill) 6, 18 and 19 changed again, Swirl, Haze and Beams to Pearl, Drape and Glass, and 25 to 32 from gradients
// to flat designs, each in the colour family of the gradient it replaces (Sorbet to Parcel, Lagoon to Gear, Citrus to Lightbulb, Nebula
// to Chat, Mint to Leaf, Ember to Shield, Rosé to Chart, Arctic to Tower)
export const CARD_BGS: readonly CardBg[] = [
  shader(1, "Aurora", "Aurora", "#2dd4bf", "#06302e"),
  shader(2, "Silk", "Silk", "#9b6cf7", "#3a1a7a"),
  video(3, "Ocean", "#26403a", "#12161d"),
  shader(4, "Threads", "Threads", "#ff7a45", "#6e2410"),
  photo(5, "Dune", "#df5d27", "#461e18"),
  shader(6, "Pearl", "Pearl", "#e879f9", "#2a0833"),
  shader(7, "Lightfall", "Lightfall", "#e047c4", "#5c1150"),
  shader(8, "Fibres", "GhostFibers", "#f5b83d", "#6a4710"),
  shader(9, "Ribbons", "FloatingLines", "#f43f5e", "#6b0f24"),
  shader(10, "Chrome", "LiquidChrome", "#a9b4c8", "#2a3140"),
  video(11, "Surf", "#6d6d65", "#262329"),
  video(12, "Dusk", "#7a5a68", "#291e2a"),
  video(13, "Skyline", "#7d6774", "#2a212d"),
  shader(14, "Opal", "Opal", "#7dd3fc", "#16304f"),
  shader(15, "Tide", "Tide", "#60a5fa", "#0a1c45"),
  photo(16, "Summit", "#d9d0d6", "#443f49"),
  photo(17, "Bridge", "#99746a", "#32252b"),
  shader(18, "Drape", "Drape", "#fb7185", "#2e0a18"),
  shader(19, "Glass", "Glass", "#bef264", "#1a3108"),
  photo(20, "Fjord", "#6a787e", "#1f2425"),
  photo(21, "Falls", "#323a19", "#0f1107"),
  photo(22, "Coast", "#334b48", "#0f1615"),
  // two more loops (user 2026-11-27: "2 more videos"), Mixkit
  video(23, "Polar", "#2b7d82", "#0c2527"),
  video(24, "Clouds", "#345782", "#0f1a27"),
  // the Standard set: eight flat designs, each a landing page field colour with its own subject
  flat(25, "Parcel", "#ff9159", "#a3522b"),
  flat(26, "Gear", "#0fa8a0", "#09625e"),
  flat(27, "Lightbulb", "#f0a020", "#8f5f13"),
  flat(28, "Chat", "#8b47e0", "#542a8a"),
  flat(29, "Leaf", "#7bc618", "#3f6a0b"),
  flat(30, "Shield", "#e02b54", "#8c1a34"),
  flat(31, "Chart", "#cc2ba8", "#7d1a67"),
  flat(32, "Tower", "#2f6fed", "#1a3f8f"),
];

/** How the picker groups them (user 2026-11-27: "standard, default, premium"): Default is the field's own colours (no number), Standard the
 *  flat designs, Premium the animated pictures (user 2026-11-27: "call it animated, not moving"), the videos and the photos. Any picture
 *  at all is House's (jobs/acts/post.ts refuses one for a company not on House), so neither tier says "Free". */
export const CARD_BG_TIERS = [
  { tier: "Standard", groups: [{ kind: "flat", label: null }] },
  { tier: "Premium", groups: [{ kind: "shader", label: "Animated" }, { kind: "video", label: "Video" }, { kind: "photo", label: "Photo" }] },
] as const;

/** The template a card_bg names, or null for the default. */
export const cardBgOf = (n: number | string | null | undefined): CardBg | null => CARD_BGS.find((b) => String(b.id) === String(n ?? "")) ?? null;

type Tone = { solid: string; deep: string };
const light = (solid: string, white: number) => `color-mix(in srgb, ${solid} ${100 - white}%, white ${white}%)`;

/** Glow: light from the top right, the colour deepening toward the foot. Every template's ground, and the first default. */
const glow = ({ solid, deep }: Tone) =>
  `radial-gradient(120% 90% at 85% 0%, ${light(solid, 15)} 0%, transparent 55%), linear-gradient(150deg, ${solid} 0%, ${deep} 62%, #120a1f 100%)`;

/** The default's six designs (2026-11-17, the free plan's set, three more 2026-11-27: user "more default ones"; the pictures are the paid
 *  set): plain gradients in the job's field colour, each dark at the foot so the title reads in either theme. */
export const DEFAULT_DESIGNS = [
  { name: "Glow", ground: glow },
  // Fade: straight down, bright at the head
  { name: "Fade", ground: ({ solid, deep }: Tone) => `linear-gradient(180deg, ${light(solid, 22)} 0%, ${solid} 30%, ${deep} 68%, #120a1f 100%)` },
  // Spot: a soft pool of light from the top left
  { name: "Spot", ground: ({ solid, deep }: Tone) => `radial-gradient(150% 120% at 8% 0%, ${light(solid, 28)} 0%, ${solid} 26%, ${deep} 62%, #120a1f 100%)` },
  // Halo: a ring of light behind the head of the card
  { name: "Halo", ground: ({ solid, deep }: Tone) => `radial-gradient(70% 55% at 50% 18%, ${light(solid, 30)} 0%, ${solid} 38%, transparent 70%), linear-gradient(180deg, ${deep} 0%, #120a1f 100%)` },
  // Sweep: a band of colour across from the top right
  { name: "Sweep", ground: ({ solid, deep }: Tone) => `linear-gradient(215deg, ${light(solid, 18)} 0%, ${solid} 22%, ${deep} 48%, #120a1f 82%)` },
  // Pool: two lights, one at each upper corner
  { name: "Pool", ground: ({ solid, deep }: Tone) => `radial-gradient(90% 70% at 100% 0%, ${light(solid, 24)} 0%, transparent 60%), radial-gradient(90% 70% at 0% 10%, ${solid} 0%, transparent 65%), linear-gradient(180deg, ${deep} 0%, #120a1f 100%)` },
] as const;

// core/ids writes a job's code as its sequence number in five base-32 characters (publicCode); the same alphabet, read back here
const B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Which default design a job with no picture wears. There is nowhere to store a choice among them (no backend change, asked), so it
 *  follows from the job's code: its sequence number modulo the number of designs, so jobs posted one after another cycle through them.
 *  No code yet (Post a job's preview, the picker) is the first. */
export function defaultDesignOf(code: string | null | undefined): number {
  const tail = code?.trim().toUpperCase().slice(-5) ?? "";
  if (tail.length !== 5 || [...tail].some((c) => !B32.includes(c))) return 0;
  return [...tail].reduce((v, c) => (v * 32 + B32.indexOf(c)) % DEFAULT_DESIGNS.length, 0);
}

/** The ground a card's face stands on: its template's colours, or for the default its field's in the job's default design. It is all the
 *  default ever shows; under a template it is what shows before the picture starts and what the picture fades into at the foot. */
export function cardGround(n: number | string | null | undefined, hue: Tone, code?: string | null): React.CSSProperties {
  const bg = cardBgOf(n);
  if (bg?.kind === "flat") return flatGround(bg, true);
  return { backgroundImage: bg ? glow(bg) : DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}

/** A small still of the card: the template's preview over its ground, or the default's design. For thumbnails and the picker.
 *  `foot: false` leaves a flat design without its foot shade (the picker's swatch, which carries no title). */
export function cardThumb(n: number | string | null | undefined, hue: Tone, code?: string | null, { foot = true }: { foot?: boolean } = {}): React.CSSProperties {
  const bg = cardBgOf(n);
  return bg
    ? bg.kind === "flat" ? flatGround(bg, foot) : { backgroundImage: `url(${bg.sm}), ${glow(bg)}`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}
