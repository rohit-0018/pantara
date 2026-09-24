# BRIEF-38 — THE PRODUCT HOLDS A THOUSAND MEMBERS

> **LIFT:** *Today every list in the product ends at a number the builder typed, with no way past it, and
> the Wire — after one database read — walks every post ever written at least eight times, plus 84 more
> scans, to show forty-two of them. When it breaks in front of a thousand people, nothing anywhere records
> that it broke, and the member is shown the database's own error text. This round makes the product's cost
> stop growing with its content, gives every list an end a member can pass, leaves a trace when something
> fails, and stops the product speaking in Postgres.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, AGAINST `/Users/kirillpovarenkin/pantara-live`.** *Every number and
every `file:line` below was run in that tree on that date. The sweep that scoped this round was written
earlier and **five of its premises were wrong**; so were **five of the desk's own corrections**, and those
are corrected again here. Where the desk could not drive a thing, it is written as a question and says so.*

> ⚑ **EVERY PATH IN THIS BRIEF THAT IS NOT UNDER `/Users/kirillpovarenkin/pantara-live` IS WRITTEN IN FULL.**
> *A bare `arch/…` is a desk path; the builder's tree has no `arch/`. Anything you cannot open, do not
> believe — say so and carry on.*

> # ⛔ **THE ONE FACT THAT REFRAMES THE WHOLE ROUND: THE DATABASE IS NOT WHAT BREAKS FIRST.**
> **`/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:115` — the desk's architecture record, not
> a file in your tree:** *"BANDWIDTH IS THE FIRST REAL BILL AND IT ARRIVES AT ROUGHLY 1,700 ACTIVE
> MEMBERS… about 31,000× more bytes shipped than stored. The cause is measured: zero pagination primitives
> anywhere in `.ts`/`.tsx`… A database that can serve a billion rows into a UI that renders sixty has
> bought nothing."*
> ⚑ **So `N2` is the load-bearing row of this brief, not `N1`.** *An index makes a fast query faster; it
> does not stop the page shipping a megabyte of HTML to show forty rows.*

---

## ⛔ WHAT WAS DRIVEN — every fact here was run, not read

| # | Established | Where |
|---|---|---|
| 1 | `postsFromDb()` selects **every post ever written** — no `LIMIT`, no `WHERE`, `order by p.at desc` — with two correlated sub-selects per row (likes, refs) | `src/lib/db/posts.ts:17-55` (`:55` is the `order by`) |
| 2 | Its **only** consumer is the Wire, which reads it **once per request** and then shows `FEED = 42` | `src/app/wire/page.tsx:21` (import) · `:106` (the one read) · `:88` (`FEED = 42`) |
| 3 | ⛔ The cut to 42 happens **after** the whole set is folded and sorted | `:131` `full` · `:132` `.slice(0, FEED)` |
| 4 | ⛔ **The unbounded set is walked at least EIGHT times per page view, not four.** `lensFeed`+`applyHouseRules` ×4 (once for the feed, once per lens for the tab counts — `LENSES` has three entries at `:32-36`) · `hotBricks` ×3 (`HOT_WINDOWS` has three entries, `src/lib/wire.ts:139-143`) · `notices` ×1 | `:131` · `:254` · `:169-170` · `:191` |
| 5 | ⛔ **`applyHouseRules` is the quadratic one.** A `while` over a queue with `shift` (`:66-67`), a `findIndex` scan inside it (`:74`), and a `push` that re-queues a post up to `queue.length` times (`:80`) — and `seen` dedupes on **`next.body`**, the whole post text (tested `:79`, recorded `:83`) | `src/lib/wire.ts:60-88` |
| 6 | `repliesTo(post.id, rows)` is called **twice per rendered post** — the identical call, computed and thrown away once — each a full `.filter` scan: **84 scans of every post per request** | `src/app/wire/page.tsx:141`, `:142` · `src/lib/wire.ts:250-252` |
| 7 | `notices()` walks every post and runs `BRICKS.find` **inside** the loop, twice | `src/lib/wire.ts:224-248` (`:226` the loop · `:242`, `:244` the finds) |
| 8 | The `posts` table carries **no index on `at`, `parent`, `author` or `society`** — the four columns the Wire orders and filters by. It has only what its constraints give it: the primary key on `id` and the unique on `label`. **No `alter table posts` exists in any migration.** ⚑ *The one `create index` in that file is on a **different table**, `post_likes`* | `db/migrations/0002_posts.sql:12-37` (the table) · `:52` (the `post_likes` index) |
| 9 | **Zero pagination anywhere.** No `page=`, no `offset`, no cursor, no "load more" in 54 routes. **194 hard numeric `.slice(0, n)` caps across 89 files under `src/`; of those, 88 sit in 26 of the 54 route files. 293 `.slice(` calls in total** | driven across `src/` — two populations, both named |
| 10 | **No health check. No structured logging. No error reporting.** Zero hits for Sentry / OpenTelemetry / pino / winston in `package.json`. **13 executable `console.*` calls across 12 files** (a 15th-and-14th grep hit are prose inside comments at `src/components/prim.tsx:305` and `src/components/Bell.tsx:18` — not calls) | driven across `src/`, `package.json` |
| 11 | Last production build: **Sep 23 19:47**. `npx tsc --noEmit` exits **0**, re-run today | `.next/BUILD_ID` mtime · typecheck |
| 12 | ⛔ **42 of the 54 source routes are in the build manifest; TWELVE are not.** *The manifest holds 45 entries because three are Next's own and have no source file of their own — `/_global-error`, `/_not-found`, `/icon.svg`. 42 + 12 = 54.* The twelve: `/api/signin`, `/api/forgot`, `/api/reset`, `/api/invite`, `/api/verify`, `/api/join-room`, `/api/settled`, `/forgot`, `/verify`, `/invites`, `/help`, `/promises` | `.next/app-path-routes-manifest.json` vs `src/app` |
| 13 | ⛔ **`src/middleware.ts` (mtime Sep 24 20:46) is newer than that build and runs on the EDGE runtime**, and it routes every request that is not a Next asset | `:6-8` says edge in its own words · `:90-93` the matcher · `:24` it reads `isPublic` |
| 14 | ⛔ **The public set is a closed list of ELEVEN routes in one file the edge can read**, and **six of them are among the twelve never built** — `/api/signin`, `/forgot`, `/api/forgot`, `/api/reset`, `/promises`, `/help`. *These are the routes a signed-out stranger reaches first.* | `src/lib/public.ts:30-62` (the list) · `:67-70` (`isPublic`) |
| 15 | The build has failed this exact way before: *"the chunking context does not support external modules (request: node:fs)"* — and *"`npm run dev` had been green on it for twenty minutes"* | `src/lib/db/reached.ts:42-49` |
| 16 | ⛔ **The raw database error string is rendered to members, verbatim** — on the **40** page files that import `Shell`, plus `/welcome`, which renders the component directly without `Shell`: **41 surfaces** | `src/components/FellBack.tsx:47` · `src/components/Shell.tsx:110` · `src/app/welcome/page.tsx:204` · `src/lib/db/reached.ts:31` |
| 17 | ⛔ **AND ENVIRONMENT-VARIABLE NAMES ARE PRINTED TO MEMBERS TODAY, ON THREE SURFACES.** `PANTARA_INVITE_ONLY` · `PANTARA_SUPPORT_ADDRESS` · `PANTARA_PAYOUT_URL` and `PANTARA_PAYOUT_KEY`, the last inside a sentence about money | `src/app/invites/page.tsx:59` · `src/app/help/page.tsx:76` · `src/components/WhereYouArePaid.tsx:82` reading `src/lib/money/payout.ts:39` |
| 18 | There are **seven** `PANTARA_*` environment variables, not one — and one of them, `PANTARA_DB_DIR`, is a **filesystem path** that a PGlite error message can carry into ⑯. **12 `process.env` reads on 10 lines across 7 files** | `src/lib/db/pg.ts:77` · `src/lib/promises-contact.ts:6` · `src/lib/money/payout.ts:27-28` · `src/lib/db/invites.ts:22` · `src/lib/db/mail.ts:30-31` |
| 19 | `npm run ships` already exists — a production-mode install, start and real row read — and is **deliberately not in `npm run walk`** | `scripts/ships.mjs:1-29` (the argument) · `package.json` `scripts.walk` (it is absent) |
| 20 | `signIn()` mints a real session cookie into a browser context | `scripts/_base.mjs:238-280`; `signedIn()` at `:325` |
| 21 | **All 54 routes are `export const dynamic = "force-dynamic"`.** Nothing in this product is statically rendered | driven across `src/app` |

### ⛔ TEN PREMISES THIS ROUND WAS SCOPED ON — FIVE FROM THE SWEEP, FIVE FROM THE DESK'S OWN CORRECTIONS — AND THEY ARE WRONG

**FROM THE SWEEP:**

1. **"Sorts them in JavaScript with an algorithm quadratic in the number of posts."** *The sorts are
   `Array.prototype.sort` — `n log n`, and fine.* **The quadratic is `applyHouseRules`, a different
   function, and the real cost is that it runs four times per request over the unbounded set.** ⚑ *Fix
   the sort and you fix nothing.*
2. **"Over unindexed columns."** ⛔ *The codebase has **25 `create index` statements across 17 of its 26
   migration files** and knows perfectly well how to write them.* **It is the `posts` table specifically
   that has none of the four it needs (⑧).**
3. **"The last production build predates 174 source files and 10 migrations."** *It predates **23 source
   files and 3 migrations**, and it is one day old.* ⛔ **The real fault is not staleness — it is that
   twelve routes and the edge middleware have never been compiled in the mode that ships, and six of the
   twelve are in the public set a stranger hits before signing in (⑫, ⑭).**
4. **"The busiest page" as the round's centre.** *See the block at the top: bandwidth at ~1,700 active
   members, "two to three orders of magnitude before any database concern."*
5. **"Member-facing UI prints internal environment-variable names on every job page."** ⛔ **The POPULATION
   was wrong and the CLAIM was right.** *It is not job pages — it is `/invites`, `/help` and the
   where-you-are-paid panel (⑰).* **`N5` owns it.**

**FROM THE DESK'S OWN FIRST PASS, DRIVEN AGAIN AND FOUND WRONG:**

6. **"No environment variable name is printed anywhere in the product — four `process.env` reads in
   total."** ⛔ **False twice.** *Three surfaces print them (⑰) and there are 12 reads across 7 files (⑱).*
   ⚑ *The desk overturned a true finding. It is restored, in `N5`.*
7. **"The only non-`NODE_ENV` environment variable is `PANTARA_DB_DIR`."** ⛔ *There are **seven** (⑱).*
8. **"`middleware.ts` gates every route, so a health address cannot be polled."** ⛔ *There is a closed
   public allowlist and the middleware reads it (⑭). **A pollable address is one line in
   `src/lib/public.ts` — a deliberate act, not an impossibility.***
9. **"The twelve unbuilt routes are exactly the ones round 29 just wrote."** ⛔ *`git log --diff-filter=A`
   on all twelve: **three landed in round 25, eight in round 27, one in round 28. None in round 29.***
   **The gap has been widening for four rounds, which is worse than one.**
10. **"`lensFeed` has three other call sites still relying on its default parameter."** ⛔ *It has **two**
    call sites, both in `src/app/wire/page.tsx`, and **both pass `rows` explicitly**. So do every call
    site of `hotBricks`, `notices` and `repliesTo`.* **Nothing in the product relies on the `= POSTS`
    default. The seam is already closed at every caller; only the signatures still carry it.**

> ⚑ **AND ONE THING THE DESK COULD NOT DRIVE, WRITTEN AS A QUESTION RATHER THAN A FACT.**
> *`/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:115`'s `/market` = **993,994 bytes**
> predates the sign-in wall. Every unauthenticated request now `307`s to `/welcome?to=…`: the desk
> measured eight different routes and got the same ~126,950 bytes eight times, because it was measuring
> the door.* ⛔ **Nobody has measured a real page since the wall went up.** `scripts/_base.mjs:238-280`
> mints a session, so this is measurable from inside the tree — it is named in `N2` as the thing that says
> whether `N2` worked, and it is not asserted here as a number.

---

## ⛔ THE REFERENCE BASE — NOTHING IS DESIGNED COLD

**`N2` and `N5` change what a member reads and presses — a control at the end of a list, a sentence
replacing a stack trace. `N3` draws an operator surface that does not exist.** *Those three are DRAWN and
take refero, all three layers, **with the images opened**. The desk opened them; what it saw is below, so
this is a finding and not a citation. **To reopen them yourself:** `refero_get_screen_image` and
`refero_get_screen` with the ids below, `refero_get_style` for the styles, `refero_get_flow` for the flow.*

**SCREENS — opened, not cited**

- ⛔ **`0a100f8c-87ce-4c90-a343-7d67135b7321`** · Delphi knowledge list
  (`https://refero.design/pages/0a100f8c-87ce-4c90-a343-7d67135b7321`). **Opened.** *The pager sits on the
  panel's bottom edge, inside it, not floating.* **The total is stated in plain words on the LEFT —
  `500 items` — and the controls sit on the RIGHT: `‹ (1) 2 … 9 10 ›`.** The current page is a filled
  disc; an ellipsis carries the gap; **first and last are always reachable.**
  ⚑ *The count is not decoration — it is the thing that tells a member the list did not end.*
- ⛔ **`50c711bb-ba13-46d8-9432-697d64d32d4c`** · Lovable log viewer
  (`https://refero.design/pages/50c711bb-ba13-46d8-9432-697d64d32d4c`). **Opened, and it is the base for
  `N3`.** *A collapsed row is one line: timestamp · a **level badge** (`INFO`) · the message, monospace,
  **clipped at the right edge, never wrapped**.* Expanding one opens a **"Raw log data"** panel with
  `Copy JSON` and named fields — `event_message`, `log_level`, `outcome`, `request_method`,
  `response_status`, `source`, `timestamp`. **A `Status` control sits top-right, beside the filters.** The
  footer repeats the same grammar as Delphi: **`13 logs found` left, `Show more` right.**
  ⛔ **AND THE DETAIL THAT ANSWERS `N5` OUTRIGHT:** *the stored record itself reads
  `__lovable_load_id=REDACTED`.* **The redaction happens where the record is written, not where it is
  shown.**

> ⚑ **THE LAW BOTH OPENINGS AGREE ON, AND IT IS THE ONLY LAYOUT RULE THIS BRIEF ASSERTS:** **the total on
> the left, the control on the right, on the container's own bottom edge.** *Two unrelated products, same
> grammar.*

**STYLES** — `b5596342-d1be-41fa-b436-87e70c9cb073` (Odin's Crow): *"off-white bone canvas… ledger-like…
hairline dividers, flat fields… rather than cards or shadows"* — which is this product's ground and
`DESIGN.md:47` *"Nothing sharp"* / `:49` *"No shadows"* already. Secondary:
`7a8c99db-5ce7-4fa4-b491-8f1fcac18991` (19–86) for **1px rules and tabular alignment** on a dense list.

**FLOWS** — ⚑ *thin, and said plainly rather than padded: one usable result, flow id `546` (search →
paginated results grid), reachable with `refero_get_flow`. Pagination is a control, not a journey; the
screens layer carries this round.*

**ANYTHING THAT MOVES** names **motion.dev / Motion+** for its mechanism and **`motion.theme.ts`** at the
product root for its values. *The theme holds **seven** named transitions at `:102-108`, **six of them on
`[0.16, 1, 0.3, 1]`** — `ambient` (`:106`) is the exception.* **Use one of the seven; do not add an eighth
without saying why.**
- Rows arriving after a "show more" are the only new motion in this round: `ui` `0.26s` (`motion.theme.ts:103`) or `gentle` `0.58s` (`:104`), `travel.enter 12` (`:111`), `stagger.tight 0.026` / `base 0.045` (`:110`).
- ⛔ **The theme's own cap governs it:** *"Past about eight items any stagger reads as slowness"* (`:42-43`), and V-H4 caps the visible set at twelve (`:93`). **A stagger across a fresh page of rows must not exceed that.**
- ⛔ **`N3` and `N5` are failure states and take NO motion.** *The rule, in the product's own words at
  `src/components/FellBack.tsx:17-18`: **"a failure state that animates is a failure state asking to be
  admired."*** ⚑ *It attributes itself to `STILL.md`; driven, that sentence is **not** in `STILL.md`. The
  component is the source you can open.*

> **THE GROUND IS PAPER:** `src/app/globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink: #1b1420`
> · `:10` `--color-brand: #ff4d2e`. ⛔ **Every contrast and every motion amplitude is measured THERE.** *On
> paper the luminance step goes DOWN into `--color-sunk: #f2eeea` (`:20`), never up into white — any floor
> quoted from a dark-ground measurement does not apply and must be re-measured here.*

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.** *An earlier brief
> lost six of eleven faults to the desk prescribing columns, indexes and seams. The evidence above is
> driven and exact — spend it. **The construction is yours.** Known traps are NAMED, not solved.*
> ⚑ **Every row below is independently takeable. None waits on another.** *`N5` in particular must not
> wait on `N3`: until a durable record exists, "somewhere a member is not" means the server process —
> whatever `console.error` already reaches. `N3` later gives it a better home; `N5` closes without it.*

- [ ] **N1 · THE WIRE'S COST STOPS GROWING WITH THE NUMBER OF POSTS**

**THE END:** *Opening `/wire` costs about the same when the platform holds a hundred thousand posts as
when it holds a hundred. The page shows what it shows today — the same 42, the same three lenses with
honest counts on their tabs, the same replies under the same posts, the same three hot-brick windows and
the same notices — and a member cannot tell anything changed except that it is faster.*

⚑ **THE EVIDENCE IS ①–⑧ ABOVE AND IT IS EXACT.** *Eight full traversals of the unbounded set, 84 redundant
reply scans, a duplicate call on adjacent lines, a quadratic fold, and four missing indexes on one table.*
⛔ **TRAPS, NAMED, NOT SOLVED.** · *The lens tab counts are the reason the full set is read — they are the
whole set on purpose, and the comment at `wire/page.tsx:84-87` says why, so a count cannot simply become
"42".* · *`applyHouseRules` dedupes on **post body text**, not id (`wire.ts:79`, `:83`) — whatever replaces
it must keep that or the Wire gains twins.* · *`applyHouseRules`'s `pushedBack < queue.length`
(`wire.ts:79`, explained `:77-78`) is its **termination proof**; breaking it hangs the request rather than
slowing it.* · *The `= POSTS` default parameters on `lensFeed` (`wire.ts:27`), `hotBricks` (`:145`),
`notices` (`:224`) and `repliesTo` (`:250`) are **relied on by nothing** — every call site passes `rows`
— but `wire.ts:20-26` argues the signature stays until Stage 3. **Removing it is a decision to state, not
a cleanup to slip in.*** · *The Wire falls back to the generated array on a failed read or an empty table
— `wire/page.tsx:100` initialises it, `:105-115` is the whole mechanism — **that fallback must survive**,
including the empty-table branch.*

- [ ] **N2 · NO LIST IN THE PRODUCT ENDS WITHOUT A WAY PAST IT**

**THE END:** *A member who reaches the bottom of any list that is a wall can see the rest of it, and that
list says how many there are in total. At a thousand members nothing on the platform is unreachable
because a builder typed a number. This is the row the round is measured on.*

⛔ **AND IT CLOSES ON THREE THINGS THAT CAN EACH FAIL, BECAUSE "no list" ALONE CANNOT BE TESTED.**
*(a) **One file in the tree names every numeric cap and its class — editorial or wall — and nothing
outside that file decides.** The answer belongs in one place rather than 26 (⑨: 88 caps in 26 route files,
194 across 89 files in `src/`; some, like a deliberate "top 3" beside a chart, are editorial and should
stay). (b) **Every cap classed as a wall has a way past it and states its total.** (c) **The heaviest
list's byte weight, for a signed-in member, is written down before and after.***
⛔ **THE REFERENCE IS OPENED ABOVE AND IT IS SPECIFIC:** *total on the left in plain words, control on the
right, on the container's bottom edge; first and last always reachable; the current position unmistakable.*
⛔ **HOW (c) IS TAKEN, AND IT IS NOT A CODE REVIEW:** *the bytes a **signed-in** member receives, measured
from inside the tree.* **`scripts/_base.mjs:238-280` mints the session;
`/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:115` holds the stale 993,994 that this
replaces — a desk file you cannot open, which is why the number is quoted here and not cited as a target.**
⚑ *The desk could not take this measurement — see the question block above — so the first honest number is
yours.*
⛔ **TRAPS.** · *`/wire` already has `?lens=` and validates it against a closed set (`wire/page.tsx:76-79`,
reasoning at `:69-75`) — a second query parameter must not weaken that.* · *One capped list is sorted
**after** slicing — `src/lib/offers.ts:200`, `jobs.slice(0, 4).sort(…)` — so showing more there reorders
what was already on screen. It is the only one; check for others you create.* · *Motion on arriving rows
is capped by the theme's own eight-item rule, above.*

- [ ] **N3 · WHEN SOMETHING BREAKS, IT IS WRITTEN DOWN WHERE A PERSON WILL LOOK**

**THE END:** *Something fails in production and there is a durable record of it — what failed, when, and
enough to act on — that outlives the request and does not depend on anyone watching a terminal. And one
address answers, honestly, whether the product is alive and whether its database is reachable, and can be
polled by something that has never signed in, so a failure is noticed before a member reports it.*

⚑ **TODAY: no health check, no structured logging, no error reporting, 13 executable `console.*` calls
across 12 files (⑩).** *`console.log` in a serverless or edge context is not a log — it is a thing that may
or may not have gone somewhere nobody has opened.*
⛔ **THE BUILD ALREADY OWNS HALF OF THIS AND DOES NOT KNOW IT.** *`noteRead`/`fellBack`
(`src/lib/db/reached.ts:28-37`) is a real failure ledger — it is just **per-process, in memory,
last-outcome-only** (`:29`, `:31`), so it dies with the request and is invisible to anyone not looking at
that screen.*
⛔ **THE OPENED REFERENCE IS THE SHAPE:** *one line per event — timestamp, level badge, message clipped
never wrapped; the structured record underneath on demand; a status control beside the filters; the count
and the control on the bottom edge.* **`N3` takes no motion.**
⛔ **TRAPS.** · *A health check that reads the database on every hit becomes the thing that takes the
database down; a health check that reads nothing is a lie.* · *The sign-in wall is real but it is **not**
absolute: `src/lib/public.ts:30-62` is a closed list of eleven routes the middleware lets through
(`middleware.ts:24`, `isPublic` at `public.ts:67-70`). **A pollable address means adding to that list, and
that file's own comment (`:3-6`) calls a per-route exception "how a public set becomes an accident" — so
it is a decision to argue for, not a line to slip in.*** · *The edge runtime cannot load `node:` modules
(⑮) — a logger imported carelessly fails the production build, not the dev server. **`public.ts:19-26` is
the precedent and it cost a shipped 500: that file imports NOTHING, on purpose.*** · *This is an
**operator** surface; ⑯ and ⑰ are about members, and `N5` owns those.*

- [ ] **N4 · THE PRODUCT IS KNOWN TO BUILD IN THE MODE THAT SHIPS**

**THE END:** *Every route in the source has been compiled by a real production build, the edge middleware
with them, and the result has been started in production mode and shown to serve a real row. Nobody has to
wonder. And this stays true — the next person to change a route finds out in minutes, not on his deploy.*

⚑ **TODAY: 42 of 54 source routes are in the manifest; twelve are not, and six of those twelve are in the
public set a signed-out stranger reaches first (⑫, ⑭).** *`src/middleware.ts` is newer than the build and
runs on the edge (⑬).*
⛔ **THIS IS NOT HYPOTHETICAL AND THE BUILD SAYS SO IN ITS OWN WORDS:** *`src/lib/db/reached.ts:42-49` — a
client chunk reached `node:fs`, Turbopack failed the production build outright, and **`npm run dev` had
been green on it for twenty minutes.***
⛔ **AND IT IS NOT ONE ROUND'S DEBT.** *Driven with `git log --diff-filter=A` on all twelve: three arrived
in round 25, eight in round 27, one in round 28, **none in round 29**. The gap has widened across four
rounds without anything noticing.*
⚑ **`npm run ships` already does most of this (⑲) and is deliberately outside `npm run walk` because it
needs a real build.** *Whether it stays outside, and what makes the answer impossible to miss, is yours.*
⛔ **TRAPS.** · *`npx tsc --noEmit` passes **today** (⑪) — a clean typecheck is not a build, and the failure
class above is a **bundling** failure the compiler cannot see.* · *`scripts/ships.mjs:15-22` is explicit
that it **cannot** prove the host installs what the lock file says; `:20-22` says whose job that is —
**HE deploys** (`/Users/kirillpovarenkin/pantara-live/CLAUDE.md`, the product tree's own) — so do not let a
green tick imply a deploy.* · ⛔ *A build writes `.next/`. **Another session works in this tree.***

- [ ] **N5 · A MEMBER NEVER READS THE MACHINE'S OWN WORDS**

**THE END:** *When a read fails, a member is told — in the product's voice — which part of the page is
standing in for real data and what that means for what they are looking at. Nothing a member can see
carries a Postgres message, a filesystem path, a column name, a SQL fragment, a stack trace, or the name
of an environment variable. The person who can actually fix it still gets every one of those, somewhere a
member is not.*

⚑ **TODAY, TWO FAULTS OF ONE CLASS.** *`src/components/FellBack.tsx:47` prints the raw error string to
members on all 41 surfaces (⑯) — and `src/app/invites/page.tsx:59`, `src/app/help/page.tsx:76` and
`src/components/WhereYouArePaid.tsx:82` (reading `src/lib/money/payout.ts:39`) print
`PANTARA_INVITE_ONLY`, `PANTARA_SUPPORT_ADDRESS`, `PANTARA_PAYOUT_URL` and `PANTARA_PAYOUT_KEY` at people
(⑰).* ⛔ **`PANTARA_DB_DIR` is a filesystem path a PGlite failure can carry straight into the first
(⑱) — so the two faults can meet on one screen.**
⛔ **AND THE HALF THAT IS ALREADY RIGHT MUST SURVIVE.** *`FellBack.tsx:8-15` — it renders **nothing** when
nothing fell back (`:34`), and it **names the source** rather than saying "an error" (`:21-30`, `:40-41`).
`reached.ts:9-13`: the fallback itself is correct and has to keep speaking.* **The fault is the last
rendered line of that component (`:47`), not its existence.**
⛔ **THE OPENED REFERENCE ANSWERS WHERE:** *the log redacts the identifier **in the stored record**, not at
the place it is displayed.* ⚑ *`wire/page.tsx:45-55` already solved this exact problem once, for row
identifiers — `rowWords()` turns `posts.likes[p105,ferrous]` into a sentence, and `:46-48` says why —
**it is the precedent, not the implementation.*** **`N5` takes no motion.**
⛔ **TRAPS.** · *`reached.ts:31` truncates to 160 characters; a truncated Postgres message is still a
Postgres message.* · *`FellBack` is imported by `Shell` (`Shell.tsx:2`), so it is reachable from a
**client** chunk — the mistake in ⑮ was made by this exact import path, and `reached.ts:42-49` names it.* ·
*`/welcome` renders it a second time (`welcome/page.tsx:204`) without `Shell`, where the reader may not
have an account at all — fixing `Shell` alone leaves the front door printing Postgres.* · *Two of the
three environment-name surfaces, `/invites` and `/help`, are among the twelve routes that have never been
through a production build (⑫) — **so a fix there cannot be confirmed by a dev server alone.***

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

- ⛔ **IT DOES NOT NAME A SINGLE COLUMN, INDEX, QUERY SHAPE OR LIBRARY.** *`N1` is the row where the desk
  most wanted to write `create index on posts (at desc)` — and the record says six of eleven faults in an
  earlier brief were exactly that.* **The desk established the cost; the builder owns the fix.** ⚑ *Twenty
  driven facts are a better instruction than one guessed index.*
- **IT DOES NOT SET A CACHING, CDN OR RENDERING STRATEGY.** *Driven: **all 54 routes** are `force-dynamic`
  behind a session wall (㉑) — nothing here is statically rendered at all. That is a real question and it
  is **downstream of knowing the page weight**, which nobody currently does — `N2` produces that number.
  Deciding it now would be deciding it blind.*
- **IT DOES NOT TOUCH THE MODEL BILL.** *`/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:117`
  puts it at 3×–250× the database bill at every tier and says routing the free tier to a cheaper model "is
  worth more than every architectural argument in these documents combined."* ⛔ **It is a pricing and
  vendor decision, it is HIS, and it is not a scale-and-operations row.**
- **IT DOES NOT ADD A METRICS, TRACING OR DASHBOARD TIER.** *`N3` asks for a record and a health address.*
  ⛔ *The record says it plainly: **54,706 lines of measuring against 53,920 lines of product**. When the
  fault is that nothing was made, another instrument is the disease.*
- **IT DOES NOT ASK FOR A LOAD TEST OR A SEEDED THOUSAND-MEMBER DATASET.** *Tempting, and it would prove
  `N1`. It is its own round: the honest first number is the before/after byte measurement `N2` names,
  which costs minutes and needs nothing new.*
- **IT DOES NOT RULE ON RETENTION, PII OR WHERE LOGS ARE STORED.** ⛔ *Logs from a product holding **real
  money** and a thousand members' addresses are a data-protection question with his name on it.* *`N3`
  requires a durable record; where it lives and how long it lives are **blocked on him** and must not be
  guessed.* ⚑ *The standing version of this is a desk file you cannot open —
  `/Users/kirillpovarenkin/pantara-promptdesk/arch/WHAT-HE-MUST-ORGANISE.md:74-80`, §7 "Terms, privacy and
  a dispute policy, seen by a lawyer". **It covers the policy, not logs specifically; nothing anywhere has
  ruled on log retention, which is exactly why `N3` must not invent one.***
- **IT DOES NOT DEPLOY, PUSH OR PUBLISH.** *`/Users/kirillpovarenkin/pantara-live/CLAUDE.md`: **HE
  deploys.*** *`N4` proves the thing builds and starts. It stops there on purpose, and `ships.mjs:20-22` is
  quoted in the row so a green tick cannot be read as a deploy.*
- ⚑ **AND IT CARRIES ONE NUMBER IT COULD NOT VERIFY, MARKED AS SUCH.** *`/market` = 993,994 bytes predates
  the sign-in wall, and the desk's attempt to re-drive it measured the door eight times.* **It is written
  as a question inside `N2`, not as a fact in the table.** *An empty result is a hypothesis, never a
  finding — and so is a stale one.*
- ⛔ **AND IT DOES NOT ASK YOU TO TRUST THE DESK'S REASONING, ONLY ITS COMMANDS.** *Ten premises in the
  block above were driven and refuted — five the sweep's, **five the desk's own corrections to the
  sweep**. Every `file:line` here was re-run on 2026-09-24. **If a mechanism sentence in this brief
  disagrees with the tree, the tree is right: say so in the row and take the tree's answer.***
