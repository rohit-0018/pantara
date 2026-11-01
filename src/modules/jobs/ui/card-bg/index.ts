// The five pictures a job's card can wear on the Market (hamilton/uiexperiment). The number is what jobs.card_bg stores; no number
// is the field's own colours. Served from /_next/static through the import, like every other asset in the app (there is no public/).
import aurora from "./aurora.svg";
import horizon from "./horizon.svg";
import dunes from "./dunes.svg";
import orbit from "./orbit.svg";
import prism from "./prism.svg";

export const CARD_BGS = [
  { id: 1, name: "Aurora", src: aurora.src },
  { id: 2, name: "Horizon", src: horizon.src },
  { id: 3, name: "Dunes", src: dunes.src },
  { id: 4, name: "Orbit", src: orbit.src },
  { id: 5, name: "Prism", src: prism.src },
] as const;

export const cardBgSrc = (n: number | string | null | undefined): string | null => CARD_BGS.find((b) => String(b.id) === String(n ?? ""))?.src ?? null;

/** The ground a card stands on: its picture, else its field's own colours as a deep gradient, so every card has a picture-like face. */
export function cardGround(n: number | string | null | undefined, hue: { solid: string; deep: string }): React.CSSProperties {
  const src = cardBgSrc(n);
  return src
    ? { backgroundImage: `url(${src})`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: `radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, ${hue.solid} 85%, white 15%) 0%, transparent 55%), linear-gradient(150deg, ${hue.solid} 0%, ${hue.deep} 62%, #120a1f 100%)` };
}
