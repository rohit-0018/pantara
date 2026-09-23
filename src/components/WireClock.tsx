"use client";
import * as React from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useTime, useTransform } from "motion/react";
import { SpringNum } from "./draw";
import { useMotionUITheme } from "./motion-ui/ui-theme";
import { NOW } from "@/lib/taxonomy";

/* ─── ROUND 9V · V-F3 · THE MINUTE — the Wire's signature moment ──────────────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The Wire is the only tab in this product
   whose subject is TIME. Every other tab is ordered by field, by member or by
   value; this one is ordered by when. And the line that says so — "Newest 3m
   ago · 7 today" — was a STRING COMPUTED ON THE SERVER, under a headline that
   reads "What just happened".

   ⚑ MEASURED, AND THIS IS THE FAULT: the route is `force-dynamic`, so that
   string is true at the instant of render and wrong from the next second on.
   Sit on the Wire for four minutes and it still says 3m. **The one number on
   the page that claims the page is live is the one number on the page that has
   stopped.** A feed whose clock is a screenshot is a feed nobody will believe
   the second thing about.

   So the signature is the clock, made real, and made VISIBLE:

   ① the age of the newest post counts up while you read it, digit by digit —
      3m becomes 4m because a minute passed, not because anything re-rendered;
   ② a hairline crosses the band once per real wall-clock minute, from the
      minute's own boundary, so a reader can SEE the clock running rather than
      be told it. It is not a progress bar: nothing completes at the end of it.
      It is a second hand, drawn as a line, and the Wire is a wire service;
   ③ ⛔ and the dot goes out. The band claims "live" only while the newest thing
      on the platform is under an hour old, and that claim EXPIRES ON SCREEN —
      watch long enough and the pulse stops and the word changes, which is the
      one thing a static server string could never do. A strip that cannot admit
      a quiet hour is a strip nobody believes on a loud one; round three made
      that argument about the Breaking dot and then let this line go on lying.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION. The event is the
   passage of real time against a real timestamp from the record. Post something
   and the figure resets to zero in front of you. Empty the feed and the band
   says the feed is empty rather than miming a clock.

   MOTION SOURCES, both resolved through the MCP and read in full:

   · the clock — ONE `useTime()`, every derived rate a `useTransform` off it,
     motion://examples/react/use-time, saved to `notes/motion/use-time.tsx`.
     ⚑ ONE value for the age, the hairline and the liveness. No `setInterval`,
     no per-element timer, and nothing that can drift out of step with itself.
   · the figure — Motion+'s `AnimateNumber` through this product's `SpringNum`,
     motion://docs/react/react-animate-number.
   · the unit word swapping when the age crosses m → h → d — Motion's
     `AnimatePresence` `mode="wait"` triple, motion://examples/react/exit-animation
     (MotionScore S), saved to `notes/motion/exit-animation.tsx`.

   ⛔ AND THE THING THIS BUILD FOUND, WHICH IS THE REAL FINDING OF THE TAB AND
   WAS A FAULT OF MY OWN MAKING FOR ABOUT TEN MINUTES: **THIS PRODUCT'S PRESENT
   IS A FIXED CONSTANT.** `NOW` in `lib/taxonomy.ts` is `Date.UTC(2026, 8, 12,
   9, 0, 0)` — noon of the record, frozen — and every `ago`, every `dayLabel`,
   every deadline and every breaking threshold in sixty-three routes is measured
   against it. The seed is dated against it too.

   The first version of this component read `Date.now()`, and the band
   immediately said **"Newest 6 days ago"** beside a feed whose own rows said
   `4m` and whose day mark said **Today**. Two clocks on one screen disagreeing
   by six days, and mine was the new one. A live clock in a fixed-time fixture
   does not make the page more honest; it makes it argue with itself.

   ⛔ SO THE ORIGIN IS `NOW` AND THE CLOCK RUNS FORWARD FROM IT. The product
   asserts its present is 12 September 2026, 09:00; the Wire's clock does not
   contradict that assertion, it CONTINUES it. `useTime()` counts from mount at
   zero, so the instant is `NOW + t` — which means the age the band shows agrees
   to the character with the age the forty-two rows below it show, and then both
   of them move. ⚑ It also removes the hydration question entirely: the server
   renders `NOW`, the client's first frame renders `NOW + 0`, and there is no
   `Date.now()` anywhere in the file to disagree about (V-H2).

   *Reverse by:* dating the seed against the wall clock, at which point `NOW`
   becomes `Date.now()` in one file and this component needs no change at all —
   which is the test that the origin is held in the right place.

   ⛔ Under `prefers-reduced-motion` and under the `minimal` kill-switch the
   hairline is not drawn and the figure does not spring — but the CLOCK STILL
   RUNS, because a wrong number is not an accessibility feature. The age still
   updates; it simply arrives without a journey.                                */

const MIN = 60_000, HOUR = 3_600_000, DAY = 86_400_000;

/** the product's own `ago` split into its two halves, so the figure can move
 *  and the word can swap independently of it */
function split(ms: number): { n: number; unit: "s" | "m" | "h" | "d"; word: string } {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return { n: s, unit: "s", word: s === 1 ? "second ago" : "seconds ago" };
  const m = Math.floor(ms / MIN);
  if (m < 60) return { n: m, unit: "m", word: m === 1 ? "minute ago" : "minutes ago" };
  const h = Math.floor(ms / HOUR);
  if (h < 24) return { n: h, unit: "h", word: h === 1 ? "hour ago" : "hours ago" };
  const d = Math.floor(ms / DAY);
  return { n: d, unit: "d", word: d === 1 ? "day ago" : "days ago" };
}

export function WireClock({
  newestAt, today, reach, tone, served,
}: {
  /** the real timestamp of the newest post in the feed, from the record */
  newestAt: number | null;
  today: number;
  reach: string | null;
  tone: string;
  /** ⛔ ROUND 21 · D6 · THE WALL CLOCK AT THE INSTANT THE PAGE WAS SERVED,
   *  PASSED IN RATHER THAN READ HERE. `D5` wrote `Date.now()` into this
   *  component's render, which is a different number on the server and on the
   *  client — **React reported a hydration mismatch on the Wire's masthead
   *  every time the newest post was a written one**, and the whole subtree was
   *  thrown away and re-rendered on the client. *The route is `force-dynamic`,
   *  so the server already knows the number; sending it makes the first client
   *  render identical and the clock starts ticking from it.* */
  served: number;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;

  /* ⛔ TWO RATES OFF ONE CLOCK, AND THE SPLIT IS THE POINT. The HAIRLINE is a
     motion value straight off `useTime()` — sixty frames a second, never
     through React, so a second hand moves like a second hand. The READING is
     state and changes once per second, because a figure that re-renders at
     60fps is a figure nobody can read and forty wasted renders a second on a
     page holding forty-two posts. One clock, two rates, no drift. */
  const time = useTime();
  const [elapsed, setElapsed] = React.useState(0);
  const seconds = useTransform(time, (t) => Math.floor(t / 1000));
  useMotionValueEvent(seconds, "change", (s) => setElapsed(s * 1000));
  const through = useTransform(time, (t) => ((NOW + t) % MIN) / MIN);
  const head = useTransform(through, (v) => `${(v * 100).toFixed(3)}%`);

  if (newestAt === null) {
    return (
      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
        Nothing has been posted yet. When the first line goes up it is dated, and this says how old it is.
      </span>
    );
  }

  /* ─── ROUND 21 · D5 · THE TRUE AGE, WHOEVER WROTE THE POST ────────────────

     ⛔ **THIS LINE WAS `NOW + elapsed - newestAt` AND IT WAS RIGHT UNTIL `D5`.**
     The comment sixty lines up is its own author explaining why: a live clock
     beside a pinned feed made the band say *"Newest 6 days ago"* over rows
     reading `4m`, *"and mine was the new one."* **They were right to pin it
     then and it is exactly wrong now — because this is the round that puts a
     row in the feed the pinned clock did not generate.**

     ⚑ **DRIVEN BEFORE THE REPAIR: a member's post carries a WALL-CLOCK stamp,
     about ten days AHEAD of `NOW`. The feed sorts newest-first, so that post
     becomes the newest, `age` goes NEGATIVE, `split` clamps at zero and
     `live = age < HOUR` is true — so the masthead reads "Live · 0 seconds ago"
     and stays there for as long as the server is up.** *`D5` would have gone
     green while the largest text on the surface was wrong.*

     ⛔ **SO THE ORIGIN IS WHICHEVER CLOCK THE NEWEST POST WAS WRITTEN BY.** A
     seeded post is measured from the pinned present; a written one from the
     wall clock it carries. **Two clocks in the record means the reading picks
     the one its subject belongs to — which is not two clocks on one screen,
     it is one clock per fact.** *`D8` is where the pin retires generally; this
     is the one instance `D5` cannot leave for it, because `D5` creates it.* */
  /* ─── ROUND 21 · D8 · ONE PRESENT, FOR BOTH KINDS OF ROW ──────────────────
     ⛔ **`D5` GAVE THIS LINE TWO ORIGINS — the wall clock for a written post and
     the pin for a seeded one — and that was right for exactly one round.** *Once
     `ago()` reads every row against the present, a pinned masthead over
     wall-clock rows is `WireClock.tsx:62`'s own fault turned around: two clocks
     on one screen, disagreeing by the age of the pin.* **The band reads the same
     clock the rows under it read.**
     ⚑ `elapsed` is 0 on the server and on the first client render, so both draw
     the same figure; it ticks from there. */
  const origin = served + elapsed;
  const age = origin - newestAt;
  const { n, word } = split(age);
  const live = age < HOUR;

  return (
    <span className="wc" data-live={live ? "true" : "false"} style={{ ["--wc-hue" as string]: tone }}>
      <span className="wc-read">
        {/* ⛔ THE BAND SAYS WHICH OF THE TWO STATES IT IS IN, IN A WORD. A
            coloured dot beside a number is a convention the reader has to
            already know; "Quiet" is the Wire admitting, in its own masthead,
            that nothing has landed in an hour. Round three made exactly this
            argument about the Breaking dot — "a strip that cannot admit a quiet
            day is a strip nobody will believe on a loud one" — and then left
            the line above it unable to admit one. ⚑ And it is the state that
            CHANGES: post something and this word is "Live", in front of you,
            because the figure beside it went to zero. */}
        <b className="wc-state">{live ? "Live" : "Quiet"}</b>
        <span className="wc-newest">
          newest
          {still
            ? <b className="fig">{n}</b>
            : <SpringNum value={n} size={13} weight={700} tone="var(--color-ink)" className="wc-fig" />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.i key={word}
              initial={still ? false : { transform: `translateY(${theme.travel.hover}px)` }}
              animate={{ transform: "translateY(0px)" }}
              exit={still ? {} : { transform: `translateY(-${theme.travel.hover}px)` }}
              transition={{ type: "spring", stiffness: theme.transitions.ui.stiffness, damping: theme.transitions.ui.damping }}
            >{word}</motion.i>
          </AnimatePresence>
        </span>

        {today > 0 && <i className="wc-sep">·</i>}
        {today > 0 && (
          <span className="wc-today">
            {still ? <b className="fig">{today}</b> : <SpringNum value={today} size={13} weight={700} tone="var(--color-ink)" className="wc-fig" />}
            <i>today</i>
          </span>
        )}

        {/* ⛔ THE DANGLING SEPARATOR, CAUGHT AT 390 AND NOWHERE ELSE. The
            reach clause carried its own leading "·", and at 390 the band wraps
            — so the second line opened on a bullet with nothing before it.
            A separator belongs BETWEEN two things; it is a separate element
            now, and below 560 it is not drawn and the clause takes the line. */}
        {reach && reach !== "Today" && <i className="wc-sep wc-sep-reach">·</i>}
        {reach && reach !== "Today" && <i className="wc-reach">reaching back to {reach}</i>}
      </span>

      {/* ⛔ THE SECOND HAND, AND IT IS A HAND AND NOT A PROGRESS BAR. Nothing
          completes when it reaches the end; it returns to the left and goes
          again, because a minute is not a task. It sits UNDER the reading and
          not above it — above, it read as an underline on the headline, which
          is how the first version rendered and is the second thing the screen
          caught today. */}
      <span className="wc-line" aria-hidden>
        {!still && <motion.i style={{ scaleX: through }} />}
        {!still && <motion.b style={{ left: head }} />}
      </span>
    </span>
  );
}
