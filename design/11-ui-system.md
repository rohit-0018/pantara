# 11 · The UI system we keep, and what every screen owes

Source: `legacy/DESIGN.md` (v2), `legacy/SYSTEM-9.md`, `legacy/VOICE.md`,
`legacy/motion.theme.ts`, `legacy:src/app/globals.css`; SPEC §What every screen owes (8);
the client's own screenshots in SCOPE Figures 5–9.

## The lock (unchanged from the prototype; the client has seen it)

- **Colour as rooms.** Full-width bands with hard cuts, no gradients between them. Paper
  `#fbf9f7`, ink `#1b1420`, never pure black; brand persimmon `#FF4D2E`; dark rooms ink-violet
  `#160C27`.
  Text on persimmon is ink, not white: white measures 3.2:1 on `#FF4D2E` and fails AA for
  14px button text; ink measures 6:1 (axe, 2026-10-14). Secondary text on dark rooms is
  `--color-oink-2 #c6bdd6` (5.1:1 on brand-deep); the earlier `#b9aecb` read 4.1:1.
  The `a { color: inherit }` reset lives in `@layer base`: unlayered, it outranked every
  `text-*` utility on a link and silently recoloured them.
- **Twelve field hues** (PR `#2F6FED`, SC `#E02B54`, FE `#8B47E0`, TK `#F0A020`, IN `#0FA8A0`,
  LE `#27408B`, RS `#CC2BA8`, DS `#FF9159`, GR `#7BC618`, CM `#5F7392`, CP `#C79A18`, IT
  `#31B4EE`), each with `solid` (fills), `room` (pale ground), `deep` (text on room). A hue
  means a field and nothing else. Fields are data now, so hues live on the `fields` row
  (`hue_solid`, `hue_room`, `hue_deep`) and the CSS variables are generated from it.
- **Six state colours**: open steel `#5F7392`, held persimmon `#FF4D2E`, delivered amber
  `#F0A020`, confirmed/paid green `#12B76A` (green means "both confirmed" and nothing else),
  disputed crimson `#E02B54`, expired/handed-back grey `#98A2B3`.
- **Radii mean things**: pill 9999 = interactive; 20 = card; 14 = panel/row; 10 = control;
  40 = room. 0 does not exist. No circles except avatars.
- **No shadows.** Depth is colour layering, scale and overlap. (The prototype leaked one
  `--lift-pop` shadow token at four sites; it is not ported.)
  2026-11-09, awaiting the client's yes (feat/bklit-charts, its own commits so it reverts alone): a depth pass lifts this and the
  no-gradient rule: `--lift-1/2` shadows, glowing hue rooms with grain, display-face section headings with a colour mark, a plan-coloured
  Premium hero with a membership card, and `Tilt` (`src/ui/fx/Tilt.tsx`) on display cards only, never on forms; motion travels, never fades in from nothing.
- **One dropdown** (`src/ui/Select.tsx`, 2026-10-24): every `<Select>` keeps the native
  `<select>` as the control (forms, reset, tests) and wears our chevron; the mouse and the keyboard
  (arrows, Space, Enter, F4, or typing) open a 14px panel list in place of the browser's, with focus
  inside it; touch keeps the phone's own picker. Past ten options the list opens with a search box;
  a `hidden` option is a placeholder and is not listed. Hover is a soft fill; the keyboard adds a
  persimmon bar; resting the mouse at the list's edge scrolls it. A scroll closes the list only
  when it moves the select (a smooth scroll's last frame or another box scrolling leaves it open).
- **One face** (Checklist 35, 2026-12-17; was Archivo, Inter and JetBrains Mono): Inter for everything. `font-display`
  (≥28px, weight ≤900, line-height 0.88, tracking −0.04em) and `font-mono` (tabular figures) are still the class names, both
  Inter; only code shown as code (`code`, `pre`) uses the system monospace, which no page loads. Nine-rung scale:
  10 / 11.5 / 13 / 15 / 17.5 / 20 / 24 / 32 / 44.
- **Figures are drawn, not written**: Dial, Deplete, StackBar, Area, Columns, SpringNum
  from `draw.tsx`; every number springs to its value and never sits at zero when settled.
  In this app (2026-11-09): Dial, Columns and an unbroken Area draw with Bklit UI (`src/ui/charts`, MIT, Visx + Motion, pinned d3)
  through `src/ui/Charts.tsx`, with Pantara tokens and each field's own hue; Fig and Journey count with NumberFlow; an Area with an empty week keeps its broken line.
- **Motion tokens** (`motion.theme.ts`): snap 0.14s / ui 0.26s / gentle 0.58s / lively
  0.24s / ambient 1.9s / page 0.2s / signature 0.54s; ease `[0.16,1,0.3,1]`; stagger
  0.026/0.045/0.09; travel 3/12/34px; reduced-motion collapses to opacity. Rules: complete
  at rest; motion carries meaning; animation count does not grow with data; stagger only
  the first 12.
- **Back and Forward**: the top bar's first control (`ui/BackForward.tsx`): browser history when there is some, else the page's parent (`ui/parent-route.ts`: one path segment up; `/jobs/x` to Market, `/record/x` to Companies, `/money/invoices/x` to Money's invoices tab; top-level pages to Home); Forward only when history ahead exists. The page name is the bar's title (24px); the company and role beside it stay secondary (client call 2026-11-07). A page below another shows its parent before its name, as a quiet link ("Projects / Project", a plan's project code, an AI result's conversation): "up" is not "back", so the breadcrumb rows are gone (`ui/UpLink.tsx` `SetUp`, else the path's parent when it has a page of its own; user 2026-11-16).
- **Navigation**: a rail with five places (Home, Market, My Work, Inbox, Wire) + one door
  (`All`, ⌘K) to a switcher grouped by the job somebody came to do. Below 768px the rail
  becomes a bottom bar with the same five.
- **Voice** (`VOICE.md`): say it to somebody, then cut a third; no schema recitals, no
  "X is not a Y, it is a Z", no "we"; state labels are nouns (Open, Held, Delivered, Both
  ticked, Settled, Disputed, Expired, Handed back); a figure carries its denominator; a
  refusal names what is missing. The founder's own tab titles are used where he gave them
  ("Pay extra to make extra. Logical, no?" on Premium).

## The night theme (hamilton/uiexperiment; one theme for every page since 2026-11-18)

Tried on the Market first, then My Work, Money, Projects, Inbox, Wire, the Directory, the job
page and Home, each page wearing it on its own. Since 2026-11-18 it is the viewer's theme on
every page, night by default, light when they choose it:

- **One theme, read on the server.** The root layout reads the `pantara-night` cookie
  (`ui/theme` · `nightOn`) and renders `<html data-night>` itself, so every page, loading
  screen and walk between them is drawn in the chosen theme from its first frame. (Worn page
  by page, a page's leaving took the theme off and its loading screen painted light before
  the page arrived dark.) One token remap in `globals.css` turns the viewport near-black
  violet with ink-violet cards, rail and bar included. No component changes colour by hand.
- **Colours turn over in pairs at night.** Each state's and design colour's room (its pastel
  ground) becomes a dark panel tinted with it, and its deep (the ink on that room and on the
  page) becomes a light tint, so a deep on its room or on the page stays read. A field's
  colour that arrives as a literal from the record is written with `.hue-ink`; a field's or
  a state's room (`PRoom tone="hue"`) is `.hroom`, a tile at 40px. Ink on a solid colour
  (persimmon, amber, a field's solid: `inkOn`) is the literal `#1b1420`; a dark band that must
  stay dark in both themes is `brand-deep`, never `bg-ink` (the ink is white at night). Gold
  as words is `--color-gold-ink`; gold-deep stays the ink of the lit score badges.
- **The door as a counter.** Each page opens with one dark room (`PRoom tone="dark"`, never
  `lit`): the identity mark and the name, the question as the h1 (30/40px), one claim under
  it, the figures on the right where a counter keeps its till, and the page's one bright
  button. Search-first pages (Market, Directory) carry the one white pill; its box is itself
  the focus, so the global ring stays off it (`.mk-doorsearch`).
- **Persimmon is the one interactive colour.** A picked chip, tab or reading is
  `--color-brand` with the ink LITERAL `#1b1420` — the night remap flips `--color-ink` to
  white, and white on persimmon fails AA (the lock above). Quiet chips and hovers light in
  an 18–20% brand tint. A hue still means a field (or a kind, or a state) and nothing else.
- **The house hover grammar** (`.mk-rowwrap`/`.mk-row`, `.mk-cardwrap`/`.mk-card`, and
  `.mk-rule` for a card that keeps its hue's left rule): hover reads from a wrapper whose
  box never moves; the row or card inside lifts 2–3px and rings in its own hue
  (`--row-hue`). Depth is colour and travel — still no shadows. Reduced motion stills it.
- **A company card (2026-11-18, the Directory).** `.co-card`: the surface tinted from its top
  corner with the lead field's colour and a hairline ring in it (9% on paper, 26% at night),
  not a left rule, which bent round the 22px corners. The company's mark (its logo, else its
  identity square) heads it; the name's box covers the card, so a press anywhere opens the
  record and the controls sit above it. Fields are `.co-field` chips: the field's colour
  thinned for the ground, its deep shade for the words on paper, a light tint of it at night;
  never the pastel room on the dark. The door's field chips carry a dot in the field's colour.
  The list's logo is a record field like the rest: `redactForViewer` drops it where hidden.
- **The entrance.** `.arrive` (travel only, nothing hidden at rest) on the door, then each
  section at 60/90ms, then the first dozen rows or cards at 30ms steps from 120ms; the rest
  land together.

- **The Market as a feed (2026-11-01).** Three columns like a social feed: the left rail
  (`MarketNav`: the question, the readings, the brand button, the filters), the middle a
  single column of job posts (`JobPost`), the right rail (`MarketAside`: the search pill,
  the figures, the field spread, matched to you, settled lately; from `xl` only). Both
  rails stick only when the window is tall enough (`min-height:860px`) so a tall rail never
  traps its own content. Every open job is a post, inside a project or alone; projects are
  not grouped here any more (`MarketWall` stays for now, its fate is the client's call).
  The post's face (`PostFace`) wears the job's picture (`jobs.card_bg`, one of five in
  `jobs/ui/card-bg`, picked in step 5 of posting) or its field's own colours with the
  field's mark as a watermark. Depth: each post rises in on a scroll-driven 3D tilt
  (`.feed-3d`, `animation-timeline: view()`, browsers without it simply show the post) and
  tilts under a mouse (`TiltCard`, at most 4.5°, springs from `motion`). Reduced motion
  stills both. The feed pages by cursor eight at a time through a server action
  (`moreMarketAction`) that re-reads the filters from the URL, never from the client.
  A post (`JobPost`, 2026-11-05): the poster, the age and the brief on one line that opens
  in place (`PostBrief`); the face carries the field chip (corner = the field mark's 7px +
  its 4px inset) beside Solo job / Project job, the clock with its bar at the top right, the
  title, the price and how it pays (`paysWords`: when the money is held, the up-front share,
  "Milestone payment" for a project's step); a job nobody can take is locked across the face
  (`LOCKED`). Under it View KPIs opens the job's checks inside the card (`PostKpis`); Ask,
  Share (copies the link) and Save are icons. The post crossing the middle of the screen
  comes forward (scale 1.035) at full light; the others are a little dimmer. The six
  readings' icons move on their own and more on hover (`.lens-ico`); Hot right now is two
  other companies opening or saving a job in two days (`hotSql`, list and count alike).
  Feed | Grid (`ViewTabs`, `?view=grid`, 2026-11-08): the grid is the same jobs and filters as
  three cards to a row (twelve a page), with one side column carrying
  the readings, the filters and the day's figures; the right column is not drawn. Its cards
  are the feed's post drawn compact (`JobPost compact`), carrying everything the feed does.
  Locked for you: an open job that asks more of the viewer than they have (a licence, an
  investor check: `jobNeeds` in core/authz, the same code Accept runs; `jobLocksFor`) wears
  the lock with the need under it, darker and nearly grey; their own jobs never do.
  Switching Feed | Grid runs in a view transition: each post is named `post-<id>` (class
  `post`) and the side column, banner and tabs row are named parts, so every card carries
  from its place in one layout to the other on one spring (.72s) and nothing ghosts. No
  View Transitions or reduced motion: the plain link.

- **Motion on the new screens (2026-11-23).** The Project page, the Studio's templates,
  Business Analytics and SEO & GEO move the way the Market does, with one kit:
  `.scroll-rise` (a card rises out of a slight backward lean as it comes up the screen, one
  view timeline, no script), `TiltCard` (moved to `src/ui/TiltCard.tsx`; templates lean 4°,
  SEO checks 3°) and, inside a `Reveal` (`src/ui/motion.tsx`), marks that draw themselves once
  their box is on screen: `.draw-seg` / `.ring-draw` (a donut or ring strokes round),
  `.grow-x` / `.grow-y` (a bar grows from its start or its foot), `.pop` (a brick or a tile
  pops), `.line-draw` (a path with `pathLength="1"` draws along itself); a mark's turn is
  `--i`. `CountFigure` counts the number inside a figure ("£25.5k", "29%") when it comes on
  screen. On the project map the bricks land column by column (`.arrive`, `landsAt` in
  `map/NodeCard.tsx`); a brick is a white card with its field's rule down its left, persimmon over green for Pantara AI's, as before the card
  pictures (2026-11-27: the pictures' many colours were not what the client wanted; `brick/BrickCard` ruleOf, the medium brick and the details
  panel alike) and each link traces from its brick (`.map-draw`, a stroke in a mask over
  the link, so a dashed link keeps its dashes); the panel's chain grows link by link and the
  timeline's rail runs down with each mark popping. Nothing is hidden by the server: a mark
  waits only once the browser has it, and reduced motion neither waits nor plays.
- **Light or night (2026-11-08; on every page 2026-11-18).** Anybody may switch to the house's
  own light tokens with the switch in the top bar of every page, signed in or out
  (`ThemeSwitch` in `ui/Shell`, the `pantara-night=off` cookie for a year, `ui/night-cookie.ts`);
  the root layout reads it, so the choice holds everywhere and on a full load. The Market's readings
  each wear a colour of their own (an exception to "a hue means a field", asked for), Saved
  filters the feed in place (`?saved=1`), and the right column's figures read Total open and
  Total valued.
  On a card's picture the words stay white in both themes (the pictures are dark in either):
  at night over a long dark fade, in the light theme over no fade with a soft dark text shadow
  (`.face-plate`), the one text shadow in the house, asked for. A light fade and a white plate
  were both tried and both washed the pictures out.

- **The job page (2026-11-09)** joins the night rooms. Its door is the job's own Market card
  (PostFace) beside the brief, held to six lines with Expand (ClampText); Who is on it, with
  Report this job (moderation.reportCompany, the job's code as evidence), and the price panel
  (Take it, Propose a different offer: a jump that opens JobControls' #counter) stand at the top
  right, and on a phone straight after the card. The price's money road and What happened run
  across as one stepper (parts · TimelineH): dots joined by lines that fill as the road is
  walked, the awaited step ringing. If nothing happens, Where it is listed and History are gone;
  an open job's situation sentence too (the price panel carries its move); the looks figure is
  an Operator teaser.

- **The job page, said once (2026-11-25).** Each fact has one home. The top row is the state
  stepper (StateStrip). Beside the picture: the status card (JobSituation), the job at a glance
  (Due, Money with the transfer's reference, Checks, Posted), and Message and Shared page in one
  row. The brief is What it is. What counts as done carries the checks and how the job closes.
  The price is the money road alone, with where the held money sits as one line under it. The
  price panel keeps the price, how it is paid and the next move. Gone because they repeated
  something above: the What happened timeline, the five-step money strip, the up-front and
  on-ticks lines, the Held / Released / Outstanding boxes, the Custody card, the price panel's
  deadline line, and its "things left before this pays" list.
  The right column wears the same grammar: the price panel is the figure over a hairline list
  (Paid in, Fee, Terms, each with its sign), What it settles for lists the settled jobs by
  title (no codes) with the field's prices as a door, and Your options is a surface card whose
  folded moves are rows with a sign and a chevron (JobControls `Fold`). If you do not agree is
  shown only to the side that can act on it now (the holder before delivery, the poster once it
  is delivered and not yet confirmed), with the way to that move.
  The money road's rows are the surface's own, cut by hairlines: a done step wears a green
  tick, the step it is on its number in the state's colour, a step to come its number, quiet
  (no coloured room per row). The Money tile says every state the terms list used to: held,
  frozen, release pending, released, split, refund owed, returned, nothing held.

- **No spaced capitals anywhere (2026-11-25).** Every small label reads in the body face, in
  sentence case, 12 to 13px semibold, no letter spacing: `Label` and `Field` draw it so by
  default, every hand-made eyebrow and tag was moved to it, the stylesheet's caps rules read the
  same, and so do the invoice and credential PDFs. Capitals stay only where they are the thing
  itself: a project's initial, an avatar's letter, a licence's acronym, a code's digits spaced
  in a code box.

- **The plan's bricks, decluttered (2026-11-25).** Closed, a brick is a line to scan: its
  number, its title, what it pays (with a small "estimate" or "typical" under it), one quiet line
  of field, when it starts and how long, and at most one tag (posted, capital, or Pantara AI).
  Opened, it holds the editing in order: the scope, its details as tiles cut by hairlines (field,
  starts, takes, phase, kind of work, who does it, each changed where it stands), what done
  means, the price's source and the AI switch, why this job, what it waits on and unlocks, then
  the price and the asks. The move arrows and the title's pencil stand back until the brick is
  hovered or focused (always there on a touch screen). On the canvas the bricks deal in turn,
  each colour bar drawing down and its number popping; a brick opens with a smooth unfold
  (`::details-content`) and its parts rise one after another; reduced motion is instant.
  Closed, it reads in two rows: the number, the title across the width and the arrow; then
  where it sits on the left and what it pays on the right. Opened, nothing is said twice: the
  closed brick's tag hides (the AI switch or the capital lock says it in full), the switch's
  heading no longer repeats the job, and the who-does-it tile stands back where the switch
  between Pantara AI and the market says it. An edit's reply in the conversation is one small
  card: a tick, its first sentence (a long new order said as "the jobs are in their new
  order", the numbers in its title), the plan's figures once (the board line that followed it
  folds in), and Open it, Open project and Undo as pills that never break.
  Later the same day: the closed brick's title pencil is pinned beside its arrow (the same spot
  on every brick, shown on hover or focus), and where it sits is one line (field, start, time)
  with the price on that row's right. Opened, who does it is a tile of the details (the switch
  between Pantara AI and the market where Pantara AI can make it), the estimate's note sits by
  the price as a plain row (settled work's figure and "Use £X"; the price form says the
  source), and what it waits on and unlocks are lists cut by hairlines.
  Its final closed form (2026-11-25): the number and the title share one top line and the title
  runs to the right edge (no arrow: the whole brick opens it; the title's pencil is a circle at
  the top right on hover or focus); under it the field with a clock and when it starts beside it
  ("Starts now", "Starts after 1"; how long is in the opened brick); at the foot the one tag at
  the left (Pantara AI, posted, or the capital lock) and the price at the right with its source
  under it. In the opened brick's Field tile the field is said by name alone, no colour bar. The
  move grip sits in the middle of the closed brick's left edge and by the head once it is open.
  The canvas's pinned head says the plan plainly: its title with a Details button that says
  what it opens, then the state and three figures each with its word ("£67,550 total", "19
  jobs", "18 wk rough"); no colour coding (no phases bar). Details opens two plain tiles, the
  jobs (how many can start now) and the time (end to end, rough or not), and Price the rest
  when jobs are unpriced; the title, state and cost are the strip's and not said again.
  The canvas folds like a drawer: the column eases shut over 460ms (ease-in-out) while the plan,
  kept at its own width and held to the right edge, slides out and fades; opening eases it back
  and the plan deals in; a drag of an edge follows the pointer with no easing; reduced motion
  folds at once. In the conversation the Studio's words sit in a bubble of their own (the
  surface with a hairline, its corner by the Studio's mark), mirroring the member's.

- **Prices and Companies, flat (2026-11-25).** Both lose their dark door for the house's flat
  head: the title and its claim, the acts (Prices: price a job, Export CSV; Companies: My
  shortlist with its count), then Prices' view at a glance as four tiles cut by hairlines
  (median, settled, fields with a price, open now), each figure counting up, and Companies'
  one search pill on the surface. Filters are the house's chips: a field chip stays quiet with
  its colour as the bar (`Chip tint={false}`) and only the picked one wears the field; the pick
  slides from chip to chip (`slide`). Companies keeps its filters in a modal behind one Filters
  button beside the search (`directory/ui/FilterDialog`): field, show, order and where/size/score,
  each applying as it is picked while the modal stays open, closed by "Show N companies"; what is
  on shows under the search as pills, each one press from gone. Prices says its title alone (no
  claim under it, no line beside the board), and nothing settled, the jobs behind the figure and
  how it has moved are one rectangle cut by hairlines: the empty row across the top, the two
  halves of equal height under it. Panels are the surface with a hairline; lists are cut by
  hairlines; every label is in the body face, no monospace; job codes are gone from the field
  cards and the jobs behind a figure (the title says it, the link carries the code). A field
  card is flat (no tilt, no sheen): its median and the time to take as two tiles, the middle
  half as a bar, then "Read from N settled jobs" and the carry. A company card is the surface
  (no hue tint across it): its two figures as tiles, Available as a green pill, More as an
  outlined pill whose panel lists its ways on. Lower sections rise in as they come up the
  screen (`scroll-rise`); every section opens with the house heading. The company count leaves
  out your own company, as the list does.

The night is now every page's theme by default (2026-11-18); when the client signs it off as
the lock, this section folds into the one above.

## Four screens from Kirill's review (2026-11-23)

Rohi's list from Kirill's Fireflies review: Project, Studio, Business Analytics, SEO and GEO. Their shared grammar: flat
surfaces (no filled gradients, no glow rings), colour as accents (field and state dots, thin rules, tinted icon tiles), short
labels instead of sentences, square cards, one action per card in the house's quiet style (it warms only on hover), and a
dashed "Sample" or "Preview" tag on anything the backend does not hold yet.

- **Project (`/projects/[code]`) is one page.** A compact head (% ring, code, state chip, the date span with days left, the
  owner's trust score through its own audience: `ownerScore`), one "Edit details" (a side drawer with the objective, the brief
  form and the reorder list), "Analytics" and "Open in the Studio". The main view is the map (`ui/ProjectMap` from
  `map-of.ts`): bricks in "Step N" columns with lines to what they wait on, dragged, pinched, zoomed or fitted, each with its
  field colour, a state mark and a Pantara AI badge (queued, making, made, did not finish); "Add a brick" opens the
  add-one-of-your-jobs form and a brick opens its details and controls beside the map. Map | List (`?view=list`) keeps the
  steps list. Over the map, the run bar: "Pantara AI first" / "Only what I pick", Run, a visible Preview tag (there is no
  plan-wide run in the backend: progress is simulated, and each made brick shows a notice and joins "Made by Pantara AI").
  Beside it, a sticky panel: summary, Ask the Studio with three next steps, the timeline as Done / Now / Next, companies.
- **Studio**: the starters turn on their own and the composer is calm (design/29 §Empty state, §Composer); templates under
  them, with guided questions before the plan.
- **Business Analytics (`/studio/analytics?project=ID`)**: needs a project (a picker of square project cards without one;
  only the company running it reads it). Square cards, two to four a row: Spend by field, Progress, Timeline, Who can do it,
  Price vs typical, Team / suppliers / AI, Legal and licences, Capital; then Supply chain, Verticals and Competitors, muted,
  "Coming soon". A card opens a side sheet with the rows behind its figure and the work it points to. The Studio sidebar's
  Insights is now "Business Analytics", and the project page links to it; non-House members see the lock on the page.
  **Restyled 2026-11-25:** the head drops the crumb (the top bar says Studio / Business Analytics and House) and the project's
  code; the cards are as tall as their row, not square, with the way on and "Details" under a hairline; Sample is a quiet pill;
  the Coming soon row is off. The sheet: the figure and chart in a ringed panel, Proposed work as cards with a sign in the
  brand's tint, each group one list cut by hairlines (figures in the body face, a chevron on a row that goes somewhere), the
  ways on as doors across the sheet. No job or project code on a card or in the sheet: a row says the job's title, its link
  carries the code, and the words sent to the Studio keep it. The sheet glides in from the edge as the room dims, its parts
  arriving in turn and the figure counting up; it slides back out however it is closed (the button, Escape, a press on the
  room); reduced motion opens and closes it at once.
- **SEO and GEO (`/seo`)**: a slim head with the four "behind it" counts as chips; a new check as four guided steps (site,
  markets, what matters, review); a queued or running scan as a live card with four steps, a progress bar that follows the
  clock and never reaches 100% before the row is done, and a refresh every 4s; results as compact cards (state, when, host,
  score ring, markets, fixes); a card opens its report in place: score by area, market presence on a tile map (one square a
  market, half the site's checks and half the market's language), findings with fixes first, and the fixes as bricks grouped
  by what they serve, posted with "Add as bricks" (more than one becomes a project).
- **Without House, a preview, not an empty page (2026-11-23).** Business Analytics draws its eight cards from a sample project
  (`studio/analytics-sample.ts`, a café from lease to opening, through the same figure functions as a real project) under one
  bar ("A preview, with sample figures", the way to House); every card says Sample, and nothing on them leads anywhere or asks
  the Studio (`asPreview`). SEO & GEO, for a plan without it and no checks of its own, shows one sample check of a `.example` site
  (`seo/sample.ts`, made the way a real check is), headed "A sample check"; its fixes are closed by a plain reason, and the head's
  counts stay the company's own.
- **My Work cards (2026-11-23)** wear the company card's panel (`.hue-card`: the field's tint from the corner and a hairline ring)
  instead of a left rule; whose move it is reads as one line with a dot, filled persimmon when it is yours, with who it is with
  and any note under it; the moves sit at the card's foot behind a hairline, the card's own move in persimmon. The "Inside a
  project" cards wear the same panel.
- **A job's state (`StateMark`)** takes its colours as variables (`.state-mark`): its room and deep on paper, and at night a dark
  chip tinted with the state with a light tint of it for the words, everywhere it is drawn (the pastel pills glared on the dark).

## The port list (`legacy/src/components` → `src/ui`)

| Keep as-is (port, strip rhetoric comments, add tests) | Rewrite onto new data | Drop |
|---|---|---|
| `prim.tsx`, `draw.tsx`, `Room.tsx`, `Shell.tsx`, `Nav.tsx`, `Switcher.tsx`, `icons.tsx`, `IdentitySquare.tsx`, `PageIn.tsx`, `SplitLines.tsx`, `motion-ui/*`, `Tape/Ticker/SettledStrip` (as `Strip`), `Cartogram`, `NetworkMap` (draw layer), `Tiers` (plans), `Places`, `Onboard` (as the join flow), `Composer`, `PostCard`, `InboxView` (layout), `Credential`, `Export` | `brick/*` → `JobPage`, `MakeDesk` → `StudioDesk`, `Wall`, `LifeCard` (dropped: Life is not in SCOPE), `AnalystChat` → `AssistantThread`, `CallRoom`/`CallScribe` (Workroom: not in SCOPE; dropped), `ClerkDoc`/`ClerkDraft` (Clerk: later stage), `FlowCanvas` (Flows: later stage), `SavedViews` → prices views, `Probe` | `Ticker` seed fixtures, `VentureTape`, `house.ts` flow fixtures, `geo/observe.ts` hardcoded observations, anything importing `seed.ts`/`content.ts` |

`globals.css` is ported whole, then pruned by a coverage run (PurgeCSS report) after the
surfaces are in; `palette.ts` becomes `src/ui/tokens.ts` generated from `fields`.

## Route map (prototype → product)

| Prototype | Product | Note |
|---|---|---|
| `/welcome`, `/onboarding`, `/enter`, `/forgot`, `/verify` | `/welcome`, `/join`, `/start`, `/enter`, `/forgot`, `/reset`, `/verify` | `/start` with no step resumes at the first unanswered question |
| `/` | `/` (home: waiting on you, market now, your standing) | real rows only |
| `/market`, `/market/[lens]` | `/market` with filters as query params; lenses become saved searches + presets | §Market · 2 |
| `/brick/[code]` | `/jobs/[code]` | |
| `/make` | `/studio`, `/studio/[plan]` | 2026-10-27: `/studio` is a conversation with a canvas (design/29); `/studio/[plan]` stays as the board |
| `/work` | `/work` | both sides, split, overdue, export |
| `/block/[id]`, `/projects` | `/projects`, `/projects/[code]` | |
| `/record/[handle]`, `/record` | same; `+ /record/[handle]/history`, `/record/settings` → `/settings#record` | |
| `/life*` | — | not in SCOPE (Pantara Life) → DEVIATIONS |
| `/pair/[handle]` | `/with/[handle]` | |
| `/wire` | `/wire` | laid out as X's timeline (2026-11-27): the lenses Everything · Following · Trending (likes + replies in 7 days) · By field as a sticky tab bar over one hairline column; the composer under it (avatar, borderless box, field/topic/job as icon buttons, a round Post); posts as rows (round avatar, name, badges, @handle · age, a quiet line of score and delivered, the words, then reply · quote · like · views · offer · share, each tinted in its colour on hover, zero counts unsaid, "…" More for edit, delete, report); a long post folds; the right column carries the settled tape, "Right now" (the clock and posts a day) and the flank's cards; an unknown `?lens=` says so. A post's page: a "← Post" bar, the post larger, replies as rows |
| `/inbox` | `/inbox`, `/inbox/[conversation]` | |
| `/network` | `/network` | |
| `/societies`, `/society/[id]` | `/societies`, `/societies/[slug]` | |
| `/race` | `/race` | opt-in |
| `/money`, `/money/[view]` | `/money`, `/money/[view]`, `/money/invoices/[n]` | |
| `/premium` | `/premium` | purchasable |
| `/analyst` | `/assistant` | |
| `/consensus*` | `/prices` (the part that is in: SPEC §Prices) + "What it cannot tell you" (`/consensus/limits`) | Consensus later stage |
| `/seo`, `/evidence/[market]` | `/seo`, `/seo/[scan]` | |
| `/trust` | `/trust` (your disputes, the reports you filed, the rules the writes enforce, report somebody by handle); appeals stay on `/help` | no block list: blocking is not built |
| `/clerk`, `/flows`, `/workroom`, `/call/[id]` | — | later stage |
| `/invites`, `/faults` | `/ops/invites`, `/ops/faults` + `/ops/queue`, `/ops/members`, `/ops/audit`, `/ops/settings`, `/ops/platform` | operator only |
| — | `/settings`, `/search`, `/directory`, `/notifications`, `/c/[token]`, `/help`, `/promises` | new |

## What every screen owes (SPEC §Every screen · 1–8) — the component contract

| Owe | How |
|---|---|
| Phone and desktop | Shell breakpoints 390 / 768 / 1100; every page has a Playwright screenshot at 390 and 1440 in `tests/journeys/screens.spec.ts` |
| Keyboard and screen reader | focus order follows DOM; every `ActButton` is a `<button>`; dialogs trap focus; `aria-live="polite"` region receives every act's `says`; axe run per route with zero serious violations |
| Meaningful empty state | `<EmptyState what="…" next={{label, href}} />` — one per page, written in VOICE. Since 2026-12-07 title only: the mark (`BrandMark moment="empty"`), the title and the one next step when given; `what` is accepted and not drawn (DEVIATIONS 2026-12-08) |
| Loading state | `loading.tsx` per route group with the page's skeleton rooms |
| Says what went wrong | `error.tsx` prints the fault code, the one thing to try, and a "Report this" that opens a support ticket with the code attached |
| Never confirms what it did not write | `says` is only ever the act's return; a lint rule bans string literals starting with "Posted", "Sent", "Saved" in components |
| Never shows a control the viewer cannot use | `ActButton` takes `allowed = may(...)` and a `whyNot`; renders the reason instead of the button |
| Names every figure's source | `<Figure value n thin source>` renders "from N settled jobs" or "too few to say"; a thin figure's value reads "n/a" (2026-12-08; it drew a dash, which the copy rule forbids in shown text) |

## Rail peeks (2026-11-02)

The rail's bell and credits ring open a **peek**: a panel beside the rail (`ui/Peek`, portal, `role="dialog"`), opened by a click (it stays)
or a pause over the button (it closes when the pointer leaves), closed by Esc or a click elsewhere. **Notifications** (`NotificationsPeek`):
the newest 40 notices as `/notifications` lists them (`inbox`, still a member of each one's company), drawn as a social app draws them
(2026-11-28, `NoticeRow`): New and Earlier, each row its kind's tile, the one who did it in bold, the sentence without the job's code and how
long ago; All or Unread as underlined tabs; Mark all read (`notifications.readAll`); each row opens through `/n/<id>` (marks it
read, acts as its company); settings and "See all notifications" at the edges; the bell nudges once while anything is unread. **Credits**:
see design/09 §Credits.

## Projects pages (2026-11-02, after Claude's projects pages)

`/projects` (`ProjectsGrid`): a plain head, "Projects" and New project (the make form at `#make`); below it an always-open search,
All / Yours / You're in tabs when the company is in another's project, and the sort as three choices in one strip (Recent, Name, Furthest
along; 2026-11-05); the page fills the shell's width like the top bar, with an "At a glance" panel at the right (projects, jobs, waiting;
the member's four latest Studio conversations; Open the Studio); a grid of light cards that share the row (2026-11-05): tile, name, code and jobs (waiting, yours), the chain of its jobs on the light ground, worth and % closed. Invitations sit above it.
The dark hero and its four figures are gone. `/projects/[code]`: "Projects / name" and Open in the Studio (owner); the name in the light
with code, state and who runs it; the objective; an "Ask the Studio" box (owner) whose words open the project's home in the Studio and are
sent there once (`AskStudio`, sessionStorage, dropped on read); the steps, then the order (replaced 2026-11-15 by four tabs and a rail: design/29 "The project page, redesigned"). A right column holds the side cards: Progress
(the chain and legend, Ready now / Waiting / In hand / Closed, Worth, and the doors that lead somewhere), Companies, Timeline.
The list as it is since 2026-12-08 is under "The rounds of 2026-12-07 and 2026-12-08" below and in design/06 §8.

## The UI rescore (2026-11-24, hamilton/uirescore)

- **No dots.** A coloured dot before a label is decoration and is not drawn. Where the colour means something (a field, a chart key, unread)
  it is the state mark's thin bar: `inline-block w-[3px] h-[11px] rounded-[2px]`. Timeline nodes, chart markers, avatars and buttons stay round.
- **Orange, not brown.** `--color-brand-ink` is `#bf3f0b` in the light theme (5.3:1 on white, 4.6:1 on brand-soft). A plan pill on a dark room is
  solid brand with ink words. A tile's words are ink; its field shows in its ground only.
- **Moving between places.** Each place arrives with `.route-in` (a 420ms rise out of a soft blur, filling backwards only so nothing keeps a transform),
  from the `(member)` and `(public)` templates. Loading states fade in after 120ms (`.sk-in`); Home has its own skeleton in its own route group.
- **Back.** The bar's Back is always in place and off until there is an app page to go back to; the page a tab came in by (sign in, join) does not count.
- **One chat box.** `agent/ui/ChatBox` is the Studio composer's box (mic, square send) wherever a member writes to the Studio or Pantara AI: the
  project page, the Pantara AI work page's change request, the Ask panel.
- **Templates are a window.** The Studio's Templates button opens a dialog: search over names and fields, field filters, the starter businesses and
  the platform templates as picture cards (2026-11-27: the photo fills the card in its own 4:5, `public/templates` at 1080×1350, and the
  name with its figures sits on a band of smoked glass across the card's foot, full width and one height on every card, its words in
  the body face; flat, no gradient; `.tpl-media`, `.tpl-glass` in agent/ui/templates.css).
- **The rail folds away** (2026-11-25). The button under the mark hides the rail in full and the page takes the width; a handle where the mark sat
  brings it back (`ui/RailFrame`). Kept per browser in the `pantara-rail` cookie, read by the root layout so the first paint is right. The places
  leave and arrive one after another (`--i`, globals.css "The rail folds away"), only after a press, never on a load; reduced motion just switches.
  From 768px only: the phone's bar at the foot never hides. `--rail-w` is the room the rail takes, for anything fixed beside it.
- **Everywhere you can get to is three plain groups** (2026-11-27, `search/ui/Stages`; it was a progression by what unlocks when, from
  2026-11-25): Work (Home, My Work, Market, Studio, Inbox), Money (Money, Plans, Capital) and People (Wire, Societies), each in the rail's
  order and named alone, then the account's doors, then Coming soon. A locked place stays dashed and says how it opens; while any place
  waits, one line on top says what opens next (`search/unlock` STEPS, the earliest step a waiting place needs). /search groups the same way.
- **Studio on the rail** (2026-11-25; the rail as a whole since 2026-11-27 under "Navigation" below): locked until the first job like the
  rest. In the Studio sidebar, Insights and Business Analytics are House's two premium buttons (2026-11-27, `agent/ui/HouseBox`,
  sidebar.css `.house-btn`: a dark violet ground lit from its corner, the same by day and at night, its icon in a glass chip, a beam of
  light running round each border, the two out of step, and a shine sweeping across once on a hover or a focus; still under reduced motion;
  the one place in the column with gradients, at the client's ask), each opening on the project the Studio has open, else on its picker;
  "Made by Pantara AI" (`/studio/made`) is a plain row under it. SEO & GEO is a door inside Analytics' head. A project's Analytics and Scan
  its site wear the House look.
- **Templates on the Studio's first screen** (2026-11-25; a reel since 2026-11-27, `agent/ui/Reel`): the templates' photo cards (portrait,
  160px, starters and platform templates in turn) drifting left without a seam above the question, across the conversation's full width
  (the rest keeps its column), bent round a drum: the middle card faces you, the ones toward the edges turn away and sink back; the ideas
  under the box keep Rohit's turning ellipse. The reel eases to a stop
  under the pointer and while a card holds the keyboard (that card glides to the middle); a drag pulls it and lets
  go with its speed; three copies ride it, the middle one real (tab order, read out), the others for the eye and the pointer; off screen it
  draws nothing, and for reduced motion it is a still row that scrolls. Each
  card opens its template; every template is the Templates button (the deployed persimmon pill with its word and arrow, 58 by 160, `.tpl-cta`) beside the goal tiles' tray, its right edge on the box's, opening the Templates page (client 2026-11-30; it hung off the row's right before). In the window a template is a picture and its name only; the platform templates sit under their field's name.
  A starter opens its details first (its jobs in order, what Pantara AI makes, what starting costs) and starts only on Start, so a look
  spends no credits; its jobs are listed by phase (Groundwork, Build, Check, Launch, from the rows' `phase`), the photo whole in its 4:5 beside them,
  and the Pantara AI tag is the plan brick's (`bg-brand-soft`, the mark). A starter's picture is a flat poster (2026-11-26, "looks like an
  aquarium" before): a pale ground of its hue (deep at night), two big shapes cut by the edges drifting slowly, the business's line drawing
  moving its own way (`tb-*` in agent/ui/templates.css). The filter row drags and wheels sideways with a mouse.
- **My Work cards are Market cards** (2026-11-25): the other side's mark and name at the head with the page you share as an icon (no code),
  then the job's picture face (`PostFace`, `wide`: 16:10) with the field, solo or project, the clock and its bar, the title and the price;
  under it whose move it is as a status (eyebrow over the move, persimmon when it is yours), the project, the "If you do nothing" fold,
  and a foot behind a hairline with the moves at its end. A counted figure (NumberFlow) gives its rolling padding back to the line, so it
  sits level with a written one.
- **The uirescore pass of 2026-11-26** (user):
  - Home's head is the welcome alone, a checked identity a shield mark that names itself on hover. Your Pantara carries what runs the
    week (2026-11-27): Earned, Coming to you (delivered or ticked, not paid yet; `workFigures.owed`), Work in hand (with what is late, the warn
    tone when any is, its door the overdue band), Open on the Market, Active projects, Record views and Credits left (a ring); the inbox,
    notifications, the Wire and societies are not tiles, each has its place in the rail. Each tile draws its figure its own way
    (`data-kind`): the jobs open as one bar split by field, record views as an area, the credits as a ring; a quiet span draws nothing. Open work by field is `ValueBars` (proto):
    each bar carries its count inside. Open right now is gone.
  - The House badge (since 2026-11-27 House's soft violet, see "House and Operator" below; `.house-badge`); the rail folds from a round tab on its edge level with
    the mark (`.rail-tab`), not from a slot among the places.
  - Settings' head is flat (no dark room): the person, the email check, the company acted for with Switch, and what is left to set up as
    one rectangle cut by hairlines. The Overview has no line under its title.
  - The credits peek says the month once ("522 of this month's 5,000 used"); House's mark there is a drawn house in House's violet with
    fumes rising from its chimney and its door glowing (client 2026-11-30: the old orange house, back in violet).
  - My Work's Inside a project is a flat card: the project's sign and title, its chain with what the colours mean, then "You hold" and
    "Closing them frees" as two figures cut by a hairline. No Keys.
  - The Inbox is X's direct messages in the house's colours (DEVIATIONS 2026-11-26); its faces are rounded squares, a quarter of their side
    (2026-11-27, `messages/ui/inbox/Face` faceRadius): every conversation's, the doors pinned over them, the panes' heads and the loading
    skeleton's. What needs an answer, and the Requests pane it opens, wear Pantara AI's mark (`ui/Mark`); Outside keeps its shield in the
    brand's room (`IconFace`). A room's row carries no job state tag. The Wire's right column is the Market's aside;
    authors wear their badges, the name underlines and opens a card on hover, Follow turns to Following with a tick.
  - The Studio: the plan's title is never cut and Open project sits at the right; replies offered are the questions panel itself
    (`asAsk` folds them into `AskChips`, one look for every choice, from the studio-answers branch); a Pantara AI card says what it makes; the
    piece beside the chat shows a centred loader while it is made; a download never starts the top bar (the `download` attribute); the
    piece's page has a plain head, its guide as tabs and colour codes that copy; the change box is the Studio's on the page; a resize grip
    inside a clipping panel sits wholly inside it (`ResizeGrip inside`); an undo no longer on offer is not drawn.
- **Card pictures** (2026-11-27): in three tiers in Post a job's picker: Default (the field's own colours), Standard (eight free CSS
  gradients, each its own composition under a shade at the foot, numbers 25 to 32) and Premium (a crown): twelve animated (nine React Bits in `ui/reactbits`, three of our own in `ui/fx/CardShaders`: one WebGL runner
  and a fragment program each in the template's tones, a fresh canvas every effect run), eight GIFs, six videos and six photos; the default has six
  designs, picked by the job's code. Stills are 960×768 frames captured from the app (`public/card-bg/<name>-sm.jpg`).
- **Settings rooms** (2026-11-27, user "fix these pages"): every room a flat surface (`ROOM` in accounts/ui/settings/SettingsRoom: no coloured
  bar on top, no tinted ground); settings rows, selects and switches as hairline lists (`Rows`/`Row`, `LIST`); one persimmon primary per
  form, secondaries outlined; files through `FileInput`; no monospace (dates, counts, credential links: "Link made 28 Oct 2026" with Open,
  Copy link, Download, Revoke). The Trust Score (2026-11-28) reads its total, the bar of 100 with its line at 50, and the four parts under
  it as figures with their squares; then the parts as one list cut by hairlines, each row its points over a slim bar and the step that raises
  it, opened for its facts, the checks and jobs it counted and how it counts; a job in its history is named by its title, never its code.
  It plays once as it comes into view (`ui/motion` Reveal and CountFigure, `.sc-*` in `record/depth.css`): the total counts up, the bar
  sweeps in, the line at 50 rises, the four figures count in turn, each part's bar fills after the last, the next points pop; a part opened
  slides its facts in.

## Cursor and the opening split (client recording 2026-11-27)

- **Cursor**: the system pointer, everywhere. The house cursor (a 16px persimmon rounded square trailing the pointer, a caret over text, `ui/CursorDot.tsx`, with its CSS copy inside the sandbox preview) was removed on 2026-12-01 (user: "the mouse pointer has this orange box, remove it").
- **Opening split** (`ui/SplitReveal.tsx`, as pantara1.vercel.app/welcome): on a dark ground the mark is built square by square (persimmon, then the two greys, then green) and thinks as the mark does everywhere (`.mark-think`: the silver cells fill and fade, the persimmon slot turns green and back, the green cell blinks), a white line is drawn top to bottom through its middle, and once the page behind is ready (no route loader on screen, at least 0.95 s on the first page and 0.52 s on each move after) the two halves part, each taking its half of the mark. Transform and opacity only, `pointer-events: none`, opens by itself after 4 s whatever happens, hidden for reduced motion and without script.
- **Project Studio column**: one intro card holding the project's next moves (from `nextAsks` with the plan's state, then "Add a job"); after the first message the same moves sit as one row of chips, or the turn's own next steps when it has them. No second list of pills.

## The client's call of 2026-11-26 and his notes of 2026-11-27 (hamilton/uirescore)

- **House and Operator** (`globals.css`, `--house-*`, `--op-*`): two schemes, one each, everywhere. House is a soft violet (accent `#b9a5f3`
  with dark violet words, a pale violet room, a violet ink; at night a dark violet room with lavender words), Operator is gold (accent
  `#e0b843` with ink words; at night the card ground with a gold ring and gold words). Classes: `.house-badge`, `.op-badge` (also
  `.plan-badge-operator`), `.house-row`, `.op-row`, `.house-room`, `.op-room`, `.house-ink`, `.op-ink`. Every House mark (plan badge, crown,
  Studio House box, card picker's Premium, project head doors, locks, "Part of House" chips) and every Operator mark uses its scheme.
- **Plans** (`/premium`, made clear 2026-11-28: "clear, concise and up to the point, no need to show the features in the main price cards;
  below it in a div you can show what features we have in all 3 tiers"). The page's head as every page's ("Plans", one line, Monthly or Six
  months at its right, its pill sliding: Motion `layoutId`), then three price cards (`premium/ui/Stage`): the plan's mark and name, the price
  whose digits roll when the term changes (`motion` Roll), who it is for and the button, nothing more. Free and Operator the house's surface
  and hairline, House its dark card with the beam; the cards step up in turn as the page opens (travel only) and a light in the plan's
  colour follows the pointer across each (`.price-card::before`, CSS only), the card never moving. The button rules stand: the next plan up
  wears the one bright button, your own plan says you are on it, a waiting change holds the rest, a member who is not an owner is told why.
  Under them "What each plan includes", the one place the features are told (`Compare`, ticks drawn in each plan's colour), with Pantara
  Life, Coming soon, on House under the table; then Your plan (its pending change first), the credits (Pool) and the questions (Faq). The
  belt of what is free on every plan is off the page. Since 2026-12-01 (client via the user): each plan wears its own colour on its card
  (Free green, Operator gold, House violet, the investors silver and gold); pointing at a plan in the table tints its column and pops the
  cells it adds over the one before; a For companies / For investors switch beside the term shows the investor plans as their own view
  (`?for=investor`; `#investor` and `#plan-investor…` still open it), switching in a view transition as the Market's Feed / Grid does
  (`premium/ui/plan-views`); Your plan draws the orbiting plan mark and a stack of 3D bricks per cap (`Bricks`, at most twelve drawn);
  the credits are a tilted ring of this month's spends by kind with "What each costs" beside it (`CreditsPanel`).
- **The tour** (`accounts/ui/tour`, 2026-12-01; a journey the member does, 2026-12-15): offered once, a moment after the page settles, to
  a member who finished joining in the last 14 days (`accounts tourDue`, one read of `persons.onboarded_at`; never under `APP_ENV=test`);
  a welcome with the mark, then six parts, one a page, in the user's order. The Studio: its sections (the left column, Insights and
  Analytics, templates), then a real first conversation (pick a goal, type in the Studio's own box or tap an idea, press Send), the reply
  followed as it comes (thinking, its questions, the card to say yes to, a sentence it could not plan, the member's turn), then the plan
  (its head, open a block, Open project). The Market (the feed, type a search, its other pages, switch to Grid, open a job, the job's
  price), My Work (switch side, where it stands, what is due), the Wire (a post, write one, switch to Following), Projects (open one, its
  head, switch its bricks to List, open a folded row) and Plans (the cards, six months, investor plans, credits). Nothing asked moves
  money, posts or accepts. The page dims with a window round what a stop is about; where the member is asked to act the window takes
  presses, the control to press has the focus, and the card's ask ticks once the page shows it done (`tour/targets` reads the page; no
  page carries anything for the tour), going on by itself. Each part has its own bar and count ("Market, 2 of 6") and a Skip for the
  rest of it; each ask has Skip step; Back; the cross ends it; arrows and Escape. It is kept as seen the moment it offers itself
  (`accounts.seeTour`, the person's `person.tour_seen` event, plus the `pantara-tour` cookie), so a member gets it once, just after
  joining, and never again on any page or device (the user, 2026-12-15).
  Help's "Take the tour" and `?tour=1` on any page run it again. On a phone the card sits above the bottom bar, the Studio's left column
  and plan steps are left out and its plan is one stop on its button.
- **Navigation** (`ui/nav-places.ts`): ten places, Home, My Work, Wire, Market, Studio, Inbox, Societies, Money, Plans, Capital; the Market
  opens to Saved, Companies, Shortlist and Post a job (a chevron on its rail tile; in its column Post a job comes first and the other three
  are buttons with their icons under the Studio's); Network and the Race show as Coming soon; no ordinals, no "New" mark. Everywhere you can
  get to (`search/ui/Inside`, data `INSIDE` in `ui/nav-places.ts`) shows the pages inside a place under a small arrow in its card's bottom right corner,
  folded until pressed or until a typed word names one: the Market's four, Projects and Business analytics in the Studio, Requests in the
  Inbox, New society in Societies, Your record in Settings. Moving between places plays the opening split (`ui/SplitReveal`, `ui/split.css`): the halves close over
  the page and part on the new one, about 0.7s, nothing under reduced motion; pages have no rise of their own.
- **Card pictures**: Standard is twelve flat Pantara colours (2026-12-01, user: "make these flat colours, not gradients, try to use
  Pantara colours"), each with an animal drawn in Pantara's own shape, the mark's rounded squares in its colours (25 to 32: Elephant,
  Flamingo, Whale, Bee, Butterfly, Turtle, Dragon, Tiger; 57 to 60, 2026-12-08, the mark as the body as in Butterfly and Turtle: Owl,
  Crab, Ladybird, Snail, shown after Tiger; our own SVGs in `public/card-bg/art`; `card-bg` `figure()`/`standing()`: the
  animal 46% of a card's height a little above the middle, 62% and centred on a swatch, its shadow drawn flat with it). Every ground holds
  the white title at 3:1 or better, so a Standard card lays no shade at its foot. Premium adds GIFs after Animated: eight popular ones, funny and mean (33 to 40: Laughing Leo,
  Kermit's tea, Elmo on fire, Michael Scott, This is fine, Idiot sandwich, Crying Jordan, Rickroll), shown from GIPHY and never copied
  here: GIPHY's MP4 of each plays as a video card does, over GIPHY's still with no credit line under them since 2026-12-01 (a product decision, `card-bg/CREDITS.md`; the CSP lets
  `media.giphy.com` serve pictures and video only). Every Premium swatch carries House's crown, alone, in its top right corner. Animated's
  6, 18 and 19 are React Bits' HoloMosaic (Mosaic: chrome tiles turning holographic light), Ferrofluid and LightPillar (Light pillar),
  each with no intro, nothing following the pointer and no click effect. Before them, the moving Pearl, Drape and Glass (6, 18, 19)
  replace Swirl, Haze and Beams, Pearl and Drape on Chrome's liquid metal (LiquidChrome: a pale pearl in a bright room, a rose metal in
  long folds); the picker has no Free pill (card designs are House's).
- **Home**: Your Pantara's tiles are Earned, Owed to Pantara, Coming to you, Work in hand, Open on the Market, Active projects, Work in your
  fields (in place of Record views) and Credits left; a fresh company sees Start here (its fields' work, Post a job, the Studio, credits).
- **Money**: Coming to you (when each lands), You owe (with due dates), Money in and out (bars by month). **Capital**: the Market's grid,
  Verify for Capital as a Coming soon first step. **Societies**: flat cards and hairline lists, New society inside the page.
- **Studio**: a reply waits as the mark thinking at its left with its changing word, never a stage in the middle (client 2026-11-30;
  `agent/ui/WaitStage` stays for opening a project or a piece); a question panel keeps its place by its
  questions (`agent/ui/askWalk`) and stays usable while a reply comes (a pick is queued); the plan head carries its tags and figures; a model
  picker with more models and "How many versions?" are Coming soon.
- **Made pieces and analytics**: `/studio/insights` (from stored readings, boxes that open and close), `/studio/analytics` in three sections,
  `/studio/made` (every piece), the change box is ChatBox with its own paperclip (files Coming soon), logo colours as large chips, no "free".
- **Projects**: bricks in three sizes (mini on the map, medium in lists and details, the Market card large), dragged on the map to come
  after, before or with another (existing acts), checks per brick, Bricks you sell. The project's Studio column stays put while the page scrolls, to its
  very end (call 2026-11-26, 14:37: "just like Twitter on the right hand side of the feed").
- **Profiles and Settings**: a flat record head with badges, its facts each with its mark (trade, place, size, since, people on Pantara),
  Follow (Coming soon), Write to them, Vouch and a small Report, the vouch's and the report's forms floating under their buttons; every tile
  the house's flat surface and hairline, the figures one hairline strip (2026-11-28); edit controls only for a viewer acting as that company. Settings shows two profile cards (Work profile, Pantara Life locked off House), a picture picker and a
  badge editor (Coming soon except the investor badge).
- **Wire and My Work**: job faces and field rules on posts, a News card of marked samples, My Work's "Where your work stands" lanes, a drawn
  done mark beside a done job. A post's counts sit close to their icons (the hover circle keeps its size); on the list a post shows two
  replies at most, then "See more" with how many more, opening its thread. A company's mark on the Wire is the app's rounded square
  (Monogram, the CompanyMark corner) with no demo tag and no score or delivered count beside the name (the name's peek keeps the record),
  a comment under a post wears its company's public badges (plan crown, raiser, investor), and each act moves its own way under the pointer or when used
  (reply tilts and pops, the repost's arrows turn half round in one smooth move, the like fills the moment it is pressed with a pop, a
  ring, its dots and the count rolling, and the server's answer then agrees (Like.tsx), views bounce, the offer's plus turns, share's
  arrow flies, More's dots wave, a box under the row opens to its height), never on load, still under reduced motion. A quoted post is a
  card on a hairline with its company's mark, crown, handle and age, opening the quoted post; a post this company quoted keeps the
  repost's green and its count, and those green arrows undo the quote in one press (deleting the quote post), as the heart unlikes: they turn grey at once,
  spinning back the half turn, and the count rolls down (Unquote.tsx); the row is drawn afresh after, so no box is left open. The
  box that writes a quote is the post's card, then the house input with Quote it beside it, greyed until there are words; the reply's
  and the offer's boxes are the same field with their button (one look for every box under a post, growing with the words on the list). More (…)
  is a menu of rows with icons (Edit, Delete in red, or Report), each opening its form in the menu's place with a way back.
- **Templates**: every template is a real photo of its business (`public/templates/<label>.jpg`, Unsplash licence, `CREDITS.txt`;
  `studio/ui/templates/photos.ts` and `TemplatePhoto`), on the page's cards, the Studio's strip, a starter's details and the question
  window; a template added without a photo keeps its drawing. The categories are a Filters menu of boxes to tick, several at once, with each
  ticked one as a chip that drops it, instead of a row of every category.
- **Saved** (`/market/saved`, 2026-11-28): the head as Societies draws its own (the title, Browse the market at its right, the figures as
  one hairline strip); the saved jobs as the Market's grid cards; over them the Work page's pills (`work/Chips` Picker), State, Field and
  Order, filtering the saved jobs in place (`savedCards` find); at the row's end a Saved searches pill whose panel lists each search, its
  name, its matches and what it looks for as labelled chips (Field, Price, Words, Due by), opening on the Market, an x to delete it.
- **Shortlist** (`/directory/shortlist`): the same head, then each company as its directory card (`CompanyCard lean`: no Delivered lately,
  no line under a figure, no companies in common). **Companies** (`/directory`): the title alone (no claim line, no Hide demo companies,
  no line under How companies and jobs meet); no card says when its last delivery was confirmed; a card's More floats over the card,
  upward from its button: the invite on one line, then Your shared page and Write to them.
- **Societies** (2026-11-28, pantara1's sections in the house's look): the counts in two strips, the reader's own (rooms you are in, doors
  you clear now, open work inside) and Pantara's (rooms, memberships held, work behind a door); the open work behind your doors as one bar
  split by room in each room's colour, the rooms you are not in by name and door alone (no count, not a zero); every door with what it
  asks and how many rooms use it (`DoorKinds`, from `DOORS`); and Lately in your rooms (`roomTrail`: joined, left, removed, runners, door,
  handed on; your rooms only, never a removal's reason).
- **Money** (2026-11-28): the Societies head with the four answers as one strip (coming to you, ready to pay out, you owe, paid to you,
  `comingOf` and `oweOf` the same sums the sections show); every row leads with its title, when and from whom on one quiet line under it
  (brand when it waits on you); a payment's road is one line, the step it is on and the one after, over a bar per step.
- **Capital** locked (2026-11-28): the page's own head and its facts as one strip, then the way in as its two steps, first get checked
  (Verify for Capital, Coming soon, or the investor check) then an investor plan, each a card with its mark and its button; the reading
  column's facts stand each figure over its words.
- **Motion on Societies, Money and Capital** (2026-11-28, after the user checked the four pages): each plays once as it comes into view
  (`ui/motion` Reveal and CountFigure; `.rise` in globals.css, travel only, never dimmed): the head's figures count up; Societies' bar
  of open work sweeps in, its rooms step in, its doors and trail step down in turn, a room's card rises as it comes up the screen
  (`.scroll-rise`) and answers the pointer with a wave along its faces and its banner's stripes sliding; Money's bar of what is coming
  sweeps in with its rows after it, You owe's rows step up, the months' bars grow; Capital's lock pops, its three ways step in and the
  "or" pops between the first two. A room card's banner is one light persimmon with faint stripes for every room (`.soc-banner`).
- **The split on every part of the app** (2026-11-28): a page in no navigation place is a part of its own by its first segment
  (`sectionOf` in `ui/SplitReveal`: Settings, a record, a job, Help), so moving to it plays the split as a move between places does; a
  page inside the same part (Market to Saved, a record to its history, a query or a hash) still changes without it.
- **SEO & GEO** (2026-11-28, Kirill's call of 2026-11-24): Business analytics picks the analysis first (SEO & GEO, AI answers, Your
  projects, then Supply chain, Verticals and Competitors coming soon in their own colours; Insights is its own page, not listed here);
  a report has no tile map, no "Report" over its site and no row of samples; its fixes lead with Open Business Insights, the single
  bricks folded under it with no type codes; a project's button says SEO & GEO. **The Studio's column**: groups as solid cards, the
  count in a soft chip, a row's pin and bin on hover, no zero counts, plans with their mark and state. **Analytics' project cards**: the
  mark beside the name, jobs as one strip, the chain of steps, the price and Read it at the foot, no longer square.
- **The Studio's replies in one format** (2026-11-28): words, what a search found, and a made picture or file each in the reply's bubble
  (`TurnParts` BUBBLE: the surface, a hairline, its corner by the Studio's mark); the best match marked by its tag alone; a picture with its
  name, Open and Download, a word in place of a broken image; Copy the icon alone, turning to a drawn tick and "Copied" (`agent/ui/turn.css`).
  SEO & GEO's report and its new check restyled the same day: hairline panels, the report's figures as one strip, its areas, findings and
  markets each one list keyed by small squares; the check's steps a quiet column joined by a line. The lines under the heads of Societies,
  Money, Capital and SEO & GEO are gone (an empty section still says it is empty).
- **No signal dots**: no small round mark stands for a state anywhere (online, live, new, unread, AI-made); keys are small rounded squares.

## One side panel for every chat beside a page (2026-11-29)
User: "properly aligned like in the project screen on the right side ... resizeable ... a common pattern".
- **`agent/ui/SidePanel`** is the one panel a page's own chat sits in. It is sticky on the right beside the page, its left edge drags
  (and moves by keyboard: `ResizeGrip`), it folds to a rail and it widens. Its width and mode are kept per browser and per kind of page
  (`storageKey`). The page lays itself out as `lg:grid-cols-[minmax(0,1fr)_var(--studio-w,clamp(320px,28vw,400px))]`; on a phone the
  panel goes under the page.
  - Used by the project's Studio (`StudioFrame` wraps it unchanged).
  - Used by the Pantara AI work page's **Changes** panel: the versions as a thread, each with what was asked, and the request box at
    its foot. It replaced the box under the piece.
- **The Studio Dock** (the Studio on every other page) docks on the right the full height on a wide screen, not as a floating card in
  the corner. The page makes room for it (`html.dock-open body { padding-right: var(--dock-w) }`), and its left edge drags; the width is
  kept per browser. A phone keeps the full-screen sheet.

## The client's asks of 2026-11-30 (hamilton/uilatest)

- **Pins** (`ui/nav-places` PINNABLE, readPins, togglePin, railPlaces; `ui/rail` railPins; `search/ui/PinToggle`): every tile in Everywhere
  you can get to, and every page inside one, carries a pin at its top right (the Studio sidebar's pin), out of sight until the tile is under
  the pointer unless it is pinned. The rail is the ten less the ones taken off, then the pinned pages in the order pinned; it lights the
  deepest tile the page is under. Kept in the `pantara-pins` cookie, read by the root layout, so the rail is drawn with them from the first
  paint; the quick find refreshes the page on a press. Coming soon sits above Your account.
- **Motion added**: Plans' cards lean up (y 44, rotateX 9) and their marks land after them, a light band crosses them on a term change;
  the comparison's rows rise in, its ticks pop and draw; the Market's field bar sweeps in and glides between Money and Jobs; Join's pieces
  are dealt out from behind the card and drift, the card and its fields rise in turn. All travel, none fades; all still for reduced motion.
- **Looks**: the House buttons in `--house-accent` with `--house-on` words (`agent/ui/sidebar.css`); the reel's names in the display face
  on a flat band (`agent/ui/templates.css`); My Work's lane cards as the mini brick (`jobs/ui/work/Map.tsx`); Post a job's step 4 in two
  parts and Paid in as pills with a tick (`jobs/ui/PaymentTermsFields.tsx`), its preview's lower part tinted by the picture's ground.
- **Home's identity line** (`assistant/ui/home/AccountStrip.tsx`): four pills of one height (h-9), the company with its mark, the role,
  the plan in its badge's colours and the identity check in words; picked by the user (option 1 of three).
- **My Work's door** (`jobs/ui/work/Hero.tsx`, picked 2026-12-01): one slim strip on the dark room (`--color-brand-deep`), cells parted
  by hairlines: the side's tabs, three figures each on a 36px icon tile in its colour (overdue in red or waiting on you in persimmon,
  delivered not paid in green, at risk in gold), the job that bites first as a mini brick (xl and up), and its move. An sr-only h1 names
  the page. The local `/demos` page it was picked from is removed.
- **Bars that answer the pointer** (globals `.split-bar`/`.split-seg`, `.col-bars`/`.col-bar`; user 2026-12-01): a split bar's part under
  the pointer widens (flex-grow plus 12% of the bar's total, `--sum`), stands 1.8 times taller, wears a ring in its colour (`--seg`) and
  names itself (`data-tip`); a column widens to 1.7 and rings; the rest step back. Used by My Work's map (and its lanes light their part),
  Home's field split in Your Pantara and Open work by field. Home's Your work donut is `studio/ui/analytics/DonutLive`: hover or a press
  steps a part out and thickens it, the middle says its count, the legend rows are buttons doing the same. My Work's map also sweeps its bar
  in, counts its lanes up and nudges its arrows in turn; a lane's N more opens in the lane (`details`).

## The Studio chat, client chat 2026-12-02 (Kirill)

- **A message typed while a reply streams is queued, not dropped** (`agent/ui/StudioChat` `submit`): the box clears and a "Queued, it goes when
  this reply ends" row above the composer shows it with Change (back into the box) and × (drop it); a Send button sits beside Stop once there
  is text. It goes through the same `queue`/`flush` path as a card's answer, so files, Edit and a waiting card behave as for any send. One slot:
  a second typed message, or one typed after a card's queued answer, joins what is waiting; Stop puts a typed message back in the box.
- **Open expands a finished piece over the chat** (`agent/ui/WorkExpand`, a native modal `<dialog>`: focus trapped and returned, Esc and ×
  close, page scroll locked, rises in with transform and opacity, still for reduced motion; a full-screen sheet under 768px, 44px targets): a
  site in the same `sandbox=""` frame as `AiSite`, a picture large, a drawing in its three versions, a text in full (read with `useWorkLive`
  full). "Open beside the chat" (the side panel), Change it and Download stay in its bar. The chat card's preview and Open both expand.
- **Studio embeds of a site are still pages** (owner 2026-12-02): every frame in the Studio (chat card, expand, side panel, `AiSite`, `WorkResult`) loads the
  preview route with `?still=1` (finished state, no runtime, `sandbox=""`, native scroll); "Open the live site (new tab)" opens the same route without it, with WebGL, smooth scroll and motion.
- **The code workspace's terminal is one calm line** (owner 2026-12-03): "Built and checked in the workspace · N steps" (running: "Building in the workspace… · N steps") with a native `<details>` "Show the steps" (44px) holding the commands and output, closed by default; a failed step shows a plain one-line note outside it.

## Project page patterns (2026-12-09, design/35)

- **Now strip**: four equal buttons under the head (count in display type, one word, one line of names); a count of 0 is quiet, never hidden. Each filters the map to its bricks.
- **State words**: Making, Made, Waiting on you, On the Market. One word per brick wherever a brick is listed; a failure is explained once, where its fix is.
- **Fold row**: a calm row of name, one line, one action and a chevron; the section stays in the DOM while closed. Used for every lower section of a page.
- **Confirm-before-post sheet**: a side sheet from the right (a bottom sheet under 768px), native `<dialog>`, one folding row per item, a single button that says what it does and its cost, Esc and Cancel close it without effect.
- **Map making and made**: making is a slow persimmon sweep down the brick's left edge, made a green ring; both still under `prefers-reduced-motion`.
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    
## The rounds of 2026-12-07 and 2026-12-08 (hamilton/uilatest, PR #55)

Two UI rounds; no file in `src/core`, no query, act, schema or event changed on 2026-12-08 (the 2026-12-07 round added the reads listed in
design/06). What each screen now is lives in design/06 under its module; this section holds the rules and the shared pieces.

- **The house look of 2026-12-07** (Societies, Money, Plans, Capital), carried to ten more pages on 2026-12-08 (Projects and its Edit
  details drawer, AI answers, a Studio plan, Prices, Money's seven views, Plans' questions, the Capital pipeline, Requests and Outside, New
  society): ringed cards (the surface with an inset hairline, 18 to 22px corners), a side column of about 360px with the figures at a glance,
  headings with their count in a soft chip, a segmented strip whose pick slides (`ui/fx/ActiveSlide`), short chips in words for every state
  ("Needs your tick", "Work under way"), and every action a `Button`/`ButtonLink` tone (brand, dark, line). Every form, act and gate is kept.
- **No explainer text** (the owner 2026-12-07 and 2026-12-08, for the client): a page says headings, figures and short chips; no subtitle,
  lead paragraph or helper sentence under a heading or a field. Help that is still needed sits behind a small "i" beside its heading or
  label (`Info`: an 18px round button named "About <what>", a note of 260 to 280px that opens on a press and closes on a press elsewhere or
  Escape). There are four local copies (`prices/ui/Info`, `studio/ui/Info`, the one in `societies/ui/DoorPick`, `seo/ui/ai-ui`); they
  belong in `src/ui` as one. Sentences written by backend files (`seo/ai-*.ts`, `societies/doors.ts`, `work-queries.ts`) are shown behind an
  "i" or not at all; those files are untouched. Smaller cuts the same day: Post a job (CSV help, the price hint, the offer-to-one hint, the
  card step's subtitle, a plainer competition line), Saved searches, Companies ("How companies and jobs meet"), the project page's run bar,
  venture brief and planned-sum lines, the Studio's template cards, SEO & GEO's failed-scan and unchecked-market lines, the Inbox's
  held-messages paragraph, the 404's line under its heading, the error pages' two sentences (now chips: "Nothing you did was lost", the
  code). "Its other analyses" reads "All analytics"; Plans lists no `#` sections as pages in the navigation. DEVIATIONS 2026-12-08.
- **Empty states are title only** (the owner 2026-12-07: "a short title only, no sentence"): `EmptyState` draws the mark
  (`BrandMark moment="empty"`, 44px), the title and, when the caller passes one, the next step as a button; `what` is still accepted so no
  caller breaks, and is not drawn. A page's own empty card says its title alone too ("Nothing settled yet", "Nothing held").
- **The motion inside a page** (`ui/PageMotion`, wrapped round the page in the `(member)` and `(public)` templates; the owner 2026-12-08,
  for a client who "hates when the page is absolutely static"). It runs only where `movesOn(path)` says: /projects, /seo, /studio/<id> and
  below, /prices, /money/<view>, /premium, /capital/pipeline, /inbox/requests, /societies/new, /jobs/new, /jobs/<code>, /market/saved,
  /directory (the pages restyled or trimmed that day); others keep their own motion, and moving between places stays the split.
  - It waits until the split has fully parted: the first visit's `.sr-full` until it turns hidden, a move's `.split-move[data-phase]`
    through every phase (it played behind the halves before: the owner 2026-12-08); a split that never parts lets go after 4.5s.
  - What comes in: headings, sections, articles, list items, forms and the rounded boxes (`rounded-[1…]`, `rounded-[2…]`) at least
    120 by 24px, never inside a dialog or `[data-pm-skip]`, nothing inside a box already picked. A box rises 22px and fades up from 0.985
    over 680ms; a section only rises 30px over 760ms (its boxes carry the fade); `cubic-bezier(0.16,1,0.3,1)`, 55ms apart in page order,
    at most ten steps of delay and 90 boxes a pass.
  - Boxes lower down wait until they come within 94% of the screen; one already scrolled past shows at once. Rows added later (a tab, a
    filter, a panel) are found by a MutationObserver before the browser paints them and come in the same way.
  - It uses the Web Animations API and never writes a class or an attribute (one set before hydration is a mismatch, one set after is
    wiped by the next render); each animation is cancelled when it ends, so the box rests exactly as drawn. Without script everything
    shows; under reduced motion nothing runs.
- **Charts and graphs play once they are seen** (the owner 2026-12-08: "animate all the charts and graphs properly"; `ui/motion`):
  - `whenSeen(el, onSeen)` calls once when the element is on screen and the split has parted (the same `covered()` test, 4.5s cap); under
    reduced motion or without IntersectionObserver it returns null and the caller shows the end. `useSeen` gives a chart drawn from state
    its phase (`end` on the server and when still, `wait` set before paint, `go` once seen) and `useCountTo` counts a number inside it.
  - `Reveal` waits for the split as well, adds no second wait when nested (`InReveal`), renders as a div or a span, and with `replay`
    holds every finite CSS animation inside it (`.arrive`, `.map-draw`) at its first frame until seen, then plays them from the start.
    `CountFigure` and `CountUp` wait at nothing (set before paint) and count when seen, not on mount.
  - `ui/charts/chart-motion.css`: `.fade-in` (a label after its mark), `.trace` (a path with its own `--len`), `.area-rise`, `.bar-rise`
    (a column that carries its figure rises by a clip, so the figure is never squashed), `.clip-x` (a plot drawn from the left), and a
    900ms `.ring-draw`; each plays once in 400 to 900ms, all off under reduced motion.
  - Used by the score and credit rings, donuts, bars, meters, sparklines, the network map, the race boards, the project map, Studio
    charts and SEO trends; their explainer lines became short labels.
- **The Pantara mark in shared moments** (Kirill 2026-12-08: "the hints of the brand should be everywhere"; `ui/brand/BrandMark`): the
  mark's four squares drawn off their tile, so they sit on any card in either theme (persimmon asked, green done, two faint), and each
  moment changes one square. `empty` leaves the green slot an outline (`EmptyState`); `lost` knocks the green square out of its slot,
  tipped (the 404, `error.tsx`, `DbDown`, and `global-error.tsx` with a hand-drawn copy in literal colours since it has no stylesheet);
  `tick` ticks it (the act's sentence in `LastSaid` and Sonner's `sayLeft` toast); `locked` locks it (`WhyNot`, inline before the reason).
  It plays once, about half a second, when on screen and the split has parted (`usePlayOnce`: Web Animations, no class written); without
  script or under reduced motion it is drawn still, as it ends. The route loader assembles the mark: `Mark build` puts each square in a
  group of its own and `RouteLoader` flies the four in from the corners (420ms, 60ms apart) before the mark thinks.
- **The job page's price card** (`jobs/ui/job/parts` `MoneyRoad`, `RoadDraw`, `rail.css`; the client via the owner 2026-12-08: new
  icons, edge to edge, no coin):
  - On top, the state in a word in its state's deep over the amount, and "Waits on X" as a brand chip at the right.
  - Five stops across the full width, each a circle with its icon (new in `ui/icons`), its name and its amount or date: Promised (tag),
    Paid in (pay-in), Held (lock; Frozen with its own icon in a dispute), Released (unlock; Split, Refunded), Invoiced or Received
    (receipt; Returned with a wallet). Stops reached are filled (green; grey on a refund's road), the stop the money is on is ringed in
    its state's colour and breathes; the floating coin is gone. The line between stops is a hairline filled in the colour of the road
    walked up to the current stop, drawn in when the card reaches the screen. On a phone the road runs down.
  - Under a hairline the facts as chips, never sentences: the reference, "At the holder's risk", "Releases on both ticks", who ticked,
    "To X · amount", the fee, a split's share, "On both ticks" or "Operator decision", the release's confirm window, and the rail with
    where held money sits ("Bank transfer · with Pantara"). Quiet for a wait, red for a dispute or a risk, green for what is done.
  - No gradient anywhere on it. Paid outside Pantara and a cancelled hold are one plain line.
- **Standard card animals are twelve** (2026-12-08): see Card pictures above (57 to 60, Owl, Crab, Ladybird and Snail; migration 0128).
- **`Figure` thin reads "n/a"** (`ui/prim`, 2026-12-08, in the working tree when this was written): the value of a thin figure, as the AI
  answers page says it, with "too few to say" under it as before; it drew an em dash. Prices draws its own `Fig` with its source line.
- **`PageTabs`**: the active tab's count is `text-brand-ink` on brand-soft (it was brand-deep, unread at night).
- **Highlights in Studio answers take colour by meaning** (Kirill 2026-12-08: "more of the colour scheme for those, like red and green";
  `agent/ui/highlight.ts` `toneOf`, `answer.css`): a bold phrase is read from its own words. Risk or missing (no, not, late, overdue,
  failed, disputed, blocked, stuck…) is red on the disputed room; waiting or due (pending, held, due, before, review, needs…) gold;
  done or good (done, paid, confirmed, settled, delivered, ready…) green on the verified room; any other key point the brand's 13% tint.
  A word that warns wins over one that reassures ("not done" reads red, "paid before Friday" gold), so the same words always read the
  same colour. The highlight sweeps in once, left to right, in 560ms; still under reduced motion. Numbered steps turn through the brand
  and then four field hues (FE, IN, CP, PR) by position: an exception to "a hue means a field", as the Market's readings are.
- **A Studio failure is one line** (Kirill 2026-12-08: "it says there a 'try again' button but there is not one", "one sentence is
  enough"; `agent/ui/Failed`): a card that did not run (a retry code, or a press that never came back) shows one soft red line and the
  brand Try again (`TryAgain`, its arrow turning on hover): "Connection lost", "Timed out · no credits used", "Came back incomplete · no
  credits used", "AI model out of reach · no credits used", else the server's first sentence, its whole sentence in the line's title. A
  card waiting more than 5.5 minutes is offered Try again ("Took longer than five minutes"; `CardState` has no run start time), so it no
  longer sticks on "Breaking it into jobs". A dropped stream is said once, under the newest turn; a turn holding a card adds nothing under
  it; Stop reads "Stopped · not charged". A real refusal of the work (`cannot-cut`) is drawn in full, unchanged.
- **Phone layout, the second pass** (the user 2026-12-19, every screen read at 360px): nothing a member must read is cut or covered at
  360px. A long row of places is one menu that names where you are (`ui/PhoneMenu`: the operator's pages, Settings); a short row wraps or
  shares the width (Money's tabs, the Wire's lenses, the Market's readings two to a row, Plans' three columns). The bar's title is never
  cut: past 17 letters it sets in two smaller lines, and its parent gives way when both do not fit. A row's title and its move wrap on a
  phone and truncate from 640px. A locked card's reason is one line in the flow between the tags and the title, in the grid at every width.
  The line under a page's title keeps 12px (`globals.css`, `h1 + p`: the paragraph reset outranks a `mt-*` utility). Boards and wide
  figures (My Work's columns, a project's money table) still slide sideways.
- **The phone's More sheet** (`ui/PhoneSheet`, the user 2026-12-19: "missing the drop down option and the pinning option"): it has what the
  rail and All have on a wide screen. Pinned first, then the bar's five, then what is not pinned, what is coming and the account; a place
  opens the pages inside it (`INSIDE`) under its row, one 44px arrow; a pin at the row's end moves it to Pinned or out of it once the pin
  has landed. The pins are the rail's own (`search/ui/usePins`, one cookie); the bar's five are always there and carry none.
