import { NOW, DAY } from "./taxonomy";
import { now as clockNow } from "./clock";
import type { ConsiderationPart } from "./types";

/** Figures are monospace and split from their unit. Coinbase Trending anatomy. */
export function money(gbp: number): { figure: string; unit: string; negative: boolean } {
  /* Scale on magnitude, not on the signed value — otherwise every negative
     figure falls through to its raw digits. */
  const n = Math.abs(gbp);
  const sign = gbp < 0;
  if (n >= 1_000_000) return { figure: (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2), unit: "m", negative: sign };
  if (n >= 1_000) return { figure: (n / 1000).toFixed(n >= 100_000 ? 0 : 1), unit: "k", negative: sign };
  return { figure: String(Math.round(n)), unit: "", negative: sign };
}

export const gbp = (n: number) => `£${n.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

export function totalGbp(parts: ConsiderationPart[]) {
  return parts.reduce((s, p) => s + p.gbp, 0);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function date(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
}

export function dateLong(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function clock(ms: number, tz = 0): string {
  const d = new Date(ms + tz * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function stamp(ms: number): string {
  return `${date(ms)} ${clock(ms)}`;
}

/* ─── ROUND 21 · D8 · WHAT `NOW` IS, AND WHAT IT NEVER WAS ──────────────────

   ⛔ **THE LAW THIS PULLS AGAINST IS REAL AND IT IS NOT WEAKENED BY ONE WORD.**
   `CLAUDE.md`: *"Nothing measuring days-ago may call `Date.now()`."* It was
   earned — four times in round twenty the builder measured the fixture with the
   wall clock, disagreed with the brief, and was wrong, because every such figure
   is off by exactly the pin's age while looking for all the world like a stale
   document.

   ⛔ **THE LAW BINDS MEASURING THE FIXTURE. THIS FUNCTION DISPLAYS AN AGE.**
   *A gate, a drive, or any figure ABOUT the seeded record still uses `NOW` —
   and can still get it here, by passing it.* **What retires is the sentence
   "`NOW` is the present". It never was: it is the instant the FIXTURE WAS
   GENERATED**, and a seeded row's timestamp is a real instant that has already
   passed.

   ⚑ **AND THIS IS THE FIRST ROUND WHERE THE TWO CAN DIFFER.** Before `D5` every
   row in the product was generated, so `NOW` and the present were the same thing
   and nothing could tell them apart. **The moment a member writes a row the
   pinned clock did not generate, the present must be the present, or the two
   kinds of row cannot be ordered against each other at all.**

   ⛔ **THE CONSEQUENCE IS STATED, NOT DENIED: every seeded post reads older by
   exactly the pin's age** — the record was written relative to an instant that
   has since passed, and a record that never ages is a record pretending time
   stopped.

   ⚑ **WHAT IS NOT CHANGED, AND IT IS A BOUNDARY RATHER THAN AN OVERSIGHT:
   `until()` BELOW.** *A deadline is the fixture's own future. Reading it against
   the wall clock would retire jobs the record says are open and move every
   countdown on `/work`, the Gantt and every brick card by the pin's age — which
   is a change to what the record SAYS, not to how an age is read.* **Round 22
   owns a deadline that is a real date.** */
/* ⛔ ROUND 30 · M1 · ONE HOME. *Round 21's `D8` created this function and three
   security paths in the spine went on reading the fixture pin instead; `M1`
   separated the two clocks properly, and `lib/clock.ts` is now the only place
   this product asks the world what time it is.* **Kept as a name because thirty
   files call it and it reads better in a figure than `now()` does.** */
export const present = () => clockNow();

/** How old something is, read against the present — or against any clock the
 *  caller names. Pass `NOW` for the fixture's own reading. */
export function ago(ms: number, now: number = present()): string {
  const d = Math.round((now - ms) / DAY);
  if (d <= 0) {
    const h = Math.round((now - ms) / 3600_000);
    if (h <= 0) return `${Math.max(1, Math.round((now - ms) / 60_000))}m`;
    return `${h}h`;
  }
  if (d < 7) return `${d}d`;
  if (d < 56) return `${Math.round(d / 7)}w`;
  if (d < 365) return `${Math.round(d / 30)}mo`;
  return `${(d / 365).toFixed(1)}y`;
}

export function until(ms: number): { days: number; label: string; overdue: boolean } {
  const days = Math.round((ms - NOW) / DAY);
  if (days < 0) return { days, label: `${Math.abs(days)}d over`, overdue: true };
  if (days === 0) return { days, label: "today", overdue: false };
  return { days, label: `${days}d`, overdue: false };
}

export const pct = (n: number, dp = 0) => `${(n * 100).toFixed(dp)}%`;

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 1_000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Timezone labels for the two-clock rendering in the Workroom. */
export const TZ: Record<string, { label: string; offset: number }> = {
  GB: { label: "London", offset: 1 }, NG: { label: "Lagos", offset: 1 },
  DE: { label: "Berlin", offset: 2 }, SG: { label: "Singapore", offset: 8 },
  CH: { label: "Zurich", offset: 2 }, PT: { label: "Lisbon", offset: 1 },
  NL: { label: "Amsterdam", offset: 2 }, EE: { label: "Tallinn", offset: 3 },
  US: { label: "New York", offset: -4 }, IN: { label: "Bangalore", offset: 5.5 },
  BR: { label: "São Paulo", offset: -3 }, KR: { label: "Seoul", offset: 9 },
  JP: { label: "Tokyo", offset: 9 }, FR: { label: "Paris", offset: 2 },
  AE: { label: "Dubai", offset: 4 }, CA: { label: "Toronto", offset: -4 },
  ZA: { label: "Cape Town", offset: 2 }, AU: { label: "Melbourne", offset: 10 },
  AR: { label: "Buenos Aires", offset: -3 }, KY: { label: "George Town", offset: -5 },
};
