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
- **Three faces**: Archivo for display (≥28px, weight ≤900, line-height 0.88, tracking
  −0.04em), Inter for UI, JetBrains Mono for figures, codes and ids. Nine-rung scale:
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
| `/wire` | `/wire` | lenses Following · Trending (likes + replies in 7 days) · Everything · By field, on the heading's right; the Market's settled tape under it; icon acts, zero counts unsaid; reply, quote and offer open in place on the list; a long post folds after its first paragraph; the flank carries your Wire notices; an unknown `?lens=` says so |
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
| Meaningful empty state | `<EmptyState what="…" next={{label, href}} />` — one per page, written in VOICE |
| Loading state | `loading.tsx` per route group with the page's skeleton rooms |
| Says what went wrong | `error.tsx` prints the fault code, the one thing to try, and a "Report this" that opens a support ticket with the code attached |
| Never confirms what it did not write | `says` is only ever the act's return; a lint rule bans string literals starting with "Posted", "Sent", "Saved" in components |
| Never shows a control the viewer cannot use | `ActButton` takes `allowed = may(...)` and a `whyNot`; renders the reason instead of the button |
| Names every figure's source | `<Figure value n thin source>` renders "from N settled jobs" or "too few to say" |

## Rail peeks (2026-11-02)

The rail's bell and credits ring open a **peek**: a panel beside the rail (`ui/Peek`, portal, `role="dialog"`), opened by a click (it stays)
or a pause over the button (it closes when the pointer leaves), closed by Esc or a click elsewhere. **Notifications** (`NotificationsPeek`):
the newest 40 notices as `/notifications` lists them (`inbox`, still a member of each one's company), grouped Today / Yesterday / date with
sticky day labels, in a scrolling list; All or Unread; Mark all read (`notifications.readAll`); each row opens through `/n/<id>` (marks it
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
