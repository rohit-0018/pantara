/* §INVENTED · THE RAIL YOU CHOOSE
   His words: "you should be able to customise what tabs are displayed on the
   left, when you click on the rest, you can pin them to the left hand side or
   remove."

   The rail is a preference, so it lives in the browser and nowhere else. The
   default is the five places most people use every day; anything can be pinned
   beside them and anything can be removed. It survives a reload and never
   reaches the server, because which tabs somebody keeps is not the record's
   business. */

export const RAIL_KEY = "pantara.rail.v1";
/* ⛔ ROUND 18 · S2 + S14 · SIX, AND NOT EIGHTEEN. `BRIEF-18` S2: the rail carries
   where you GO OFTEN, and eighteen links would be the clutter he is describing —
   everything else is reached from the map on the front page and from the place
   it logically belongs to. S14 names the one destination that was missing
   entirely: there was no index of the projects you are IN. */
export const DEFAULT_RAIL = ["", "market", "work", "projects", "inbox", "wire"];

export function readRail(): string[] {
  if (typeof window === "undefined") return DEFAULT_RAIL;
  try {
    const raw = window.localStorage.getItem(RAIL_KEY);
    if (!raw) return DEFAULT_RAIL;
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.every((x) => typeof x === "string") ? v : DEFAULT_RAIL;
  } catch { return DEFAULT_RAIL; }
}

export function writeRail(v: string[]) {
  try { window.localStorage.setItem(RAIL_KEY, JSON.stringify(v)); } catch { /* private window */ }
  window.dispatchEvent(new CustomEvent("pantara:rail", { detail: v }));
}
