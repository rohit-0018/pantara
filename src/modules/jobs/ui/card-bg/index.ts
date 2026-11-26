// The pictures a job's card can wear on the Market (hamilton/uiexperiment, 2026-11-16; reworked 2026-11-27, user: Particles, Terrain,
// Sparks, Code, Avenue, Studio and Tools out, six moving and three photos in): twelve moving pictures drawn live in a colour of their own
// (six React Bits backgrounds, six of our own in ui/fx/CardShaders), six looping videos and six photos (files in public/card-bg, sources
// in CREDITS.md beside this file). The number is what jobs.card_bg stores (1 to 40 since 0094); no number is the default: the field's
// own colours as a still gradient, in one of six designs (DEFAULT_DESIGNS, picked by the job's code). Eight free gradients (25 to 32)
// are the Standard set a poster can pick; the rest are Premium (CARD_BG_TIERS). Each template's solid and
// deep are its ground: for a shader its own colour, for a video or photo the colour at the foot of the picture, so the card's lower
// half fades from the picture into a matching plain colour under the title.

type Common = { id: number; name: string; solid: string; deep: string; /** 960×768 still: what a card shows first, the picker's swatch, the thumbnails */ sm: string };
export type ShaderLook = "Silk" | "Threads" | "Lightfall" | "GhostFibers" | "FloatingLines" | "LiquidChrome" | "Aurora" | "Swirl" | "Opal" | "Tide" | "Haze" | "Beams";
export type CardBg =
  | (Common & { kind: "gradient"; /** the whole ground, CSS background-image */ paint: string })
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
/** A free picture (user 2026-11-27: "give awesome gradients for free ones"): each its own composition of lights, under a soft shade at the
 *  foot so the title reads in either theme. Pure CSS: no file, nothing loads, nothing moves. */
const FOOT_SHADE = "linear-gradient(180deg, transparent 42%, rgba(13, 8, 23, 0.72) 100%)";
const gradient = (id: number, name: string, layers: string, solid: string, deep: string): CardBg => ({ id, name, kind: "gradient", solid, deep, sm: "", paint: `${FOOT_SHADE}, ${layers}` });

// A number names one picture at a time. 3 and 5 (Aurora and Rays until 0078) name Ocean and Dune; since 2026-11-27 (user: "remove
// particles, terrain … add 6 more", "remove sparks, code", "remove tools and studio and avenue and add 3 more") 1, 6, 14, 15, 18 and 19
// name the six new moving pictures and 20 Fjord, so a card that wore a removed one wears its successor; 21 and 22 are new (0094)
export const CARD_BGS: readonly CardBg[] = [
  shader(1, "Aurora", "Aurora", "#2dd4bf", "#06302e"),
  shader(2, "Silk", "Silk", "#9b6cf7", "#3a1a7a"),
  video(3, "Ocean", "#26403a", "#12161d"),
  shader(4, "Threads", "Threads", "#ff7a45", "#6e2410"),
  photo(5, "Dune", "#df5d27", "#461e18"),
  shader(6, "Swirl", "Swirl", "#e879f9", "#2a0833"),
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
  shader(18, "Haze", "Haze", "#fb7185", "#2e0a18"),
  shader(19, "Beams", "Beams", "#bef264", "#1a3108"),
  photo(20, "Fjord", "#6a787e", "#1f2425"),
  photo(21, "Falls", "#323a19", "#0f1107"),
  photo(22, "Coast", "#334b48", "#0f1615"),
  // two more loops (user 2026-11-27: "2 more videos"), Mixkit
  video(23, "Polar", "#2b7d82", "#0c2527"),
  video(24, "Clouds", "#345782", "#0f1a27"),
  // the Standard set, free (user 2026-11-27): eight gradients a poster can pick
  gradient(25, "Sorbet", "radial-gradient(60% 55% at 18% 12%, rgba(255,255,255,.55) 0%, transparent 70%), linear-gradient(135deg, #ffb38a 0%, #ff6f91 45%, #c86bfa 100%)", "#ff6f91", "#3a0f2c"),
  gradient(26, "Lagoon", "radial-gradient(65% 60% at 10% 85%, #7ff3e6 0%, transparent 65%), radial-gradient(70% 70% at 90% 10%, #38bdf8 0%, transparent 65%), radial-gradient(80% 80% at 55% 45%, #0ea5a4 0%, transparent 75%), linear-gradient(180deg, #0b4f6c 0%, #062a3a 100%)", "#0e8fa8", "#062a3a"),
  gradient(27, "Citrus", "radial-gradient(38% 34% at 82% 14%, #fffbe0 0%, #fde047 35%, transparent 72%), linear-gradient(200deg, #fde047 0%, #fb923c 48%, #e0493a 100%)", "#fb923c", "#3d1a0a"),
  gradient(28, "Nebula", "radial-gradient(55% 45% at 22% 68%, rgba(244,114,182,.85) 0%, transparent 70%), radial-gradient(50% 45% at 78% 30%, rgba(167,139,250,.9) 0%, transparent 70%), radial-gradient(1.5px 1.5px at 30% 22%, #fff 99%, transparent), radial-gradient(1.5px 1.5px at 64% 58%, #fff 99%, transparent), radial-gradient(1px 1px at 86% 76%, #fff 99%, transparent), linear-gradient(160deg, #312e81 0%, #1a0b3d 100%)", "#7c3aed", "#1a0b3d"),
  gradient(29, "Mint", "radial-gradient(120% 28% at 50% 30%, rgba(236,253,245,.6) 0%, transparent 70%), linear-gradient(165deg, #bbf7d0 0%, #34d399 42%, #0f766e 100%)", "#16a37a", "#06291f"),
  gradient(30, "Ember", "radial-gradient(70% 60% at 88% 8%, #fde68a 0%, #fb923c 30%, transparent 70%), radial-gradient(90% 80% at 40% 60%, #ef4444 0%, transparent 75%), linear-gradient(190deg, #b91c1c 0%, #3a0d0a 100%)", "#dc4a26", "#3a0d0a"),
  gradient(31, "Rosé", "radial-gradient(50% 40% at 70% 22%, rgba(255,255,255,.7) 0%, transparent 70%), linear-gradient(120deg, #fecdd3 0%, #f9a8d4 40%, #c4b5fd 100%)", "#e28fb8", "#341530"),
  gradient(32, "Arctic", "radial-gradient(90% 55% at 50% 0%, #f0f9ff 0%, #bae6fd 35%, transparent 75%), linear-gradient(180deg, #a5b4fc 0%, #4f6bd6 55%, #0f1a3d 100%)", "#5b7bd6", "#0f1a3d"),
];

/** How the picker groups them (user 2026-11-27: "standard, default, premium"): Default is the field's own colours (no number), Standard the
 *  free gradients, Premium the animated pictures (user 2026-11-27: "call it animated, not moving"), the videos and the photos. Nothing is held back by plan yet: Premium is a label. */
export const CARD_BG_TIERS = [
  { tier: "Standard", note: "Free", groups: [{ kind: "gradient", label: null }] },
  { tier: "Premium", note: null, groups: [{ kind: "shader", label: "Animated" }, { kind: "video", label: "Video" }, { kind: "photo", label: "Photo" }] },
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
  return { backgroundImage: bg ? (bg.kind === "gradient" ? bg.paint : glow(bg)) : DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}

/** A small still of the card: the template's preview over its ground, or the default's design. For thumbnails and the picker. */
export function cardThumb(n: number | string | null | undefined, hue: Tone, code?: string | null): React.CSSProperties {
  const bg = cardBgOf(n);
  return bg
    ? bg.kind === "gradient" ? { backgroundImage: bg.paint } : { backgroundImage: `url(${bg.sm}), ${glow(bg)}`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}
