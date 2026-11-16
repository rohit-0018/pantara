// The twenty pictures a job's card can wear on the Market (hamilton/uiexperiment, 2026-11-16): eight React Bits backgrounds drawn live
// in a colour of their own, six looping videos and six photos (files in public/card-bg, sources in CREDITS.md beside this file). The
// number is what jobs.card_bg stores; no number is the default: the field's own colours as a still gradient. Each template's solid and
// deep are its ground: for a shader its own colour, for a video or photo the colour at the foot of the picture, so the card's lower
// half fades from the picture into a matching plain colour under the title.

type Common = { id: number; name: string; solid: string; deep: string; /** 960×768 still: what a card shows first, the picker's swatch, the thumbnails */ sm: string };
export type ShaderLook = "Particles" | "Silk" | "Threads" | "Topography" | "Lightfall" | "GhostFibers" | "FloatingLines" | "LiquidChrome";
export type CardBg =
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

// ids are never renumbered: 3 and 5 (Aurora and Rays until 0078) now name Ocean and Dune
export const CARD_BGS: readonly CardBg[] = [
  shader(1, "Particles", "Particles", "#38bdf8", "#0c3f63"),
  shader(2, "Silk", "Silk", "#9b6cf7", "#3a1a7a"),
  video(3, "Ocean", "#26403a", "#12161d"),
  shader(4, "Threads", "Threads", "#ff7a45", "#6e2410"),
  photo(5, "Dune", "#df5d27", "#461e18"),
  shader(6, "Terrain", "Topography", "#6d7cff", "#1d2470"),
  shader(7, "Lightfall", "Lightfall", "#e047c4", "#5c1150"),
  shader(8, "Fibres", "GhostFibers", "#f5b83d", "#6a4710"),
  shader(9, "Ribbons", "FloatingLines", "#f43f5e", "#6b0f24"),
  shader(10, "Chrome", "LiquidChrome", "#a9b4c8", "#2a3140"),
  video(11, "Surf", "#6d6d65", "#262329"),
  video(12, "Dusk", "#7a5a68", "#291e2a"),
  video(13, "Skyline", "#7d6774", "#2a212d"),
  video(14, "Sparks", "#82734b", "#2c2522"),
  video(15, "Code", "#2f2e32", "#14111b"),
  photo(16, "Summit", "#d9d0d6", "#443f49"),
  photo(17, "Bridge", "#99746a", "#32252b"),
  photo(18, "Avenue", "#88693e", "#2d221e"),
  photo(19, "Studio", "#795339", "#291c1d"),
  photo(20, "Tools", "#493326", "#1c1318"),
];

/** How the picker groups them. */
export const CARD_BG_GROUPS = [
  { kind: "shader", label: "Moving" },
  { kind: "video", label: "Video" },
  { kind: "photo", label: "Photo" },
] as const;

/** The template a card_bg names, or null for the default. */
export const cardBgOf = (n: number | string | null | undefined): CardBg | null => CARD_BGS.find((b) => String(b.id) === String(n ?? "")) ?? null;

const gradient = ({ solid, deep }: { solid: string; deep: string }) =>
  `radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, ${solid} 85%, white 15%) 0%, transparent 55%), linear-gradient(150deg, ${solid} 0%, ${deep} 62%, #120a1f 100%)`;

/** The ground a card's face stands on: its template's colours, or for the default its field's, as a deep gradient. It is all the default
 *  ever shows; under a template it is what shows before the picture starts and what the picture fades into at the foot. */
export function cardGround(n: number | string | null | undefined, hue: { solid: string; deep: string }): React.CSSProperties {
  return { backgroundImage: gradient(cardBgOf(n) ?? hue) };
}

/** A small still of the card: the template's preview over its ground, or the default's gradient. For thumbnails and the picker. */
export function cardThumb(n: number | string | null | undefined, hue: { solid: string; deep: string }): React.CSSProperties {
  const bg = cardBgOf(n);
  return bg
    ? { backgroundImage: `url(${bg.sm}), ${gradient(bg)}`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: gradient(hue) };
}
