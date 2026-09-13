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
export const DEFAULT_RAIL = ["", "market", "work", "inbox", "wire"];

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
