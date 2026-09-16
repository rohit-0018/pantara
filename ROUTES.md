# ROUTES.md — the tab-to-route ownership map

**Generated from `src/lib/progression.ts` and the `src/app/` tree, not written by hand.** It exists so
that twenty-two agents reading the same product cannot clobber each other, and so that every route in
the build has exactly one owner.

⛔ **THIS FILE GRANTS NOBODY WRITE ACCESS.** A tab agent writes one file and one file only:
`notes/<tab>.md`. The "shared files it reads" column below is information for the co-ordinating pass —
it tells the single writer which changes must be queued rather than made inside a tab's work.

---

## Twenty-two tabs, and how the list was derived

`src/lib/progression.ts` lists nineteen places. It is the authority and it is also **incomplete**, which
is a finding rather than an error to paper over:

- **The Workshop (`/make`) is not in it.** It was added in round seven and nothing unlocks it. A member
  reaches it from the rail, from their own record and from the Analyst, but the progression — the thing
  that answers "what have I unlocked" — does not know it exists.
- **The front door (`/welcome`) is not in it and never will be**, because it is the surface you see
  before you have an account. It is still a tab and he has rejected it three times.
- **Home (`/`) is not in it either.** It is the index — the founder's window — and it renders on every
  session. A surface nobody owns is a surface nobody sweeps, so it gets a row.

⚑ **Queued for the co-ordinating pass, not fixed here:** `progression.ts` defines both the unlock order
AND the tab list, and `BRIEF-9.md` §Lens 6 re-opens the unlock logic explicitly. Changing it mid-sweep
would change what the sweep is iterating. The Workshop's absence is the first evidence that the file
needs re-deciding.

---

## Routes with no tab of their own, and who owns them

A detail route is owned by the tab whose job it completes. These were unclaimed and are now assigned:

| route | owner | why |
|---|---|---|
| `/brick/[code]` | **The Market** | a job's own page is the market's object opened |
| `/block/[id]` | **The Workshop** | a project is what the Workshop produces; the Market only lists them |
| `/society/[id]` | **The Societies** | a room opened |
| `/venture/[id]` | **My Work** | a venture is the container a member's own work sits in |
| `/` | **Home** | its own tab, for the reason above |

---

## The tabs

### Pantara Analyst  `analyst`

| | |
|---|---|
| **routes** | /analyst |
| **files it owns** | `src/app/analyst/page.tsx` · `src/components/AnalystChat.tsx` · `src/components/AskBox.tsx` · `src/lib/working.ts` |
| **shared files it reads** | `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/accept.ts` · `lib/content.ts` · `lib/credits.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` |

### The Clerk  `clerk`

| | |
|---|---|
| **routes** | /clerk |
| **files it owns** | `src/app/clerk/page.tsx` · `src/components/ClerkDoc.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/HouseGate.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/content.ts` · `lib/fmt.ts` · `lib/house.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` |

### The Consensus  `consensus`

| | |
|---|---|
| **routes** | /consensus · /consensus/[view] |
| **files it owns** | `src/app/consensus/[view]/page.tsx` · `src/app/consensus/page.tsx` · `src/components/Cartogram.tsx` · `src/components/SavedViews.tsx` · `src/components/Spread.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Layer.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/consensus.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### Pantara Flows  `flows`

| | |
|---|---|
| **routes** | /flows |
| **files it owns** | `src/app/flows/page.tsx` · `src/components/FlowCanvas.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/HouseGate.tsx` · `components/Shell.tsx` · `components/prim.tsx` · `lib/credits.ts` · `lib/fmt.ts` · `lib/house.ts` · `lib/palette.ts` |

### Home — the index  `home`

| | |
|---|---|
| **routes** | / |
| **files it owns** | `src/app/layout.tsx` · `src/app/page.tsx` · `src/components/MotionRoot.tsx` · `src/lib/manifest.ts` |
| **shared files it reads** | `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/consensus.ts` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/surfaces.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### The Inbox  `inbox`

| | |
|---|---|
| **routes** | /inbox |
| **files it owns** | `src/app/inbox/page.tsx` · `src/components/InboxView.tsx` · `src/components/Outside.tsx` · `src/lib/outside.ts` |
| **shared files it reads** | `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/content.ts` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/seed.ts` |

### Pantara Life  `life`

| | |
|---|---|
| **routes** | /life · /life/[handle] |
| **files it owns** | `src/app/life/[handle]/page.tsx` · `src/app/life/page.tsx` · `src/components/LifeCard.tsx` · `src/components/LifeMatches.tsx` · `src/components/TwoCards.tsx` · `src/lib/life.ts` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Follow.tsx` · `components/Picture.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/escalation.ts` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/social.ts` · `lib/standing.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### The Workshop  `make`

| | |
|---|---|
| **routes** | /make · /make?t=accept · /block/[id] |
| **files it owns** | `src/app/make/page.tsx` · `src/app/block/[id]/page.tsx` · `src/components/Accept.tsx` · `src/components/MakeDesk.tsx` · `src/lib/making.ts` |
| **shared files it reads** | `components/Shell.tsx` · `components/brick.tsx` · `components/prim.tsx` · `lib/accept.ts` · `lib/blocks.ts` · `lib/escalation.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` · `lib/types.ts` · `components/block.tsx` · `components/draw.tsx` |

### The Market  `market`

| | |
|---|---|
| **routes** | /market · /market/[lens] · /brick/[code] |
| **files it owns** | `src/app/market/[lens]/page.tsx` · `src/app/market/page.tsx` · `src/app/brick/[code]/page.tsx` · `src/components/BrickWall.tsx` · `src/components/FilterBar.tsx` · `src/components/Tape.tsx` · `src/components/lenses.tsx` · `src/lib/market.ts` · `src/lib/match.ts` · `src/components/Approve.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Layer.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/brick.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/blocks.ts` · `lib/consensus.ts` · `lib/escalation.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` · `lib/types.ts` · `components/Authored.tsx` · `components/block.tsx` · `lib/content.ts` · `lib/standing.ts` |

### Money  `money`

| | |
|---|---|
| **routes** | /money · /money/[view] |
| **files it owns** | `src/app/money/[view]/page.tsx` · `src/app/money/page.tsx` · `src/components/Export.tsx` · `src/components/MoneyMap.tsx` · `src/lib/money.ts` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Layer.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/brick.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/types.ts` |

### The Network  `network`

| | |
|---|---|
| **routes** | /network |
| **files it owns** | `src/app/network/page.tsx` · `src/components/NetworkMap.tsx` |
| **shared files it reads** | `components/ActBtn.tsx` · `components/Doorway.tsx` · `components/Picture.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/brick.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/rng.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### Onboarding  `onboarding`

| | |
|---|---|
| **routes** | /onboarding |
| **files it owns** | `src/app/onboarding/page.tsx` · `src/components/Onboard.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` |

### Premium  `premium`

| | |
|---|---|
| **routes** | /premium |
| **files it owns** | `src/app/premium/page.tsx` · `src/components/Frames.tsx` · `src/components/Tiers.tsx` · `src/lib/pricing.ts` · `src/lib/progression.ts` |
| **shared files it reads** | `components/ActBtn.tsx` · `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/blocks.ts` · `lib/consensus.ts` · `lib/content.ts` · `lib/credits.ts` · `lib/escalation.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/surfaces.ts` · `lib/taxonomy.ts` |

### The Race  `race`

| | |
|---|---|
| **routes** | /race |
| **files it owns** | `src/app/race/page.tsx` · `src/lib/race.ts` |
| **shared files it reads** | `components/Doorway.tsx` · `components/Picture.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/blocks.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/taxonomy.ts` |

### My Record  `record`

| | |
|---|---|
| **routes** | /record · /record/[handle] · /record/[handle]/[list] |
| **files it owns** | `src/app/record/[handle]/[list]/page.tsx` · `src/app/record/[handle]/page.tsx` · `src/app/record/page.tsx` · `src/components/Credential.tsx` · `src/components/Wall.tsx` |
| **shared files it reads** | `components/Follow.tsx` · `components/Layer.tsx` · `components/Picture.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/accept.ts` · `lib/blocks.ts` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/social.ts` · `lib/standing.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### SEO & GEO  `seo`

| | |
|---|---|
| **routes** | /seo |
| **files it owns** | `src/app/seo/page.tsx` |
| **shared files it reads** | `components/Doorway.tsx` · `components/HouseGate.tsx` · `components/Shell.tsx` · `components/prim.tsx` · `lib/credits.ts` · `lib/fmt.ts` · `lib/house.ts` · `lib/palette.ts` · `lib/taxonomy.ts` |

### The Societies  `societies`

| | |
|---|---|
| **routes** | /societies · /society/[id] |
| **files it owns** | `src/app/societies/page.tsx` · `src/app/society/[id]/page.tsx` · `src/components/Probe.tsx` · `src/components/SocietyCard.tsx` |
| **shared files it reads** | `components/ActBtn.tsx` · `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/content.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/rng.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/taxonomy.ts` · `lib/types.ts` · `components/Follow.tsx` · `components/Picture.tsx` · `components/block.tsx` · `components/brick.tsx` · `lib/blocks.ts` · `lib/social.ts` |

### Trust & Safety  `trust`

| | |
|---|---|
| **routes** | /trust |
| **files it owns** | `src/app/trust/page.tsx` |
| **shared files it reads** | `components/ActBtn.tsx` · `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/content.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### The Front Door  `welcome`

| | |
|---|---|
| **routes** | /welcome |
| **files it owns** | `src/app/welcome/page.tsx` · `src/components/Canvas.tsx` · `src/components/Mark.tsx` · `src/components/Statement.tsx` |
| **shared files it reads** | `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/taxonomy.ts` · `lib/types.ts` |

### The Wire  `wire`

| | |
|---|---|
| **routes** | /wire |
| **files it owns** | `src/app/wire/page.tsx` · `src/components/Composer.tsx` · `src/components/PostCard.tsx` · `src/components/Standing.tsx` · `src/components/Ticker.tsx` · `src/components/WireFlank.tsx` · `src/components/charts.tsx` · `src/lib/wire.ts` |
| **shared files it reads** | `components/Picture.tsx` · `components/Shell.tsx` · `components/brick.tsx` · `components/icons.tsx` · `components/prim.tsx` · `lib/blocks.ts` · `lib/consensus.ts` · `lib/fmt.ts` · `lib/network.ts` · `lib/palette.ts` · `lib/rng.ts` · `lib/seed.ts` · `lib/standing.ts` · `lib/taxonomy.ts` |

### My Work  `work`

| | |
|---|---|
| **routes** | /work · /venture/[id] |
| **files it owns** | `src/app/work/page.tsx` · `src/app/venture/[id]/page.tsx` · `src/components/WorkActs.tsx` |
| **shared files it reads** | `components/Authored.tsx` · `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/block.tsx` · `components/brick.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/blocks.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` · `lib/types.ts` · `components/Follow.tsx` · `components/Picture.tsx` · `lib/content.ts` · `lib/social.ts` |

### The Workroom  `workroom`

| | |
|---|---|
| **routes** | /workroom |
| **files it owns** | `src/app/workroom/page.tsx` · `src/components/CallRoom.tsx` · `src/components/ClerkDoor.tsx` |
| **shared files it reads** | `components/ActBtn.tsx` · `components/Doorway.tsx` · `components/Room.tsx` · `components/Shell.tsx` · `components/draw.tsx` · `components/prim.tsx` · `lib/content.ts` · `lib/fmt.ts` · `lib/palette.ts` · `lib/seed.ts` · `lib/taxonomy.ts` |

---

## ⛔ SHARED FILES — the co-ordinating pass owns every one of these

**Thirty-one files are read by more than one tab. No tab agent may propose editing one directly; it
names the change it wants in `notes/<tab>.md` and the co-ordinating pass makes it once.**

| file | tabs that read it |
|---|---|
| `src/lib/palette.ts` | 22 |
| `src/components/Shell.tsx` | 21 |
| `src/components/prim.tsx` | 21 |
| `src/lib/seed.ts` | 20 |
| `src/lib/fmt.ts` | 20 |
| `src/lib/taxonomy.ts` | 19 |
| `src/components/draw.tsx` | 18 |
| `src/components/Room.tsx` | 17 |
| `src/components/Doorway.tsx` | 15 |
| `src/lib/types.ts` | 12 |
| `src/lib/content.ts` | 9 |
| `src/components/icons.tsx` | 9 |
| `src/lib/standing.ts` | 9 |
| `src/lib/blocks.ts` | 8 |
| `src/lib/network.ts` | 7 |
| `src/components/Picture.tsx` | 7 |
| `src/components/brick.tsx` | 7 |
| `src/lib/consensus.ts` | 5 |
| `src/components/ActBtn.tsx` | 5 |
| `src/lib/credits.ts` | 4 |
| `src/components/Layer.tsx` | 4 |
| `src/components/Follow.tsx` | 4 |
| `src/lib/escalation.ts` | 4 |
| `src/lib/social.ts` | 4 |
| `src/components/block.tsx` | 4 |
| `src/lib/accept.ts` | 3 |
| `src/components/HouseGate.tsx` | 3 |
| `src/lib/house.ts` | 3 |
| `src/lib/rng.ts` | 3 |
| `src/lib/surfaces.ts` | 2 |
| `src/components/Authored.tsx` | 2 |
**And four files no tab imports directly but every tab inherits:**

| file | what it governs |
|---|---|
| `src/app/globals.css` | the whole palette, type, radii, and every shared keyframe |
| `src/app/layout.tsx` | the fonts and the motion theme mount |
| `motion.theme.ts` | five named transitions, stagger, travel, reduced motion |
| `src/components/MotionRoot.tsx` | mounts the theme and emits it as CSS properties |

---

## ⛔ THE SHARED-CHROME LIST — round one's fix pass walks exactly this

**Bounded on purpose: fix what is BROKEN, not what could be better.** Improvement is what rounds two to
five are for. The list is every component above read by five or more tabs, plus the two faults named in
the brief.

| component | read by | triage |
|---|---|---|
| `src/components/Shell.tsx` | 25 | the rail, the topbar, and **the credits control that hides between items** |
| `src/components/prim.tsx` | 25 | Label · Fig · Money · Chip · Btn · Panel · H · Empty · StateMark |
| `src/components/draw.tsx` | 21 | SpringNum · Dial · StackBar · Deplete · Area · Columns · Stagger |
| `src/components/Room.tsx` | 20 | the coloured band every surface is built from |
| `src/components/Doorway.tsx` | 15 | the head every tab opens with — **and the biggest single source of tab-to-tab repetition** |
| `src/components/brick.tsx` | 10 | the card and the row, on ten tabs |
| `src/components/icons.tsx` | 9 | every glyph |
| `src/components/Picture.tsx` | 7 | avatars and frames |
| `src/components/ActBtn.tsx` | 6 | every act that writes |
| `src/components/block.tsx` | 4 | the tie, the tag, the graph, the pay shape |

⚑ **The Wire's right-hand column is NOT on this list.** The brief flags it as a possible shared-layout
fault; it is not. `src/components/WireFlank.tsx` is imported by `/wire` alone, so the sticky behaviour
belongs to the Wire's own round-two pass.
