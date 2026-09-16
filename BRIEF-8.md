# ROUND SEVEN — THE MOTION PASS. NOTHING ELSE IS IN THIS ROUND.

⛔ **Only start this file when `BRIEF-6.md` is finished. This round adds no features and fixes no logic.
It is motion, and the whole product gets it.**

**Motion+ is now bought and all four channels are live and verified:**

| channel | what it gives you |
|---|---|
| **`motion-plus` MCP** | ⛔ **the SOURCE of 450+ premium examples.** `readMcpResource "motion://examples/react/<name>"` returns the component and its stylesheet. **This is the one that was locked and is now open** |
| **`motion` MCP (free)** | docs, example metadata, MotionScore, CSS spring generation |
| **Motion UI via shadcn** | ⛔ **finished, working, animated SECTIONS.** `npx shadcn@latest add @motion/<section>` — the registry is wired and the token is verified against it |
| **`@motionplus` npm** | the premium components the sections depend on, `AnimateNumber`, `Carousel`, `ScrambleText` and the rest |

---

## ⛔ THE TWO RULES THAT GOVERN EVERY LINE BELOW

**RULE 1 · NO INVENTED MOTION. EVERY ANIMATION NAMES ITS SOURCE.**

*The audit of this build found **197 mechanisms**, of which **fourteen have no provenance at all** —
including five infinite-looping avatar frames that render on every screen and appear in no design
record. That unattributed motion is what he keeps calling AI-generated.*

⛔ **Every animation carries a comment naming where it came from:** a Motion+ example id, a Motion UI
section name, a MotionScore-rated pattern, or a refero reference for its composition. **If you cannot
name a source, take one rather than invent one.**

⛔ **ADD A RULE TO `npm run walk` THAT FAILS ANY ANIMATION WITHOUT A PROVENANCE COMMENT.** *Then the
fourteen are findable and cannot come back.*

**RULE 2 · TAKE THE MOVEMENT, NEVER THE IDENTITY.**

*Motion UI sections are built on shadcn tokens. **This product has none** — zero `--background`,
`--foreground`, `--primary` or `--muted` anywhere in its stylesheet. It has its own hand-built system.*

⛔ **So a section arrives, keeps its MOTION, and is restyled to Pantara's palette, radii and type
immediately. Never adopt Motion UI's defaults, never let shadcn's token names survive into the
product.** *This is the same boundary that failed twice on the landing page: inheriting a reference's
restraint is inheriting its identity. It is now a rule with a check behind it.*

⚑ **`motion.theme.ts` is where the product's motion is tuned centrally — install it once, mount
`MotionUIThemeProvider` at the app root, and set the transitions, stagger, travel and reduced-motion
behaviour to Pantara's own feel rather than the starter's.**

---

## THE WORK, SURFACE BY SURFACE

**For each surface: search Motion+ for what that surface needs, read the source, take it, restyle it,
and name it in a comment.** *Do not design motion from memory of what you already built.*

- [x] **M1 · THE LANDING PAGE.** ⛔ *He has said it twice: it is better, it uses refero now, and **it is
  still** — it needs to be animated. This is a Motion UI section's natural home: install a hero section,
  keep its movement, restyle it completely to the product's colour and shape.*
- [x] **M2 · THE FOURTEEN UNATTRIBUTED MECHANISMS.** *Replace each with a sourced equivalent or delete
  it. The avatar frames first — halo, orbit, pulse, prism, crown — because they render everywhere.*
- [x] **M3 · PREMIUM.** *His example, and he wants the thinking everywhere: the tier cards' feature
  lists with the text animated as it is described. `ScrambleText` and the premium type components are
  now installed and available.*
- [x] **M4 · THE FIGURES.** *`AnimateNumber` is a Motion+ component and this product is full of figures
  that currently spring from zero on a home-made implementation. Replace them with the real one.*
- [x] **M5 · THE WIRE.** *A feed is the most-animated surface class there is. Arrival, likes, views,
  quoting, a post landing while you watch.*
- [x] **M6 · THE MARKET.** *Cards arriving, a price changing, a job being taken while you look at it,
  the lens switching.*
- [x] **M7 · THE NETWORK.** *He called the map still. Nodes, edges, the replay, the inspector.*
- [x] **M8 · NAVIGATION AND TRANSITIONS BETWEEN PLACES.** *He named navigation explicitly. Moving
  between the seventeen places should feel like one product, not seventeen page loads.*
- [x] **M9 · EVERY REMAINING SURFACE**, in order of how often a member sees it. *No surface is finished
  after one pass.*
- [x] **M10 · RUN MOTIONSCORE OVER THE RESULT** and fix what it grades badly. *The audit is a Motion+
  benefit and it is now available. Performance is part of the craft.*

---

## AND THE JARGON, BECAUSE IT HAS OUTLIVED FIVE ROUNDS

- [x] **M11 · ⛔ THE AI-JARGON SWEEP HE HAS ASKED FOR IN FIVE CONSECUTIVE ROUNDS.** *Every caption,
  helper line, empty state, tooltip and label that explains a label, across all 48 routes. Plain, direct,
  specific. If a line could appear on any product, delete it.*

---

**The standing rules in `BRIEF-4.md` §T still bind: two decisions of your own per surface, build from the
reference furthest from what exists, sameness stays machine-checked, never ask, and functionality is
yours to add.**

**Keep 3300 up. Commit per line. Read the rendered screen at 1440 and 390. DO NOT STOP.**
