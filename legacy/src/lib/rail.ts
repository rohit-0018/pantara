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
/* ─── ROUND 20 · W1 · THE SLOT SWAPS, AND THE RAIL STAYS AT SIX ──────────────

   ⛔ **THE HALF YOU CAN REACH IS NOT IN THE RAIL AND THE HALF IN THE RAIL IS
   REACHABLE FROM NOWHERE.** *Driven: `/make` — the Workshop — has **20 href
   call sites across 14 files** and no rail tile. `/projects` has a rail tile
   and **ZERO inbound links** from anywhere outside its own directory.*

   ⚑ **THE BRIEF SAID 9 ACROSS 7 FILES FOR `/make`. IT IS 20 ACROSS 14** —
   refuted in place, and it makes the row's case stronger rather than weaker:
   `grep -rn '"/make\|'"'"'/make\|\`/make' src --include='*.tsx' --include='*.ts' | grep -v '^src/app/make/'`

   ⛔ **AND IT COSTS NOTHING, WHICH IS WHY IT IS FIRST.** *No link rewrites —
   `/projects` is referenced from nowhere. No new tile — the rail stays at six.
   And the colour fixes itself: `palette.ts` has a `make` hue and **no
   `projects` key**, so the tile that falls back to the front page's Persimmon
   today takes the Workshop's own Umber.*

   ⚑ **THE INDEX DOES NOT DIE AND THE OLD PATH KEEPS SERVING** — `readRail()`
   below returns the STORED rail whenever one exists, so anybody who has ever
   touched the pin control still has `projects` in their own browser. */
export const DEFAULT_RAIL = ["", "market", "work", "make", "inbox", "wire"];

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
