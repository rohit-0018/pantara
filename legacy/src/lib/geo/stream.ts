/* ─── ROUND 12 · §①b · G0b · THE GEO MODEL DRAWS FROM ITS OWN STREAM ─────────

   ⛔ ROUND SEVENTEEN'S LANDMINE, STATED FORWARDS: a deterministic seed is only
   deterministic if the SEQUENCE is. Deleting `consentToRecord` deleted its two
   `chance()` draws, every later draw on that stream shifted by two, a named
   call changed subject and a door's figure went 11 → 17 — green build, green
   types, green `walk`.

   # THIS ROUND ADDS A WHOLE DATA MODEL. OBSERVATIONS, ENGINE SURFACES, PROMPT
   # VERSIONS, VERDICTS, RETESTS. EVERY ONE OF THEM IS A DRAW.

   So not one of them touches a stream anything else draws from. `npm run seed`
   holds 10,632 rows of the existing record and it must read the same hash after
   this module lands as it did before it — and the gate PROVES that rather than
   this comment ASSERTING it.

   ── WHY KEYED AND NOT SIMPLY SEPARATE ──────────────────────────────────────

   A second shared trunk — `const r = mulberry(0x6e0)` at the top of the GEO
   module — would keep every existing surface safe and rebuild the landmine
   inside this one. Add an observation for a ninth market in March and every
   observation after it in the array re-rolls; the walk-back a member reads on
   `/seo` would then quietly describe different answers than it described in
   February, for no reason anybody could name.

   ⛔ SO A STREAM IS KEYED BY WHAT IT IS FOR. `geoStream("observation", id)` is
   that observation's own sequence and nothing else's. Adding a row cannot move
   a row. Deleting one cannot move a row. Reordering the table cannot move a
   row. **There is no sequence to shift, which is the only version of this that
   is actually safe rather than carefully arranged.**

   ── THE TWO RULES, AND `npm run seed` HOLDS BOTH ───────────────────────────

     ① Nothing under `src/lib/geo/` may call `mulberry` except this file.
     ② Nothing outside `src/lib/geo/` may call `geoStream`. It is this module's
        own generator, not a general-purpose way around the trunk.

   Both are checked by `npm run seed -- --streams`, which also refuses any file
   that draws and belongs to no chapter. A generator cannot slip past that gate
   by being new. */
import { mulberry, hash } from "../rng";

/* ⛔ THE NAMESPACE IS A UNION AND NOT A STRING, so a typo cannot silently open
   a ninth namespace that nothing else will ever collide with — which would look
   exactly like working code and produce a figure with no sibling. */
export type GeoKind =
  | "engine-surface"    /* one provider on one surface — an API is not an interface */
  | "prompt-set"        /* the governed list a market's prompts are drawn from */
  | "prompt-version"    /* one exact wording, frozen, with a version */
  | "observation"       /* the atom: one prompt version, one surface, one timestamp */
  | "proposal"          /* what the Analyst wrote */
  | "verdict"           /* what the Clerk would sign */
  | "retest"            /* the second reading, at the retest date */
  | "control";          /* the held-out set, drawn at retest time */

/* ⛔ A DUPLICATE KEY IS TWO FACTS DRAWN FROM ONE SEQUENCE and it is the only way
   left to get a coincidence in here: two call sites asking for the same
   (kind, key) get identical numbers, so an observation and its own retest could
   agree because they were the same draw rather than because the world agreed.
   It cannot be caught by reading the source — the keys are computed — so it is
   caught at the moment it happens, in development, once per collision. */
const TAKEN = new Set<string>();

export function geoStream(kind: GeoKind, key: string): () => number {
  const name = `geo:${kind}:${key}`;
  if (process.env.NODE_ENV !== "production") {
    if (TAKEN.has(name)) {
      console.warn(
        `[geo] ${name} was drawn twice. Two facts off one sequence agree because they are the ` +
        `same numbers, not because anything in the record agrees. Give the second one its own key.`,
      );
    }
    TAKEN.add(name);
  }
  return mulberry(hash(name));
}

/* the same key, as a stable integer — for the places that want a deterministic
   index or offset rather than a sequence, and would otherwise reach for a draw
   and burn one for no reason */
export const geoKey = (kind: GeoKind, key: string): number => hash(`geo:${kind}:${key}`);
