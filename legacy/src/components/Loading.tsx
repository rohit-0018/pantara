import { Shell } from "./Shell";
import { SURFACE_BY_SLUG } from "@/lib/surfaces";
import { SURFACE_HUE } from "@/lib/palette";

/* ─── ROUND 10 · §AN · ONE LOADING LANGUAGE, AND IT IS THE ARRIVAL'S ──────────

   HIS ASK, 19 SEPTEMBER: *"That animation with the logo of when you click log
   out to the door — I want that to be the same animation which happens instead
   of the current loading animation in the main application."*

   MOTION SOURCE · `motion://examples/react/loading-line-reveal`, the same
   example `components/Arrival.tsx` is built from and the same polygon, taken
   verbatim: a cut that reaches into the middle along a hairline and opens that
   hairline vertically. The source's own comment explains why it cannot be an
   `inset()` — an inset leaves the middle VISIBLE and this needs the middle
   PUNCHED OUT. Same mark, same polygon, same springs.

   ⛔ §AN2 · THE SAME LANGUAGE, A DIFFERENT AMPLITUDE, AND THE AMPLITUDE IS
   MEASURED RATHER THAN CHOSEN. `node scripts/suspend.mjs` drives a real
   client-side navigation into all twenty routes and records how many
   milliseconds the loading boundary is actually MOUNTED:

       shortest  220ms   /societies
       median    360ms
       p90      1000ms
       longest  1750ms   /market

   ⚑ And `--warm` changes almost nothing — 327ms median cold against 396ms warm
   — so this is not compilation, it is the seed work the server component does.
   A number that does not move when you warm the cache is a real number.

   SO, EVERY DURATION IN THE `.ld-*` CSS IS ONE OF THOSE FOUR:

     · the four cells land over **340ms**, which is the MEDIAN. On half of all
       navigations in this product the mark completes on the exact frame the
       page arrives, which is the whole statement and the reason it is not
       arbitrary;
     · the cut opens over **300ms**, inside the same beat;
     · the loop cycle is **1000ms**, which is the P90 — the mark dims and
       re-lands ONCE and by the end of that single repeat nine navigations in
       ten are already done. A second repeat happens only on the four routes
       that genuinely take a second.

   **Against the door: 2.2s net, 1.3s reveal, 620ms mark, 100ms stagger.** The
   route loader is 1/2.2 of the door's mark and 1/4.3 of its cut travel.
   *A door arrival plays once on a page visited once and ceremony is correct
   there. A route loader fires across twenty-one routes many times a session,
   and the same 2.2s would be infuriating by the fifth time.*

   ⛔ AND THE PHASE THAT IS DELIBERATELY NOT HERE. The door's cut has three
   movements — the mark lands, the cut opens, then the two edges are pulled
   apart to 0% and 100% and the curtain is gone. Only the first two are honest
   on a loader. **The third movement means "the page is here", and a loading
   boundary never learns that it is done — it is simply replaced by the route.**
   Animating an ending a component cannot know about is the thing a spinner
   does when it spins to 90% and waits.

   ⛔ AND THE AMPLITUDE IS THE TRAVEL, NOT THE DRAWING. At the door the polygon
   is punched out of a full-bleed ink curtain and travels 900px. Here it is
   punched out of the mark's own 92px tile and travels 92px. Same cut, same
   physics, one seventh of the distance — which is what "a different amplitude"
   has to mean if it is to mean anything measurable.

   ⛔ §AN4 · THE SKELETON IS GONE FROM HERE AND STAYS WHERE IT IS DOING A
   DIFFERENT JOB. `ROUND 9V` put three grey bones under this mark. They are
   deleted: they were a drawing of content that is about to exist, which the
   route itself renders 360ms later, and two drawings of one thing 360ms apart
   is the fault `BRIEF-14` spent a round removing. `components/Withheld.tsx`
   keeps its bones, because a tier withholding something FOREVER is not a route
   thinking for a third of a second.

   ⛔ COMPLETE AT REST, standing rule ①. Under `prefers-reduced-motion` or the
   `minimal` kill-switch the cut is open, all four cells are filled, and nothing
   loops — which still reads as "this is Pantara and it is working", because a
   whole mark is the mark.                                                     */

/* ⛔ §AN3 · AND THE THING DRIVING IT FOUND, WHICH IS WORSE THAN THE ANIMATION.
   `Shell` — the rail, the breadcrumb, the credits meter, the Analyst bar — is
   rendered by every `page.tsx` and by no layout. A route-level `loading.tsx`
   replaces the page, so **the entire application chrome vanished on every
   single navigation** and came back 360ms later. One mark on a blank white
   sheet, forty times a day. No loading animation could have fixed that, and
   nobody would have described the fault as "the loading animation is wrong" —
   they would have said the app flickers.

   So the loader carries the chrome. `slug` is all it needs: `SURFACES` already
   holds every route's name and `SURFACE_HUE` its hue, so one prop resolves the
   Shell, the room's colour AND the sentence. That is also why the twenty-one
   sentences moved OUT of the twenty-one files and into `SAID` below — §AN3
   asks for one component, and one component that reads twenty-one strings
   passed to it from twenty-one files is twenty-one copies with extra steps.

   ⚑ The real fix is `Shell` in a layout, where it would not remount at all.
   That is a restructure of every page in the product and it is written up in
   `FOUND-NOT-FIXED.md` rather than half-done inside a loading round. */
const SAID: Record<string, string> = {
  market: "What is open right now, by field, and what each one is worth",
  wire: "The last few days of the record",
  work: "What you hold, and what is waiting on somebody else",
  inbox: "Who is waiting on an answer",
  record: "Every delivery, and what the people who paid for it wrote",
  money: "What is held, what is owed and what has moved",
  analyst: "Reading your record before it answers",
  make: "Your bricks and your blocks",
  network: "Who has worked with whom, and how far out it reaches",
  consensus: "What the market has settled on",
  premium: "Your plan, your caps and what you have spent",
  race: "The boards, and what each one counts",
  societies: "The rooms, and who may walk into each",
  workroom: "Calls, rooms and what was agreed in them",
  clerk: "The contract, clause by clause",
  onboarding: "Where you are up to",
  trust: "Reports, restrictions and what survives them",
  seo: "Every market, measured",
  flows: "Your flows and what they have run",
  welcome: "The door",
};

/* ⛔ AND THE THREE DURATIONS LIVE IN `globals.css`, NOT HERE, BECAUSE THAT IS
   WHERE THEY RUN. 340ms landing, 300ms cut, 1000ms cycle — they were consts in
   this file for one draft, and a constant that no longer drives anything is a
   number two places disagree about the moment somebody tunes one of them. The
   `.ld-cut` and `.ld-cell` blocks carry them with the same derivation. */
const TILE = 92;                 /* the ink tile, the mark's own ground */

/* the mark: persimmon, two empty, confirm — `DESIGN.md · the mark`, and the
   order is the product's own argument, from asked to confirmed */
const MARK_CELLS = [
  { x: 0, y: 0, fill: "var(--color-brand)" },
  { x: 1, y: 0, fill: "rgba(255,255,255,.22)" },
  { x: 0, y: 1, fill: "rgba(255,255,255,.22)" },
  { x: 1, y: 1, fill: "var(--color-verified)" },
];

export function Loading({ slug }: {
  /** the route this is the loader for. Resolves the chrome, the room's hue and
   *  the sentence. Omitted at the root, where there is no route yet. */
  slug?: string;
}) {
  const surface = slug ? SURFACE_BY_SLUG[slug] : undefined;
  const hue = slug ? SURFACE_HUE[slug as keyof typeof SURFACE_HUE] : undefined;
  const body = <Mark what={slug ? SAID[slug] : undefined} />;
  /* the root has no route and therefore no chrome to keep */
  if (!surface) return body;
  return <Shell title={surface.name} hue={hue} wide>{body}</Shell>;
}

function Mark({ what }: { what?: string }) {
  return (
    <div className="ld" role="status" aria-live="polite">
      <span className="ld-tile" aria-hidden style={{ width: TILE, height: TILE }}>
        {/* the ink and the mark are clipped TOGETHER, so the mark is revealed
            BY the cut rather than sitting on top of it */}
        <span className="ld-cut">
          <span className="ld-ink" />
          <svg className="ld-mark" viewBox="0 0 32 32" width={TILE * 0.62} height={TILE * 0.62}>
            {MARK_CELLS.map((c, i) => (
              <rect key={i} x={c.x ? 16.5 : 7} y={c.y ? 16.5 : 7} width={8.5} height={8.5} rx={2.6} fill={c.fill} />
            ))}
          </svg>
        </span>
      </span>

      <span className="ld-said">{what ?? "Reading the record"}</span>
    </div>
  );
}
