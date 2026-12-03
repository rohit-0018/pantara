// A person's own colour and default picture, picked from their id so they wear the same one on the People tab and on their profile: one
// of the field colours (d-pr, d-ds, …) and the default picture of the same number (accounts PictureArt, default:0 to 7).
const HUES = ["d-pr", "d-ds", "d-in", "d-gr", "d-le", "d-cp", "d-it", "d-tk"] as const;

export function personLook(id: string): { hue: string; picture: string } {
  const n = [...id].reduce((v, ch) => (v * 31 + ch.charCodeAt(0)) % 9973, 7) % HUES.length;
  return { hue: HUES[n]!, picture: `default:${n}` };
}

/** Where the band's squares sit, in shares of its width and height: scattered, none on its edge. */
export const BRICKS: readonly [number, number][] = [[6, 30], [17, 62], [27, 22], [38, 58], [49, 28], [60, 66], [71, 24], [82, 56], [92, 34]];

/** A person's profile, under their company's record. */
export const profileHref = (handle: string, id: string) => `/record/${handle}/people/${id}`;
