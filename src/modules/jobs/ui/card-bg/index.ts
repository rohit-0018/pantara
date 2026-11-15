// The moving pictures a job's card can wear on the Market (hamilton/uiexperiment): ten React Bits backgrounds, each in a colour of its
// own whatever the job's field (the field keeps its chip), looping on their own (CardMotion). The number is what jobs.card_bg stores;
// no number is the default: the field's own colours as a still gradient, nothing moving.

export const CARD_BGS = [
  { id: 1, name: "Particles", look: "Particles", solid: "#38bdf8", deep: "#0c3f63" },
  { id: 2, name: "Silk", look: "Silk", solid: "#9b6cf7", deep: "#3a1a7a" },
  { id: 3, name: "Aurora", look: "Aurora", solid: "#34d399", deep: "#064e3b" },
  { id: 4, name: "Threads", look: "Threads", solid: "#ff7a45", deep: "#6e2410" },
  { id: 5, name: "Rays", look: "Rays", solid: "#22d3c5", deep: "#0b4a47" },
  { id: 6, name: "Terrain", look: "Topography", solid: "#6d7cff", deep: "#1d2470" },
  { id: 7, name: "Lightfall", look: "Lightfall", solid: "#e047c4", deep: "#5c1150" },
  { id: 8, name: "Fibres", look: "GhostFibers", solid: "#f5b83d", deep: "#6a4710" },
  { id: 9, name: "Ribbons", look: "FloatingLines", solid: "#f43f5e", deep: "#6b0f24" },
  { id: 10, name: "Chrome", look: "LiquidChrome", solid: "#a9b4c8", deep: "#2a3140" },
] as const;

export type CardBg = (typeof CARD_BGS)[number];

/** The template a card_bg names, or null for the default. */
export const cardBgOf = (n: number | string | null | undefined): CardBg | null => CARD_BGS.find((b) => String(b.id) === String(n ?? "")) ?? null;

/** The ground a card stands on: its template's colour, or for the default its field's, as a deep gradient. It is all the default ever
 *  shows; under a template it is what shows before the picture starts and on the small thumbnails that never move. */
export function cardGround(n: number | string | null | undefined, hue: { solid: string; deep: string }): React.CSSProperties {
  const { solid, deep } = cardBgOf(n) ?? hue;
  return { backgroundImage: `radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, ${solid} 85%, white 15%) 0%, transparent 55%), linear-gradient(150deg, ${solid} 0%, ${deep} 62%, #120a1f 100%)` };
}
