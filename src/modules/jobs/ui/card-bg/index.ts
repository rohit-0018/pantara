// The pictures a job's card can wear on the Market (hamilton/uiexperiment, 2026-11-16; reworked 2026-11-27, user: Particles, Terrain,
// Sparks, Code, Avenue, Studio and Tools out, six moving and three photos in; grown 2026-11-30, client: "each group two rows of six"):
// twelve moving pictures drawn live in a colour of their own (six React Bits backgrounds, six of our own in ui/fx/CardShaders), twelve
// looping videos and twelve photos (files in public/card-bg, sources in CREDITS.md beside this file). The number is what jobs.card_bg
// stores (1 to 56 since 0123; 57 to 60, new on 2026-12-08, are named here and pass the form, but the column takes them only once a
// migration raises its check, which waits on the user's OK); no number is the default: the field's own colours as a still gradient, in
// one of six designs (DEFAULT_DESIGNS, picked by the job's code). Twelve flat Pantara colours (25 to 32, 57 to 60), each with an animal drawn in
// Pantara's own rounded squares standing on it, are the Standard set; the rest are Premium (CARD_BG_TIERS), twelve popular GIFs (33 to 44), shown from GIPHY, among them, so
// each Premium group fills two rows of six in the picker. Each template's solid and
// deep are its ground: for a shader its own colour, for a video, GIF or photo the colour at the foot of the picture, so the card's lower
// half fades from the picture into a matching plain colour under the title; for a Standard figure both are its flat ground.

type Common = { id: number; name: string; solid: string; deep: string;
  /** the picture's own strongest colour, for what a card tints with it (the parts under and round the picture): a moving picture's and a
   *  gradient's is its solid; a video's, a GIF's and a photo's is read from its still (their solid is the dark at their foot) */ accent: string;
  /** the still: what a card shows first, the picker's swatch, the thumbnails (960×768 of our own; GIPHY's 480 wide for a GIF); none for a figure ("") */ sm: string };
export type ShaderLook = "Silk" | "Threads" | "Lightfall" | "GhostFibers" | "FloatingLines" | "LiquidChrome" | "Aurora" | "HoloMosaic" | "Opal" | "Tide" | "Ferrofluid" | "LightPillar";
export type CardBg =
  | (Common & { kind: "figure"; /** the ground, one flat Pantara colour */ ground: string; /** the animal standing on it (public/card-bg/art) */ art: string })
  | (Common & { kind: "gif"; /** the GIF as GIPHY serves it as video: silent, looping like a GIF */ src: string; /** its first frame, GIPHY's still */ poster: string })
  | (Common & { kind: "shader"; look: ShaderLook })
  | (Common & { kind: "video"; src: string; poster: string })
  | (Common & { kind: "photo"; src: string });

const at = (file: string) => `/card-bg/${file}`;
// the stills are fetched as they are (a CSS background, no optimiser), cached a day: bump this when they are redrawn, so a browser holding
// the last ones fetches the new (2: 960×768, were 480×384)
const STILLS = 3;
const still = (f: string) => `${at(`${f}-sm.jpg`)}?v=${STILLS}`;
const shader = (id: number, name: string, look: ShaderLook, solid: string, deep: string): CardBg => ({ id, name, kind: "shader", look, solid, deep, accent: solid, sm: still(name.toLowerCase().replace(/\s+/g, "-")) });
const video = (id: number, name: string, solid: string, deep: string, accent: string): CardBg => { const f = name.toLowerCase(); return { id, name, kind: "video", src: at(`${f}.mp4`), poster: at(`${f}.jpg`), solid, deep, accent, sm: still(f) }; };
const photo = (id: number, name: string, solid: string, deep: string, accent: string): CardBg => { const f = name.toLowerCase(); return { id, name, kind: "photo", src: at(`${f}.jpg`), solid, deep, accent, sm: still(f) }; };
/** A Standard design (user 2026-12-01: "make these flat colours, not gradients, try to use Pantara colours"; "the animals should be
 *  something like Pantara ... unique, specific to Pantara"): one flat Pantara colour, with an animal drawn in Pantara's own shape, the
 *  mark's rounded squares in its colours, standing on it (public/card-bg/art, our own drawings; the butterfly's wings, the turtle's shell,
 *  the owl's chest, the crab's and the snail's shells and the ladybird's wing case are the mark's four squares). Every ground holds the card's white title at 3:1 or better, so a card lays no shade at its foot. `accent`
 *  is what the card tints its plain parts with: the ground, or where the ground is too dark to tint with, its brighter step. Nothing moves. */
const figure = (id: number, name: string, ground: string, accent: string): CardBg =>
  ({ id, name, kind: "figure", solid: ground, deep: ground, accent, sm: "", ground, art: at(`art/${name.toLowerCase()}.svg`) });
/** A popular GIF, funny and mean (Kirill 2026-11-27: "add mean and funny ones, animated trolls gifs and mean ones"; user 2026-11-28:
 *  "actual popular gifs ... funny and also mean"), shown from GIPHY and never copied here (src/proxy.ts lets its media host in): it plays
 *  as a video card's loop does, from GIPHY's MP4 of it, over GIPHY's still of its first frame. */
const giphy = (id: number, name: string, giphyId: string, solid: string, deep: string, accent: string): CardBg => {
  const media = (file: string) => `https://media.giphy.com/media/${giphyId}/${file}`;
  return { id, name, kind: "gif", src: media("giphy.mp4"), poster: media("480w_s.jpg"), sm: media("480w_s.jpg"), solid, deep, accent };
};
/** Where a figure stands, in shares of the ground's height: on a card a little above the middle, so the title keeps the foot; on a
 *  swatch, which has no title, larger and in the middle. Its shadow is drawn with it, flat. */
const STAND = { card: { h: 46, y: 40 }, swatch: { h: 62, y: 50 } } as const;

/** A Standard ground: its flat colour with its figure standing on it, on a card (`foot`: a title under it) or a swatch. */
export function standing(figure: string, ground: string, foot: boolean): React.CSSProperties {
  const s = foot ? STAND.card : STAND.swatch;
  return { backgroundColor: ground, backgroundImage: `url(${figure})`, backgroundSize: `auto ${s.h}%`, backgroundPosition: `50% ${s.y}%`, backgroundRepeat: "no-repeat" };
}

// A number names one picture at a time. 3 and 5 (Aurora and Rays until 0078) name Ocean and Dune; since 2026-11-27 (user: "remove
// particles, terrain … add 6 more", "remove sparks, code", "remove tools and studio and avenue and add 3 more") 1, 6, 14, 15, 18 and 19
// name the six new moving pictures and 20 Fjord, so a card that wore a removed one wears its successor; 21 and 22 are new (0096).
// Later on 2026-11-27 (Kirill) 6, 18 and 19 changed again, Swirl, Haze and Beams to Pearl, Drape and Glass, and on 2026-11-28 (user) to
// Mosaic, Ferrofluid and Light pillar from React Bits; 25 to 32 went from gradients
// to drawn designs and, that evening, back to gradients of three colours each (user: "leave it as just a gradient for now"), then took
// a figure each and its name (Sunset to Elephant, Lagoon to Flamingo, and so on), and on 2026-12-01 flat Pantara colours with animals
// drawn in Pantara's own shape in place of the gradients and the emoji; 33 to 40 are new, the GIFs. 41 to 56 are new on
// 2026-11-30 (client: "each group two rows of six"): four more GIFs, six more videos and six more photos, so the GIFs, the videos and the
// photos are twelve each, as the animated ones are
export const CARD_BGS: readonly CardBg[] = [
  shader(1, "Aurora", "Aurora", "#2dd4bf", "#06302e"),
  shader(2, "Silk", "Silk", "#9b6cf7", "#3a1a7a"),
  video(3, "Ocean", "#26403a", "#12161d", "#38a897"),
  shader(4, "Threads", "Threads", "#ff7a45", "#6e2410"),
  photo(5, "Dune", "#df5d27", "#461e18", "#d05d25"),
  shader(6, "Mosaic", "HoloMosaic", "#c4b5fd", "#120f1c"),
  shader(7, "Lightfall", "Lightfall", "#e047c4", "#5c1150"),
  shader(8, "Fibres", "GhostFibers", "#f5b83d", "#6a4710"),
  shader(9, "Ribbons", "FloatingLines", "#f43f5e", "#6b0f24"),
  shader(10, "Chrome", "LiquidChrome", "#a9b4c8", "#2a3140"),
  video(11, "Surf", "#6d6d65", "#262329", "#57b2c7"),
  video(12, "Dusk", "#7a5a68", "#291e2a", "#c95e64"),
  video(13, "Skyline", "#7d6774", "#2a212d", "#3d9bb7"),
  shader(14, "Opal", "Opal", "#7dd3fc", "#16304f"),
  shader(15, "Tide", "Tide", "#60a5fa", "#0a1c45"),
  photo(16, "Summit", "#d9d0d6", "#443f49", "#3e38a8"),
  photo(17, "Bridge", "#99746a", "#32252b", "#ca8b5d"),
  shader(18, "Ferrofluid", "Ferrofluid", "#94a3b8", "#0b0d14"),
  shader(19, "Light pillar", "LightPillar", "#7c5cff", "#140a2e"),
  photo(20, "Fjord", "#6a787e", "#1f2425", "#3282c4"),
  photo(21, "Falls", "#323a19", "#0f1107", "#80b62a"),
  photo(22, "Coast", "#334b48", "#0f1615", "#3896a8"),
  // two more loops (user 2026-11-27: "2 more videos"), Mixkit
  video(23, "Polar", "#2b7d82", "#0c2527", "#2aa2b7"),
  video(24, "Clouds", "#345782", "#0f1a27", "#386da8"),
  // the Standard set: eight flat Pantara colours, each with its animal (persimmon, ink violet, House's violet, the confirm green's deep step,
  // the teal's, gold, rose and slate)
  figure(25, "Elephant", "#ff4d2e", "#ff4d2e"),
  figure(26, "Flamingo", "#160c27", "#ff6a4f"),
  figure(27, "Whale", "#5b40a8", "#5b40a8"),
  figure(28, "Bee", "#0a6e40", "#12b76a"),
  figure(29, "Butterfly", "#09625e", "#0fa8a0"),
  figure(30, "Turtle", "#b08514", "#b08514"),
  figure(31, "Dragon", "#e02b54", "#e02b54"),
  figure(32, "Tiger", "#5f7392", "#5f7392"),
  // 2026-12-08 (client: Butterfly and Turtle preferred, the mark plain in them): four more with the mark as the body, so twelve, on new
  // numbers (45 to 48 are videos); grounds the legal field's navy, the protocol blue, the growth field's deep olive and the research magenta
  figure(57, "Owl", "#27408b", "#27408b"),
  figure(58, "Crab", "#2f6fed", "#2f6fed"),
  figure(59, "Ladybird", "#4a760f", "#7bc618"),
  figure(60, "Snail", "#cc2ba8", "#cc2ba8"),
  // Premium's GIFs: popular ones, funny and mean, by their GIPHY ids; solid is the colour at the foot of each, deep a third of it
  giphy(33, "Laughing Leo", "W3yOXUbLsFg1G", "#2e1f1e", "#100b0a", "#a86238"),
  giphy(34, "Kermit's tea", "mEUjtM6tTH64iztv6i", "#504c2b", "#1c1b0f", "#a87a38"),
  giphy(35, "Elmo on fire", "11qCjC856PSmnm", "#862f0f", "#2f1005", "#cf5512"),
  giphy(36, "Michael Scott", "12XMGIWtrHBl5e", "#362d32", "#131012", "#a84c38"),
  giphy(37, "This is fine", "QMHoU66sBXqqLqYvGO", "#c59a42", "#453617", "#bb9e2e"),
  giphy(38, "Idiot sandwich", "VgQKlbLE8F3W9aXoQM", "#8d856f", "#312f27", "#a86d38"),
  giphy(39, "Crying Jordan", "Ke2Jwsjv7MhIWNuZhe", "#997876", "#362a29", "#b04031"),
  giphy(40, "Rickroll", "Ju7l5y9osyymQ", "#4a474f", "#1a191c", "#3d6bb6"),
  // 2026-11-30 (client: "each group two rows of six"): four more GIFs, popular, funny and mean like the eight, so twelve
  giphy(41, "Blinking guy", "l3q2K5jinAlChoCLS", "#9d7672", "#372928", "#c96a5e"),
  giphy(42, "Mocking SpongeBob", "QUXYcgCwvCm4cKcrI3", "#3d7c31", "#152b11", "#3f9be8"),
  giphy(43, "Side eye Chloe", "AAsj7jdrHjtp6", "#5d4067", "#211624", "#9e36aa"),
  giphy(44, "Picard facepalm", "XsUtdIeJ0MWMo", "#1f0c09", "#0b0403", "#a84438"),
  // six more loops, Mixkit, cut as the others are, so twelve
  video(45, "Forest", "#565635", "#1a1a10", "#82a838"),
  video(46, "Mist", "#10130f", "#050605", "#b6a43d"),
  video(47, "Lake", "#362422", "#100b0a", "#a85838"),
  video(48, "Rain", "#5e5c5d", "#1c1c1c", "#e7b42a"),
  video(49, "Ripple", "#062365", "#020b1e", "#114bd0"),
  // 2026-12-03 (the user: "change the midnight one"): the dark rainy street gave way to a golden meadow, the same number so a card that wore
  // it keeps its place
  video(50, "Meadow", "#685d1b", "#221f09", "#c9902a"),
  // six more photos, Unsplash through Lorem Picsum, so twelve
  photo(51, "Castle", "#2b3426", "#0d100b", "#5ea4c9"),
  photo(52, "Atrium", "#3e252c", "#130b0d", "#bc663f"),
  photo(53, "Metropolis", "#2c2319", "#0d0b08", "#118ad0"),
  photo(54, "Glacier", "#061f43", "#020914", "#1176cf"),
  photo(55, "Horizon", "#3a1218", "#110507", "#cd5c39"),
  // 2026-12-03 (the user: "and galaxy"): the near black sky gave way to an alpine camp, the same number
  photo(56, "Alpine", "#8187a0", "#2b2d35", "#3f78c9"),
];

/** How the picker groups them (user 2026-11-27: "standard, default, premium"): Default is the field's own colours (no number), Standard the
 *  flat colours with their figures, Premium the animated pictures (user 2026-11-27: "call it animated, not moving"), the GIFs (user
 *  2026-11-28: "call the title gifs"), the videos and the photos. Any picture at all is House's (jobs/acts/post.ts refuses one for a
 *  company not on House), so neither tier says "Free". */
export const CARD_BG_TIERS = [
  { tier: "Standard", groups: [{ kind: "figure", label: null }] },
  { tier: "Premium", groups: [{ kind: "shader", label: "Animated" }, { kind: "gif", label: "GIFs" }, { kind: "video", label: "Video" }, { kind: "photo", label: "Photo" }] },
] as const;


/** The colour a card tints its plain parts with (client 2026-12-01: "colour should be on every card, and the same on the Market"): its
 *  picture's accent, else, with no picture, its field's own colour. */
export const cardAccent = (n: number | string | null | undefined, hue: { solid: string }): string => cardBgOf(n)?.accent ?? hue.solid;
/** A card's plain parts on a breath of that colour, in either theme. */
export const cardTint = (accent: string, share = 10) => `color-mix(in srgb, ${accent} ${share}%, var(--color-surface))`;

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
  if (bg?.kind === "figure") return standing(bg.art, bg.ground, true);
  return { backgroundImage: bg ? glow(bg) : DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}

/** A small still of the card: the template's preview over its ground, or the default's design. For thumbnails and the picker.
 *  `foot: false` draws a Standard figure larger and in the middle (the picker's swatch, which carries no title). */
export function cardThumb(n: number | string | null | undefined, hue: Tone, code?: string | null, { foot = true }: { foot?: boolean } = {}): React.CSSProperties {
  const bg = cardBgOf(n);
  return bg
    ? bg.kind === "figure" ? standing(bg.art, bg.ground, foot) : { backgroundImage: `url(${bg.sm}), ${glow(bg)}`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: DEFAULT_DESIGNS[defaultDesignOf(code)]!.ground(hue) };
}
